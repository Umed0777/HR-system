import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import activityService from "../services/api.service.activity";

const FLUSH_MS = 10000; // отправлять пачку раз в 10 секунд

/**
 * Подключите один раз внутри <BrowserRouter>, например в layout:
 *   useActivityTracker();
 * Отправляет переходы по страницам (type: "PageView") и клики (type: "Click").
 */
export default function useActivityTracker(enabled = true) {
  const { pathname } = useLocation();
  const queue = useRef([]);

  const flush = async () => {
    if (queue.current.length === 0) return;
    const batch = queue.current.splice(0, queue.current.length);
    try {
      await activityService.track(batch);
    } catch {
      queue.current.unshift(...batch); // вернуть в очередь при ошибке
    }
  };

  // Переходы по страницам
  useEffect(() => {
    if (!enabled) return;
    queue.current.push({ type: "PageView", path: pathname, details: "" });
  }, [pathname, enabled]);

  // Клики по кнопкам и ссылкам
  useEffect(() => {
    if (!enabled) return;
    const onClick = (e) => {
      const el = e.target.closest("button, a, [data-track]");
      if (!el) return;
      const label =
        el.getAttribute("data-track") ||
        el.getAttribute("aria-label") ||
        el.textContent?.trim().slice(0, 60) ||
        el.tagName;
      queue.current.push({
        type: "Click",
        path: window.location.pathname,
        details: label,
      });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [enabled]);

  // Периодическая отправка + при закрытии вкладки
  useEffect(() => {
    if (!enabled) return;
    const id = setInterval(flush, FLUSH_MS);
    const onHide = () => document.visibilityState === "hidden" && flush();
    document.addEventListener("visibilitychange", onHide);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onHide);
      flush();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled]);
}