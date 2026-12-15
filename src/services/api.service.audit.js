import axios from "axios";

// ЕСЛИ у вас уже есть общий axios-клиент — удалите блок ниже
// и импортируйте его: import api from "./api.client";
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://10.65.10.22:8525/api",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

const clean = (params = {}) =>
  Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== "" && v != null)
  );

export const auditService = {
  // GET /api/audit -> { total, page, pageSize, items: [...] }
  // Параметры в PascalCase: UserId, EntityName, EntityId, Action, From, To, PageNumber, PageSize
  getAudit: async ({ page, pageSize, filters }) => {
    const { data } = await api.get("/audit", {
      params: clean({
        UserId: filters.userId,
        EntityName: filters.entityName,
        EntityId: filters.entityId,
        Action: filters.action,
        From: filters.from,
        To: filters.to,
        PageNumber: page,
        PageSize: pageSize,
      }),
    });
    return data;
  },
};

export default auditService;