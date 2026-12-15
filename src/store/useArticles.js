import { create } from "zustand";

import {
  getArticles,
  getArticleById,
  createArticle,
  updateArticle,
  deleteArticle,
} from "../services/api.service.articles";

// Ответ API может быть массивом или объектом { items | data | articles }
const toList = (d) =>
  Array.isArray(d) ? d : d?.items || d?.data || d?.articles || [];

// Одна статья может прийти как объект или как { data: {...} }
const toArticle = (d) => (d?.title !== undefined ? d : d?.data || d);

export const useArticlesStore = create((set) => ({
  articles: [],
  article: null,
  loading: false,
  error: null,

  // GET ALL
  fetchArticles: async (limit = 20, offset = 0, query = "") => {
    set({ loading: true, error: null });
    try {
      const data = await getArticles(limit, offset, query);
      set({ articles: toList(data), loading: false });
      return data;
    } catch (error) {
      set({ error: error.response?.data || error.message, loading: false });
      throw error;
    }
  },

  // GET BY ID
  fetchArticleById: async (id) => {
    set({ loading: true, error: null });
    try {
      const data = toArticle(await getArticleById(id));
      set({ article: data, loading: false });
      return data;
    } catch (error) {
      set({ error: error.response?.data || error.message, loading: false });
      throw error;
    }
  },

  // CREATE
  addArticle: async (data) => {
    set({ loading: true, error: null });
    try {
      const newArticle = await createArticle(data);
      set((state) => ({
        articles: [...toList(state.articles), newArticle],
        loading: false,
      }));
      return newArticle;
    } catch (error) {
      set({ error: error.response?.data || error.message, loading: false });
      throw error;
    }
  },

  // UPDATE
  editArticle: async (id, data) => {
    set({ loading: true, error: null });
    try {
      const updated = await updateArticle(id, data);
      set((state) => ({
        articles: toList(state.articles).map((item) =>
          item.id === id ? { ...item, ...toArticle(updated) } : item
        ),
        loading: false,
      }));
      return updated;
    } catch (error) {
      set({ error: error.response?.data || error.message, loading: false });
      throw error;
    }
  },

  // DELETE
  removeArticle: async (id) => {
    set({ loading: true, error: null });
    try {
      const data = await deleteArticle(id);
      set((state) => ({
        articles: toList(state.articles).filter((item) => item.id !== id),
        loading: false,
      }));
      return data;
    } catch (error) {
      set({ error: error.response?.data || error.message, loading: false });
      throw error;
    }
  },

  clearError: () => set({ error: null }),
  clearArticle: () => set({ article: null }),
}));