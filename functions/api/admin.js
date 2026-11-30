import { json, sb, adminUser, randomToken, sha256 } from "../_lib.js";
const pick = (v) => encodeURIComponent(String(v));
const num = (v, fallback=1) => Math.max(1, Number.parseInt(v,10) || fallback);
async function listAll(env) {
  const [cabinets, rawBooks, docTypes] = await Promise.all([
    sb(env,"cabinets?select=id,code,name,room,shelf_count,created_at&order=code.asc"),
    sb(env,"books?select=id,code,title,author,category,doc_type_id,status,cabinet_id,locations(id,shelf_no,level_no,position_no),cabinets(code)&order=title.asc"),
    sb(env,"doc_types?select=id,name,description&order=name.asc")
  ]);
  const books = rawBooks.map(b=>({...b,cabinet_code:b.cabinets?.code||"",location:Array.isArray(b.locations)?b.locations[0]:b.locations}));
  const tokens = await sb(env,"cabinet_tokens?select=cabinet_id,token_value,status&status=eq.active");
  const active = Object.fromEntries((tokens||[]).map(t=>[t.cabinet_id,t.token_value||null]));
  return { cabinets:cabinets.map(c=>({...c,qr_token:active[c.id]||null})), books, docTypes };
}
async function ensureFreeLocation(env, b) {
  const shelf=num(b.shelf_no), level=num(b.level_no), position=num(b.position_no);
  const cabinets=await sb(env,`cabinets?select=shelf_count&id=eq.${pick(b.cabinet_id)}&limit=1`);
  if(!cabinets.length) throw new Error("Không tìm thấy tủ đã chọn.");
  if(shelf>Number(cabinets[0].shelf_count)) throw new Error(`Tủ này chỉ có ${cabinets[0].shelf_count} ngăn. Hãy chọn ngăn hợp lệ.`);
  const matches=await sb(env,`locations?select=id,book_id&cabinet_id=eq.${pick(b.cabinet_id)}&shelf_no=eq.${shelf}&level_no=eq.${level}&position_no=eq.${position}`);
  const conflict=(matches||[]).find(x=>x.book_id!==b.id);
  if(conflict) throw new Error(`Vị trí đã có tài liệu khác (Ngăn ${shelf}, tầng ${level}, vị trí ${position}). Hãy chọn vị trí trống.`);
}
export async function onRequestPost({ request, env }) {
  try {
    const user = await adminUser(request,env);
    if(!user) return json({error:"Bạn không có quyền quản trị."},403);
    const body = await request.json();
    switch(body.action) {
      case "list": return json(await listAll(env));
      case "create_cabinet": {
        const c=body.cabinet||{};
        if(!c.code||!c.name) return json({error:"Cần nhập mã và tên tủ."},400);
        const created=await sb(env,"cabinets",{method:"POST",headers:{Prefer:"return=representation"},body:JSON.stringify({code:c.code.trim(),name:c.name.trim(),room:c.room||null,shelf_count:num(c.shelf_count,1)})});
        const cabinet=created[0], token=randomToken(), hash=await sha256(token);
        await sb(env,"cabinet_tokens",{method:"POST",body:JSON.stringify({cabinet_id:cabinet.id,token_hash:hash,token_value:token,status:"active",created_by:user.id})});
        return json({cabinet,token,url:`${new URL(request.url).origin}/c/${token}`});
      }
      case "update_cabinet": {
        const c=body.cabinet||{};
        if(!c.id||!c.code||!c.name) return json({error:"Cần có mã và tên tủ."},400);
        const rows=await sb(env,`cabinets?id=eq.${pick(c.id)}`,{method:"PATCH",headers:{Prefer:"return=representation"},body:JSON.stringify({code:c.code.trim(),name:c.name.trim(),room:c.room||null,shelf_count:num(c.shelf_count,1)})});
        return json({cabinet:rows[0]});
      }
      case "delete_cabinet": {
        const books=await sb(env,`books?select=id&cabinet_id=eq.${pick(body.id)}&limit=1`);
        if(books.length) return json({error:"Không thể xóa tủ đang chứa tài liệu. Hãy chuyển hoặc xóa tài liệu trước."},409);
        await sb(env,`cabinets?id=eq.${pick(body.id)}`,{method:"DELETE"});
        return json({ok:true});
      }
      case "rotate_qr": {
        const id=body.cabinet_id;
        await sb(env,`cabinet_tokens?cabinet_id=eq.${pick(id)}&status=eq.active`,{method:"PATCH",body:JSON.stringify({status:"revoked",revoked_at:new Date().toISOString()})});
        const token=randomToken(),hash=await sha256(token);
        await sb(env,"cabinet_tokens",{method:"POST",body:JSON.stringify({cabinet_id:id,token_hash:hash,token_value:token,status:"active",created_by:user.id})});
        return json({token,url:`${new URL(request.url).origin}/c/${token}`});
      }
      case "create_doc_type": {
        const name=(body.name||"").trim(); if(!name) return json({error:"Tên loại tài liệu không được để trống."},400);
        const rows=await sb(env,"doc_types",{method:"POST",headers:{Prefer:"return=representation"},body:JSON.stringify({name,description:body.description||null})});
        return json({docType:rows[0]});
      }
      case "update_doc_type": {
        const name=(body.name||"").trim(); if(!body.id||!name) return json({error:"Tên loại tài liệu không được để trống."},400);
        const rows=await sb(env,`doc_types?id=eq.${pick(body.id)}`,{method:"PATCH",headers:{Prefer:"return=representation"},body:JSON.stringify({name,description:body.description||null})});
        await sb(env,`books?doc_type_id=eq.${pick(body.id)}`,{method:"PATCH",body:JSON.stringify({category:name})});
        return json({docType:rows[0]});
      }
      case "delete_doc_type": {
        const used=await sb(env,`books?select=id&doc_type_id=eq.${pick(body.id)}&limit=1`);
        if(used.length) return json({error:"Loại tài liệu đang được sử dụng. Hãy đổi loại cho các tài liệu trước khi xóa."},409);
        await sb(env,`doc_types?id=eq.${pick(body.id)}`,{method:"DELETE"}); return json({ok:true});
      }
      case "create_book":
      case "update_book": {
        const b=body.book||{};
        if(!b.code||!b.title||!b.cabinet_id) return json({error:"Mã, tên tài liệu và tủ là bắt buộc."},400);
        const payload={code:b.code.trim(),title:b.title.trim(),author:b.author||null,category:b.category||null,doc_type_id:b.doc_type_id||null,status:b.status||"Đang lưu trữ",cabinet_id:b.cabinet_id};
        const loc={cabinet_id:b.cabinet_id,shelf_no:num(b.shelf_no),level_no:num(b.level_no),position_no:num(b.position_no)};
        if(body.action==="create_book") await ensureFreeLocation(env,{...loc});
        else await ensureFreeLocation(env,{...loc,id:b.id});
        let book;
        if(body.action==="create_book") {
          const rows=await sb(env,"books",{method:"POST",headers:{Prefer:"return=representation"},body:JSON.stringify(payload)}); book=rows[0];
          await sb(env,"locations",{method:"POST",body:JSON.stringify({book_id:book.id,...loc})});
        } else {
          const rows=await sb(env,`books?id=eq.${pick(b.id)}`,{method:"PATCH",headers:{Prefer:"return=representation"},body:JSON.stringify(payload)}); book=rows[0];
          const existing=await sb(env,`locations?book_id=eq.${pick(b.id)}&select=id`);
          if(existing.length) await sb(env,`locations?id=eq.${pick(existing[0].id)}`,{method:"PATCH",body:JSON.stringify(loc)});
          else await sb(env,"locations",{method:"POST",body:JSON.stringify({book_id:b.id,...loc})});
        }
        return json({book});
      }
      case "delete_book": { await sb(env,`books?id=eq.${pick(body.id)}`,{method:"DELETE"}); return json({ok:true}); }
      case "export": {
        const rows=await sb(env,"books?select=code,title,author,status,category,cabinets(code),locations(shelf_no,level_no,position_no)&order=code.asc");
        return json({books:rows.map(b=>({code:b.code,title:b.title,author:b.author,status:b.status,category:b.category,cabinet_code:b.cabinets?.code,shelf_no:b.locations?.shelf_no,level_no:b.locations?.level_no,position_no:b.locations?.position_no}))});
      }
      default: return json({error:"Thao tác không được hỗ trợ."},400);
    }
  } catch(e) { return json({error:e.message||"Lỗi máy chủ."},500); }
}
