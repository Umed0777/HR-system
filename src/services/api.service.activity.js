import axios from "axios";

// ЕСЛИ у вас уже есть общий axios-клиент (как в api.service.employee.js) —
// удалите блок ниже и импортируйте его: import api from "./api.client";
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://10.65.10.22:8525/api",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Убирает пустые значения, чтобы не слать ?userId=&type=
const clean = (params = {}) =>
  Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== "" && v != null)
  );

export const activityService = {
  // GET /api/activity  -> { total, page, pageSize, items: [...] }
  getActivity: async (params) => {
    const { data } = await api.get("/activity", { params: clean(params) });
    return data;
  },

  // GET /api/activity/sessions -> { total, page, pageSize, items: [...] }
  getSessions: async (params) => {
    const { data } = await api.get("/activity/sessions", {
      params: clean(params),
    });
    return data;
  },

  // GET /api/activity/online -> [{ userId, userName, lastSeen }]
  getOnline: async () => {
    const { data } = await api.get("/activity/online");
    return data;
  },

  // POST /api/activity/track  body: [{ type, path, details }]
  track: async (events) => {
    const body = Array.isArray(events) ? events : [events];
    if (body.length === 0) return;
    await api.post("/activity/track", body);
  },
};

export default activityService;