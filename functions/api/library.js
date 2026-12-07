import { json, rpc, sha256, isUuid, errorResponse, libraryMigrationError } from "../_lib.js";

export async function onRequestGet({ request, env }) {
  try {
    const params = new URL(request.url).searchParams;
    const token = params.get("token") || "", cabinet = params.get("cabinet");
    if (!/^[a-f0-9]{64}$/.test(token)) return json({ error: "Mã QR chung không hợp lệ." }, 400);
    if (cabinet !== null && !isUuid(cabinet)) return json({ error: "Tủ được chọn không hợp lệ." }, 400);
    const library = await rpc(env, "public_library", { p_token_hash: await sha256(token), p_cabinet_id: cabinet });
    if (!library || (cabinet ? !library.cabinet : !Array.isArray(library.cabinets))) {
      return json({ error: "QR chung đã bị thu hồi hoặc tủ không còn tồn tại. Hãy quét lại mã đang được dán trên tủ." }, 404);
    }
    return json(library);
  } catch (error) { return errorResponse(libraryMigrationError(error)); }
}

export function onRequestPost() { return json({ error: "Phương thức không được hỗ trợ." }, 405); }
