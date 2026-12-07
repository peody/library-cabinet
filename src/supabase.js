import { createClient } from "@supabase/supabase-js";

const url = (import.meta.env.VITE_SUPABASE_URL || "").trim();
const key = (import.meta.env.VITE_SUPABASE_ANON_KEY || "").trim();
let client = null;
let error = "";
if (!url || !key) error = "Chưa cấu hình đăng nhập. Điền VITE_SUPABASE_URL và VITE_SUPABASE_ANON_KEY trong môi trường build rồi triển khai lại.";
else if (key.startsWith("sb_secret_")) error = "Khóa phía trình duyệt cần là publishable hoặc anon. Hãy sửa VITE_SUPABASE_ANON_KEY rồi triển khai lại.";
else {
  try { client = createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } }); }
  catch { error = "URL hoặc khóa Supabase chưa hợp lệ. Kiểm tra lại cấu hình đăng nhập rồi triển khai lại."; }
}
export const supabase = client;
export const configError = error;
