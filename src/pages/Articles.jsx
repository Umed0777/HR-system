import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Input, Empty, Spin, message } from "antd";
import {
  SearchOutlined,
  ReadOutlined,
  CalendarOutlined,
  PlayCircleOutlined,
  ArrowRightOutlined,
  LeftOutlined,
  RightOutlined,
  PauseOutlined,
  CaretRightOutlined,
  ThunderboltFilled,
} from "@ant-design/icons";
import { useArticlesStore } from "../store/useArticles";

const API_URL = import.meta.env.VITE_API_ARTICLES;
const SLIDE_MS = 6000; // время показа одного слайда
const HERO_COUNT = 5; // сколько новостей в большом слайдере

const getFileUrl = (url) => {
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return `${API_URL}/${url.replace(/^\/+/, "")}`;
};

const formatDate = (date) =>
  date
    ? new Date(date).toLocaleDateString("ru-RU", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "";

const isFresh = (date) =>
  date && Date.now() - new Date(date).getTime() < 7 * 24 * 3600 * 1000;

const css = `
/* ---------- Шапка «Новости»: белый → красный ---------- */
.news-hero {
  position: relative; overflow: hidden; border-radius: 24px; padding: 24px 28px;
  background:
    radial-gradient(120% 140% at 100% 0%, rgba(255,255,255,.22) 0%, rgba(255,255,255,0) 45%),
    linear-gradient(112deg, #ffffff 0%, #fff1f1 24%, #f4a1a1 50%, #d62839 76%, #8b0000 100%);
  box-shadow: 0 14px 34px -16px rgba(139,0,0,.45);
  border: 1px solid #fde2e2;
}
.news-hero::before {
  content: ""; position: absolute; inset: 0; pointer-events: none;
  background: repeating-linear-gradient(115deg, rgba(193,18,31,.05) 0 2px, transparent 2px 18px);
  -webkit-mask-image: linear-gradient(90deg, #000 0%, transparent 70%);
          mask-image: linear-gradient(90deg, #000 0%, transparent 70%);
}
.news-hero-blob { position: absolute; border-radius: 50%; pointer-events: none; }
.news-hero-blob.a { width: 260px; height: 260px; right: -60px; top: -90px; background: rgba(255,255,255,.18); }
.news-hero-blob.b { width: 200px; height: 200px; right: 180px; bottom: -110px; background: rgba(255,255,255,.12); }
.news-hero-blob.c { width: 180px; height: 180px; left: -50px; bottom: -90px; background: rgba(193,18,31,.08); }

.news-hero-title { margin: 0; font-size: 38px; font-weight: 800; letter-spacing: -.02em; color: #8b0000; }
.news-hero-sub { margin: 6px 0 0; max-width: 360px; font-size: 14px; line-height: 1.5; color: #6b1d24; }
.news-hero-count {
  margin-top: 12px; display: inline-flex; align-items: center; gap: 8px; padding: 4px 12px;
  border-radius: 999px; font-size: 12px; font-weight: 700; color: #c1121f;
  background: #fff; border: 1px solid #fecaca; box-shadow: 0 4px 12px -6px rgba(193,18,31,.4);
}

/* маленький поиск */
.news-search.ant-input-affix-wrapper {
  flex: 0 0 auto; width: 100%; max-width: 240px; height: 34px; padding: 0 12px; border-radius: 999px;
  background: #fff; border: 1px solid rgba(255,255,255,.9);
  box-shadow: 0 6px 16px -8px rgba(0,0,0,.45);
  transition: box-shadow .2s, max-width .25s;
}
.news-search.ant-input-affix-wrapper:hover { border-color: #fff; }
.news-search.ant-input-affix-wrapper-focused { max-width: 280px; box-shadow: 0 0 0 3px rgba(255,255,255,.45), 0 8px 18px -8px rgba(0,0,0,.5); }
.news-search .ant-input { font-size: 13px; background: transparent; }
.news-search .ant-input-prefix { margin-right: 8px; font-size: 13px; color: #c1121f; }
@media (max-width: 1023px) { .news-search.ant-input-affix-wrapper { max-width: 100%; } }

/* ---------- Большой слайдер ---------- */
.sl { position: relative; overflow: hidden; border-radius: 28px; background: #1f1214; box-shadow: 0 18px 40px -18px rgba(139,0,0,.45); touch-action: pan-y; }
.sl-track { display: flex; transition: transform .7s cubic-bezier(.22,.8,.24,1); will-change: transform; }
.sl-slide { position: relative; flex: 0 0 100%; min-width: 0; height: clamp(340px, 56vh, 540px); }
.sl-bg { position: absolute; inset: -30px; width: calc(100% + 60px); height: calc(100% + 60px); object-fit: cover; filter: blur(28px) brightness(.7); }
.sl-img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; }
.sl-empty { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #8d343a, #3b1519); color: rgba(255,255,255,.25); font-size: 72px; }
.sl-shade { position: absolute; inset: 0; background: linear-gradient(to top, rgba(20,6,8,.92) 0%, rgba(20,6,8,.55) 38%, rgba(20,6,8,0) 70%); pointer-events: none; }
.sl-body { position: absolute; left: 0; right: 0; bottom: 0; padding: 28px 32px 44px; color: #fff; display: flex; flex-direction: column; gap: 10px; }
.sl-title { margin: 0; max-width: 820px; font-size: clamp(22px, 3.2vw, 38px); line-height: 1.15; font-weight: 800; letter-spacing: -.01em; color: #fff; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.sl-desc { margin: 0; max-width: 680px; font-size: 15px; line-height: 1.6; color: rgba(255,255,255,.82); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.sl-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; font-size: 13px; color: rgba(255,255,255,.75); }
.sl-badge { display: inline-flex; align-items: center; gap: 6px; padding: 4px 12px; border-radius: 999px; font-size: 12px; font-weight: 700; background: linear-gradient(135deg, #f59e0b, #ef4444); color: #fff; }
.sl-badge.video { background: rgba(255,255,255,.18); backdrop-filter: blur(6px); }
.sl-cta { align-self: flex-start; margin-top: 6px; display: inline-flex; align-items: center; gap: 10px; height: 46px; padding: 0 24px; border-radius: 999px; font-size: 15px; font-weight: 700; color: #fff; background: linear-gradient(135deg, #ef4444, #c1121f); transition: filter .15s, transform .15s; }
.sl-cta:hover { filter: brightness(1.1); color: #fff; }
.sl-cta:hover .anticon { transform: translateX(4px); }
.sl-cta .anticon { transition: transform .2s; }

/* стрелки */
.sl-arrow { position: absolute; top: 50%; transform: translateY(-50%); z-index: 5; width: 46px; height: 46px; border-radius: 50%; border: 1px solid rgba(255,255,255,.3); background: rgba(0,0,0,.35); color: #fff; backdrop-filter: blur(8px); cursor: pointer; display: flex; align-items: center; justify-content: center; transition: background .15s, opacity .2s; }
.sl-arrow:hover { background: rgba(193,18,31,.85); }
.sl-arrow.prev { left: 16px; } .sl-arrow.next { right: 16px; }
@media (hover: hover) { .sl .sl-arrow { opacity: 0; } .sl:hover .sl-arrow, .sl-arrow:focus-visible { opacity: 1; } }
@media (max-width: 640px) { .sl-arrow { display: none; } .sl-body { padding: 20px 20px 40px; } .sl-desc { display: none; } }

/* полоски-индикаторы с прогрессом */
.sl-dots { position: absolute; left: 32px; right: 32px; bottom: 16px; z-index: 5; display: flex; gap: 8px; align-items: center; }
.sl-dot { flex: 1; max-width: 72px; height: 18px; padding: 0; border: none; background: none; cursor: pointer; display: flex; align-items: center; }
.sl-dot span { position: relative; display: block; width: 100%; height: 4px; border-radius: 4px; background: rgba(255,255,255,.3); overflow: hidden; }
.sl-dot i { position: absolute; inset: 0; background: #fff; transform-origin: left; transform: scaleX(0); }
.sl-dot.done i { transform: scaleX(1); }
.sl-dot.active i { animation: slProgress ${SLIDE_MS}ms linear forwards; animation-play-state: var(--sl-state, running); }
.sl-dot.static.active i { animation: none; transform: scaleX(1); }
@keyframes slProgress { to { transform: scaleX(1); } }
.sl-toggle { margin-left: auto; width: 28px; height: 28px; border-radius: 50%; border: none; background: rgba(255,255,255,.2); color: #fff; cursor: pointer; display: flex; align-items: center; justify-content: center; font-size: 12px; }
.sl-toggle:hover { background: rgba(255,255,255,.35); }

/* ---------- Лента карточек ---------- */
.rail { position: relative; }
.rail-track { display: flex; gap: 20px; overflow-x: auto; scroll-snap-type: x mandatory; scroll-behavior: smooth; padding: 6px 2px 18px; scrollbar-width: none; }
.rail-track::-webkit-scrollbar { display: none; }
.rail-card { flex: 0 0 min(320px, 82%); scroll-snap-align: start; }
.rail-cover { position: relative; height: 190px; overflow: hidden; background: #f3f4f6; }
.rail-cover-bg { position: absolute; inset: -20px; width: calc(100% + 40px); height: calc(100% + 40px); object-fit: cover; filter: blur(22px) brightness(.95); }
.rail-cover-img { position: relative; z-index: 1; width: 100%; height: 100%; object-fit: contain; display: block; }
.rail-nav { position: absolute; top: 95px; z-index: 5; width: 42px; height: 42px; border-radius: 50%; border: none; background: #fff; color: #8d343a; box-shadow: 0 6px 18px rgba(0,0,0,.18); cursor: pointer; display: flex; align-items: center; justify-content: center; transition: background .15s, color .15s; }
.rail-nav:hover { background: #c1121f; color: #fff; }
.rail-nav[disabled] { opacity: 0; pointer-events: none; }
.rail-nav.prev { left: -14px; } .rail-nav.next { right: -14px; }
@media (max-width: 640px) { .rail-nav { display: none; } }

.news-title { transition: color .2s; }
.rail-card:hover .news-title { color: #c1121f; }

@media (prefers-reduced-motion: reduce) {
  .sl-track { transition: none; }
  .rail-track { scroll-behavior: auto; }
}
`;

/* ============ Большой слайдер ============ */
const HeroSlider = ({ items }) => {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false); // пауза от пользователя / при наведении
  const [manualStop, setManualStop] = useState(false);
  const touchX = useRef(null);
  const count = items.length;

  const reduceMotion = useMemo(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
    []
  );
  const autoplay = count > 1 && !reduceMotion && !manualStop;

  const go = useCallback((i) => setIndex(((i % count) + count) % count), [count]);
  const next = useCallback(() => go(index + 1), [go, index]);
  const prev = useCallback(() => go(index - 1), [go, index]);

  // если список поменялся (поиск) — вернуться к первому
  useEffect(() => setIndex(0), [count]);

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
      className="sl mb-8"
      role="region"
      aria-roledescription="carousel"
      aria-label="Главные новости"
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
      <div
        className="sl-track"
        style={{ transform: `translateX(-${index * 100}%)` }}
      >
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
                />
              ) : (
                <div className="sl-empty">
                  <ReadOutlined />
                </div>
              )}

              <div className="sl-shade" />

              <div className="sl-body">
                <div className="sl-meta">
                  {isFresh(a.created_at) && (
                    <span className="sl-badge">
                      <ThunderboltFilled /> Новое
                    </span>
                  )}
                  {video && (
                    <span className="sl-badge video">
                      <PlayCircleOutlined /> Видео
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
                <Link
                  to={`/article/${a.id}`}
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
                    // key заставляет анимацию стартовать заново при смене слайда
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

/* ============ Лента карточек ============ */
const CardRail = ({ items }) => {
  const ref = useRef(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setEdge({
      start: el.scrollLeft <= 4,
      end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4,
    });
  }, []);

  useEffect(() => {
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [update, items.length]);

  const scrollBy = (dir) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.85 });
  };

  return (
    <div className="rail">
      <button
        className="rail-nav prev"
        disabled={edge.start}
        onClick={() => scrollBy(-1)}
        aria-label="Назад"
      >
        <LeftOutlined />
      </button>
      <button
        className="rail-nav next"
        disabled={edge.end}
        onClick={() => scrollBy(1)}
        aria-label="Вперёд"
      >
        <RightOutlined />
      </button>

      <div ref={ref} className="rail-track" onScroll={update}>
        {items.map((a) => {
          const cover = getFileUrl(a.cover_url);
          const video = getFileUrl(a.video_url);
          return (
            <article
              key={a.id}
              className="rail-card flex flex-col overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-gray-100 transition duration-300 hover:shadow-xl"
            >
              <Link to={`/article/${a.id}`} className="block">
                <div className="rail-cover">
                  {cover ? (
                    <>
                      <img src={cover} alt="" aria-hidden className="rail-cover-bg" />
                      <img
                        src={cover}
                        alt={a.title}
                        loading="lazy"
                        className="rail-cover-img"
                        onError={(e) => (e.currentTarget.style.display = "none")}
                      />
                    </>
                  ) : video ? (
                    <video
                      src={video}
                      className="h-full w-full object-cover"
                      muted
                      preload="metadata"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center bg-gradient-to-br from-red-50 to-gray-100 text-red-200">
                      <ReadOutlined className="text-5xl" />
                    </div>
                  )}
                  {video && (
                    <div className="absolute bottom-3 left-3 z-[2] flex items-center gap-2 rounded-full bg-black/60 px-3 py-1 text-xs text-white backdrop-blur">
                      <PlayCircleOutlined /> Видео
                    </div>
                  )}
                  {isFresh(a.created_at) && (
                    <span
                      className="sl-badge"
                      style={{ position: "absolute", top: 12, left: 12, zIndex: 2 }}
                    >
                      <ThunderboltFilled /> Новое
                    </span>
                  )}
                </div>
              </Link>

              <div className="flex flex-1 flex-col p-5">
                {a.created_at && (
                  <span className="mb-2 inline-flex items-center gap-2 text-[13px] text-gray-400">
                    <CalendarOutlined /> {formatDate(a.created_at)}
                  </span>
                )}
                <h3 className="news-title line-clamp-2 text-lg font-bold leading-snug text-gray-900">
                  {a.title}
                </h3>
                <p className="mt-2 line-clamp-3 flex-1 text-sm leading-6 text-gray-600">
                  {a.description || "Описание отсутствует"}
                </p>
                <Link
                  to={`/article/${a.id}`}
                  className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-[#c1121f] hover:text-[#8b0000]"
                >
                  Читать <ArrowRightOutlined />
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};

/* ============ Страница ============ */
export const Articles = () => {
  const { articles: storeArticles, loading, fetchArticles } = useArticlesStore();
  const [search, setSearch] = useState("");

  // Новые сверху
  const articles = useMemo(() => {
    const list = Array.isArray(storeArticles) ? [...storeArticles] : [];
    return list.sort((a, b) => {
      const da = a.created_at ? new Date(a.created_at).getTime() : 0;
      const db = b.created_at ? new Date(b.created_at).getTime() : 0;
      if (db !== da) return db - da;
      return Number(b.id) - Number(a.id);
    });
  }, [storeArticles]);

  const load = useCallback(async () => {
    try {
      await fetchArticles(100, 0, "");
    } catch (err) {
      console.error(err);
      message.error("Не удалось загрузить статьи");
    }
  }, [fetchArticles]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return articles.filter(
      (a) =>
        a.title?.toLowerCase().includes(q) ||
        a.description?.toLowerCase().includes(q)
    );
  }, [articles, search]);

  // В большой слайдер — самые свежие, пока нет поиска. Остальные — в ленту.
  const heroItems = !search ? filtered.slice(0, HERO_COUNT) : [];
  const railItems = !search ? filtered.slice(HERO_COUNT) : filtered;

  return (
    <div className="pb-8">
      <style>{css}</style>

      {/* Шапка */}
      <div className="news-hero mb-6">
        <span className="news-hero-blob a" />
        <span className="news-hero-blob b" />
        <span className="news-hero-blob c" />

        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="news-hero-title">Новости</h1>
            <p className="news-hero-sub">
              Актуальные новости и статьи для сотрудников банка.
            </p>
            <span className="news-hero-count">
              <ReadOutlined /> Всего статей: {articles.length}
            </span>
          </div>

          {/* <Input
            allowClear
            prefix={<SearchOutlined />}
            placeholder="Поиск статей..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="news-search"
          /> */}
        </div>
      </div>

      {loading && (
        <div className="mb-6 flex justify-center">
          <Spin />
        </div>
      )}

      {!loading && filtered.length === 0 && (
        <div className="rounded-3xl border border-dashed border-gray-200 bg-gray-50 p-14 text-center">
          <Empty description={search ? "Статьи не найдены" : "Статей пока нет"} />
        </div>
      )}

      {/* Большой слайдер */}
      {!loading && heroItems.length > 0 && <HeroSlider items={heroItems} />}

      {/* Лента карточек */}
      {!loading && railItems.length > 0 && (
        <>
          <h3 className="mb-3 text-lg font-bold text-gray-800">
            {search ? `Найдено: ${railItems.length}` : "Другие новости"}
          </h3>
          <CardRail items={railItems} />
        </>
      )}
    </div>
  );
};

export default Articles;