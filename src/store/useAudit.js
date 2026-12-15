import { create } from "zustand";
import auditService from "../services/api.service.audit";

const EMPTY = {
  userId: "",
  entityName: "",
  entityId: "",
  action: "",
  from: "",
  to: "",
};

const useAudit = create((set, get) => ({
  items: [],
  total: 0,
  page: 1,
  pageSize: 20,
  filters: { ...EMPTY },
  loading: false,
  error: null,

  setFilters: (patch) =>
    set((s) => ({ filters: { ...s.filters, ...patch }, page: 1 })),
  resetFilters: () => set({ filters: { ...EMPTY }, page: 1 }),
  setPage: (page) => set({ page }),

  fetchAudit: async () => {
    const { page, pageSize, filters } = get();
    set({ loading: true, error: null });
    try {
      const data = await auditService.getAudit({ page, pageSize, filters });
      set({ items: data.items ?? [], total: data.total ?? 0, loading: false });
    } catch (e) {
      set({
        error: e?.response?.data?.message || e?.message || "Ошибка запроса",
        loading: false,
      });
    }
  },
}));

export default useAudit;