const json = (data, status=200) => new Response(JSON.stringify(data), { status, headers: { "Content-Type":"application/json; charset=utf-8", "Cache-Control":"no-store", "X-Content-Type-Options":"nosniff" } });
const envCheck = (env) => { if(!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) throw new Error("Server chưa cấu hình Supabase secrets."); };
async function sb(env, path, options={}) {
  envCheck(env);
  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/${path}`, {
    ...options,
    headers: { apikey:env.SUPABASE_SERVICE_ROLE_KEY, Authorization:`Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`, "Content-Type":"application/json", ...(options.headers||{}) }
  });
  const text = await res.text();
  if(!res.ok) throw new Error(`Database error (${res.status}): ${text.slice(0,300)}`);
  return text ? JSON.parse(text) : null;
}
async function adminUser(request, env) {
  envCheck(env);
  const auth = request.headers.get("Authorization") || "";
  if(!auth.startsWith("Bearer ")) return null;
  const token = auth.slice(7);
  const res = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, { headers:{ apikey:env.SUPABASE_SERVICE_ROLE_KEY, Authorization:`Bearer ${token}` } });
  if(!res.ok) return null;
  const user = await res.json();
  const allowed = await sb(env, `admin_users?user_id=eq.${encodeURIComponent(user.id)}&select=user_id`);
  return allowed?.length ? user : null;
}
async function sha256(value) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,"0")).join("");
}
function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return [...bytes].map(b=>b.toString(16).padStart(2,"0")).join("");
}
export { json, sb, adminUser, sha256, randomToken };