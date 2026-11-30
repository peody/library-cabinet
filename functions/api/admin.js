import { json, sb, adminUser, randomToken, sha256 } from "../_lib.js";
const pick = (v) => encodeURIComponent(String(v));
async function listAll(env) {
  const cabinets = await sb(env,"cabinets?select=id,code,name,room,shelf_count,created_at&order=code.asc");
  const books = await sb(env,"books?select=id,code,title,author,category,status,cabinet_id,locations(shelf_no,level_no,position_no),cabinets(code)&order=title.asc");
  return { cabinets, books: books.map(b=>({...b,cabinet_code:b.cabinets?.code||"",location:b.locations})) };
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
        const created=await sb(env,"cabinets",{method:"POST",headers:{Prefer:"return=representation"},body:JSON.stringify({code:c.code,name:c.name,room:c.room||null,shelf_count:c.shelf_count||1})});
        const cabinet=created[0], token=randomToken(), hash=await sha256(token);
        await sb(env,"cabinet_tokens",{method:"POST",body:JSON.stringify({cabinet_id:cabinet.id,token_hash:hash,status:"active",created_by:user.id})});
        return json({cabinet,token,url:`${new URL(request.url).origin}/c/${token}`});
      }
      case "rotate_qr": {
        const id=body.cabinet_id;
        await sb(env,`cabinet_tokens?cabinet_id=eq.${pick(id)}&status=eq.active`,{method:"PATCH",body:JSON.stringify({status:"revoked",revoked_at:new Date().toISOString()})});
        const token=randomToken(),hash=await sha256(token);
        await sb(env,"cabinet_tokens",{method:"POST",body:JSON.stringify({cabinet_id:id,token_hash:hash,status:"active",created_by:user.id})});
        return json({token,url:`${new URL(request.url).origin}/c/${token}`});
      }
      case "create_book":
      case "update_book": {
        const b=body.book||{};
        if(!b.code||!b.title||!b.cabinet_id) return json({error:"Mã, tên tài liệu và tủ là bắt buộc."},400);
        let book;
        const payload={code:b.code,title:b.title,author:b.author||null,category:b.category||null,status:b.status||"Đang lưu trữ",cabinet_id:b.cabinet_id};
        if(body.action==="create_book") {
          const rows=await sb(env,"books",{method:"POST",headers:{Prefer:"return=representation"},body:JSON.stringify(payload)});
          book=rows[0];
          await sb(env,"locations",{method:"POST",body:JSON.stringify({book_id:book.id,cabinet_id:b.cabinet_id,shelf_no:b.shelf_no||1,level_no:b.level_no||1,position_no:b.position_no||1})});
        } else {
          const rows=await sb(env,`books?id=eq.${pick(b.id)}`,{method:"PATCH",headers:{Prefer:"return=representation"},body:JSON.stringify(payload)});
          book=rows[0];
          const existing=await sb(env,`locations?book_id=eq.${pick(b.id)}&select=id`);
          if(existing.length) await sb(env,`locations?id=eq.${pick(existing[0].id)}`,{method:"PATCH",body:JSON.stringify({cabinet_id:b.cabinet_id,shelf_no:b.shelf_no||1,level_no:b.level_no||1,position_no:b.position_no||1})});
          else await sb(env,"locations",{method:"POST",body:JSON.stringify({book_id:b.id,cabinet_id:b.cabinet_id,shelf_no:b.shelf_no||1,level_no:b.level_no||1,position_no:b.position_no||1})});
        }
        return json({book});
      }
      case "delete_book": {
        await sb(env,`books?id=eq.${pick(body.id)}`,{method:"DELETE"});
        return json({ok:true});
      }
      case "export": {
        const rows=await sb(env,"books?select=code,title,author,status,cabinets(code),locations(shelf_no,level_no,position_no)&order=code.asc");
        return json({books:rows.map(b=>({code:b.code,title:b.title,author:b.author,status:b.status,cabinet_code:b.cabinets?.code,shelf_no:b.locations?.shelf_no,level_no:b.locations?.level_no,position_no:b.locations?.position_no}))});
      }
      default: return json({error:"Thao tác không được hỗ trợ."},400);
    }
  } catch(e) { return json({error:e.message||"Lỗi máy chủ."},500); }
}