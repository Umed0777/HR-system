// pages/SurveyResultsPage.jsx – КРАСНАЯ ТЕМА, БЕЗ РЕЙТИНГА
// + результаты РАЗДЕЛЕНЫ ПО ОПРОСАМ (карточки-выбор сверху)
// + отдельный экспорт в Excel для КАЖДОЙ строки таблицы
import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Card,
  Typography,
  Table,
  Tag,
  Button,
  Space,
  Modal,
  Progress,
  Row,
  Col,
  Statistic,
  Empty,
  Divider,
  message,
  Avatar,
  Alert,
  Tooltip,
} from "antd";
import {
  BarChartOutlined,
  FileExcelOutlined,
  EyeOutlined,
  UserOutlined,
  FileTextOutlined,
  ClockCircleOutlined,
  CheckCircleOutlined,
  WarningOutlined,
  StarOutlined,
  TrophyOutlined,
  RedoOutlined,
  CloseCircleOutlined,
  QuestionCircleOutlined,
} from "@ant-design/icons";
import { motion } from "framer-motion";
import * as XLSX from "xlsx";
import { useTestSessionStore } from "../store/useTestSession";
import { useTestStore } from "../store/useTest";
import { useEmployeeStore } from "../store/useEmployee";

const { Title, Text } = Typography;

// Красная тема
const RED = "#ff4b2b";
const RED_DARK = "#ff416c";
const RED_GRADIENT = "linear-gradient(135deg, #ff416c, #ff4b2b)";
const EXCEL_GREEN = "#217346";

const ALL = "all"; // значение выбора «Все опросы»
const PAGE_SIZE = 10;

// ============================================================
// УТИЛИТЫ
// ============================================================
const getNumericType = (type) => {
  if (type === 1 || type === "MultipleChoice" || type === "Test") return 1;
  if (type === 2 || type === "OpenEnded" || type === "Manual") return 2;
  if (type === 3 || type === "Rating") return 3;
  if (typeof type === "string") {
    const l = type.toLowerCase();
    if (l.startsWith("open")) return 2;
    if (l.startsWith("rat")) return 3;
  }
  return 1;
};

const isSameId = (a, b) => a != null && b != null && String(a) === String(b);

// "САИДМАҲМУД БОБОЕВ" -> "Саидмаҳмуд Бобоев"
const formatName = (name) =>
  String(name || "")
    .trim()
    .toLowerCase()
    .replace(/(^|[\s-])(\S)/g, (_, sep, ch) => sep + ch.toUpperCase());

// секунды -> "2 мин 44 с" / "1 ч 05 мин"
const formatDuration = (seconds) => {
  const s = Number(seconds);
  if (!s || Number.isNaN(s) || s < 0) return "—";
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h} ч ${String(m).padStart(2, "0")} мин`;
  if (m > 0) return `${m} мин ${String(sec).padStart(2, "0")} с`;
  return `${sec} с`;
};

// опрос (Quiz) — та же логика, что в SurveyManager
const isSurvey = (t) => {
  if (!t) return false;
  const v = t.testType ?? t.test_type ?? t.categoryType;
  if (v === undefined || v === null || v === "") return false;
  const s = String(v).trim().toLowerCase();
  if (s === "quiz" || s === "survey" || s === "опрос" || s === "questionnaire")
    return true;
  const n = Number(s);
  return !Number.isNaN(n) && n >= 2;
};

const getManualCorrectAnswer = (q) => {
  if (!q) return null;
  if (q.correctAnswer) return q.correctAnswer;
  const firstOption = Array.isArray(q.options) && q.options[0];
  if (firstOption) {
    return firstOption.textRu || firstOption.text || firstOption.textTj || null;
  }
  return null;
};

const checkManualAnswer = (q, userAnswer) => {
  const correct = getManualCorrectAnswer(q);
  if (!correct) return null;
  const a = String(userAnswer ?? "")
    .trim()
    .toLowerCase();
  const c = String(correct).trim().toLowerCase();
  if (!a) return false;
  return a === c;
};

// ============================================================
// ХЕЛПЕРЫ ДЛЯ EXCEL (общие для общего и построчного экспорта)
// ============================================================
const optText = (o, lang) =>
  lang === "ru" ? o?.textRu || o?.text : o?.textTj || o?.text;

const questionText = (q, lang) =>
  q
    ? (lang === "ru" ? q.contentRu || q.content : q.contentTj || q.content) ||
      "—"
    : "—";

// статистика по ручным (открытым) вопросам одного результата
const manualStats = (r) => {
  let total = 0;
  let correct = 0;
  (r.answers || []).forEach((a) => {
    const q = (r.questions || []).find((x) => isSameId(x.id, a.questionId));
    if (!q || getNumericType(q.type) !== 2) return;
    const check = checkManualAnswer(q, a.answer);
    if (check !== null) {
      total += 1;
      if (check) correct += 1;
    }
  });
  return { total, correct };
};

const percentOf = (r) => {
  const answered = r.answers?.length || 0;
  const total = r.totalQuestions || 0;
  return total > 0 ? Math.round((answered / total) * 100) : 0;
};

const surveyTitleOf = (r) => r.surveyName || `Опрос ${r.surveyId}`;

// строка "Сводки" для одного результата
const buildSummaryRow = (r, index) => {
  const { total: mTotal, correct: mCorrect } = manualStats(r);
  return {
    "№": index + 1,
    Сотрудник: formatName(r.employeeName) || `ID: ${r.employeeId}`,
    Опрос: surveyTitleOf(r),
    Отвечено: r.answers?.length || 0,
    "Всего вопросов": r.totalQuestions || 0,
    "Процент завершения": `${percentOf(r)}%`,
    "Правильных (ручных)": mTotal ? `${mCorrect} / ${mTotal}` : "—",
    Статус: r.isCompleted !== false ? "Завершён" : "Не завершён",
    "Затраченное время": formatDuration(r.timeSpent),
    Дата: r.completedAt ? new Date(r.completedAt).toLocaleString() : "—",
    Попытка: r.attemptCount || 1,
  };
};

// строки "Деталей ответов" для одного результата
const buildDetailRows = (r, lang) => {
  const empName = formatName(r.employeeName) || `ID: ${r.employeeId}`;
  const surveyName = surveyTitleOf(r);

  return (r.answers || []).map((a, idx) => {
    const q = (r.questions || []).find((x) => isSameId(x.id, a.questionId));
    const nType = q ? getNumericType(q.type) : 1;
    const typeLabel =
      nType === 1
        ? "Тест"
        : nType === 2
          ? "Открытый"
          : nType === 3
            ? "Рейтинг"
            : "—";

    let answerText = "";
    if (nType === 1 && q) {
      const opt = q.options?.find(
        (o) => isSameId(o.id, a.answer) || o.text === a.answer,
      );
      answerText = optText(opt, lang) || String(a.answer ?? "—");
    } else if (nType === 3) {
      answerText = `⭐ ${a.answer}/10`;
    } else {
      answerText = String(a.answer ?? "—");
    }

    let correctness = "—";
    let standard = "";
    if (nType === 1 && q) {
      const opt = q.options?.find(
        (o) => isSameId(o.id, a.answer) || o.text === a.answer,
      );
      correctness = opt?.isCorrect ? "✅ Правильно" : "❌ Неправильно";
      const correctOpt = q.options?.find((o) => o.isCorrect);
      standard = correctOpt ? optText(correctOpt, lang) || "" : "";
    } else if (nType === 2) {
      const check = checkManualAnswer(q, a.answer);
      correctness =
        check === true
          ? "✅ Правильно"
          : check === false
            ? "❌ Неправильно"
            : "— (нет эталона)";
      standard = getManualCorrectAnswer(q) || "";
    } else if (nType === 3) {
      correctness = `⭐ Оценка ${a.answer}/10`;
    }

    return {
      "№": idx + 1,
      Сотрудник: empName,
      Опрос: surveyName,
      Тип: typeLabel,
      Вопрос: questionText(q, lang),
      Ответ: answerText,
      Правильность: correctness,
      Эталон: standard,
    };
  });
};

const SUMMARY_COLS = [
  { wch: 5 },
  { wch: 30 },
  { wch: 35 },
  { wch: 10 },
  { wch: 15 },
  { wch: 18 },
  { wch: 20 },
  { wch: 14 },
  { wch: 18 },
  { wch: 22 },
  { wch: 10 },
];
const DETAIL_COLS = [
  { wch: 5 },
  { wch: 28 },
  { wch: 30 },
  { wch: 12 },
  { wch: 60 },
  { wch: 40 },
  { wch: 22 },
  { wch: 40 },
];

// безопасное имя файла
const safeFileName = (s) =>
  String(s || "")
    .replace(/[\\/:*?"<>|]/g, "")
    .replace(/\s+/g, "_")
    .slice(0, 60);

// имя листа Excel: до 31 символа, без запрещённых знаков
const safeSheetName = (s) =>
  String(s || "Лист")
    .replace(/[\\/?*[\]:]/g, "")
    .slice(0, 31) || "Лист";

// ============================================================
// 0. ВЫБОР ОПРОСА — карточки сверху
// ============================================================
const SurveyPicker = ({ groups, totalAll, selected, onSelect, labels }) => {
  const doneAll = groups.reduce((s, g) => s + g.completed, 0);

  const Card_ = ({ id, name, total, completed, caption }) => {
    const active = selected === id;
    const share = total > 0 ? Math.round((completed / total) * 100) : 0;
    return (
      <button
        type="button"
        className={`sv-card ${active ? "active" : ""}`}
        onClick={() => onSelect(id)}
        aria-pressed={active}
      >
        <div className="sv-name" title={name}>
          {name}
        </div>
        <div className="sv-meta">
          <span className="sv-count">{total}</span>
          <span>{labels.sessions}</span>
          <span className="sv-sep">·</span>
          <span>
            {completed} {labels.done}
          </span>
        </div>
        {caption && <div className="sv-caption">{caption}</div>}
        <div className="sv-bar">
          <i style={{ width: `${share}%` }} />
        </div>
      </button>
    );
  };

  return (
    <div className="sv-row" role="tablist" aria-label={labels.surveys}>
      <Card_
        id={ALL}
        name={labels.all}
        total={totalAll}
        completed={doneAll}
        caption={`${groups.length} ${labels.surveysCount}`}
      />
      {groups.map((g) => (
        <Card_
          key={g.id}
          id={g.id}
          name={g.name}
          total={g.total}
          completed={g.completed}
        />
      ))}
    </div>
  );
};

// ============================================================
// 1. МОДАЛЬНОЕ ОКНО ДЕТАЛЕЙ ОТВЕТОВ
// ============================================================
const SurveyResultDetailModal = ({
  visible,
  result,
  onClose,
  lang,
  onExport,
}) => {
  const t = {
    ru: {
      surveyResults: "Детали ответов",
      employee: "Сотрудник",
      surveyName: "Опрос",
      answeredQuestions: "Отвечено вопросов",
      totalQuestions: "Всего вопросов",
      timeSpent: "Затраченное время",
      status: "Статус",
      close: "Закрыть",
      answers: "Ответы",
      rating: "Рейтинг",
      question: "Вопрос",
      answer: "Ответ",
      correct: "Правильно",
      wrong: "Неправильно",
      noStandard: "Эталон не задан",
      yourAnswer: "Ваш ответ",
      standardAnswer: "Эталон",
      completed: "Завершено",
      exportRow: "Скачать Excel",
    },
    tj: {
      surveyResults: "Тафсилоти ҷавобҳо",
      employee: "Корманд",
      surveyName: "Пурсиш",
      answeredQuestions: "Саволҳои ҷавобдодашуда",
      totalQuestions: "Ҳамагӣ саволҳо",
      timeSpent: "Вақти сарфшуда",
      status: "Ҳолат",
      close: "Пӯшидан",
      answers: "Ҷавобҳо",
      rating: "Баҳо",
      question: "Савол",
      answer: "Ҷавоб",
      correct: "Дуруст",
      wrong: "Нодуруст",
      noStandard: "Ҷавоби дуруст муайян нашудааст",
      yourAnswer: "Ҷавоби шумо",
      standardAnswer: "Ҷавоби дуруст",
      completed: "Анҷомёфта",
      exportRow: "Зеркашии Excel",
    },
  };

  if (!result) return null;

  const isCompleted = result.isCompleted !== false;
  const answeredCount = result.answers?.length || 0;
  const totalQuestions = result.totalQuestions || 0;
  const completionPercent =
    totalQuestions > 0 ? Math.round((answeredCount / totalQuestions) * 100) : 0;

  const findQuestion = (qid) =>
    result.questions?.find((q) => isSameId(q.id, qid));

  const getQuestionText = (questionId) => {
    const q = findQuestion(questionId);
    if (!q) return "—";
    return lang === "ru" ? q.contentRu || q.content : q.contentTj || q.content;
  };

  const getAnswerText = (answer) => {
    const q = findQuestion(answer.questionId);
    if (!q) return String(answer.answer);

    const nType = getNumericType(q.type);
    if (nType === 1) {
      const option = q.options?.find(
        (o) => isSameId(o.id, answer.answer) || o.text === answer.answer,
      );
      if (lang === "ru") {
        return option?.textRu || option?.text || String(answer.answer);
      }
      return option?.textTj || option?.text || String(answer.answer);
    }
    if (nType === 3) return `⭐ ${answer.answer}/10`;
    return String(answer.answer);
  };

  return (
    <Modal
      title={
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {isCompleted ? (
            <TrophyOutlined style={{ color: RED, fontSize: 28 }} />
          ) : (
            <WarningOutlined style={{ color: "#faad14", fontSize: 28 }} />
          )}
          <span style={{ fontSize: 20, fontWeight: 600 }}>
            {t[lang].surveyResults}
          </span>
        </div>
      }
      open={visible}
      onCancel={onClose}
      footer={[
        <Button
          key="excel"
          icon={<FileExcelOutlined />}
          onClick={() => onExport && onExport(result)}
          style={{
            color: "#fff",
            background: EXCEL_GREEN,
            borderColor: EXCEL_GREEN,
            borderRadius: 12,
            height: 44,
            fontWeight: 600,
          }}
        >
          {t[lang].exportRow}
        </Button>,
        <Button
          key="close"
          type="primary"
          onClick={onClose}
          style={{
            background: RED_GRADIENT,
            border: "none",
            borderRadius: 12,
            padding: "0 32px",
            height: 44,
            fontWeight: 600,
          }}
        >
          {t[lang].close}
        </Button>,
      ]}
      width={680}
      centered
      styles={{
        header: { borderBottom: "1px solid #f0f0f0", paddingBottom: 16 },
        body: {
          paddingTop: 24,
          paddingBottom: 16,
          maxHeight: "70vh",
          overflowY: "auto",
        },
      }}
    >
      <div style={{ textAlign: "center", marginBottom: 20 }}>
        <Progress
          type="circle"
          percent={completionPercent}
          format={(percent) => (
            <div>
              <div
                style={{
                  fontSize: 30,
                  fontWeight: "bold",
                  lineHeight: 1,
                  color: RED,
                }}
              >
                {percent}%
              </div>
              <div style={{ fontSize: 13, color: "#8c8c8c", marginTop: 4 }}>
                {t[lang].completed}
              </div>
            </div>
          )}
          strokeColor={isCompleted ? RED : "#faad14"}
          trailColor="#f0f0f0"
          width={150}
        />
      </div>

      <div
        style={{
          background: "#fff5f5",
          borderRadius: 12,
          padding: "16px 20px",
          marginBottom: 16,
          border: "1px solid #ffd6d6",
        }}
      >
        <Row gutter={[16, 8]}>
          <Col span={24}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <Text type="secondary">{t[lang].employee}:</Text>
              <Text strong>
                {formatName(result.employeeName) || `ID: ${result.employeeId}`}
              </Text>
            </div>
          </Col>
          <Col span={24}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <Text type="secondary">{t[lang].surveyName}:</Text>
              <Text strong>{surveyTitleOf(result)}</Text>
            </div>
          </Col>
        </Row>
      </div>

      <Row gutter={[12, 12]}>
        <Col span={12}>
          <div
            style={{
              background: "#fff1f0",
              borderRadius: 10,
              padding: "14px 16px",
              textAlign: "center",
              border: "1px solid #ffccc7",
              height: "100%",
            }}
          >
            <div style={{ fontSize: 12, color: "#8c8c8c" }}>
              {t[lang].answeredQuestions}
            </div>
            <div style={{ fontSize: 24, fontWeight: "bold", color: RED }}>
              {answeredCount}
            </div>
          </div>
        </Col>
        <Col span={12}>
          <div
            style={{
              background: "#f6ffed",
              borderRadius: 10,
              padding: "14px 16px",
              textAlign: "center",
              border: "1px solid #b7eb8f",
              height: "100%",
            }}
          >
            <div style={{ fontSize: 12, color: "#8c8c8c" }}>
              {t[lang].totalQuestions}
            </div>
            <div style={{ fontSize: 24, fontWeight: "bold", color: "#52c41a" }}>
              {totalQuestions}
            </div>
          </div>
        </Col>
      </Row>

      {result.timeSpent ? (
        <div
          style={{
            marginTop: 16,
            textAlign: "center",
            padding: "10px 16px",
            background: "#fff7e6",
            borderRadius: 10,
            border: "1px solid #ffd591",
          }}
        >
          <Text type="secondary">
            <ClockCircleOutlined style={{ marginRight: 8 }} />
            {t[lang].timeSpent}: {formatDuration(result.timeSpent)}
          </Text>
        </div>
      ) : null}

      {result.answers && result.answers.length > 0 && (
        <div style={{ marginTop: 20 }}>
          <Divider orientation="left">
            <Text strong>{t[lang].answers}</Text>
          </Divider>
          <div style={{ maxHeight: 320, overflowY: "auto" }}>
            {result.answers.map((answer, idx) => {
              const q = findQuestion(answer.questionId);
              const qType = q ? getNumericType(q.type) : 1;
              const isCorrect =
                qType === 2 ? checkManualAnswer(q, answer.answer) : null;
              const correctRef = qType === 2 ? getManualCorrectAnswer(q) : null;

              return (
                <div
                  key={idx}
                  style={{
                    padding: "12px 14px",
                    marginBottom: 8,
                    background:
                      qType === 2
                        ? isCorrect === true
                          ? "#f6ffed"
                          : isCorrect === false
                            ? "#fff1f0"
                            : "#fafafa"
                        : "#fafafa",
                    borderRadius: 8,
                    border:
                      qType === 2
                        ? isCorrect === true
                          ? "1px solid #b7eb8f"
                          : isCorrect === false
                            ? "1px solid #ffccc7"
                            : "1px solid #f0f0f0"
                        : "1px solid #f0f0f0",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 8,
                    }}
                  >
                    <Tag
                      color="red"
                      style={{
                        borderRadius: 50,
                        minWidth: 24,
                        textAlign: "center",
                      }}
                    >
                      {idx + 1}
                    </Tag>
                    <div style={{ flex: 1 }}>
                      <Text style={{ fontSize: 13, fontWeight: 500 }}>
                        {getQuestionText(answer.questionId)}
                      </Text>

                      <div style={{ marginTop: 6 }}>
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          {qType === 2
                            ? `${t[lang].yourAnswer}: `
                            : `${t[lang].answer}: `}
                        </Text>
                        <Text
                          style={{
                            fontSize: 13,
                            fontWeight: qType === 2 ? 500 : 400,
                          }}
                        >
                          {getAnswerText(answer)}
                        </Text>

                        {qType === 3 && (
                          <Tag color="orange" style={{ marginLeft: 8 }}>
                            <StarOutlined /> {t[lang].rating}
                          </Tag>
                        )}
                        {qType === 2 && (
                          <>
                            {isCorrect === true && (
                              <Tag
                                color="success"
                                icon={<CheckCircleOutlined />}
                                style={{ marginLeft: 8 }}
                              >
                                {t[lang].correct}
                              </Tag>
                            )}
                            {isCorrect === false && (
                              <Tag
                                color="error"
                                icon={<CloseCircleOutlined />}
                                style={{ marginLeft: 8 }}
                              >
                                {t[lang].wrong}
                              </Tag>
                            )}
                            {isCorrect === null && (
                              <Tag
                                color="default"
                                icon={<QuestionCircleOutlined />}
                                style={{ marginLeft: 8 }}
                              >
                                {t[lang].noStandard}
                              </Tag>
                            )}
                          </>
                        )}
                      </div>

                      {qType === 2 && correctRef && (
                        <div style={{ marginTop: 6 }}>
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            {t[lang].standardAnswer}:{" "}
                          </Text>
                          <Text
                            style={{
                              fontSize: 12,
                              color: "#52c41a",
                              fontWeight: 500,
                            }}
                          >
                            {correctRef}
                          </Text>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {!isCompleted && (
        <div style={{ marginTop: 16 }}>
          <Alert
            message="Опрос не завершён"
            description="Пожалуйста, ответьте на все вопросы в следующий раз."
            type="warning"
            showIcon
            style={{ borderRadius: 10 }}
          />
        </div>
      )}
    </Modal>
  );
};

// ============================================================
// 2. ОСНОВНАЯ СТРАНИЦА РЕЗУЛЬТАТОВ
// ============================================================
export const SurveyResultsPage = () => {
  const navigate = useNavigate();

  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedResult, setSelectedResult] = useState(null);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [selectedSurvey, setSelectedSurvey] = useState(ALL); // выбранный опрос
  const [page, setPage] = useState(1);

  const fetchSessions = useTestSessionStore((s) => s.fetchSessions);
  const fetchTests = useTestStore((s) => s.fetchTests);
  const fetchEmployee = useEmployeeStore((s) => s.fetchEmployee);

  // язык берётся из общего меню (HRSystemLayout)
  const [lang, setLang] = useState(
    () => localStorage.getItem("language") || "ru",
  );
  useEffect(() => {
    const syncLang = () => {
      setLang(localStorage.getItem("language") || "ru");
    };
    window.addEventListener("app-language-change", syncLang);
    window.addEventListener("storage", syncLang);
    window.addEventListener("focus", syncLang);
    return () => {
      window.removeEventListener("app-language-change", syncLang);
      window.removeEventListener("storage", syncLang);
      window.removeEventListener("focus", syncLang);
    };
  }, []);

  const t = {
    ru: {
      title: "Результаты опросов",
      employee: "Сотрудник",
      surveyName: "Опрос",
      answeredQuestions: "Отвечено",
      totalQuestions: "Всего вопросов",
      timeSpent: "Время",
      status: "Статус",
      completed: "Завершен",
      notCompleted: "Не завершен",
      close: "Закрыть",
      noResults: "Нет результатов опросов",
      noResultsSurvey: "По этому опросу пока нет результатов",
      exportExcel: "Экспорт в Excel",
      exportRow: "Excel",
      exportRowTip: "Скачать Excel только по этой строке",
      details: "Детали",
      participants: "Участников",
      avgCompletion: "Средний процент",
      totalSurveys: "Всего опросов",
      exportSuccess: "Данные экспортированы",
      attempt: "Попытка",
      retake: "Пройти снова",
      retakeConfirm: "Вы уверены, что хотите пройти опрос снова?",
      retakeSuccess: "Опрос запущен повторно",
      maxAttemptsReached: "Максимум попыток достигнут",
      totalSessions: "Всего сессий",
      inProgress: "В процессе",
      actions: "Действия",
      date: "Дата",
      allSurveys: "Все опросы",
      sessionsWord: "сессий",
      doneWord: "завершено",
      surveysCount: "опросов",
      surveysLabel: "Опросы",
      bySurveySheet: "По опросам",
    },
    tj: {
      title: "Натиҷаҳои пурсишҳо",
      employee: "Корманд",
      surveyName: "Пурсиш",
      answeredQuestions: "Ҷавоб дода шуд",
      totalQuestions: "Ҳамагӣ саволҳо",
      timeSpent: "Вақт",
      status: "Ҳолат",
      completed: "Анҷомёфта",
      notCompleted: "Анҷом наёфта",
      close: "Пӯшидан",
      noResults: "Натиҷаҳои пурсишҳо нестанд",
      noResultsSurvey: "Барои ин пурсиш ҳоло натиҷа нест",
      exportExcel: "Содирот ба Excel",
      exportRow: "Excel",
      exportRowTip: "Зеркашии Excel танҳо барои ин сатр",
      details: "Тафсилот",
      participants: "Иштирокчиён",
      avgCompletion: "Фоизи миёна",
      totalSurveys: "Ҳамагӣ пурсишҳо",
      exportSuccess: "Маълумот содир карда шуд",
      attempt: "Кӯшиш",
      retake: "Аз нав супоридан",
      retakeConfirm: "Шумо боварӣ доред, ки пурсишро аз нав супоридан мехоҳед?",
      retakeSuccess: "Пурсиш аз нав оғоз шуд",
      maxAttemptsReached: "Ҳадди аксари кӯшишҳо расидааст",
      totalSessions: "Ҳамагӣ сессияҳо",
      inProgress: "Дар ҷараён",
      actions: "Амалҳо",
      date: "Сана",
      allSurveys: "Ҳамаи пурсишҳо",
      sessionsWord: "сессия",
      doneWord: "анҷом ёфт",
      surveysCount: "пурсиш",
      surveysLabel: "Пурсишҳо",
      bySurveySheet: "Аз рӯи пурсишҳо",
    },
  };

  // результаты опросов — сессии TestSession по тестам с testType "Quiz"
  const loadResults = useCallback(async () => {
    setLoading(true);
    try {
      const [sessions, tests] = await Promise.all([
        fetchSessions(1, 1000),
        fetchTests(1, 1000, lang),
        // без сотрудников покажем ID вместо имени
        fetchEmployee(1, 1000).catch(() => null),
      ]);
      const employees = useEmployeeStore.getState().employees || [];
      const surveys = new Map(
        (useTestStore.getState().tests || tests || [])
          .filter(isSurvey)
          .map((sv) => [Number(sv.id), sv]),
      );

      // бэк отдаёт testType в сессии; если его нет — смотрим тип теста
      const surveySessions = (sessions || []).filter((s) =>
        s.testType != null ? isSurvey(s) : surveys.has(Number(s.testId)),
      );
      const attemptsOf = (s) =>
        surveySessions.filter(
          (x) =>
            isSameId(x.employeeId, s.employeeId) &&
            isSameId(x.testId, s.testId) &&
            x.id <= s.id,
        ).length;

      const mapped = surveySessions.map((s) => {
        const sv = surveys.get(Number(s.testId));
        const emp = employees.find((e) => isSameId(e.id, s.employeeId));
        const questions = sv?.questions || [];
        const finished = String(s.status).toLowerCase() === "finished";
        return {
          sessionId: s.id,
          surveyId: s.testId,
          employeeId: s.employeeId,
          employeeName: emp
            ? `${emp.firstName} ${emp.lastName}`
            : `ID: ${s.employeeId}`,
          // без названия таблица покажет "Опрос {id}"
          surveyName:
            (lang === "ru"
              ? sv?.titleRu || sv?.title
              : sv?.titleTj || sv?.title) || null,
          questions,
          totalQuestions: questions.length,
          answers: (s.answers || []).map((a) => ({
            questionId: a.questionId,
            answer: a.optionId ?? a.textAnswer,
          })),
          completedAt: s.finishedAt || s.startedAt,
          timeSpent: Math.round((s.durationMinutes || 0) * 60),
          isCompleted: finished,
          attemptCount: attemptsOf(s),
        };
      });
      setResults(mapped);
    } catch (error) {
      console.error("Error loading results:", error);
      message.error("Ошибка загрузки результатов");
    } finally {
      setLoading(false);
    }
  }, [lang, fetchSessions, fetchTests, fetchEmployee]);

  useEffect(() => {
    loadResults();
  }, [loadResults]);

  // ============================================================
  // РАЗДЕЛЕНИЕ ПО ОПРОСАМ
  // ============================================================
  const surveyGroups = useMemo(() => {
    const map = new Map();
    results.forEach((r) => {
      const key = String(r.surveyId);
      if (!map.has(key)) {
        map.set(key, {
          id: key,
          name: surveyTitleOf(r),
          total: 0,
          completed: 0,
          sumPercent: 0,
        });
      }
      const g = map.get(key);
      g.total += 1;
      if (r.isCompleted !== false) g.completed += 1;
      g.sumPercent += percentOf(r);
    });
    return [...map.values()]
      .map((g) => ({
        ...g,
        avg: g.total ? Math.round(g.sumPercent / g.total) : 0,
      }))
      .sort((a, b) => b.total - a.total);
  }, [results]);

  // если выбранный опрос пропал после перезагрузки — показываем все
  const activeSurvey = surveyGroups.some((g) => g.id === selectedSurvey)
    ? selectedSurvey
    : ALL;
  const activeGroup = surveyGroups.find((g) => g.id === activeSurvey) || null;

  // результаты выбранного опроса (или все)
  const visibleResults = useMemo(
    () =>
      activeSurvey === ALL
        ? results
        : results.filter((r) => String(r.surveyId) === activeSurvey),
    [results, activeSurvey],
  );

  // при смене опроса возвращаемся на первую страницу
  useEffect(() => {
    setPage(1);
  }, [activeSurvey]);

  // ============================================================
  // ЭКСПОРТ В EXCEL — результаты выбранного опроса (или все)
  // ============================================================
  const exportToExcel = () => {
    try {
      const wb = XLSX.utils.book_new();
      const rows = visibleResults;

      // Лист 1 — Сводка
      const wsSummary = XLSX.utils.json_to_sheet(
        rows.map((r, i) => buildSummaryRow(r, i)),
      );
      wsSummary["!cols"] = SUMMARY_COLS;
      XLSX.utils.book_append_sheet(wb, wsSummary, "Сводка");

      // Лист 2 — Статистика
      const totalParticipants = rows.length;
      const avg =
        totalParticipants > 0
          ? Math.round(
              rows.reduce((sum, r) => sum + percentOf(r), 0) /
                totalParticipants,
            )
          : 0;

      let totalManual = 0;
      let totalManualCorrect = 0;
      rows.forEach((r) => {
        const { total, correct } = manualStats(r);
        totalManual += total;
        totalManualCorrect += correct;
      });

      const statsRows = [
        {
          Показатель: "Опрос",
          Значение: activeGroup ? activeGroup.name : "Все опросы",
        },
        { Показатель: "Всего результатов", Значение: rows.length },
        { Показатель: "Участников", Значение: totalParticipants },
        { Показатель: "Средний % завершения", Значение: `${avg}%` },
        {
          Показатель: "Правильных (ручных)",
          Значение: `${totalManualCorrect} / ${totalManual}`,
        },
        { Показатель: "Дата экспорта", Значение: new Date().toLocaleString() },
      ];
      const wsStats = XLSX.utils.json_to_sheet(statsRows);
      wsStats["!cols"] = [{ wch: 28 }, { wch: 40 }];
      XLSX.utils.book_append_sheet(wb, wsStats, "Статистика");

      // Лист "По опросам" — только когда выгружаем все опросы сразу
      if (activeSurvey === ALL && surveyGroups.length > 1) {
        const wsBySurvey = XLSX.utils.json_to_sheet(
          surveyGroups.map((g) => ({
            Опрос: g.name,
            Сессий: g.total,
            Завершено: g.completed,
            "В процессе": g.total - g.completed,
            "Средний %": `${g.avg}%`,
          })),
        );
        wsBySurvey["!cols"] = [
          { wch: 40 },
          { wch: 10 },
          { wch: 12 },
          { wch: 12 },
          { wch: 12 },
        ];
        XLSX.utils.book_append_sheet(
          wb,
          wsBySurvey,
          safeSheetName(t[lang].bySurveySheet),
        );
      }

      // Лист — Детали ответов
      const detailRows = rows.flatMap((r) => buildDetailRows(r, lang));
      const wsDetail = XLSX.utils.json_to_sheet(detailRows);
      wsDetail["!cols"] = DETAIL_COLS;
      XLSX.utils.book_append_sheet(wb, wsDetail, "Детали ответов");

      const namePart = activeGroup ? `_${safeFileName(activeGroup.name)}` : "";
      XLSX.writeFile(
        wb,
        `survey_results${namePart}_${new Date().toISOString().split("T")[0]}.xlsx`,
      );
      message.success(t[lang].exportSuccess);
    } catch (error) {
      console.error("Export error:", error);
      message.error("Ошибка при экспорте");
    }
  };

  // ============================================================
  // ЭКСПОРТ В EXCEL — ОДНА СТРОКА (отдельный результат)
  // ============================================================
  const exportRowToExcel = (record) => {
    try {
      const wb = XLSX.utils.book_new();

      // Лист 1 — Сводка по этому результату
      const wsSummary = XLSX.utils.json_to_sheet([buildSummaryRow(record, 0)]);
      wsSummary["!cols"] = SUMMARY_COLS;
      XLSX.utils.book_append_sheet(wb, wsSummary, "Сводка");

      // Лист 2 — Все ответы этого сотрудника
      const detailRows = buildDetailRows(record, lang);
      const wsDetail = XLSX.utils.json_to_sheet(
        detailRows.length > 0
          ? detailRows
          : [{ Сообщение: "Нет ответов в этой сессии" }],
      );
      wsDetail["!cols"] = DETAIL_COLS;
      XLSX.utils.book_append_sheet(wb, wsDetail, "Детали ответов");

      const fileName = [
        "survey",
        safeFileName(formatName(record.employeeName) || record.employeeId),
        safeFileName(record.surveyName || `survey${record.surveyId}`),
        `attempt${record.attemptCount || 1}`,
        new Date().toISOString().split("T")[0],
      ].join("_");

      XLSX.writeFile(wb, `${fileName}.xlsx`);
      message.success(t[lang].exportSuccess);
    } catch (error) {
      console.error("Row export error:", error);
      message.error("Ошибка при экспорте");
    }
  };

  const viewDetails = (record) => {
    setSelectedResult(record);
    setDetailModalVisible(true);
  };

  const handleRetakeSurvey = (record) => {
    const attemptCount = record.attemptCount || 1;
    if (attemptCount >= 2) {
      message.warning(t[lang].maxAttemptsReached);
      return;
    }
    Modal.confirm({
      title: t[lang].retake,
      content: t[lang].retakeConfirm,
      okText: "Да",
      cancelText: "Нет",
      okButtonProps: { style: { background: RED, borderColor: RED } },
      onOk: () => {
        localStorage.setItem(
          "active_survey_state",
          JSON.stringify({
            surveyId: record.surveyId,
            employeeId: record.employeeId,
          }),
        );
        message.success(t[lang].retakeSuccess);
        navigate("/surveys");
      },
    });
  };

  // Статистика — по выбранному опросу
  const totalSessions = visibleResults.length;
  const totalCompleted = visibleResults.filter(
    (r) => r.isCompleted !== false,
  ).length;
  const totalInProgress = visibleResults.filter(
    (r) => r.isCompleted === false,
  ).length;
  const avgCompletion =
    totalSessions > 0
      ? Math.round(
          visibleResults.reduce((sum, r) => sum + percentOf(r), 0) /
            totalSessions,
        )
      : 0;

  // Колонки (колонка «Опрос» скрыта, когда выбран один опрос — она везде одинаковая)
  const columns = [
    {
      title: "ID",
      key: "id",
      width: 60,
      render: (_, __, index) => (
        <Tag color="red" style={{ borderRadius: 20 }}>
          {(page - 1) * PAGE_SIZE + index + 1}
        </Tag>
      ),
    },
    {
      title: t[lang].employee,
      key: "employee",
      width: 260,
      render: (_, record) => (
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Avatar
            size={32}
            icon={<UserOutlined />}
            style={{ background: RED_GRADIENT, flexShrink: 0 }}
          />
          <Text strong style={{ wordBreak: "normal", lineHeight: 1.3 }}>
            {formatName(record.employeeName) || `ID: ${record.employeeId}`}
          </Text>
        </div>
      ),
    },
    ...(activeSurvey === ALL
      ? [
          {
            title: t[lang].surveyName,
            key: "survey",
            width: 320,
            render: (_, record) => (
              <Tag
                color="red"
                style={{ borderRadius: 20, cursor: "pointer" }}
                onClick={() => setSelectedSurvey(String(record.surveyId))}
              >
                {surveyTitleOf(record)}
              </Tag>
            ),
          },
        ]
      : []),
    {
      title: t[lang].answeredQuestions,
      key: "progress",
      render: (_, record) => {
        const answered = record.answers?.length || 0;
        const total = record.totalQuestions || 0;
        const percent = total > 0 ? Math.round((answered / total) * 100) : 0;
        return (
          <div style={{ minWidth: 120 }}>
            <Progress
              percent={percent}
              size="small"
              strokeColor={percent === 100 ? "#52c41a" : RED}
              format={() => `${answered}/${total}`}
            />
          </div>
        );
      },
    },
    {
      title: t[lang].status,
      key: "status",
      render: (_, record) =>
        record.isCompleted !== false ? (
          <Tag color="success" icon={<CheckCircleOutlined />}>
            {t[lang].completed}
          </Tag>
        ) : (
          <Tag color="warning" icon={<WarningOutlined />}>
            {t[lang].notCompleted}
          </Tag>
        ),
    },
    {
      title: t[lang].timeSpent,
      dataIndex: "timeSpent",
      render: (time) => formatDuration(time),
    },
    {
      title: t[lang].date,
      dataIndex: "completedAt",
      render: (date) => (date ? new Date(date).toLocaleString() : "—"),
    },
    {
      title: t[lang].attempt,
      dataIndex: "attemptCount",
      render: (count) => (
        <Tag color="orange" style={{ borderRadius: 20 }}>
          {count || 1}
        </Tag>
      ),
    },
    {
      title: t[lang].actions,
      key: "actions",
      width: 340,
      render: (_, record) => {
        const attemptCount = record.attemptCount || 1;
        const canRetake = attemptCount < 2;
        return (
          <Space size="small">
            <Button
              size="small"
              icon={<EyeOutlined />}
              onClick={() => viewDetails(record)}
              style={{
                color: RED,
                borderColor: RED,
                borderRadius: 8,
              }}
            >
              {t[lang].details}
            </Button>

            {/* ОТДЕЛЬНЫЙ ЭКСПОРТ ЭТОЙ СТРОКИ */}
            <Tooltip title={t[lang].exportRowTip}>
              <Button
                size="small"
                icon={<FileExcelOutlined />}
                onClick={() => exportRowToExcel(record)}
                style={{
                  color: "#fff",
                  background: EXCEL_GREEN,
                  borderColor: EXCEL_GREEN,
                  borderRadius: 8,
                }}
              >
                {t[lang].exportRow}
              </Button>
            </Tooltip>

            <Button
              size="small"
              icon={<RedoOutlined />}
              onClick={() => handleRetakeSurvey(record)}
              style={{
                color: canRetake ? "#fff" : "#d9d9d9",
                background: canRetake ? RED : "transparent",
                borderColor: canRetake ? RED : "#d9d9d9",
                borderRadius: 8,
              }}
              disabled={!canRetake}
            >
              {t[lang].retake}
            </Button>
          </Space>
        );
      },
    },
  ];

  return (
    <div
      style={{
        padding: 24,
        background: "#f0f2f5",
        minHeight: "100vh",
      }}
    >
      <style>{`
        .red-pagination .ant-pagination-item-active {
          background: ${RED} !important;
          border-color: ${RED} !important;
        }
        .red-pagination .ant-pagination-item-active a {
          color: #fff !important;
        }
        .red-pagination .ant-pagination-item:hover {
          border-color: ${RED} !important;
        }
        .red-pagination .ant-pagination-item:hover a {
          color: ${RED} !important;
        }

        /* ---------- Выбор опроса ---------- */
        .sv-row { display: flex; gap: 12px; overflow-x: auto; padding: 4px 2px 14px; scrollbar-width: thin; scrollbar-color: ${RED} #ffe3de; }
        .sv-row::-webkit-scrollbar { height: 8px; }
        .sv-row::-webkit-scrollbar-track { background: #ffe9e5; border-radius: 8px; }
        .sv-row::-webkit-scrollbar-thumb { background: ${RED}; border-radius: 8px; }
        .sv-card {
          flex: 0 0 auto; width: 250px; text-align: left; cursor: pointer; padding: 14px 16px 12px;
          border-radius: 16px; border: 1px solid #f0f0f0; background: #fff;
          box-shadow: 0 4px 12px rgba(0,0,0,.05);
          transition: transform .15s, box-shadow .15s, border-color .15s, background .15s;
          font-family: inherit;
        }
        .sv-card:hover { transform: translateY(-2px); border-color: #ffb3a8; box-shadow: 0 8px 18px -8px rgba(255,75,43,.35); }
        .sv-card:focus-visible { outline: 3px solid rgba(255,75,43,.35); outline-offset: 2px; }
        .sv-card.active { background: ${RED_GRADIENT}; border-color: transparent; color: #fff; box-shadow: 0 12px 24px -10px rgba(255,75,43,.75); }
        .sv-name { font-size: 14px; font-weight: 700; line-height: 1.3; min-height: 36px; color: #1a1a1a; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
        .sv-card.active .sv-name { color: #fff; }
        .sv-meta { margin-top: 10px; display: flex; align-items: baseline; gap: 6px; font-size: 12px; color: #8c8c8c; white-space: nowrap; }
        .sv-card.active .sv-meta { color: rgba(255,255,255,.88); }
        .sv-count { font-size: 24px; font-weight: 800; line-height: 1; color: ${RED}; }
        .sv-card.active .sv-count { color: #fff; }
        .sv-sep { opacity: .6; }
        .sv-caption { margin-top: 4px; font-size: 12px; color: #8c8c8c; }
        .sv-card.active .sv-caption { color: rgba(255,255,255,.85); }
        .sv-bar { height: 4px; border-radius: 4px; margin-top: 10px; background: #f3f3f3; overflow: hidden; }
        .sv-bar i { display: block; height: 100%; border-radius: 4px; background: ${RED}; transition: width .4s; }
        .sv-card.active .sv-bar { background: rgba(255,255,255,.3); }
        .sv-card.active .sv-bar i { background: #fff; }
      `}</style>

      <div
        style={{
          maxWidth: 1400,
          margin: "0 auto",
        }}
      >
        {/* Верхняя панель */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            background: "#fff",
            borderRadius: 16,
            padding: "20px 24px",
            marginBottom: 24,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 16,
          }}
        >
          <div>
            <Title level={2} style={{ margin: 0, color: "#1a1a1a" }}>
              <BarChartOutlined style={{ color: RED, marginRight: 12 }} />
              {t[lang].title}
            </Title>
            <Text type="secondary">
              {activeGroup ? `${activeGroup.name} · ` : ""}
              {t[lang].totalSessions}: {visibleResults.length}
            </Text>
          </div>

          <Space wrap>
            <Button
              icon={<FileExcelOutlined />}
              onClick={exportToExcel}
              style={{
                color: "#fff",
                background: EXCEL_GREEN,
                borderColor: EXCEL_GREEN,
                fontWeight: 500,
                borderRadius: 20,
              }}
              disabled={visibleResults.length === 0}
            >
              {t[lang].exportExcel}
            </Button>
          </Space>
        </motion.div>

        {/* Разделение по опросам */}
        {surveyGroups.length > 0 && (
          <SurveyPicker
            groups={surveyGroups}
            totalAll={results.length}
            selected={activeSurvey}
            onSelect={setSelectedSurvey}
            labels={{
              all: t[lang].allSurveys,
              sessions: t[lang].sessionsWord,
              done: t[lang].doneWord,
              surveysCount: t[lang].surveysCount,
              surveys: t[lang].surveysLabel,
            }}
          />
        )}

        {/* Статистика — 4 карточки (по выбранному опросу) */}
        <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
          {/* <Col xs={24} sm={12} md={6}>
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
            >
              <Card
                style={{
                  borderRadius: 16,
                  border: "none",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.06)",
                }}
              >
                <Statistic
                  title={t[lang].totalSessions}
                  value={totalSessions}
                  prefix={<FileTextOutlined style={{ color: RED }} />}
                  valueStyle={{ color: RED, fontWeight: 700 }}
                />
              </Card>
            </motion.div>
          </Col> */}
          {/* <Col xs={24} sm={12} md={6}>
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3, delay: 0.05 }}
            >
              <Card
                style={{
                  borderRadius: 16,
                  border: "none",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.06)",
                }}
              >
                <Statistic
                  title={t[lang].completed}
                  value={totalCompleted}
                  prefix={<CheckCircleOutlined style={{ color: "#52c41a" }} />}
                  valueStyle={{ color: "#52c41a", fontWeight: 700 }}
                />
              </Card>
            </motion.div>
          </Col> */}
          {/* <Col xs={24} sm={12} md={6}>
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3, delay: 0.1 }}
            >
              <Card
                style={{
                  borderRadius: 16,
                  border: "none",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.06)",
                }}
              >
                <Statistic
                  title={t[lang].inProgress}
                  value={totalInProgress}
                  prefix={<ClockCircleOutlined style={{ color: "#1890ff" }} />}
                  valueStyle={{ color: "#1890ff", fontWeight: 700 }}
                />
              </Card>
            </motion.div>
          </Col> */}
          <Col span={24}>
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3, delay: 0.15 }}
            >
              <Card
                styles={{ body: { textAlign: "center" } }}
                style={{
                  borderRadius: 16,
                  border: "none",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.06)",
                }}
              >
                <Statistic
                  title={t[lang].avgCompletion}
                  value={avgCompletion}
                  suffix="%"
                  prefix={<TrophyOutlined style={{ color: "#faad14" }} />}
                  valueStyle={{ color: "#faad14", fontWeight: 700 }}
                />
              </Card>
            </motion.div>
          </Col>
        </Row>

        {/* Таблица результатов */}
        <Card
          style={{
            borderRadius: 16,
            border: "none",
            boxShadow: "0 4px 12px rgba(0,0,0,0.06)",
          }}
        >
          {!loading && visibleResults.length === 0 ? (
            <Empty
              description={
                results.length === 0
                  ? t[lang].noResults
                  : t[lang].noResultsSurvey
              }
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              style={{ padding: 40 }}
            />
          ) : (
            <Table
              dataSource={visibleResults}
              columns={columns}
              rowKey={(record, index) =>
                record.sessionId ??
                `${record.surveyId}-${record.employeeId}-${index}`
              }
              pagination={{
                current: page,
                pageSize: PAGE_SIZE,
                onChange: (p) => setPage(p),
                className: "red-pagination",
                showSizeChanger: false,
              }}
              scroll={{ x: "max-content" }}
              loading={loading}
            />
          )}
        </Card>

        {/* Модалка деталей */}
        <SurveyResultDetailModal
          visible={detailModalVisible}
          result={selectedResult}
          onClose={() => {
            setDetailModalVisible(false);
            setSelectedResult(null);
          }}
          lang={lang}
          onExport={exportRowToExcel}
        />
      </div>
    </div>
  );
};

export default SurveyResultsPage;
