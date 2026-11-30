import { supabase } from "./supabase";

async function request(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (options.admin) {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) throw new Error("Phiên đăng nhập đã hết hạn.");
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(path, { ...options, headers, body: options.body ? JSON.stringify(options.body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Có lỗi xảy ra.");
  return data;
}
export const api = {
  catalog: (token) => request(`/api/catalog?token=${encodeURIComponent(token)}`),
  admin: (action, payload = {}) => request("/api/admin", { method: "POST", admin: true, body: { action, ...payload } })
};