import { create } from "zustand";
import activityService from "../services/api.service.activity";

const errorText = (e) =>
  e?.response?.data?.message || e?.message || "Ошибка запроса";

const useActivity = create((set, get) => ({
  // ---- Журнал ----
  items: [],
  total: 0,
  page: 1,
  pageSize: 50,
  filters: { userId: "", type: "", sessionId: "", from: "", to: "" },
  loading: false,
  error: null,

  // ---- Сессии ----
  sessions: [],
  sessionsTotal: 0,
  sessionsPage: 1,
  sessionsFilters: { userId: "", from: "", to: "" },
  sessionsLoading: false,
  sessionsError: null,

  // ---- Онлайн ----
  online: [],
  onlineLoading: false,
  onlineError: null,

  setFilters: (patch) =>
    set((s) => ({ filters: { ...s.filters, ...patch }, page: 1 })),
  resetFilters: () =>
    set({
      filters: { userId: "", type: "", sessionId: "", from: "", to: "" },
      page: 1,
    }),
  setPage: (page) => set({ page }),

  setSessionsFilters: (patch) =>
    set((s) => ({
      sessionsFilters: { ...s.sessionsFilters, ...patch },
      sessionsPage: 1,
    })),
  setSessionsPage: (sessionsPage) => set({ sessionsPage }),

  fetchActivity: async () => {
    const { page, pageSize, filters } = get();
    set({ loading: true, error: null });
    try {
      const data = await activityService.getActivity({
        ...filters,
        page,
        pageSize,
      });
      set({ items: data.items ?? [], total: data.total ?? 0, loading: false });
    } catch (e) {
      set({ error: errorText(e), loading: false });
    }
  },

  fetchSessions: async () => {
    const { sessionsPage, pageSize, sessionsFilters } = get();
    set({ sessionsLoading: true, sessionsError: null });
    try {
      const data = await activityService.getSessions({
        ...sessionsFilters,
        page: sessionsPage,
        pageSize,
      });
      set({
        sessions: data.items ?? [],
        sessionsTotal: data.total ?? 0,
        sessionsLoading: false,
      });
    } catch (e) {
      set({ sessionsError: errorText(e), sessionsLoading: false });
    }
  },

  fetchOnline: async () => {
    set({ onlineLoading: true, onlineError: null });
    try {
      const data = await activityService.getOnline();
      set({ online: data ?? [], onlineLoading: false });
    } catch (e) {
      set({ onlineError: errorText(e), onlineLoading: false });
    }
  },
}));

export default useActivity;