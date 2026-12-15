import { useEffect, useMemo, useState } from "react";
import { useUserNotificationStore } from "../store/useUserNotification";

const PAGE_SIZE = 20;

const T = {
  ru: {
    title: "Аккаунты",
    sub: "Пользователи, которые заходили в систему",
    search: "Поиск по имени или email",
    refresh: "Обновить",
    total: "Всего",
    user: "Пользователь",
    email: "Email",
    role: "Роль",
    loginTime: "Время входа",
    loading: "Загрузка…",
    empty: "Пользователей нет",
    notFound: "Ничего не найдено",
    page: "Страница",
    of: "из",
    prev: "Назад",
    next: "Вперёд",
    noEmail: "Email не указан",
    unknown: "Пользователь",
    auto: "обновляется каждые 30 с",
  },
  tj: {
    title: "Аккантҳо",
    sub: "Корбароне, ки ба система ворид шудаанд",
    search: "Ҷустуҷӯ аз рӯи ном ё email",
    refresh: "Навсозӣ",
    total: "Ҳамагӣ",
    user: "Корбар",
    email: "Email",
    role: "Нақш",
    loginTime: "Вақти воридшавӣ",
    loading: "Боргир шуда истодааст…",
    empty: "Корбарон нестанд",
    notFound: "Чизе ёфт нашуд",
    page: "Саҳифа",
    of: "аз",
    prev: "Ба қафо",
    next: "Ба пеш",
    noEmail: "Email нишон дода нашудааст",
    unknown: "Корбар",
    auto: "ҳар 30 сония нав мешавад",
  },
};

const getUserName = (item, fallback) => {
  const firstName = item?.firstName || item?.FirstName || item?.first_name || "";
  const lastName = item?.lastName || item?.LastName || item?.last_name || "";
  const fullName = item?.fullName || item?.FullName || "";
  const username =
    item?.userName || item?.username || item?.login || item?.name || "";

  if (firstName || lastName) return `${firstName} ${lastName}`.trim();
  if (fullName) return fullName;
  return username || fallback;
};

const getUserEmail = (item) => item?.email || item?.Email || "";

const getUserRoles = (item) => {
  if (Array.isArray(item?.roles)) return item.roles.join(", ");
  if (Array.isArray(item?.Roles)) return item.Roles.join(", ");
  return item?.role || item?.Role || "Basic";
};

const getLoginTime = (item) =>
  item?.loginTime ||
  item?.loggedInAt ||
  item?.lastLogin ||
  item?.lastLoginTime ||
  item?.createdAt ||
  item?.created_at ||
  item?.date ||
  null;

const initials = (name) =>
  String(name)
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] || "")
    .join("")
    .toUpperCase();

const css = `
.ntf {
  --red: #ef4444; --red-dark: #c1121f; --red-deep: #8b0000;
  --red-soft: #fef2f2; --red-line: #fecaca; --muted: #6b7280;
  padding: 24px; color: #222; font-family: inherit;
}
.ntf h1 { margin: 0 0 4px; font-size: 24px; font-weight: 800; color: var(--red); }
.ntf-sub { margin: 0 0 20px; color: var(--muted); font-size: 14px; }
.ntf button:focus-visible, .ntf input:focus-visible { outline: 2px solid var(--red-dark); outline-offset: 2px; }

.ntf-filters {
  display: flex; flex-wrap: wrap; gap: 12px; align-items: center; margin-bottom: 16px;
  padding: 14px; background: var(--red-soft); border: 1px solid var(--red-line); border-radius: 14px;
}
.ntf-filters input {
  height: 36px; padding: 0 12px; border: 1px solid var(--red-line); border-radius: 8px;
  font-size: 14px; min-width: 260px; background: #fff;
}
.ntf-filters input:focus { border-color: var(--red); }
.ntf-info { font-size: 13px; color: var(--red-deep); font-weight: 600; }
.ntf-spacer { flex: 1; }

.ntf-btn {
  height: 36px; padding: 0 18px; border-radius: 10px; font-size: 14px; font-weight: 600; cursor: pointer;
  border: 1px solid var(--red); background: #fff; color: var(--red); transition: background .15s;
}
.ntf-btn:hover:not(:disabled) { background: var(--red-soft); }
.ntf-btn-primary { background: linear-gradient(135deg, var(--red), var(--red-dark)); border-color: var(--red-dark); color: #fff; box-shadow: 0 4px 12px rgba(239,68,68,.3); }
.ntf-btn-primary:hover:not(:disabled) { background: linear-gradient(135deg, var(--red-dark), var(--red-deep)); }
.ntf-btn:disabled { opacity: .45; cursor: not-allowed; box-shadow: none; }

.ntf-wrap { overflow-x: auto; border: 1px solid var(--red-line); border-radius: 14px; background: #fff; }
.ntf table { width: 100%; border-collapse: collapse; font-size: 13px; }
.ntf th { text-align: left; padding: 11px 12px; white-space: nowrap; font-weight: 700; background: linear-gradient(135deg, var(--red), var(--red-dark)); color: #fff; }
.ntf td { padding: 10px 12px; border-top: 1px solid #f3dcdc; vertical-align: middle; }
.ntf tbody tr:nth-child(even) { background: #fffafa; }
.ntf tbody tr:hover { background: var(--red-soft); }

.ntf-user { display: flex; align-items: center; gap: 12px; }
.ntf-avatar {
  width: 38px; height: 38px; border-radius: 50%; flex-shrink: 0;
  display: flex; align-items: center; justify-content: center;
  background: linear-gradient(135deg, #ff416c, #ff4b2b); color: #fff; font-weight: 700; font-size: 13px;
}
.ntf-user b { font-weight: 700; }
.ntf-mono { font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 12px; }
.ntf-tag { display: inline-block; padding: 1px 10px; border-radius: 8px; font-size: 12px; font-weight: 700; background: #fee2e2; color: #991b1b; }

.ntf-pager {
  display: flex; align-items: center; justify-content: flex-end; gap: 12px; flex-wrap: wrap;
  margin-top: 16px; padding: 10px 14px; background: var(--red-soft);
  border: 1px solid var(--red-line); border-radius: 14px; font-size: 13px; color: var(--red-deep); font-weight: 600;
}
.ntf-empty { padding: 28px; text-align: center; color: var(--muted); }
@media (max-width: 640px) { .ntf { padding: 14px; } .ntf-pager { justify-content: center; } .ntf-filters input { min-width: 100%; } }
`;

export const Notifications = () => {
  const { users, loading, fetchUsers } = useUserNotificationStore();

  const [language, setLanguage] = useState(
    localStorage.getItem("language") || "ru",
  );
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const t = T[language] || T.ru;

  // загрузка + автообновление раз в 30 секунд
  useEffect(() => {
    const load = () => fetchUsers().catch(() => {});
    load();
    const id = setInterval(load, 30000);
    return () => clearInterval(id);
  }, [fetchUsers]);

  // смена языка из шапки
  useEffect(() => {
    const onLang = (e) => setLanguage(e.detail || localStorage.getItem("language") || "ru");
    window.addEventListener("app-language-change", onLang);
    return () => window.removeEventListener("app-language-change", onLang);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) =>
      `${getUserName(u, "")} ${getUserEmail(u)}`.toLowerCase().includes(q),
    );
  }, [users, query]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  const fmt = (iso) =>
    new Date(iso).toLocaleString(language === "tj" ? "tg-TJ" : "ru-RU");

  return (
    <div className="ntf">
      <style>{css}</style>
      <h1>{t.title}</h1>
      <p className="ntf-sub">{t.sub}</p>

      <div className="ntf-filters">
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
          }}
          placeholder={t.search}
        />
        <span className="ntf-info">
          {t.total}: {filtered.length} · {t.auto}
        </span>
        <span className="ntf-spacer" />
        <button
          className="ntf-btn ntf-btn-primary"
          onClick={() => fetchUsers().catch(() => {})}
          disabled={loading}
        >
          {t.refresh}
        </button>
      </div>

      <div className="ntf-wrap">
        <table>
          <thead>
            <tr>
              <th>{t.user}</th>
              <th>{t.email}</th>
              <th>{t.role}</th>
              {/* <th>{t.loginTime}</th> */}
            </tr>
          </thead>
          <tbody>
            {rows.map((item, index) => {
              const name = getUserName(item, t.unknown);
              const email = getUserEmail(item);
              const time = getLoginTime(item);
              return (
                <tr key={item?.id || item?.Id || index}>
                  <td>
                    <div className="ntf-user">
                      <span className="ntf-avatar">{initials(name)}</span>
                      <b>{name}</b>
                    </div>
                  </td>
                  <td className="ntf-mono">{email || t.noEmail}</td>
                  <td>
                    <span className="ntf-tag">{getUserRoles(item)}</span>
                  </td>
                  {/* <td>{time ? fmt(time) : "—"}</td> */}
                </tr>
              );
            })}
          </tbody>
        </table>
        {loading && users.length === 0 && <div className="ntf-empty">{t.loading}</div>}
        {!loading && users.length === 0 && <div className="ntf-empty">{t.empty}</div>}
        {!loading && users.length > 0 && filtered.length === 0 && (
          <div className="ntf-empty">{t.notFound}</div>
        )}
      </div>

      <div className="ntf-pager">
        <span>
          {t.page} {current} {t.of} {pages}
        </span>
        <button
          className="ntf-btn"
          disabled={current <= 1}
          onClick={() => setPage(current - 1)}
        >
          {t.prev}
        </button>
        <button
          className="ntf-btn ntf-btn-primary"
          disabled={current >= pages}
          onClick={() => setPage(current + 1)}
        >
          {t.next}
        </button>
      </div>
    </div>
  );
};

export default Notifications;