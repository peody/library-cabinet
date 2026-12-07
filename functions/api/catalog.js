import { json, rpc, sha256, errorResponse } from "../_lib.js";
export async function onRequestGet({ request, env }) {
  try {
    const token = new URL(request.url).searchParams.get("token") || "";
    if (!/^[a-f0-9]{64}$/.test(token)) return json({ error: "Mã QR không hợp lệ." }, 404);
    const catalog = await rpc(env, "public_catalog", { p_token_hash: await sha256(token) });
    if (!catalog?.cabinet) return json({ error: "QR không tồn tại hoặc đã bị thu hồi." }, 404);
    return json(catalog);
  } catch (error) { return errorResponse(error); }
}
export function onRequestPost() { return json({ error: "Phương thức không được hỗ trợ." }, 405); }
