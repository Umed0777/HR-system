import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { Button, Input, Popconfirm, Spin, Empty, message } from "antd";
import {
  ArrowLeftOutlined,
  CalendarOutlined,
  EditOutlined,
  DeleteOutlined,
  SendOutlined,
  MessageOutlined,
  ClockCircleOutlined,
  VideoCameraOutlined,
  RollbackOutlined,
  CloseOutlined,
} from "@ant-design/icons";
import {
  getComments,
  createComment,
  deleteComment,
} from "../services/api.service.articles";
import { useArticlesStore } from "../store/useArticles";
import { ArticleFormModal } from "./ArticleFormModal";

const API_URL = import.meta.env.VITE_API_ARTICLES;

const getFileUrl = (url) => {
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return `${API_URL}/${url.replace(/^\/+/, "")}`;
};

const formatDate = (date) =>
  date
    ? new Date(date).toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" })
    : "";

const readRoles = () => {
  try {
    return JSON.parse(localStorage.getItem("roles") || "[]");
  } catch {
    return [];
  }
};

const toList = (res) => (Array.isArray(res) ? res : res?.items || res?.data || res?.comments || []);

// сколько комментариев всего (вместе с ответами)
const countComments = (list) =>
  list.reduce(
    (sum, c) => sum + 1 + countComments(c.children || c.replies || []),
    0
  );

// примерное время чтения
const readingMinutes = (text) => {
  const words = String(text || "").trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 180));
};

/*
  Дизайн-система страницы
  ─ бумага:  #fbf8f6   чернила: #1c1517   приглушённый: #6e6366
  ─ бренд:   #b3121f   тёмный бренд: #7f0d16   светлый тон: #fbebec
  ─ линия:   #ece3e0
  Шрифты: Literata (заголовок, лид, текст статьи) + Inter (интерфейс)
*/
const css = `
@import url("https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Literata:opsz,wght@7..72,400;7..72,500;7..72,700;7..72,800&display=swap&subset=cyrillic");

.ad-page {
  --ink: #1c1517;
  --muted: #6e6366;
  --faint: #9d9295;
  --brand: #b3121f;
  --brand-dark: #7f0d16;
  --brand-tint: #fbebec;
  --line: #ece3e0;
  --paper: #fbf8f6;
  --serif: "Literata", Georgia, "Times New Roman", serif;
  --sans: "Inter", system-ui, -apple-system, "Segoe UI", sans-serif;
  font-family: var(--sans);
  color: var(--ink);
}
.ad-page button:focus-visible { outline: 2px solid var(--brand); outline-offset: 2px; }

/* ---------- Прогресс чтения ---------- */
.ad-progress { position: fixed; top: 0; left: 0; right: 0; height: 3px; z-index: 50; background: var(--brand); transform: scaleX(0); transform-origin: left; will-change: transform; pointer-events: none; }

/* ---------- Кнопка «назад» ---------- */
.ad-back { display: inline-flex; align-items: center; gap: 8px; padding: 8px 14px 8px 10px; margin-left: -10px; border: none; border-radius: 10px; background: transparent; cursor: pointer; font: 600 14px/1 var(--sans); color: var(--muted); transition: color .15s, background .15s; }
.ad-back:hover { color: var(--brand); background: var(--brand-tint); }

/* ---------- Обложка / видео ---------- */
.ad-hero { position: relative; overflow: hidden; border-radius: 24px 24px 0 0; background: #1c1517; }
.ad-hero-bg { position: absolute; inset: -40px; width: calc(100% + 80px); height: calc(100% + 80px); object-fit: cover; filter: blur(36px) brightness(.6) saturate(1.15); }
.ad-hero-inner { position: relative; z-index: 1; display: flex; align-items: center; justify-content: center; height: clamp(240px, 46vh, 460px); }
.ad-hero-img { max-width: 100%; max-height: 100%; object-fit: contain; box-shadow: 0 24px 48px -16px rgba(0,0,0,.55); }
.ad-hero-video { width: 100%; height: 100%; background: #000; }

/* ---------- Статья ---------- */
.ad-card { background: #fff; border: 1px solid var(--line); border-top: none; border-radius: 0 0 24px 24px; }
.ad-card.no-hero { border-top: 4px solid var(--brand); border-radius: 24px; }
.ad-body { padding: 32px 22px 44px; }
@media (min-width: 768px) { .ad-body { padding: 52px 56px 72px; } }

.ad-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 22px; margin-bottom: 22px; font-size: 13.5px; font-weight: 500; color: var(--muted); }
.ad-meta span { display: inline-flex; align-items: center; gap: 7px; }
.ad-meta .anticon { color: var(--brand); font-size: 14px; }

.ad-title { max-width: 760px; margin: 0; font-family: var(--serif); font-size: clamp(30px, 4.4vw, 34px); line-height: 1.12; font-weight: 800; letter-spacing: -.02em; color: var(--ink); text-wrap: balance; word-break: break-word; }
.ad-lead { max-width: 700px; margin: 24px 0 0; padding-left: 20px; border-left: 3px solid var(--brand); font-family: var(--serif); font-size: clamp(18px, 2vw, 18px); line-height: 1.6; color: var(--muted); }
.ad-divider { max-width: 700px; height: 1px; margin: 40px 0; background: var(--line); }
.ad-text { max-width: 700px; font-family: var(--serif); font-size: 14px; line-height: 1.85; color: #2a2123; }
.ad-text p { margin: 0 0 1.3em; white-space: pre-line; word-break: break-word; }
.ad-text p:last-child { margin-bottom: 0; }
@media (max-width: 600px) { .ad-text { font-size: 17.5px; line-height: 1.8; } }

/* ---------- Комментарии ---------- */
.ad-comments { margin-top: 32px; padding: 28px 22px 32px; border-radius: 24px; background: #fff; border: 1px solid var(--line); }
@media (min-width: 768px) { .ad-comments { padding: 40px 56px 48px; } }
.ad-comments-inner { max-width: 700px; }
.ad-comments-title { display: flex; align-items: center; gap: 12px; margin: 0 0 24px; font-family: var(--serif); font-size: 26px; font-weight: 700; letter-spacing: -.01em; color: var(--ink); }
.ad-count { min-width: 30px; height: 26px; padding: 0 9px; border-radius: 999px; display: inline-flex; align-items: center; justify-content: center; font: 700 13px/1 var(--sans); color: var(--brand); background: var(--brand-tint); }

.ad-reply-banner { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px; padding: 9px 14px; border-radius: 10px; font-size: 13.5px; color: var(--brand-dark); background: var(--brand-tint); }
.ad-reply-banner button { display: inline-flex; align-items: center; gap: 6px; border: none; background: transparent; cursor: pointer; font: 600 13px/1 var(--sans); color: var(--brand); }

.ad-composer { padding: 12px 14px 12px; border-radius: 16px; background: var(--paper); border: 1px solid var(--line); transition: border-color .15s, box-shadow .15s, background .15s; }
.ad-composer:focus-within { background: #fff; border-color: var(--brand); box-shadow: 0 0 0 4px rgba(179,18,31,.1); }
.ad-composer .ant-input { background: transparent; border: none; box-shadow: none; padding: 4px 2px; font: 400 15.5px/1.6 var(--sans); color: var(--ink); resize: none; }
.ad-composer-foot { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 6px; }
.ad-hint { font-size: 12.5px; color: var(--faint); }
.ad-send { display: inline-flex; align-items: center; gap: 8px; height: 38px; padding: 0 18px; border: none; border-radius: 10px; cursor: pointer; font: 600 14px/1 var(--sans); color: #fff; background: var(--brand); transition: background .15s, opacity .15s; }
.ad-send:hover:not(:disabled) { background: var(--brand-dark); }
.ad-send:disabled { opacity: .45; cursor: not-allowed; }

.ad-avatar { flex-shrink: 0; width: 38px; height: 38px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font: 700 15px/1 var(--sans); color: var(--brand); background: var(--brand-tint); }
.ad-avatar.sm { width: 30px; height: 30px; font-size: 12.5px; }
.ad-comment { display: flex; gap: 12px; padding: 14px 0; }
.ad-comment-main { flex: 1; min-width: 0; }
.ad-author { font-weight: 600; font-size: 14.5px; color: var(--ink); }
.ad-cdate { margin-left: 8px; font-size: 12.5px; color: var(--faint); }
.ad-ctext { margin: 4px 0 6px; white-space: pre-wrap; word-break: break-word; font-size: 15.5px; line-height: 1.65; color: #342b2e; }
.ad-actions { display: flex; align-items: center; gap: 4px; margin-left: -8px; }
.ad-act { display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 8px; border: none; border-radius: 8px; background: transparent; cursor: pointer; font: 600 12.5px/1 var(--sans); color: var(--muted); transition: color .15s, background .15s; }
.ad-act:hover { color: var(--brand); background: var(--brand-tint); }
.ad-thread { margin-left: 19px; padding-left: 18px; border-left: 2px solid var(--line); }
.ad-list > .ad-item + .ad-item { border-top: 1px solid var(--line); }

@media (prefers-reduced-motion: reduce) {
  .ad-page * { transition: none !important; }
}
`;

// ---------- один комментарий (рекурсивно, с ответами) ----------
const CommentItem = ({ comment, canManage, onReply, onDelete, depth = 0 }) => {
  const children = comment.children || comment.replies || [];
  const author = comment.login || comment.author || comment.user || "Пользователь";
  const body = comment.text || comment.content || "";
  const letter = String(author).trim().charAt(0).toUpperCase() || "?";

  return (
    <div className={depth > 0 ? "ad-thread" : "ad-item"}>
      <div className="ad-comment">
        <div className={`ad-avatar ${depth > 0 ? "sm" : ""}`}>{letter}</div>
        <div className="ad-comment-main">
          <div>
            <span className="ad-author">{author}</span>
            {comment.created_at && (
              <span className="ad-cdate">{formatDate(comment.created_at)}</span>
            )}
          </div>
          <p className="ad-ctext">{body}</p>
          <div className="ad-actions">
            <button type="button" className="ad-act" onClick={() => onReply(comment)}>
              <RollbackOutlined /> Ответить
            </button>
            {canManage && (
              <Popconfirm
                title="Удалить комментарий?"
                okText="Удалить"
                cancelText="Отмена"
                okButtonProps={{ danger: true }}
                onConfirm={() => onDelete(comment.id)}
              >
                <button type="button" className="ad-act">
                  <DeleteOutlined /> Удалить
                </button>
              </Popconfirm>
            )}
          </div>
        </div>
      </div>

      {children.map((child) => (
        <CommentItem
          key={child.id}
          comment={child}
          canManage={canManage}
          onReply={onReply}
          onDelete={onDelete}
          depth={depth + 1}
        />
      ))}
    </div>
  );
};

export const ArticleDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const backTo = pathname.startsWith("/my-articles") ? "/my-articles" : "/article";

  const roles = useMemo(readRoles, []);
  const canManage = roles.includes("Admin") || roles.includes("SuperAdmin");

  const { article, fetchArticleById, removeArticle, clearArticle } =
    useArticlesStore();
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [commentText, setCommentText] = useState("");
  const [replyTo, setReplyTo] = useState(null);
  const [sending, setSending] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  const articleRef = useRef(null);
  const progressRef = useRef(null);

  const loadArticle = useCallback(async () => {
    try {
      await fetchArticleById(id);
    } catch (err) {
      console.error(err);
      message.error("Не удалось загрузить статью");
    } finally {
      setLoading(false);
    }
  }, [id, fetchArticleById]);

  const loadComments = useCallback(async () => {
    try {
      setComments(toList(await getComments(id)));
    } catch (err) {
      console.error(err);
    }
  }, [id]);

  useEffect(() => {
    setLoading(true);
    loadArticle();
    loadComments();
    return () => clearArticle();
  }, [loadArticle, loadComments, clearArticle]);

  // полоса прогресса чтения: от начала статьи до её конца
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = articleRef.current;
      const bar = progressRef.current;
      if (!el || !bar) return;
      const rect = el.getBoundingClientRect();
      const total = rect.height - window.innerHeight * 0.6;
      const passed = -rect.top + window.innerHeight * 0.1;
      const p = total > 0 ? Math.min(1, Math.max(0, passed / total)) : 0;
      bar.style.transform = `scaleX(${p})`;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [loading, article]);

  const handleSend = async () => {
    if (!commentText.trim() || sending) return;
    setSending(true);
    try {
      const payload = { text: commentText.trim() };
      if (replyTo) payload.parent_id = replyTo.id;
      await createComment(id, payload);
      setCommentText("");
      setReplyTo(null);
      loadComments();
    } catch (err) {
      console.error(err);
      message.error(err?.response?.data?.error || "Не удалось отправить комментарий");
    } finally {
      setSending(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      await deleteComment(commentId);
      message.success("Комментарий удалён");
      loadComments();
    } catch (err) {
      console.error(err);
      message.error(err?.response?.data?.error || "Не удалось удалить комментарий");
    }
  };

  // eslint-disable-next-line no-unused-vars
  const handleDeleteArticle = async () => {
    try {
      await removeArticle(id);
      message.success("Статья удалена");
      navigate(backTo);
    } catch (err) {
      console.error(err);
      message.error(err?.response?.data?.error || "Не удалось удалить статью");
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center p-20">
        <Spin size="large" />
      </div>
    );
  }

  if (!article) {
    return (
      <div className="p-10">
        <Empty description="Статья не найдена" />
        <div className="mt-4 text-center">
          <Button danger onClick={() => navigate(backTo)}>
            Назад к списку
          </Button>
        </div>
      </div>
    );
  }

  const cover = getFileUrl(article.cover_url);
  const video = getFileUrl(article.video_url);
  const hasHero = Boolean(video || cover);
  const paragraphs = String(article.text || "")
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  const totalComments = countComments(comments);

  return (
    <div className="ad-page mx-auto max-w-5xl pb-10">
      <style>{css}</style>
      <div className="ad-progress" ref={progressRef} aria-hidden />

      {/* ВЕРХНЯЯ ПАНЕЛЬ */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <button type="button" className="ad-back" onClick={() => navigate(backTo)}>
          <ArrowLeftOutlined /> Назад к списку
        </button>

        {/* {canManage && (
          <div className="flex gap-2">
            <Button danger type="primary" icon={<EditOutlined />} onClick={() => setEditOpen(true)}>
              Редактировать
            </Button>
            <Popconfirm
              title="Удалить статью?"
              description="Это действие нельзя отменить."
              okText="Удалить"
              cancelText="Отмена"
              okButtonProps={{ danger: true }}
              onConfirm={handleDeleteArticle}
            >
              <Button danger icon={<DeleteOutlined />}>
                Удалить
              </Button>
            </Popconfirm>
          </div>
        )} */}
      </div>

      {/* СТАТЬЯ */}
      <article ref={articleRef}>
        {hasHero && (
          <div className="ad-hero">
            {cover && <img src={cover} alt="" aria-hidden className="ad-hero-bg" />}
            <div className="ad-hero-inner">
              {video ? (
                <video
                  src={video}
                  poster={cover || undefined}
                  controls
                  playsInline
                  preload="metadata"
                  className="ad-hero-video"
                />
              ) : (
                <img src={cover} alt={article.title} className="ad-hero-img" />
              )}
            </div>
          </div>
        )}

        <div className={`ad-card ${hasHero ? "" : "no-hero"}`}>
          <div className="ad-body">
            <div className="ad-meta">
              {article.created_at && (
                <span>
                  <CalendarOutlined /> {formatDate(article.created_at)}
                </span>
              )}
              {paragraphs.length > 0 && (
                <span>
                  <ClockCircleOutlined /> {readingMinutes(article.text)} мин чтения
                </span>
              )}
              {video && (
                <span>
                  <VideoCameraOutlined /> Есть видео
                </span>
              )}
            </div>

            <h1 className="ad-title">{article.title}</h1>

            {article.description && <p className="ad-lead">{article.description}</p>}

            {paragraphs.length > 0 && (
              <>
                <div className="ad-divider" />
                <div className="ad-text">
                  {paragraphs.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </article>

      {/* КОММЕНТАРИИ */}
      <section className="ad-comments">
        <div className="ad-comments-inner">
          <h2 className="ad-comments-title">
            Комментарии
            <span className="ad-count">{totalComments}</span>
          </h2>

          {replyTo && (
            <div className="ad-reply-banner">
              <span>
                Ответ для: <b>{replyTo.login || replyTo.author || "пользователя"}</b>
              </span>
              <button type="button" onClick={() => setReplyTo(null)}>
                <CloseOutlined /> Отменить
              </button>
            </div>
          )}

          <div className="ad-composer">
            <Input.TextArea
              autoSize={{ minRows: 2, maxRows: 8 }}
              placeholder="Напишите комментарий..."
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) handleSend();
              }}
            />
            <div className="ad-composer-foot">
              <span className="ad-hint">Ctrl + Enter — отправить</span>
              <button
                type="button"
                className="ad-send"
                disabled={!commentText.trim() || sending}
                onClick={handleSend}
              >
                {sending ? <Spin size="small" /> : <SendOutlined />} Отправить
              </button>
            </div>
          </div>

          <div className="ad-list" style={{ marginTop: 24 }}>
            {comments.length === 0 ? (
              <Empty
                image={<MessageOutlined style={{ fontSize: 36, color: "#d8cdd0" }} />}
                description="Комментариев пока нет. Напишите первый!"
              />
            ) : (
              comments.map((c) => (
                <CommentItem
                  key={c.id}
                  comment={c}
                  canManage={canManage}
                  onReply={setReplyTo}
                  onDelete={handleDeleteComment}
                />
              ))
            )}
          </div>
        </div>
      </section>

      {canManage && (
        <ArticleFormModal
          open={editOpen}
          article={article}
          onClose={() => setEditOpen(false)}
          onSaved={loadArticle}
        />
      )}
    </div>
  );
};

export default ArticleDetail;