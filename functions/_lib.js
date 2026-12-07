// Shared server-only helpers. Never import this module into src/.
export class ApiError extends Error {
  constructor(message, status = 400, code = "INVALID_REQUEST") {
    super(message); this.name = "ApiError"; this.status = status; this.code = code;
  }
}
export const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: {
    "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store, private",
    "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex, nofollow, noarchive",
  },
});
function settings(env) {
  const url = (env.SUPABASE_URL || "").trim().replace(/\/$/, "");
  const key = (env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SECRET_KEY || "").trim();
  if (!url || !key) throw new ApiError("Máy chủ chưa được cấu hình kết nối cơ sở dữ liệu.", 503, "SERVER_CONFIGURATION");
  let parsed;
  try { parsed = new URL(url); } catch { throw new ApiError("Địa chỉ Supabase trên máy chủ không hợp lệ.", 503, "SERVER_CONFIGURATION"); }
  if (parsed.protocol !== "https:" || parsed.pathname !== "/") throw new ApiError("Địa chỉ Supabase phải là Project URL dùng HTTPS.", 503, "SERVER_CONFIGURATION");
  return { url, key };
}
function serviceHeaders(key) {
  // New sb_secret keys are API keys, not JWTs. Legacy service_role is a JWT.
  const headers = { apikey: key, "Content-Type": "application/json" };
  if (!key.startsWith("sb_secret_")) headers.Authorization = `Bearer ${key}`;
  return headers;
}
function databaseError(payload, status) {
  const code = payload?.code || "DATABASE_ERROR";
  if (code === "P0001" && String(payload?.message || "").startsWith("APP:")) {
    const [, type, ...message] = payload.message.split(":");
    return new ApiError(message.join(":").trim(), type === "NOT_FOUND" ? 404 : type === "CONFLICT" ? 409 : 400, type);
  }
  if (code === "23505") return new ApiError("Mã hoặc tên này đã tồn tại. Hãy kiểm tra rồi dùng giá trị khác.", 409, "DUPLICATE");
  if (code === "23503") return new ApiError("Dữ liệu đang được sử dụng hoặc mục liên quan không còn tồn tại. Hãy làm mới danh sách.", 409, "REFERENCE_CONFLICT");
  if (["23514", "23502", "22P02", "22003", "22001"].includes(code)) return new ApiError("Dữ liệu chưa hợp lệ. Kiểm tra các trường bắt buộc và giá trị số.", 400, "INVALID_DATA");
  if (["42P01", "42703", "42883", "PGRST202", "PGRST204", "PGRST205"].includes(code)) return new ApiError("Cơ sở dữ liệu chưa được cập nhật cho phiên bản này. Chạy migration v3 trước khi sử dụng.", 503, "MIGRATION_REQUIRED");
  if (status === 401 || status === 403) return new ApiError("Máy chủ chưa được cấp quyền kết nối cơ sở dữ liệu. Kiểm tra cấu hình Supabase.", 503, "DATABASE_ACCESS");
  return new ApiError("Không thể xử lý dữ liệu lúc này. Hãy thử lại sau.", 503, "DATABASE_UNAVAILABLE");
}
export async function sb(env, path, options = {}) {
  const { url, key } = settings(env);
  let response;
  try {
    response = await fetch(`${url}/rest/v1/${path}`, { ...options, headers: { ...serviceHeaders(key), ...(options.headers || {}) }, signal: AbortSignal.timeout(20000) });
  } catch { throw new ApiError("Không kết nối được cơ sở dữ liệu. Hãy kiểm tra trạng thái Supabase và thử lại.", 503, "DATABASE_UNAVAILABLE"); }
  const body = await response.text();
  let payload = null;
  try { payload = body ? JSON.parse(body) : null; } catch { /* never expose response bodies */ }
  if (!response.ok) throw databaseError(payload, response.status);
  return payload;
}
export async function sbAll(env, path) {
  const rows = [], size = 500;
  for (let offset = 0; ; offset += size) {
    const page = await sb(env, `${path}${path.includes("?") ? "&" : "?"}limit=${size}&offset=${offset}`);
    if (!Array.isArray(page)) throw new ApiError("Máy chủ nhận dữ liệu không hợp lệ.", 503, "DATABASE_RESPONSE");
    rows.push(...page);
    if (page.length < size) break;
  }
  return rows;
}
export async function rpc(env, name, parameters) { return sb(env, `rpc/${name}`, { method: "POST", body: JSON.stringify(parameters) }); }
export async function adminUser(request, env) {
  const auth = request.headers.get("Authorization") || "";
  if (!auth.startsWith("Bearer ") || !auth.slice(7).trim()) return null;
  const { url, key } = settings(env);
  let response;
  try { response = await fetch(`${url}/auth/v1/user`, { headers: { apikey: key, Authorization: auth }, signal: AbortSignal.timeout(15000) }); }
  catch { throw new ApiError("Không kết nối được dịch vụ đăng nhập. Hãy thử lại.", 503, "AUTH_UNAVAILABLE"); }
  if (response.status === 401 || response.status === 403) return null;
  if (!response.ok) throw new ApiError("Dịch vụ đăng nhập tạm thời chưa sẵn sàng.", 503, "AUTH_UNAVAILABLE");
  const user = await response.json();
  if (!isUuid(user.id)) return null;
  const allowed = await sb(env, `admin_users?user_id=eq.${encodeURIComponent(user.id)}&select=user_id&limit=1`);
  return allowed?.length ? user : null;
}
export const isUuid = (value) => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
export function requireUuid(value, label = "Mã định danh") { if (!isUuid(value)) throw new ApiError(`${label} không hợp lệ.`); return value; }
export function requireObject(value) { if (!value || typeof value !== "object" || Array.isArray(value)) throw new ApiError("Dữ liệu gửi lên không hợp lệ."); return value; }
export function boundedText(value, label, max, required = false) {
  if (value == null && !required) return null;
  if (typeof value !== "string") throw new ApiError(`${label} không hợp lệ.`);
  const result = value.trim();
  if ((required && !result) || result.length > max) throw new ApiError(`${label} phải có ${required ? "1" : "0"}–${max} ký tự.`);
  return result || null;
}
export function integer(value, label, min, max, nullable = false) {
  if (nullable && (value == null || value === "")) return null;
  if (typeof value === "boolean" || (typeof value !== "string" && typeof value !== "number") || String(value).trim() === "") throw new ApiError(`${label} phải là số nguyên từ ${min} đến ${max}.`);
  const number = Number(value);
  if (!Number.isInteger(number) || number < min || number > max) throw new ApiError(`${label} phải là số nguyên từ ${min} đến ${max}.`);
  return number;
}
export async function readBody(request) {
  if (!request.headers.get("Content-Type")?.toLowerCase().includes("application/json")) throw new ApiError("Yêu cầu cần gửi dưới dạng JSON.", 415, "CONTENT_TYPE");
  if (Number(request.headers.get("Content-Length") || 0) > 131072) throw new ApiError("Dữ liệu gửi lên quá lớn.", 413, "PAYLOAD_TOO_LARGE");
  const raw = await request.text();
  if (raw.length > 131072) throw new ApiError("Dữ liệu gửi lên quá lớn.", 413, "PAYLOAD_TOO_LARGE");
  let body;
  try { body = JSON.parse(raw); } catch { throw new ApiError("Nội dung yêu cầu không phải JSON hợp lệ."); }
  return requireObject(body);
}
export function errorResponse(error) {
  return error instanceof ApiError ? json({ error: error.message, code: error.code }, error.status) : json({ error: "Có lỗi khi xử lý yêu cầu. Hãy thử lại.", code: "INTERNAL_ERROR" }, 500);
}
export function libraryMigrationError(error) {
  return error instanceof ApiError && error.code === "MIGRATION_REQUIRED"
    ? new ApiError("Cơ sở dữ liệu chưa có QR chung. Quản trị viên cần chạy tệp 04-qr-chung-ba-tu.sql trong Supabase SQL Editor rồi thử lại.", 503, "MIGRATION_REQUIRED")
    : error;
}
export async function sha256(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, "0")).join("");
}
export function randomToken() { return [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2, "0")).join(""); }
