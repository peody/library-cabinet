import { json, sbAll, rpc, adminUser, randomToken, sha256, ApiError, requireUuid, requireObject, boundedText, integer, readBody, errorResponse, libraryMigrationError } from "../_lib.js";
const BOOK_FIELDS = "id,code,title,author,category,doc_type_id,status,cabinet_id,quantity,publication_year,source_group,source_key,source_row,created_at,updated_at,locations(cabinet_id,level_no),cabinets(code,name),doc_types(name)";
const optionalUuid = (value, label) => value == null || value === "" ? null : requireUuid(value, label);
export function flattenBook(book) {
  const place = Array.isArray(book.locations) ? book.locations[0] : book.locations;
  const cabinet = Array.isArray(book.cabinets) ? book.cabinets[0] : book.cabinets;
  const docType = Array.isArray(book.doc_types) ? book.doc_types[0] : book.doc_types;
  const validPlace = place && (!place.cabinet_id || place.cabinet_id === book.cabinet_id) ? place : null;
  const { locations, cabinets, doc_types, ...details } = book;
  return { ...details, category: docType?.name ?? book.category, cabinet_code: cabinet?.code || null, cabinet_name: cabinet?.name || null, level_no: validPlace?.level_no ?? null, location: validPlace ? { level_no: validPlace.level_no } : null };
}
async function allBooks(env) { return (await sbAll(env, `books?select=${BOOK_FIELDS}&order=code.asc,id.asc`)).map(flattenBook); }
async function listAll(env) {
  const [cabinets, books, docTypes, tokens, libraryTokens] = await Promise.all([
    sbAll(env, "cabinets?select=id,code,name,room,floor_count,created_at&order=code.asc,id.asc"), allBooks(env),
    sbAll(env, "doc_types?select=id,name,description&order=name.asc,id.asc"),
    sbAll(env, "cabinet_tokens?select=cabinet_id,token_value,created_at&status=eq.active&order=created_at.desc,id.desc"),
    sbAll(env, "library_qr_tokens?select=token_value,created_at&status=eq.active&order=created_at.desc,id.desc").catch(error => { throw libraryMigrationError(error); }),
  ]);
  return { cabinets: cabinets.map(cabinet => {
    const active = tokens.filter(token => token.cabinet_id === cabinet.id);
    return { ...cabinet, qr_token: active.find(token => token.token_value)?.token_value || null, has_active_qr: active.length > 0 };
  }), books, docTypes, libraryQr: { token: libraryTokens[0]?.token_value || null, has_active_qr: libraryTokens.length > 0, created_at: libraryTokens[0]?.created_at || null } };
}
function bookInput(input, updating) {
  const book = requireObject(input), cabinetId = optionalUuid(book.cabinet_id, "Tủ");
  const level = cabinetId ? integer(book.level_no ?? book.location?.level_no, "Tầng", 1, 100) : null;
  return {
    id: updating ? requireUuid(book.id) : null, code: boundedText(book.code, "Mã tài liệu", 120, true),
    title: boundedText(book.title, "Tên tài liệu", 2000, true), author: boundedText(book.author, "Tác giả", 1000),
    doc_type_id: optionalUuid(book.doc_type_id, "Loại tài liệu"), status: boundedText(book.status || "Chưa cập nhật", "Tình trạng", 120, true),
    cabinet_id: cabinetId, level_no: level, quantity: integer(book.quantity, "Số lượng", 1, 1000000, true),
    publication_year: integer(book.publication_year, "Năm", 1, 9999, true), source_group: boundedText(book.source_group, "Nhóm tài liệu", 200),
  };
}
function cabinetInput(input, updating) {
  const cabinet = requireObject(input);
  return { id: updating ? requireUuid(cabinet.id) : null, code: boundedText(cabinet.code, "Mã tủ", 80, true), name: boundedText(cabinet.name, "Tên tủ", 200, true), room: boundedText(cabinet.room, "Phòng/khu vực", 300), floor_count: integer(cabinet.floor_count ?? 4, "Số tầng", 1, 30) };
}
function recoverToken(value) {
  const input = boundedText(value, "Link QR hiện tại", 4096, true);
  if (/^[a-f0-9]{64}$/.test(input)) return input;
  try { const url = new URL(input); if (!/^https?:$/.test(url.protocol)) throw new Error(); const token = url.pathname.match(/^\/c\/([a-f0-9]{64})\/?$/)?.[1]; if (token) return token; } catch { /* validate token before database access */ }
  throw new ApiError("Dán đường dẫn QR có dạng https://ten-trang.pages.dev/c/… hoặc mã token 64 ký tự.");
}
export async function onRequestPost({ request, env }) {
  try {
    const user = await adminUser(request, env);
    if (!user) return json({ error: "Phiên đăng nhập không hợp lệ hoặc tài khoản chưa có quyền quản trị.", code: "ADMIN_REQUIRED" }, 403);
    const body = await readBody(request), origin = new URL(request.url).origin;
    switch (body.action) {
      case "list": return json(await listAll(env));
      case "ensure_library_qr":
      case "rotate_library_qr": {
        const token = randomToken();
        const result = await rpc(env, body.action === "ensure_library_qr" ? "library_qr_ensure" : "library_qr_rotate", {
          p_token: token, p_token_hash: await sha256(token), p_actor: user.id,
        }).catch(error => { throw libraryMigrationError(error); });
        if (!result || !/^[a-f0-9]{64}$/.test(result.token || "")) throw new ApiError("Máy chủ chưa trả về mã QR chung hợp lệ. Hãy thử lại.", 503, "DATABASE_RESPONSE");
        return json({ token: result.token, url: `${origin}/library/${result.token}` });
      }
      case "create_book":
      case "update_book": return json({ book: await rpc(env, "book_save", { p_book: bookInput(body.book, body.action === "update_book") }) });
      case "delete_book": return json(await rpc(env, "book_delete", { p_id: requireUuid(body.id ?? body.book?.id) }));
      case "assign_books": {
        if (!Array.isArray(body.ids) || !body.ids.length || body.ids.length > 1000) throw new ApiError("Chọn từ 1 đến 1.000 tài liệu để xếp vị trí.");
        const ids = [...new Set(body.ids.map(id => requireUuid(id)))], cabinetId = optionalUuid(body.cabinet_id, "Tủ");
        return json(await rpc(env, "books_assign", { p_ids: ids, p_cabinet_id: cabinetId, p_level_no: cabinetId ? integer(body.level_no, "Tầng", 1, 100) : null }));
      }
      case "create_cabinet": {
        const token = randomToken();
        const cabinet = await rpc(env, "cabinet_save", { p_cabinet: cabinetInput(body.cabinet, false), p_token: token, p_token_hash: await sha256(token), p_actor: user.id });
        return json({ cabinet, token, url: `${origin}/c/${token}` });
      }
      case "update_cabinet": return json({ cabinet: await rpc(env, "cabinet_save", { p_cabinet: cabinetInput(body.cabinet, true) }) });
      case "delete_cabinet": return json(await rpc(env, "cabinet_delete", { p_id: requireUuid(body.id ?? body.cabinet?.id) }));
      case "rotate_qr": {
        const id = requireUuid(body.cabinet_id, "Tủ"), token = randomToken();
        await rpc(env, "cabinet_rotate_qr", { p_cabinet_id: id, p_token: token, p_token_hash: await sha256(token), p_actor: user.id });
        return json({ token, url: `${origin}/c/${token}` });
      }
      case "restore_qr": {
        const token = recoverToken(body.token_or_url);
        await rpc(env, "cabinet_restore_qr", { p_cabinet_id: requireUuid(body.cabinet_id, "Tủ"), p_token: token, p_token_hash: await sha256(token) });
        return json({ token, url: `${origin}/c/${token}` });
      }
      case "create_doc_type":
      case "update_doc_type": return json({ docType: await rpc(env, "doc_type_save", { p_id: body.action === "update_doc_type" ? requireUuid(body.id) : null, p_name: boundedText(body.name, "Tên loại tài liệu", 200, true), p_description: boundedText(body.description, "Mô tả", 2000) }) });
      case "delete_doc_type": return json(await rpc(env, "doc_type_delete", { p_id: requireUuid(body.id) }));
      case "export": return json({ books: await allBooks(env) });
      default: throw new ApiError("Thao tác không được hỗ trợ.");
    }
  } catch (error) { return errorResponse(error); }
}
export function onRequestGet() { return json({ error: "Phương thức không được hỗ trợ." }, 405); }
