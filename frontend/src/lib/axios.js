import axios from "axios";
import { supabase } from "./supabase.js";

const configuredApiUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, "");
const API_ORIGIN = configuredApiUrl || (
  import.meta.env.DEV ? "http://localhost:5001" : ""
);

export const API_HEALTH_URL = `${API_ORIGIN}/health`;

const api = axios.create({
  baseURL: `${API_ORIGIN}/api`,
});

api.interceptors.request.use(async (config) => {
  if (!supabase) return config;

  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;

  const token = data.session?.access_token;
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = "Bearer " + token;
  }

  return config;
});

export default api;
