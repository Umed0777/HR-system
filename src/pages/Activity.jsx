import { useEffect, useState } from "react";
import useActivity from "../store/useActivity";

const fmtDate = (iso) =>
  iso
    ? new Date(iso).toLocaleString("ru-RU", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : "—";

const toIso = (local) => (local ? new Date(local).toISOString() : "");
const shortId = (id) => (id && id.length > 12 ? `${id.slice(0, 8)}…` : id || "—");

/* ---------- Пользователь: имя + email ---------- */

// Главное имя: ФИО (если бэкенд его отдаёт), иначе логин/email, иначе ID
const userLabel = (u) => u.fullName || u.userName || u.userId || "—";

// Вторая строка (email), показывается только если отличается от главного имени
const userSub = (u) => {
  const main = userLabel(u);
  const sub = u.userName || "";
  return sub && sub !== main ? sub : "";
};

function UserCell({ u }) {
  const sub = userSub(u);
  return (
    <div className="act-user">
      <b>{userLabel(u)}</b>
      {sub && <small>{sub}</small>}
    </div>
  );
}

const statusClass = (code) =>
  code >= 500 ? "act-bad" : code >= 400 ? "act-warn" : "act-ok";

/* ---------- Словари перевода ---------- */

const TYPE_RU = {
  request: "Запрос",
  click: "Клик",
  login: "Вход",
  logout: "Выход",
  pageview: "Просмотр страницы",
  page: "Страница",
  navigation: "Переход",
  error: "Ошибка",
  action: "Действие",
  event: "Событие",
  heartbeat: "Активность",
  session: "Сессия",
  view: "Просмотр",
  submit: "Отправка формы",
  download: "Скачивание",
  upload: "Загрузка файла",
  search: "Поиск",
};

const METHOD_RU = {
  get: "GET (получение)",
  post: "POST (создание)",
  put: "PUT (изменение)",
  patch: "PATCH (частичное изменение)",
  delete: "DELETE (удаление)",
};

const TYPE_OPTIONS = [
  { value: "Request", label: "Запрос" },
  { value: "Click", label: "Клик" },
  { value: "Login", label: "Вход" },
  { value: "Logout", label: "Выход" },
  { value: "PageView", label: "Просмотр страницы" },
  { value: "Error", label: "Ошибка" },
  // добавьте свои типы: { value: "ТипНаБэкенде", label: "Название по-русски" }
];

// Названия страниц/разделов по пути. Порядок важен: сверху более конкретные.
const PATH_RU = [
  [/\/auth\/login/i, "Вход в систему"],
  [/\/auth\/logout/i, "Выход из системы"],
  [/\/auth/i, "Авторизация"],
  [/\/audit/i, "Аудит изменений"],
  [/\/activity/i, "Активность пользователей"],
  [/\/employees?/i, "Сотрудники"],
  [/\/positions?/i, "Должности"],
  [/\/departments?/i, "Отделы"],
  [/\/roles?/i, "Роли"],
  [/\/users?/i, "Пользователи"],
  [/\/test-?sessions?/i, "Тестовые сессии"],
  [/\/tests?/i, "Тесты"],
  [/\/questions?/i, "Вопросы"],
  [/\/answers?/i, "Ответы"],
  [/\/reports?/i, "Отчёты"],
  [/\/settings?/i, "Настройки"],
  [/\/dashboard|^\/?$/i, "Главная"],
  // добавьте свои: [/\/часть-пути/i, "Название по-русски"],
];

const pageName = (path) => {
  if (!path) return "";
  const clean = String(path).split("?")[0];
  for (const [re, name] of PATH_RU) {
    if (re.test(clean)) return name;
  }
  return "";
};

const lookup = (dict, value) => {
  if (!value) return value;
  return dict[String(value).toLowerCase()] || value;
};

const trType = (t) => lookup(TYPE_RU, t);
const trMethod = (m) => (m ? String(m).toUpperCase() : "—");

const DETAILS_RU = [
  [/^clicked\s+(.+)$/i, "Клик: $1"],
  [/^click\s+(.+)$/i, "Клик: $1"],
  [/^page\s*view\s*:?\s*(.*)$/i, "Просмотр страницы: $1"],
  [/^navigat(?:ed|ion)\s+to\s+(.+)$/i, "Переход на $1"],
  [/^logged\s*in$/i, "Вход в систему"],
  [/^logged\s*out$/i, "Выход из системы"],
  [/^login$/i, "Вход в систему"],
  [/^logout$/i, "Выход из системы"],
  [/^session\s+started$/i, "Сессия начата"],
  [/^session\s+ended$/i, "Сессия завершена"],
  [/^error:?\s*(.*)$/i, "Ошибка: $1"],
  [/^opened\s+(.+)$/i, "Открыто: $1"],
  [/^closed\s+(.+)$/i, "Закрыто: $1"],
  [/^submitted\s+(.+)$/i, "Отправлено: $1"],
  [/^searched\s+(.+)$/i, "Поиск: $1"],
  [/^downloaded\s+(.+)$/i, "Скачано: $1"],
  [/^uploaded\s+(.+)$/i, "Загружено: $1"],
];

const trDetails = (d) => {
  if (!d) return "—";
  const s = String(d).trim();
  for (const [re, rep] of DETAILS_RU) {
    if (re.test(s)) return s.replace(re, rep).trim();
  }
  return s;
};

/* ---------- «Что сделал»: понятное описание действия по методу и пути ---------- */

// Объекты API: [именительный, родительный, родительный множ.]
// Ключ — имя в пути в нижнем регистре, без дефисов и подчёркиваний.
// Чтобы добавить свой: testsession: ["тестовая сессия", "тестовой сессии", "тестовых сессий"],
const RESOURCES = {
  testsession: ["тестовая сессия", "тестовой сессии", "тестовых сессий"],
  test: ["тест", "теста", "тестов"],
  survey: ["опрос", "опроса", "опросов"],
  question: ["вопрос", "вопроса", "вопросов"],
  answer: ["ответ", "ответа", "ответов"],
  employee: ["сотрудник", "сотрудника", "сотрудников"],
  position: ["должность", "должности", "должностей"],
  department: ["отдел", "отдела", "отделов"],
  role: ["роль", "роли", "ролей"],
  user: ["пользователь", "пользователя", "пользователей"],
  report: ["отчёт", "отчёта", "отчётов"],
  setting: ["настройка", "настройки", "настроек"],
  activity: ["запись активности", "записи активности", "записей активности"],
  audit: ["запись аудита", "записи аудита", "записей аудита"],
  article: ["статья", "статьи", "статей"],
  comment: ["комментарий", "комментария", "комментариев"],
};

// Действия в конце пути: /api/TestSession/298/finish → «Завершение тестовой сессии №298»
const ACTIONS = {
  finish: "Завершение",
  complete: "Завершение",
  start: "Запуск",
  begin: "Запуск",
  restart: "Повторный запуск",
  retake: "Повторный запуск",
  submit: "Отправка",
  cancel: "Отмена",
  export: "Выгрузка",
  import: "Загрузка данных",
  download: "Скачивание",
  upload: "Загрузка файла",
  approve: "Одобрение",
  reject: "Отклонение",
  activate: "Активация",
  deactivate: "Деактивация",
  reset: "Сброс",
  search: "Поиск",
};

// Действия без объекта
const FIXED_ACTIONS = {
  login: "Вход в систему",
  logout: "Выход из системы",
  refresh: "Обновление доступа",
  heartbeat: "Подтверждение активности",
};

const VERB_BY_METHOD = {
  post: "Создание",
  get: "Просмотр",
  put: "Изменение",
  patch: "Изменение",
  delete: "Удаление",
};

const isIdSeg = (s) =>
  /^\d+$/.test(s) || /^[0-9a-f]{8}(-?[0-9a-f]{4}){3}-?[0-9a-f]{12}$/i.test(s);

const findResource = (seg) => {
  const key = String(seg).toLowerCase().replace(/[-_]/g, "");
  return RESOURCES[key] || RESOURCES[key.replace(/s$/, "")] || null;
};

// Особые случаи: понятные фразы для конкретных путей
// Чтобы добавить свой: [/регулярка-пути/i, (m) => `Текст ${m[1]}`],
const SPECIAL = [
  [
    /test-?sessions?\/(\d+)\/finish/i,
    (m) => `Отправил(а) тест (сессия №${m[1]})`,
  ],
  [
    /test-?sessions?\/(?:(\d+)\/)?start/i,
    (m) => (m[1] ? `Начал(а) тест (сессия №${m[1]})` : "Начал(а) тест"),
  ],
];

const describeRequest = (r) => {
  const method = String(r.method || "").toLowerCase();
  const verb = VERB_BY_METHOD[method] || "Запрос";

  const cleanPath = String(r.path || "").split("?")[0];
  for (const [re, make] of SPECIAL) {
    const m = cleanPath.match(re);
    if (m) return make(m);
  }

  const segs = String(r.path || "")
    .split("?")[0]
    .split("/")
    .filter(Boolean)
    .filter((s) => s.toLowerCase() !== "api" && !/^v\d+$/i.test(s));

  const id = segs.find(isIdSeg);
  const words = segs.filter((s) => !isIdSeg(s));
  if (words.length === 0) return "";

  const idText = id ? ` №${id}` : "";
  const last = words[words.length - 1].toLowerCase();

  if (FIXED_ACTIONS[last]) return FIXED_ACTIONS[last];

  const res = findResource(words[0]);

  if (words.length === 1) {
    if (!res) return `${verb}: ${words[0]}${idText}`;
    if (id) return `${verb} ${res[1]}${idText}`;
    return method === "get" ? `Просмотр списка ${res[2]}` : `${verb} ${res[1]}`;
  }

  if (ACTIONS[last]) {
    return `${ACTIONS[last]} ${res ? res[1] : words[0]}${idText}`;
  }

  const sub = findResource(last);
  const owner = res ? ` (${res[0]}${idText})` : id ? ` (${words[0]}${idText})` : "";
  if (sub) {
    return method === "get"
      ? `Просмотр списка ${sub[2]}${owner}`
      : `${verb} ${sub[1]}${owner}`;
  }
  return `${verb}: ${last}${owner}`;
};

// Возвращает { title, sub }: что сделал + техническая строка (метод и путь)
const describeActivity = (r) => {
  const type = String(r.type || "").toLowerCase();
  const tech =
    r.path ? `${r.method ? trMethod(r.method) + " " : ""}${r.path}` : "";

  if (type === "request") {
    return { title: describeRequest(r) || "Запрос к серверу", sub: tech };
  }
  if (type === "login") return { title: "Вход в систему", sub: tech };
  if (type === "logout") return { title: "Выход из системы", sub: tech };
  if (type === "pageview" || type === "page" || type === "navigation") {
    const n = pageName(r.path);
    const d = trDetails(r.details);
    return {
      title: n ? `Просмотр страницы: ${n}` : d !== "—" ? d : "Просмотр страницы",
      sub: r.path || "",
    };
  }
  if (type === "click") {
    const d = trDetails(r.details);
    if (d !== "—") return { title: d, sub: r.path || "" };
    const el = r.element || r.target || r.label || r.text;
    if (el) return { title: `Клик: ${el}`, sub: r.path || "" };
    const n = pageName(r.path);
    return {
      title: n ? `Клик на странице: ${n}` : "Клик",
      sub: r.path || "",
    };
  }
  const d = trDetails(r.details);
  return { title: d !== "—" ? d : trType(r.type) || "—", sub: tech };
};

const css = `
.act {
  --red: #ef4444;
  --red-dark: #c1121f;
  --red-deep: #8b0000;
  --red-soft: #fef2f2;
  --red-line: #fecaca;
  --text: #222;
  --muted: #6b7280;
  padding: 24px;
  color: var(--text);
  font-family: inherit;
}
.act h1 { margin: 0 0 4px; font-size: 24px; font-weight: 800; color: var(--red); }
.act-sub { margin: 0 0 20px; color: var(--muted); font-size: 14px; }

/* ТАБЫ */
.act-tabs { display: flex; gap: 8px; margin-bottom: 18px; flex-wrap: wrap; }
.act-tab {
  padding: 9px 20px; border-radius: 20px; border: 1px solid var(--red);
  background: #fff; color: var(--red); font-size: 14px; font-weight: 600; cursor: pointer;
  transition: background .15s, color .15s;
}
.act-tab:hover { background: var(--red-soft); }
.act-tab[aria-selected="true"] {
  background: linear-gradient(135deg, var(--red), var(--red-dark));
  color: #fff; border-color: var(--red-dark);
}
.act button:focus-visible, .act input:focus-visible, .act select:focus-visible {
  outline: 2px solid var(--red-dark); outline-offset: 2px;
}

/* ФИЛЬТРЫ */
.act-filters {
  display: flex; flex-wrap: wrap; gap: 12px; align-items: flex-end;
  margin-bottom: 16px; padding: 14px; background: var(--red-soft);
  border: 1px solid var(--red-line); border-radius: 14px;
}
.act-filters label { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--red-deep); font-weight: 600; }
.act-filters input, .act-filters select {
  height: 36px; padding: 0 10px; border: 1px solid var(--red-line); border-radius: 8px;
  font-size: 14px; min-width: 150px; background: #fff;
}
.act-filters input:focus, .act-filters select:focus { border-color: var(--red); }
.act-spacer { flex: 1; }

/* КНОПКИ */
.act-btn {
  height: 36px; padding: 0 18px; border-radius: 10px; font-size: 14px; font-weight: 600;
  cursor: pointer; border: 1px solid var(--red); background: #fff; color: var(--red);
  transition: background .15s, color .15s, box-shadow .15s;
}
.act-btn:hover:not(:disabled) { background: var(--red-soft); }
.act-btn-primary {
  background: linear-gradient(135deg, var(--red), var(--red-dark));
  border-color: var(--red-dark); color: #fff;
  box-shadow: 0 4px 12px rgba(239, 68, 68, .3);
}
.act-btn-primary:hover:not(:disabled) { background: linear-gradient(135deg, var(--red-dark), var(--red-deep)); }
.act-btn:disabled { opacity: .45; cursor: not-allowed; box-shadow: none; }

/* ТАБЛИЦА */
.act-wrap { overflow-x: auto; border: 1px solid var(--red-line); border-radius: 14px; background: #fff; }
.act table { width: 100%; border-collapse: collapse; font-size: 13px; }
.act th {
  text-align: left; padding: 11px 12px; white-space: nowrap; font-weight: 700;
  background: linear-gradient(135deg, var(--red), var(--red-dark)); color: #fff;
}
.act td { padding: 9px 12px; border-top: 1px solid #f3dcdc; vertical-align: top; }
.act tbody tr:nth-child(even) { background: #fffafa; }
.act tbody tr:hover { background: var(--red-soft); }
.act-mono { font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 12px; }
.act-badge { display: inline-block; padding: 1px 9px; border-radius: 10px; font-size: 12px; font-weight: 700; }
.act-ok { background: #dcfce7; color: #166534; }
.act-warn { background: #fef3c7; color: #92400e; }
.act-bad { background: #fee2e2; color: #991b1b; }

/* ПОЛЬЗОВАТЕЛЬ И ДЕЙСТВИЕ */
.act-user b { display: block; font-weight: 700; }
.act-user small { display: block; color: var(--muted); font-size: 11px; margin-top: 1px; }
.act-page { min-width: 260px; }
.act-page b { display: block; font-weight: 600; }
.act-page small { display: block; color: var(--muted); font-size: 11px; margin-top: 1px; word-break: break-all; }

/* ПАГИНАЦИЯ (справа) */
.act-pager {
  display: flex; align-items: center; justify-content: flex-end; gap: 12px;
  margin-top: 16px; padding: 10px 14px; flex-wrap: wrap;
  background: var(--red-soft); border: 1px solid var(--red-line); border-radius: 14px;
  font-size: 13px; color: var(--red-deep); font-weight: 600;
}

.act-empty, .act-error { padding: 28px; text-align: center; color: var(--muted); }
.act-error { color: var(--red-dark); }

/* ОНЛАЙН */
.act-dot { display: inline-block; width: 9px; height: 9px; border-radius: 50%; background: #22c55e; margin-right: 8px; box-shadow: 0 0 0 3px #dcfce7; }
.act-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 12px; }
.act-card { border: 1px solid var(--red-line); border-left: 4px solid var(--red); border-radius: 12px; padding: 14px; background: #fff; }
.act-card .act-user b { display: inline; }
.act-card .act-user small { margin: 2px 0 6px 17px; }
.act-card > span { font-size: 12px; color: var(--muted); }

@media (max-width: 640px) {
  .act { padding: 14px; }
  .act-filters input, .act-filters select { min-width: 120px; }
  .act-pager { justify-content: center; }
}
`;

function Pager({ page, total, pageSize, onChange, loading }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <div className="act-pager">
      <span>
        Страница {page} из {pages} · всего {total}
      </span>
      <button
        className="act-btn"
        disabled={page <= 1 || loading}
        onClick={() => onChange(page - 1)}
      >
        Назад
      </button>
      <button
        className="act-btn act-btn-primary"
        disabled={page >= pages || loading}
        onClick={() => onChange(page + 1)}
      >
        Вперёд
      </button>
    </div>
  );
}

function State({ loading, error, empty }) {
  if (loading) return <div className="act-empty">Загрузка…</div>;
  if (error) return <div className="act-error">{error}</div>;
  if (empty) return <div className="act-empty">Нет данных за выбранный период</div>;
  return null;
}

/* ---------- Журнал ---------- */
function LogTab() {
  const { items, total, page, pageSize, filters, loading, error } = useActivity();
  const { fetchActivity, setFilters, resetFilters, setPage } = useActivity.getState();
  const [resetKey, setResetKey] = useState(0);

  useEffect(() => {
    fetchActivity();
  }, [page, filters]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleReset = () => {
    resetFilters();
    setResetKey((k) => k + 1);
  };

  return (
    <>
      <div className="act-filters" key={resetKey}>
        {/* <label>
          Пользователь
          <input
            value={filters.userId}
            onChange={(e) => setFilters({ userId: e.target.value })}
            placeholder="ID пользователя"
          />
        </label> */}
        <label>
          Тип
          <select
            value={filters.type}
            onChange={(e) => setFilters({ type: e.target.value })}
          >
            <option value="">Все</option>
            {TYPE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </label>
        {/* <label>
          Сессия
          <input
            value={filters.sessionId}
            onChange={(e) => setFilters({ sessionId: e.target.value })}
            placeholder="ID сессии"
          />
        </label> */}
        <label>
          С
          <input type="datetime-local" onChange={(e) => setFilters({ from: toIso(e.target.value) })} />
        </label>
        <label>
          По
          <input type="datetime-local" onChange={(e) => setFilters({ to: toIso(e.target.value) })} />
        </label>
        <span className="act-spacer" />
        <button className="act-btn" onClick={handleReset}>Сбросить</button>
        <button className="act-btn act-btn-primary" onClick={fetchActivity}>Обновить</button>
      </div>

      <div className="act-wrap">
        <table>
          <thead>
            <tr>
              <th>Кто заходил</th>
              <th>Время</th>
              <th>Что сделал</th>
              <th>Статус</th>
              <th>Время, мс</th>
              <th>IP-адрес</th>
            </tr>
          </thead>
          <tbody>
            {items.map((r) => {
              const action = describeActivity(r);
              return (
                <tr key={r.id} title={r.userAgent}>
                  <td><UserCell u={r} /></td>
                  <td>{fmtDate(r.createdAt)}</td>
                  <td className="act-page">
                    <b>{action.title}</b>
                    {action.sub && <small className="act-mono">{action.sub}</small>}
                  </td>
                  <td>
                    {r.statusCode ? (
                      <span className={`act-badge ${statusClass(r.statusCode)}`}>{r.statusCode}</span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td>{r.durationMs ?? "—"}</td>
                  <td className="act-mono">{(r.ip || "").replace("::ffff:", "") || "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <State loading={loading} error={error} empty={!loading && !error && items.length === 0} />
      </div>
      <Pager page={page} total={total} pageSize={pageSize} onChange={setPage} loading={loading} />
    </>
  );
}

/* ---------- Сессии ---------- */
function SessionsTab() {
  const { sessions, sessionsTotal, sessionsPage, pageSize, sessionsFilters, sessionsLoading, sessionsError } =
    useActivity();
  const { fetchSessions, setSessionsFilters, setSessionsPage } = useActivity.getState();

  useEffect(() => {
    fetchSessions();
  }, [sessionsPage, sessionsFilters]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <div className="act-filters">
        {/* <label>
          Пользователь
          <input
            value={sessionsFilters.userId}
            onChange={(e) => setSessionsFilters({ userId: e.target.value })}
            placeholder="ID пользователя"
          />
        </label> */}
        <label>
          С
          <input type="datetime-local" onChange={(e) => setSessionsFilters({ from: toIso(e.target.value) })} />
        </label>
        <label>
          По
          <input type="datetime-local" onChange={(e) => setSessionsFilters({ to: toIso(e.target.value) })} />
        </label>
        <span className="act-spacer" />
        <button className="act-btn act-btn-primary" onClick={fetchSessions}>Обновить</button>
      </div>

      <div className="act-wrap">
        <table>
          <thead>
            <tr>
              <th>Кто заходил</th>
              <th>Начало</th>
              <th>Последняя активность</th>
              <th>Длительность, мин</th>
              <th>Запросы</th>
              <th>Клики</th>
              <th>Выход</th>
              <th>Сессия</th>
            </tr>
          </thead>
          <tbody>
            {sessions.map((s) => (
              <tr key={s.sessionId}>
                <td><UserCell u={s} /></td>
                <td>{fmtDate(s.startedAt)}</td>
                <td>{fmtDate(s.lastActivityAt)}</td>
                <td>{s.durationMinutes}</td>
                <td>{s.requests}</td>
                <td>{s.clicks}</td>
                <td>{s.loggedOut ? "Да" : "Нет"}</td>
                <td className="act-mono" title={s.sessionId}>{shortId(s.sessionId)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <State loading={sessionsLoading} error={sessionsError} empty={!sessionsLoading && !sessionsError && sessions.length === 0} />
      </div>
      <Pager page={sessionsPage} total={sessionsTotal} pageSize={pageSize} onChange={setSessionsPage} loading={sessionsLoading} />
    </>
  );
}

/* ---------- Онлайн ---------- */
function OnlineTab() {
  const { online, onlineLoading, onlineError } = useActivity();
  const { fetchOnline } = useActivity.getState();

  useEffect(() => {
    fetchOnline();
    const id = setInterval(fetchOnline, 30000);
    return () => clearInterval(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <div className="act-filters">
        <span style={{ fontSize: 13, color: "#8b0000", fontWeight: 600 }}>
          Сейчас онлайн: {online.length} · обновляется каждые 30 с
        </span>
        <span className="act-spacer" />
        <button className="act-btn act-btn-primary" onClick={fetchOnline}>Обновить</button>
      </div>
      <State loading={onlineLoading && online.length === 0} error={onlineError} empty={!onlineLoading && !onlineError && online.length === 0} />
      <div className="act-cards">
        {online.map((u) => (
          <div className="act-card" key={u.userId}>
            <div className="act-user">
              <i className="act-dot" />
              <b>{userLabel(u)}</b>
              {userSub(u) && <small>{userSub(u)}</small>}
            </div>
            <span>Был(а) активен(на): {fmtDate(u.lastSeen)}</span>
          </div>
        ))}
      </div>
    </>
  );
}

/* ---------- Страница ---------- */
const TABS = [
  { id: "log", label: "Журнал", Component: LogTab },
  { id: "sessions", label: "Сессии", Component: SessionsTab },
  { id: "online", label: "Онлайн", Component: OnlineTab },
];

export const Activity = () => {
  const [tab, setTab] = useState("log");
  const Active = TABS.find((t) => t.id === tab).Component;

  return (
    <div className="act">
      <style>{css}</style>
      <h1>Активность пользователей</h1>
      <p className="act-sub">Журнал действий, сессии и кто сейчас в системе</p>

      <div className="act-tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            className="act-tab"
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <Active />
    </div>
  );
};

export default Activity;