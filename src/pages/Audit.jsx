import { useEffect, useState } from "react";
import useAudit from "../store/useAudit";

const fmtDate = (iso) => (iso ? new Date(iso).toLocaleString("ru-RU") : "—");
const toIso = (local) => (local ? new Date(local).toISOString() : "");

/* ---------- Словари перевода ---------- */

// Действия: ключ в нижнем регистре -> русское название
const ACTION_RU = {
  create: "Создание",
  created: "Создание",
  add: "Добавление",
  added: "Добавление",
  update: "Изменение",
  updated: "Изменение",
  edit: "Изменение",
  edited: "Изменение",
  delete: "Удаление",
  deleted: "Удаление",
  remove: "Удаление",
  removed: "Удаление",
  login: "Вход",
  logout: "Выход",
  restore: "Восстановление",
  restored: "Восстановление",
};

// Сущности
const ENTITY_RU = {
  employee: "Сотрудник",
  employees: "Сотрудники",
  position: "Должность",
  positions: "Должности",
  user: "Пользователь",
  users: "Пользователи",
  role: "Роль",
  roles: "Роли",
  department: "Отдел",
  departments: "Отделы",
  organization: "Организация",
  organizations: "Организации",
  company: "Компания",
  companies: "Компании",
  branch: "Филиал",
  branches: "Филиалы",
  document: "Документ",
  documents: "Документы",
  order: "Приказ",
  orders: "Приказы",
  vacation: "Отпуск",
  vacations: "Отпуска",
  salary: "Зарплата",
  salaries: "Зарплаты",
  schedule: "График",
  schedules: "Графики",
  report: "Отчёт",
  reports: "Отчёты",
  setting: "Настройка",
  settings: "Настройки",
  testsession: "Тестовая сессия",
  test: "Тест",
  tests: "Тесты",
  question: "Вопрос",
  questions: "Вопросы",
  answer: "Ответ",
  answers: "Ответы",
};

// Поля в таблице изменений
const FIELD_RU = {
  id: "ID",
  name: "Название",
  title: "Заголовок",
  firstname: "Имя",
  first_name: "Имя",
  lastname: "Фамилия",
  last_name: "Фамилия",
  middlename: "Отчество",
  middle_name: "Отчество",
  fullname: "ФИО",
  full_name: "ФИО",
  username: "Логин",
  user_name: "Логин",
  login: "Логин",
  password: "Пароль",
  email: "Эл. почта",
  phone: "Телефон",
  phonenumber: "Телефон",
  address: "Адрес",
  birthdate: "Дата рождения",
  birthday: "Дата рождения",
  gender: "Пол",
  role: "Роль",
  roleid: "ID роли",
  position: "Должность",
  positionid: "ID должности",
  department: "Отдел",
  departmentid: "ID отдела",
  employeeid: "ID сотрудника",
  userid: "ID пользователя",
  salary: "Зарплата",
  status: "Статус",
  isactive: "Активен",
  is_active: "Активен",
  isdeleted: "Удалён",
  is_deleted: "Удалён",
  description: "Описание",
  comment: "Комментарий",
  note: "Примечание",
  createdat: "Создано",
  created_at: "Создано",
  updatedat: "Изменено",
  updated_at: "Изменено",
  deletedat: "Удалено",
  deleted_at: "Удалено",
  startdate: "Дата начала",
  start_date: "Дата начала",
  enddate: "Дата окончания",
  end_date: "Дата окончания",
  hiredate: "Дата приёма",
  hire_date: "Дата приёма",
  date: "Дата",
  amount: "Сумма",
  price: "Цена",
  type: "Тип",
  code: "Код",
  // тестирование
  score: "Баллы",
  testid: "ID теста",
  sessionid: "ID сессии",
  startedat: "Время начала",
  finishedat: "Время окончания",
  correctanswerscount: "Верных ответов",
  answerscount: "Всего ответов",
  questionid: "ID вопроса",
  answerid: "ID ответа",
  iscorrect: "Верно",
};

// Варианты для выпадающих списков: value уходит на сервер (английский), label видит пользователь
const ACTION_OPTIONS = [
  { value: "Created", label: "Создание" },
  { value: "Updated", label: "Изменение" },
  { value: "Deleted", label: "Удаление" },
];

const ENTITY_OPTIONS = [
  { value: "Employee", label: "Сотрудник" },
  { value: "Position", label: "Должность" },
  { value: "User", label: "Пользователь" },
  { value: "Role", label: "Роль" },
  { value: "Department", label: "Отдел" },
  { value: "TestSession", label: "Тестовая сессия" },
  // добавьте свои сущности: { value: "ИмяНаБэкенде", label: "Название по-русски" }
];

const lookup = (dict, value) => {
  if (!value) return value;
  return dict[String(value).toLowerCase()] || value;
};

// Запасной вариант: CorrectAnswersCount -> "Correct Answers Count"
const humanize = (s) =>
  String(s).replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/_/g, " ");

const trAction = (a) => lookup(ACTION_RU, a);
const trEntity = (e) => lookup(ENTITY_RU, e);
const trField = (f) => {
  const t = lookup(FIELD_RU, f);
  return t === f ? humanize(f) : t;
};

/* ---------- Утилиты ---------- */

const parseJson = (s) => {
  if (!s) return null;
  try {
    const v = JSON.parse(s);
    return v && typeof v === "object" ? v : null;
  } catch {
    return null;
  }
};

const show = (v) => {
  if (v === null || v === undefined || v === "") return "—";
  if (v === true) return "Да";
  if (v === false) return "Нет";
  if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}T/.test(v)) {
    const d = new Date(v);
    if (!isNaN(d)) return d.toLocaleString("ru-RU");
  }
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
};

// Цвет бейджа определяется по исходному английскому названию
const actionClass = (a = "") => {
  const x = a.toLowerCase();
  if (x.startsWith("creat") || x.startsWith("add")) return "aud-ok";
  if (x.startsWith("delet") || x.startsWith("remov")) return "aud-bad";
  return "aud-warn";
};

const css = `
.aud {
  --red: #ef4444; --red-dark: #c1121f; --red-deep: #8b0000;
  --red-soft: #fef2f2; --red-line: #fecaca; --muted: #6b7280;
  padding: 24px; color: #222; font-family: inherit;
}
.aud h1 { margin: 0 0 4px; font-size: 24px; font-weight: 800; color: var(--red); }
.aud-sub { margin: 0 0 20px; color: var(--muted); font-size: 14px; }
.aud button:focus-visible, .aud input:focus-visible, .aud select:focus-visible { outline: 2px solid var(--red-dark); outline-offset: 2px; }

.aud-filters {
  display: flex; flex-wrap: wrap; gap: 12px; align-items: flex-end; margin-bottom: 16px;
  padding: 14px; background: var(--red-soft); border: 1px solid var(--red-line); border-radius: 14px;
}
.aud-filters label { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--red-deep); font-weight: 600; }
.aud-filters input, .aud-filters select { height: 36px; padding: 0 10px; border: 1px solid var(--red-line); border-radius: 8px; font-size: 14px; min-width: 150px; background: #fff; }
.aud-filters input:focus, .aud-filters select:focus { border-color: var(--red); }
.aud-spacer { flex: 1; }

.aud-btn {
  height: 36px; padding: 0 18px; border-radius: 10px; font-size: 14px; font-weight: 600; cursor: pointer;
  border: 1px solid var(--red); background: #fff; color: var(--red); transition: background .15s;
}
.aud-btn:hover:not(:disabled) { background: var(--red-soft); }
.aud-btn-primary { background: linear-gradient(135deg, var(--red), var(--red-dark)); border-color: var(--red-dark); color: #fff; box-shadow: 0 4px 12px rgba(239,68,68,.3); }
.aud-btn-primary:hover:not(:disabled) { background: linear-gradient(135deg, var(--red-dark), var(--red-deep)); }
.aud-btn:disabled { opacity: .45; cursor: not-allowed; box-shadow: none; }
.aud-btn-sm { height: 28px; padding: 0 12px; font-size: 12px; border-radius: 8px; }

.aud-wrap { overflow-x: auto; border: 1px solid var(--red-line); border-radius: 14px; background: #fff; }
.aud table { width: 100%; border-collapse: collapse; font-size: 13px; }
.aud th { text-align: left; padding: 11px 12px; white-space: nowrap; font-weight: 700; background: linear-gradient(135deg, var(--red), var(--red-dark)); color: #fff; }
.aud td { padding: 9px 12px; border-top: 1px solid #f3dcdc; vertical-align: top; }
.aud tbody tr.aud-row:nth-child(4n+1) { background: #fffafa; }
.aud tbody tr.aud-row:hover { background: var(--red-soft); }
.aud-mono { font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 12px; }
.aud-badge { display: inline-block; padding: 1px 10px; border-radius: 10px; font-size: 12px; font-weight: 700; }
.aud-ok { background: #dcfce7; color: #166534; }
.aud-warn { background: #fef3c7; color: #92400e; }
.aud-bad { background: #fee2e2; color: #991b1b; }

.aud-detail td { background: #fffafa; padding: 12px 16px; }
.aud-diff { width: 100%; border: 1px solid var(--red-line); border-radius: 10px; overflow: hidden; }
.aud-diff th { background: var(--red-soft); color: var(--red-deep); font-size: 12px; padding: 7px 10px; }
.aud-diff td { padding: 6px 10px; border-top: 1px solid #f3dcdc; background: #fff; word-break: break-word; }
.aud-diff tr.changed td { background: #fff7ed; }
.aud-old { color: #991b1b; }
.aud-new { color: #166534; font-weight: 600; }
.aud-raw { margin: 0; white-space: pre-wrap; word-break: break-word; font-size: 12px; }

.aud-pager {
  display: flex; align-items: center; justify-content: flex-end; gap: 12px; flex-wrap: wrap;
  margin-top: 16px; padding: 10px 14px; background: var(--red-soft);
  border: 1px solid var(--red-line); border-radius: 14px; font-size: 13px; color: var(--red-deep); font-weight: 600;
}
.aud-empty, .aud-error { padding: 28px; text-align: center; color: var(--muted); }
.aud-error { color: var(--red-dark); }
@media (max-width: 640px) { .aud { padding: 14px; } .aud-pager { justify-content: center; } }
`;

function Details({ row }) {
  const oldObj = parseJson(row.oldValues);
  const newObj = parseJson(row.newValues);

  if (!oldObj && !newObj) {
    return (
      <pre className="aud-raw">
        {row.oldValues || row.newValues || "Нет данных об изменениях"}
      </pre>
    );
  }

  const keys = Array.from(
    new Set([...Object.keys(oldObj || {}), ...Object.keys(newObj || {})])
  );

  return (
    <table className="aud-diff">
      <thead>
        <tr>
          <th style={{ width: "25%" }}>Поле</th>
          <th style={{ width: "37%" }}>Было</th>
          <th>Стало</th>
        </tr>
      </thead>
      <tbody>
        {keys.map((k) => {
          const o = oldObj?.[k];
          const n = newObj?.[k];
          const changed = oldObj && newObj && JSON.stringify(o) !== JSON.stringify(n);
          return (
            <tr key={k} className={changed ? "changed" : ""}>
              <td className="aud-mono" title={k}>{trField(k)}</td>
              <td className={changed ? "aud-old" : ""}>{show(o)}</td>
              <td className={changed || !oldObj ? "aud-new" : ""}>{show(n)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export const Audit = () => {
  const { items, total, page, pageSize, filters, loading, error } = useAudit();
  const { fetchAudit, setFilters, resetFilters, setPage } = useAudit.getState();
  const [openId, setOpenId] = useState(null);
  const [resetKey, setResetKey] = useState(0); // чтобы очищались поля дат при сбросе

  useEffect(() => {
    fetchAudit();
    setOpenId(null);
  }, [page, filters]); // eslint-disable-line react-hooks/exhaustive-deps

  const pages = Math.max(1, Math.ceil(total / pageSize));

  const handleReset = () => {
    resetFilters();
    setResetKey((k) => k + 1);
  };

  return (
    <div className="aud">
      <style>{css}</style>
      <h1>Аудит изменений</h1>
      <p className="aud-sub">Кто и что создал, изменил или удалил в системе</p>

      <div className="aud-filters" key={resetKey}>
        {/* <label>
          Пользователь
          <input
            value={filters.userId}
            onChange={(e) => setFilters({ userId: e.target.value })}
            placeholder="ID пользователя"
          />
        </label> */}
        <label>
          Сущность
          <select
            value={filters.entityName}
            onChange={(e) => setFilters({ entityName: e.target.value })}
          >
            <option value="">Все</option>
            {ENTITY_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </label>
        {/* <label>
          ID записи
          <input
            value={filters.entityId}
            onChange={(e) => setFilters({ entityId: e.target.value })}
            placeholder="ID записи"
          />
        </label> */}
        <label>
          Действие
          <select
            value={filters.action}
            onChange={(e) => setFilters({ action: e.target.value })}
          >
            <option value="">Все</option>
            {ACTION_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </label>
        <label>
          С
          <input type="datetime-local" onChange={(e) => setFilters({ from: toIso(e.target.value) })} />
        </label>
        <label>
          По
          <input type="datetime-local" onChange={(e) => setFilters({ to: toIso(e.target.value) })} />
        </label>
        <span className="aud-spacer" />
        <button className="aud-btn" onClick={handleReset}>Сбросить</button>
        <button className="aud-btn aud-btn-primary" onClick={fetchAudit}>Обновить</button>
      </div>

      <div className="aud-wrap">
        <table>
          <thead>
            <tr>
              <th>Время</th>
              <th>Пользователь</th>
              <th>Действие</th>
              <th>Сущность</th>
              {/* <th>ID</th> */}
              <th>IP-адрес</th>
              {/* <th>Изменения</th> */}
            </tr>
          </thead>
          <tbody>
            {items.map((r) => {
              const open = openId === r.id;
              return [
                <tr key={r.id} className="aud-row">
                  <td>{fmtDate(r.createdAt)}</td>
                  <td>{r.userName || r.userId || "Система"}</td>
                  <td>
                    <span className={`aud-badge ${actionClass(r.action)}`}>{trAction(r.action)}</span>
                  </td>
                  <td>{trEntity(r.entityName)}</td>
                  {/* <td className="aud-mono">{r.entityId}</td> */}
                  <td className="aud-mono">{(r.ip || "").replace("::ffff:", "") || "—"}</td>
                  {/* <td>
                    <button
                      className="aud-btn aud-btn-sm"
                      onClick={() => setOpenId(open ? null : r.id)}
                    >
                      {open ? "Скрыть" : "Показать"}
                    </button>
                  </td> */}
                </tr>,
                open && (
                  <tr key={`${r.id}-d`} className="aud-detail">
                    <td colSpan={7}>
                      <Details row={r} />
                    </td>
                  </tr>
                ),
              ];
            })}
          </tbody>
        </table>
        {loading && <div className="aud-empty">Загрузка…</div>}
        {error && <div className="aud-error">{error}</div>}
        {!loading && !error && items.length === 0 && (
          <div className="aud-empty">Нет записей за выбранный период</div>
        )}
      </div>

      <div className="aud-pager">
        <span>
          Страница {page} из {pages} · всего {total}
        </span>
        <button className="aud-btn" disabled={page <= 1 || loading} onClick={() => setPage(page - 1)}>
          Назад
        </button>
        <button className="aud-btn aud-btn-primary" disabled={page >= pages || loading} onClick={() => setPage(page + 1)}>
          Вперёд
        </button>
      </div>
    </div>
  );
};

export default Audit;