import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Button,
  Modal,
  Input,
  Upload,
  message,
  Popconfirm,
  Empty,
  Spin,
} from "antd";
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  UploadOutlined,
  VideoCameraOutlined,
  PlayCircleOutlined,
  SearchOutlined,
  ReadOutlined,
  CalendarOutlined,
  UserOutlined,
  ArrowRightOutlined,
  UpOutlined,
  LeftOutlined,
  RightOutlined,
  PauseOutlined,
  CaretRightOutlined,
  ThunderboltFilled,
} from "@ant-design/icons";
import { useProfileStore } from "../store/useProfileStore";
import { useArticlesStore } from "../store/useArticles";
import { useAccountStore } from "../store/useAccount"; // поправьте путь, если файл называется иначе

const API_URL = import.meta.env.VITE_API_ARTICLES;
const SLIDE_MS = 6000; // время показа одного слайда
const HERO_COUNT = 5; // сколько статей в слайдере

const getFileUrl = (fileUrl) => {
  if (!fileUrl) return null;
  if (fileUrl.startsWith("http://") || fileUrl.startsWith("https://")) return fileUrl;
  return `${API_URL}/${fileUrl.replace(/^\/+/, "")}`;
};

const formatDate = (date) =>
  date
    ? new Date(date).toLocaleDateString("ru-RU", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "";

// Новая = опубликована за последние 7 дней
const isFresh = (date) =>
  date && Date.now() - new Date(date).getTime() < 7 * 24 * 3600 * 1000;

const css = `
.my-scroll { scrollbar-width: thin; scrollbar-color: #ef4444 #fee2e2; }
.my-scroll::-webkit-scrollbar { width: 10px; }
.my-scroll::-webkit-scrollbar-track { background: #fef2f2; border-radius: 10px; }
.my-scroll::-webkit-scrollbar-thumb { background: linear-gradient(180deg, #ef4444, #c1121f); border-radius: 10px; border: 2px solid #fef2f2; }
.my-scroll::-webkit-scrollbar-thumb:hover { background: #8b0000; }

@keyframes myPulse { 0%,100% { box-shadow: 0 0 0 0 rgba(239,68,68,.55); } 50% { box-shadow: 0 0 0 7px rgba(239,68,68,0); } }

/* ---------- Шапка: пользователь, поиск, кнопка ---------- */
.my-user { display: inline-flex; align-items: center; gap: 8px; max-width: 100%; padding: 6px 14px 6px 6px; border-radius: 999px; font-size: 13px; background: rgba(255,255,255,.14); border: 1px solid rgba(255,255,255,.22); backdrop-filter: blur(8px); }
.my-user-ava { width: 26px; height: 26px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 13px; color: #c1121f; background: #fff; flex-shrink: 0; }
.my-user-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.my-stat { display: flex; align-items: center; flex-shrink: 0; white-space: nowrap; gap: 8px; height: 42px; padding: 0 16px; border-radius: 14px; background: rgba(255,255,255,.14); border: 1px solid rgba(255,255,255,.22); backdrop-filter: blur(8px); }
.my-stat b { font-size: 20px; font-weight: 800; }
.my-stat span { font-size: 12px; line-height: 1; color: rgba(255,255,255,.8); white-space: nowrap; }

.my-search.ant-input-affix-wrapper { height: 42px; padding: 0 16px; border-radius: 14px; background: rgba(255,255,255,.95); border: 1px solid transparent; box-shadow: 0 6px 18px -6px rgba(0,0,0,.35); transition: box-shadow .2s, transform .2s; }
.my-search.ant-input-affix-wrapper:hover, .my-search.ant-input-affix-wrapper-focused { border-color: #fff; box-shadow: 0 0 0 4px rgba(255,255,255,.28), 0 10px 24px -8px rgba(0,0,0,.4); }
.my-search .ant-input { background: transparent; font-size: 14px; }
.my-search .ant-input-prefix { margin-right: 10px; color: #c1121f; font-size: 15px; }

.my-add { height: 42px; padding: 0 20px 0 8px; border: none; border-radius: 14px; cursor: pointer; display: inline-flex; align-items: center; gap: 10px; font-size: 14px; font-weight: 700; color: #c1121f; background: #fff; box-shadow: 0 6px 18px -6px rgba(0,0,0,.35); transition: transform .15s, box-shadow .15s; white-space: nowrap; }
.my-add:hover { transform: translateY(-2px); box-shadow: 0 12px 24px -8px rgba(0,0,0,.4); }
.my-add .plus { width: 28px; height: 28px; border-radius: 10px; display: flex; align-items: center; justify-content: center; color: #fff; font-size: 12px; background: linear-gradient(135deg, #ef4444, #c1121f); }

/* ---------- Маленькие кнопки «Изменить» / «Удалить» ---------- */
.my-mini { display: inline-flex; align-items: center; gap: 6px; height: 30px; padding: 0 12px; border-radius: 999px; border: 1px solid transparent; cursor: pointer; font-size: 12.5px; font-weight: 600; line-height: 1; transition: background .15s, color .15s, border-color .15s, transform .15s; }
.my-mini:hover { transform: translateY(-1px); }
.my-mini.icon { width: 30px; padding: 0; justify-content: center; font-size: 13px; }
.my-mini.edit { color: #c1121f; background: #fef2f2; border-color: #fecaca; }
.my-mini.edit:hover { color: #fff; background: #c1121f; border-color: #c1121f; }
.my-mini.del { color: #6b7280; background: #f3f4f6; border-color: #e5e7eb; }
.my-mini.del:hover { color: #fff; background: #ef4444; border-color: #ef4444; }
/* стеклянный вариант — поверх слайдера */
.my-mini.glass { color: #fff; background: rgba(255,255,255,.16); border-color: rgba(255,255,255,.3); backdrop-filter: blur(8px); }
.my-mini.glass:hover { background: #c1121f; border-color: #c1121f; }
.my-mini.glass.del:hover { background: #ef4444; border-color: #ef4444; }

/* ---------- Слайдер ---------- */
.sl { position: relative; overflow: hidden; border-radius: 28px; background: #1f1214; box-shadow: 0 18px 40px -18px rgba(139,0,0,.5); touch-action: pan-y; margin-bottom: 32px; }
.sl-track { display: flex; transition: transform .7s cubic-bezier(.22,.8,.24,1); will-change: transform; }
.sl-slide { position: relative; flex: 0 0 100%; min-width: 0; height: clamp(340px, 56vh, 520px); }
.sl-bg { position: absolute; inset: -30px; width: calc(100% + 60px); height: calc(100% + 60px); object-fit: cover; filter: blur(28px) brightness(.7) saturate(1.2); }
.sl-img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; cursor: zoom-in; }
.sl-empty { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #8d343a, #3b1519); color: rgba(255,255,255,.25); font-size: 72px; }
.sl-shade { position: absolute; inset: 0; pointer-events: none; background: linear-gradient(to top, rgba(20,6,8,.92) 0%, rgba(20,6,8,.5) 38%, rgba(20,6,8,0) 70%); }
.sl-tools { position: absolute; top: 16px; right: 16px; z-index: 4; display: flex; gap: 8px; }
.sl-play { position: absolute; inset: 0; z-index: 3; display: flex; align-items: center; justify-content: center; pointer-events: none; }
.sl-play span { width: 64px; height: 64px; border-radius: 50%; display: flex; align-items: center; justify-content: center; background: rgba(255,255,255,.92); color: #c1121f; font-size: 30px; box-shadow: 0 8px 24px rgba(0,0,0,.3); }
.sl-body { position: absolute; left: 0; right: 0; bottom: 0; z-index: 3; padding: 28px 32px 46px; color: #fff; display: flex; flex-direction: column; gap: 10px; pointer-events: none; }
.sl-body > * { pointer-events: auto; }
.sl-title { margin: 0; max-width: 820px; font-size: clamp(22px, 3.2vw, 38px); line-height: 1.15; font-weight: 800; letter-spacing: -.01em; color: #fff; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.sl-desc { margin: 0; max-width: 680px; font-size: 15px; line-height: 1.6; color: rgba(255,255,255,.82); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.sl-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; font-size: 13px; color: rgba(255,255,255,.75); }
.sl-badge { display: inline-flex; align-items: center; gap: 6px; padding: 4px 12px; border-radius: 999px; font-size: 12px; font-weight: 700; color: #fff; background: linear-gradient(135deg, #f59e0b, #ef4444); animation: myPulse 2s infinite; }
.sl-badge.video { background: rgba(255,255,255,.18); backdrop-filter: blur(6px); animation: none; }
.sl-cta { align-self: flex-start; margin-top: 6px; display: inline-flex; align-items: center; gap: 10px; height: 42px; padding: 0 22px; border-radius: 999px; font-size: 14px; font-weight: 700; color: #fff; background: linear-gradient(135deg, #ef4444, #c1121f); transition: filter .15s; }
.sl-cta:hover { filter: brightness(1.1); color: #fff; }
.sl-cta .anticon { transition: transform .2s; }
.sl-cta:hover .anticon { transform: translateX(4px); }

.sl-arrow { position: absolute; top: 50%; transform: translateY(-50%); z-index: 5; width: 44px; height: 44px; border-radius: 50%; border: 1px solid rgba(255,255,255,.3); background: rgba(0,0,0,.35); color: #fff; backdrop-filter: blur(8px); cursor: pointer; display: flex; align-items: center; justify-content: center; transition: background .15s, opacity .2s; }
.sl-arrow:hover { background: rgba(193,18,31,.85); }
.sl-arrow.prev { left: 16px; } .sl-arrow.next { right: 16px; }
@media (hover: hover) { .sl .sl-arrow { opacity: 0; } .sl:hover .sl-arrow, .sl-arrow:focus-visible { opacity: 1; } }
@media (max-width: 640px) { .sl-arrow { display: none; } .sl-body { padding: 20px 20px 42px; } .sl-desc { display: none; } }

.sl-dots { position: absolute; left: 32px; right: 32px; bottom: 14px; z-index: 5; display: flex; gap: 8px; align-items: center; }
.sl-dot { flex: 1; max-width: 72px; height: 18px; padding: 0; border: none; background: none; cursor: pointer; display: flex; align-items: center; }
.sl-dot span { position: relative; display: block; width: 100%; height: 4px; border-radius: 4px; background: rgba(255,255,255,.3); overflow: hidden; }
.sl-dot i { position: absolute; inset: 0; background: #fff; transform-origin: left; transform: scaleX(0); }
.sl-dot.done i { transform: scaleX(1); }
.sl-dot.active i { animation: slProgress ${SLIDE_MS}ms linear forwards; animation-play-state: var(--sl-state, running); }
.sl-dot.static.active i { animation: none; transform: scaleX(1); }
@keyframes slProgress { to { transform: scaleX(1); } }
.sl-toggle { margin-left: auto; width: 28px; height: 28px; border-radius: 50%; border: none; background: rgba(255,255,255,.2); color: #fff; cursor: pointer; display: flex; align-items: center; justify-content: center; font-size: 12px; }
.sl-toggle:hover { background: rgba(255,255,255,.35); }

/* ---------- Карточки ---------- */
.my-cover { position: relative; overflow: hidden; background: #f3f4f6; cursor: pointer; }
.my-cover-bg { position: absolute; inset: -20px; width: calc(100% + 40px); height: calc(100% + 40px); object-fit: cover; filter: blur(24px) brightness(.95); }
.my-cover-img { position: relative; z-index: 1; display: block; width: 100%; height: 100%; object-fit: contain; transition: transform .6s ease; }
.my-cover:hover .my-cover-img { transform: scale(1.03); }
.my-cover-badge { position: absolute; top: 12px; left: 12px; z-index: 3; }
.my-play { position: absolute; inset: 0; z-index: 3; display: flex; align-items: center; justify-content: center; pointer-events: none; }
.my-play span { width: 56px; height: 56px; border-radius: 50%; display: flex; align-items: center; justify-content: center; background: rgba(255,255,255,.92); color: #c1121f; font-size: 26px; box-shadow: 0 8px 24px rgba(0,0,0,.3); }

.my-foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 16px; padding-top: 14px; border-top: 1px solid #f3f4f6; }
.my-foot-actions { display: flex; align-items: center; gap: 6px; }
.my-readlink { display: inline-flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 700; color: #c1121f; }
.my-readlink:hover { color: #8b0000; }
.my-readlink .anticon { transition: transform .2s; }
.my-readlink:hover .anticon { transform: translateX(4px); }

.my-text.ant-input { padding: 12px 14px; border-radius: 12px; font-size: 14px; line-height: 1.7; resize: vertical; white-space: pre-wrap; }
.my-text.ant-input:focus, .my-text.ant-input-focused { border-color: #c1121f; box-shadow: 0 0 0 3px rgba(193,18,31,.12); }
.ant-input-textarea-show-count::after { font-size: 12px; color: #9ca3af; }

.my-title { transition: color .2s; }
.my-item:hover .my-title { color: #c1121f; }
.my-date { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; color: #9ca3af; }

@media (prefers-reduced-motion: reduce) {
  .sl-track { transition: none; }
  .sl-badge { animation: none; }
}
`;

/* ============ Слайдер ============ */
const Slider = ({ items, onEdit, onDelete, onPreview }) => {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [manualStop, setManualStop] = useState(false);
  const touchX = useRef(null);
  const count = items.length;

  const reduceMotion = useMemo(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
    [],
  );
  const autoplay = count > 1 && !reduceMotion && !manualStop;

  const go = useCallback((i) => setIndex(((i % count) + count) % count), [count]);
  const next = useCallback(() => go(index + 1), [go, index]);
  const prev = useCallback(() => go(index - 1), [go, index]);

  // если список поменялся (удалили / добавили) — не выходим за границы
  useEffect(() => {
    setIndex((i) => (i >= count ? 0 : i));
  }, [count]);

  const onKeyDown = (e) => {
    if (e.key === "ArrowRight") next();
    if (e.key === "ArrowLeft") prev();
  };
  const onTouchStart = (e) => (touchX.current = e.touches[0].clientX);
  const onTouchEnd = (e) => {
    if (touchX.current == null) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    if (Math.abs(dx) > 50) (dx < 0 ? next : prev)();
    touchX.current = null;
  };

  return (
    <section
      className="sl"
      role="region"
      aria-roledescription="carousel"
      aria-label="Мои последние статьи"
      tabIndex={0}
      onKeyDown={onKeyDown}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      style={{ "--sl-state": paused ? "paused" : "running" }}
    >
      <div className="sl-track" style={{ transform: `translateX(-${index * 100}%)` }}>
        {items.map((a, i) => {
          const cover = getFileUrl(a.cover_url);
          const video = getFileUrl(a.video_url);
          return (
            <article
              key={a.id}
              className="sl-slide"
              aria-hidden={i !== index}
              aria-label={`${i + 1} из ${count}`}
            >
              {cover ? (
                <>
                  <img src={cover} alt="" aria-hidden className="sl-bg" />
                  <img
                    src={cover}
                    alt={a.title}
                    className="sl-img"
                    loading={i === 0 ? "eager" : "lazy"}
                    onClick={() => onPreview(a)}
                    onError={(e) => (e.currentTarget.style.display = "none")}
                  />
                </>
              ) : video ? (
                <video
                  src={video}
                  className="sl-img"
                  style={{ objectFit: "cover" }}
                  muted
                  preload="metadata"
                  onClick={() => onPreview(a)}
                />
              ) : (
                <div className="sl-empty">
                  <ReadOutlined />
                </div>
              )}

              <div className="sl-shade" />

              {video && (
                <div className="sl-play">
                  <span>
                    <PlayCircleOutlined />
                  </span>
                </div>
              )}

              {/* маленькие кнопки управления */}
              <div className="sl-tools">
                <button
                  type="button"
                  className="my-mini glass"
                  onClick={() => onEdit(a)}
                  tabIndex={i === index ? 0 : -1}
                >
                  <EditOutlined /> Изменить
                </button>
                <Popconfirm
                  title="Удалить статью?"
                  description="Это действие нельзя отменить."
                  okText="Удалить"
                  cancelText="Отмена"
                  okButtonProps={{ danger: true }}
                  onConfirm={() => onDelete(a.id)}
                >
                  <button
                    type="button"
                    className="my-mini glass del icon"
                    title="Удалить"
                    tabIndex={i === index ? 0 : -1}
                  >
                    <DeleteOutlined />
                  </button>
                </Popconfirm>
              </div>

              <div className="sl-body">
                <div className="sl-meta">
                  {isFresh(a.created_at) && (
                    <span className="sl-badge">
                      <ThunderboltFilled /> Новое
                    </span>
                  )}
                  {video && (
                    <span className="sl-badge video">
                      <VideoCameraOutlined /> Видео
                    </span>
                  )}
                  {a.created_at && (
                    <span>
                      <CalendarOutlined /> {formatDate(a.created_at)}
                    </span>
                  )}
                </div>
                <h2 className="sl-title">{a.title}</h2>
                {a.description && <p className="sl-desc">{a.description}</p>}
                {/* ИСПРАВЛЕНО: остаёмся в разделе «Мои статьи» */}
                <Link
                  to={`/my-articles/${a.id}`}
                  className="sl-cta"
                  tabIndex={i === index ? 0 : -1}
                >
                  Читать <ArrowRightOutlined />
                </Link>
              </div>
            </article>
          );
        })}
      </div>

      {count > 1 && (
        <>
          <button className="sl-arrow prev" onClick={prev} aria-label="Назад">
            <LeftOutlined />
          </button>
          <button className="sl-arrow next" onClick={next} aria-label="Вперёд">
            <RightOutlined />
          </button>

          <div className="sl-dots">
            {items.map((a, i) => (
              <button
                key={a.id}
                className={`sl-dot ${i < index ? "done" : ""} ${
                  i === index ? "active" : ""
                } ${autoplay ? "" : "static"}`}
                onClick={() => go(i)}
                aria-label={`Слайд ${i + 1}`}
                aria-current={i === index}
              >
                <span>
                  <i
                    key={i === index ? `a-${index}` : `n-${i}`}
                    onAnimationEnd={i === index && autoplay ? next : undefined}
                  />
                </span>
              </button>
            ))}
            <button
              className="sl-toggle"
              onClick={() => setManualStop((v) => !v)}
              aria-label={manualStop ? "Включить автопрокрутку" : "Остановить автопрокрутку"}
            >
              {manualStop ? <CaretRightOutlined /> : <PauseOutlined />}
            </button>
          </div>
        </>
      )}
    </section>
  );
};

const MyArticles = () => {
  // ===== STORES =====
  const {
    profile,
    loading,
    error,
    fetchMyProfile,
    editMyArticle,
    removeMyArticle,
    updateMyArticleFiles,
  } = useProfileStore();
  const { addArticle, fetchArticleById } = useArticlesStore();
  const account = useAccountStore((st) => st.user);

  // Имя того, кто вошёл в систему (profile.login может быть адресом сервера — его не показываем)
  const isUrl = (v) => typeof v === "string" && /^https?:\/\//i.test(v);
  const displayName =
    [
      account?.userName,
      account?.username,
      account?.fullName,
      account?.name,
      account?.login,
      account?.email,
      profile?.userName,
      profile?.fullName,
      profile?.name,
      profile?.login,
    ].find((v) => v && !isUrl(v)) || "Пользователь";

  // ===== LOCAL STATE =====
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [text, setText] = useState("");
  const [image, setImage] = useState(null);
  const [video, setVideo] = useState(null);
  const [search, setSearch] = useState("");
  const [preview, setPreview] = useState(null);
  const [saving, setSaving] = useState(false);
  const [textLoading, setTextLoading] = useState(false);
  const editingIdRef = useRef(null); // чтобы поздний ответ не попал не в ту статью
  const [showTop, setShowTop] = useState(false);
  const scrollRef = useRef(null);

  // ===== PREVIEW URLS (с очисткой, чтобы не было утечек памяти) =====
  const imagePreview = useMemo(() => (image ? URL.createObjectURL(image) : null), [image]);
  const videoPreview = useMemo(() => (video ? URL.createObjectURL(video) : null), [video]);
  useEffect(() => () => imagePreview && URL.revokeObjectURL(imagePreview), [imagePreview]);
  useEffect(() => () => videoPreview && URL.revokeObjectURL(videoPreview), [videoPreview]);

  // ===== FETCH =====
  useEffect(() => {
    fetchMyProfile();
  }, [fetchMyProfile]);

  // ===== SORT (новые сверху) + FILTER =====
  const articles = useMemo(() => {
    const list = Array.isArray(profile?.articles) ? [...profile.articles] : [];
    return list.sort((a, b) => {
      const da = a.created_at ? new Date(a.created_at).getTime() : 0;
      const db = b.created_at ? new Date(b.created_at).getTime() : 0;
      if (db !== da) return db - da;
      return Number(b.id) - Number(a.id);
    });
  }, [profile]);

  const filteredArticles = useMemo(() => {
    const q = search.toLowerCase();
    return articles.filter(
      (a) =>
        a.title?.toLowerCase().includes(q) ||
        a.description?.toLowerCase().includes(q),
    );
  }, [articles, search]);

  // В слайдер — самые свежие (пока нет поиска). Остальные — в сетку.
  const heroItems = !search ? filteredArticles.slice(0, HERO_COUNT) : [];
  const rest = !search ? filteredArticles.slice(HERO_COUNT) : filteredArticles;

  // ===== HELPERS =====
  const onScroll = (e) => setShowTop(e.currentTarget.scrollTop > 300);
  const scrollTop = () => scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setText("");
    setImage(null);
    setVideo(null);
    setEditingArticle(null);
    setTextLoading(false);
    editingIdRef.current = null;
  };

  const openCreateModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const pickText = (a) => a?.text ?? a?.content ?? a?.body ?? "";

  const openEditModal = async (article) => {
    editingIdRef.current = article.id;
    setEditingArticle(article);
    setTitle(article.title || "");
    setDescription(article.description || "");
    setText(pickText(article)); // если в списке текст уже есть — покажем сразу
    setImage(null);
    setVideo(null);
    setIsModalOpen(true);

    // В списке статей полного текста нет — запрашиваем статью по id
    setTextLoading(true);
    try {
      const full = await fetchArticleById(article.id);
      if (editingIdRef.current !== article.id) return; // окно уже закрыли / открыли другую
      const fullText = pickText(full);
      // не затираем то, что человек уже успел напечатать
      setText((cur) => (cur ? cur : fullText));
      setEditingArticle((cur) => (cur && cur.id === article.id ? { ...cur, ...full } : cur));
    } catch (err) {
      console.error(err);
      if (editingIdRef.current === article.id) {
        message.error("Не удалось загрузить текст статьи");
      }
    } finally {
      if (editingIdRef.current === article.id) setTextLoading(false);
    }
  };

  const closeModal = () => {
    setIsModalOpen(false);
    resetForm();
  };

  // ===== SAVE =====
  const handleSave = async () => {
    if (!title.trim() || !description.trim() || !text.trim()) {
      message.error("Заполните все обязательные поля");
      return;
    }

    setSaving(true);
    try {
      if (editingArticle) {
        await editMyArticle(editingArticle.id, {
          title: title.trim(),
          description: description.trim(),
          text: text.trim(),
          status: "published",
        });
        if (image || video) {
          const fileData = new FormData();
          if (image) fileData.append("cover", image);
          if (video) fileData.append("video", video);
          await updateMyArticleFiles(editingArticle.id, fileData);
        }
        message.success("Статья обновлена");
      } else {
        const formData = new FormData();
        formData.append("title", title.trim());
        formData.append("description", description.trim());
        formData.append("text", text.trim());
        formData.append("status", "published");
        if (image) formData.append("cover", image);
        if (video) formData.append("video", video);
        await addArticle(formData);
        message.success("Статья создана");
      }

      closeModal();
      await fetchMyProfile();
      scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      console.error(err);
      message.error(err.response?.data?.error || "Не удалось сохранить статью");
    } finally {
      setSaving(false);
    }
  };

  // ===== DELETE =====
  const handleDelete = async (id) => {
    try {
      await removeMyArticle(id);
      message.success("Статья удалена");
      await fetchMyProfile();
    } catch (err) {
      console.error(err);
      message.error(err.response?.data?.error || "Не удалось удалить статью");
    }
  };

  // ===== UPLOAD =====
  const handleImageUpload = (file) => {
    if (!file.type.startsWith("image/")) {
      message.error("Можно загружать только изображения");
      return Upload.LIST_IGNORE;
    }
    if (file.size / 1024 / 1024 > 5) {
      message.error("Размер изображения не должен превышать 5 MB");
      return Upload.LIST_IGNORE;
    }
    setImage(file);
    return false;
  };

  // eslint-disable-next-line no-unused-vars
  const handleVideoUpload = (file) => {
    if (!file.type.startsWith("video/")) {
      message.error("Можно загружать только видео");
      return Upload.LIST_IGNORE;
    }
    if (file.size / 1024 / 1024 > 100) {
      message.error("Размер видео не должен превышать 100 MB");
      return Upload.LIST_IGNORE;
    }
    setVideo(file);
    return false;
  };

  const openPreview = (article) => {
    const coverUrl = getFileUrl(article.cover_url);
    const videoUrl = getFileUrl(article.video_url);
    if (videoUrl) setPreview({ type: "video", url: videoUrl });
    else if (coverUrl) setPreview({ type: "image", url: coverUrl });
  };

  // ===== MEDIA ОБЫЧНОЙ КАРТОЧКИ =====
  const renderMedia = (article) => {
    const coverUrl = getFileUrl(article.cover_url);
    const videoUrl = getFileUrl(article.video_url);

    return (
      <div className="my-cover h-52 w-full" onClick={() => openPreview(article)}>
        {isFresh(article.created_at) && (
          <span className="sl-badge my-cover-badge">
            <ThunderboltFilled /> Новое
          </span>
        )}

        {coverUrl ? (
          <>
            <img src={coverUrl} alt="" aria-hidden className="my-cover-bg" />
            <img
              src={coverUrl}
              alt={article.title}
              className="my-cover-img"
              onError={(e) => (e.currentTarget.style.display = "none")}
            />
          </>
        ) : videoUrl ? (
          <video src={videoUrl} className="h-full w-full object-cover" muted preload="metadata" />
        ) : (
          <div className="flex h-full items-center justify-center bg-gradient-to-br from-red-50 to-gray-100 text-red-200">
            <ReadOutlined className="text-5xl" />
          </div>
        )}

        {videoUrl && (
          <>
            <div className="my-play">
              <span>
                <PlayCircleOutlined />
              </span>
            </div>
            <div className="absolute bottom-3 left-3 z-[3] flex items-center gap-2 rounded-full bg-black/60 px-3 py-1 text-xs text-white backdrop-blur">
              <VideoCameraOutlined /> Видео
            </div>
          </>
        )}
      </div>
    );
  };

  // ===== ERROR =====
  if (error && !profile) {
    return (
      <div className="p-6">
        <div className="rounded-2xl bg-red-50 p-5 text-red-500">
          <p className="font-semibold">Ошибка загрузки профиля:</p>
          <pre className="mt-2 whitespace-pre-wrap">
            {typeof error === "string" ? error : JSON.stringify(error, null, 2)}
          </pre>
        </div>
      </div>
    );
  }

  // ===== RENDER =====
  return (
    <div className="flex flex-col" style={{ height: "calc(100vh - 170px)", minHeight: 480 }}>
      <style>{css}</style>

      {/* ШАПКА — закреплена сверху */}
      <div className="relative mb-5 flex-shrink-0 overflow-hidden rounded-3xl bg-gradient-to-br from-[#8b0000] via-[#a50f1a] to-[#c1121f] p-7 text-white shadow-lg">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-24 right-32 h-56 w-56 rounded-full bg-white/5" />

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <div className="my-user mb-3">
              <span className="my-user-ava">
                <UserOutlined />
              </span>
              <span className="my-user-name">{displayName}</span>
            </div>
            <h1 className="m-0 text-4xl font-extrabold tracking-tight text-white">Мои статьи</h1>
            <p className="mt-2 max-w-md text-white/80">
              Публикуйте новости и материалы для коллег, редактируйте и управляйте ими в одном месте.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="my-stat">
              <b>{articles.length}</b>
              <span>всего статей</span>
            </div>
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder="Поиск по моим статьям..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="my-search w-full sm:w-72"
            />
            <button type="button" className="my-add" onClick={openCreateModal}>
              <span className="plus">
                <PlusOutlined />
              </span>
              Добавить статью
            </button>
          </div>
        </div>
      </div>

      {/* ПРОКРУЧИВАЕМАЯ ОБЛАСТЬ */}
      <div className="relative min-h-0 flex-1">
        <div ref={scrollRef} onScroll={onScroll} className="my-scroll h-full overflow-y-auto pr-2">
          {loading && (
            <div className="mb-6 flex justify-center">
              <Spin />
            </div>
          )}

          {/* EMPTY */}
          {!loading && filteredArticles.length === 0 && (
            <div className="rounded-3xl border border-dashed border-gray-200 bg-gray-50 p-14 text-center">
              <Empty description={search ? "Статьи не найдены" : "У вас пока нет статей"} />
              {!search && (
                <Button
                  type="primary"
                  danger
                  className="mt-4"
                  icon={<PlusOutlined />}
                  onClick={openCreateModal}
                >
                  Создать первую статью
                </Button>
              )}
            </div>
          )}

          {/* СЛАЙДЕР */}
          {!loading && heroItems.length > 0 && (
            <Slider
              items={heroItems}
              onEdit={openEditModal}
              onDelete={handleDelete}
              onPreview={openPreview}
            />
          )}

          {/* СЕТКА */}
          {!loading && rest.length > 0 && (
            <>
              <h3 className="mb-4 text-lg font-bold text-gray-800">
                {search ? `Найдено: ${rest.length}` : "Другие статьи"}
              </h3>
              <div className="grid grid-cols-1 gap-6 pb-6 md:grid-cols-2 xl:grid-cols-3">
                {rest.map((article) => (
                  <div
                    key={article.id}
                    className="my-item flex flex-col overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-gray-100 transition duration-300 hover:-translate-y-1 hover:shadow-xl"
                  >
                    {renderMedia(article)}

                    <div className="flex flex-1 flex-col p-5">
                      {article.created_at && (
                        <span className="my-date mb-2">
                          <CalendarOutlined /> {formatDate(article.created_at)}
                        </span>
                      )}
                      <h3 className="my-title line-clamp-2 text-lg font-bold leading-snug text-gray-900">
                        {article.title}
                      </h3>
                      <p className="mt-2 line-clamp-3 flex-1 text-sm leading-6 text-gray-600">
                        {article.description || "Описание отсутствует"}
                      </p>

                      <div className="my-foot">
                        {/* ИСПРАВЛЕНО: остаёмся в разделе «Мои статьи» */}
                        <Link to={`/my-articles/${article.id}`} className="my-readlink">
                          Читать <ArrowRightOutlined />
                        </Link>

                        <div className="my-foot-actions">
                          <button
                            type="button"
                            className="my-mini edit"
                            onClick={() => openEditModal(article)}
                          >
                            <EditOutlined /> Изменить
                          </button>
                          <Popconfirm
                            title="Удалить статью?"
                            description="Это действие нельзя отменить."
                            okText="Удалить"
                            cancelText="Отмена"
                            okButtonProps={{ danger: true }}
                            onConfirm={() => handleDelete(article.id)}
                          >
                            <button type="button" className="my-mini del icon" title="Удалить">
                              <DeleteOutlined />
                            </button>
                          </Popconfirm>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* КНОПКА «НАВЕРХ» */}
        {showTop && (
          <button
            onClick={scrollTop}
            title="Наверх"
            className="absolute bottom-4 right-6 flex h-11 w-11 items-center justify-center rounded-full border-none bg-gradient-to-br from-[#ef4444] to-[#c1121f] text-white shadow-lg transition hover:scale-110"
            style={{ cursor: "pointer" }}
          >
            <UpOutlined />
          </button>
        )}
      </div>

      {/* MODAL CREATE / EDIT */}
      <Modal
        title={editingArticle ? "Редактировать статью" : "Добавить статью"}
        open={isModalOpen}
        onCancel={closeModal}
        onOk={handleSave}
        okText={editingArticle ? "Сохранить" : "Создать"}
        okButtonProps={{ danger: true, disabled: textLoading }}
        cancelText="Отмена"
        centered
        width={700}
        confirmLoading={saving}
      >
        <div className="flex flex-col gap-5 py-2">
          <div>
            <label className="mb-1 block text-sm font-medium">
              Название <span className="text-red-500">*</span>
            </label>
            <Input
              size="large"
              placeholder="Введите название"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">
              Описание <span className="text-red-500">*</span>
            </label>
            <Input.TextArea
              rows={3}
              placeholder="Краткое описание"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">
              Текст статьи <span className="text-red-500">*</span>
              {textLoading && <Spin size="small" className="ml-2" />}
            </label>
            <Input.TextArea
              className="my-text"
              autoSize={{ minRows: 8, maxRows: 18 }}
              showCount
              disabled={textLoading}
              placeholder={textLoading ? "Загрузка текста..." : "Полный текст статьи"}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {/* COVER */}
            <div>
              <label className="mb-2 block text-sm font-medium">Обложка</label>
              <Upload
                beforeUpload={handleImageUpload}
                maxCount={1}
                accept="image/*"
                showUploadList={false}
              >
                <Button icon={<UploadOutlined />}>Выбрать изображение</Button>
              </Upload>
              {imagePreview ? (
                <div className="mt-3">
                  <p className="mb-1 text-xs text-gray-500">Новая обложка</p>
                  <img src={imagePreview} alt="Preview" className="h-40 w-full rounded-2xl object-cover" />
                </div>
              ) : (
                editingArticle?.cover_url && (
                  <div className="mt-3">
                    <p className="mb-1 text-xs text-gray-500">Текущая обложка</p>
                    <img
                      src={getFileUrl(editingArticle.cover_url)}
                      alt="Текущая обложка"
                      className="h-40 w-full cursor-pointer rounded-2xl object-cover"
                      onClick={() =>
                        setPreview({ type: "image", url: getFileUrl(editingArticle.cover_url) })
                      }
                    />
                  </div>
                )
              )}
            </div>

            {/* VIDEO */}
            {/* <div>
              <label className="mb-2 block text-sm font-medium">Видео</label>
              <Upload
                beforeUpload={handleVideoUpload}
                maxCount={1}
                accept="video/*"
                showUploadList={false}
              >
                <Button icon={<VideoCameraOutlined />}>Выбрать видео</Button>
              </Upload>
              {videoPreview ? (
                <div className="mt-3">
                  <p className="mb-1 text-xs text-gray-500">Новое видео</p>
                  <video src={videoPreview} controls className="h-40 w-full rounded-2xl bg-black" />
                </div>
              ) : (
                editingArticle?.video_url && (
                  <div className="mt-3">
                    <p className="mb-1 text-xs text-gray-500">Текущее видео</p>
                    <video
                      src={getFileUrl(editingArticle.video_url)}
                      controls
                      preload="metadata"
                      className="h-40 w-full rounded-2xl bg-black"
                    />
                  </div>
                )
              )}
            </div> */}
          </div>
        </div>
      </Modal>

      {/* PREVIEW MODAL */}
      <Modal
        open={!!preview}
        footer={null}
        onCancel={() => setPreview(null)}
        centered
        destroyOnClose
        width={preview?.type === "video" ? 1000 : 900}
        styles={{ body: { padding: 0 } }}
      >
        {preview?.type === "image" && (
          <div className="flex max-h-[80vh] items-center justify-center bg-black">
            <img src={preview.url} alt="Большой просмотр" className="max-h-[80vh] max-w-full object-contain" />
          </div>
        )}
        {preview?.type === "video" && (
          <div className="flex max-h-[80vh] items-center justify-center bg-black">
            <video src={preview.url} controls autoPlay className="max-h-[80vh] w-full" />
          </div>
        )}
      </Modal>
    </div>
  );
};

export default MyArticles;