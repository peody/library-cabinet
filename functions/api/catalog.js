import { json, sb, sha256 } from "../_lib.js";
export async function onRequestGet({ request, env }) {
  try {
    const url = new URL(request.url);
    const token = url.searchParams.get("token") || "";
    if(!/^[a-f0-9]{64}$/.test(token)) return json({error:"Mã QR không hợp lệ."},404);
    const hash = await sha256(token);
    const rows = await sb(env, `rpc/public_catalog`, { method:"POST", body:JSON.stringify({p_token_hash:hash}) });
    if(!rows || !rows.cabinet) return json({error:"QR không tồn tại hoặc đã bị thu hồi."},404);
    return json(rows);
  } catch(e) { return json({error:"Không thể tải danh mục. "+e.message},500); }
}