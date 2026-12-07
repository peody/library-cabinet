import { supabase } from "./supabase";

async function request(path, options = {}) {
  const { admin, body, headers: extraHeaders, ...fetchOptions } = options;
  const headers = { "Content-Type": "application/json", ...extraHeaders };
  if (admin) {
    if (!supabase) throw new Error("Chưa cấu hình kết nối Supabase.");
    const { data, error } = await supabase.auth.getSession();
    if (error || !data.session?.access_token) throw new Error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
    headers.Authorization = `Bearer ${data.session.access_token}`;
  }
  let response;
  try { response = await fetch(path, { ...fetchOptions, headers, cache: "no-store", ...(body !== undefined ? { body: JSON.stringify(body) } : {}) }); }
  catch (error) { if (error.name === "AbortError") throw error; throw new Error("Không kết nối được máy chủ. Kiểm tra Internet rồi thử lại."); }
  const result = await response.json().catch(() => null);
  if (!response.ok) throw new Error(result?.error || "Không thể thực hiện thao tác. Vui lòng thử lại.");
  if (result === null) throw new Error("Máy chủ trả về dữ liệu không hợp lệ. Kiểm tra Pages Functions đã được triển khai.");
  return result;
}
export const api = {
  catalog: (token, signal) => request(`/api/catalog?token=${encodeURIComponent(token)}`, { signal }),
  library: (token, signal) => request(`/api/library?token=${encodeURIComponent(token)}`, { signal }),
  libraryCatalog: (token, cabinetId, signal) => request(`/api/library?token=${encodeURIComponent(token)}&cabinet=${encodeURIComponent(cabinetId)}`, { signal }),
  admin: (action, payload = {}) => request("/api/admin", { method: "POST", admin: true, body: { action, ...payload } })
};
