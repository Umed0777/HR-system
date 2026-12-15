import { create } from "zustand";
import { login, register, getUsers } from "../services/api.service.account";

export const useAccountStore = create((set, get) => ({
  user: JSON.parse(localStorage.getItem("user")) || null,
  token: localStorage.getItem("token") || null,
  roles: JSON.parse(localStorage.getItem("roles")) || [],
  users: [],     
  loading: false,
  error: null,

  // ================= LOGIN =================
  loginUser: async (data) => {
    set({ loading: true, error: null });
    try {
      const res = await login(data);
      console.log("LOGIN RESPONSE:", res);

      const userData = res.data;
      const token = userData.jwToken;
      const roles = userData.roles || [];

      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(userData));
      localStorage.setItem("roles", JSON.stringify(roles));

      set({ user: userData, token, roles, loading: false });
      return userData;
    } catch (error) {
      console.log("LOGIN ERROR", error);
      set({ loading: false, error: error.message });
      throw error;
    }
  },

  // ================= USERS =================
  fetchUsers: async (pageNumber = 1, pageSize = 1000) => {
    try {
      const res = await getUsers(pageNumber, pageSize);
      const list = Array.isArray(res) ? res : res?.data || [];
      set({ users: list });
    } catch (error) {
      console.log("FETCH USERS ERROR", error);
    }
  },

  // ================= REGISTER =================
  registerUser: async (data) => {
    const res = await register(data);
    await get().fetchUsers(1, 1000); // обновляем список, иконка исчезнет
    return res;
  },

  // ================= LOGOUT =================
  logout: () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("roles");
    set({ user: null, token: null, roles: [] });
  },
}));