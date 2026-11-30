import React, { useEffect, useMemo, useState } from "react";
import { Search, BookOpen, MapPin, ShieldCheck, LogIn, LogOut, Plus, RefreshCw, Trash2, Pencil, QrCode, Boxes, ArrowLeft, Download, AlertCircle } from "lucide-react";
import { QRCodeCanvas } from "qrcode.react";
import { supabase } from "./supabase";
import { api } from "./api";

const getToken = () => location.pathname.match(/^\/c\/([^/]+)/)?.[1];
const fmt = (v) => v || "Chưa cập nhật";
function Notice({ children, error }) { return children ? <div className={error ? "notice error" : "notice"}>{children}</div> : null; }

function PublicCatalog({ token }) {
  const [catalog, setCatalog] = useState(null), [query, setQuery] = useState(""), [error, setError] = useState(""), [selected, setSelected] = useState(null);
  useEffect(() => { api.catalog(token).then(setCatalog).catch(e => setError(e.message)); }, [token]);
  const books = useMemo(() => (catalog?.books || []).filter(b => [b.code,b.title,b.author,b.category].join(" ").toLowerCase().includes(query.toLowerCase())), [catalog, query]);
  const grouped = useMemo(() => {
    const map = {};
    books.forEach(b => { const k = `Ngăn ${b.location?.shelf_no ?? "?"} · Tầng ${b.location?.level_no ?? "?"}`; (map[k] ||= []).push(b); });
    return map;
  }, [books]);
  if (error) return <main className="center"><div className="empty"><AlertCircle size={34}/><h2>Không thể mở danh mục</h2><p>{error}</p><small>Kiểm tra QR hoặc liên hệ quản trị viên.</small></div></main>;
  if (!catalog) return <main className="center">Đang tải danh mục…</main>;
  return <main className="container public">
    <header className="public-head"><div className="brand-mark"><BookOpen/></div><div><div className="eyebrow">DANH MỤC LƯU TRỮ</div><h1>{catalog.cabinet.name}</h1><p>{catalog.cabinet.code} · {fmt(catalog.cabinet.room)}</p></div></header>
    <div className="stats"><div><strong>{catalog.books.length}</strong><span>Tài liệu trong tủ</span></div><div><strong>{books.length}</strong><span>Kết quả phù hợp</span></div><div><strong>{catalog.cabinet.shelf_count || "—"}</strong><span>Ngăn / khoang</span></div></div>
    <label className="search"><Search size={19}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Tìm theo tên, mã hoặc tác giả…"/></label>
    <div className="section-title"><div><h2>Danh mục tài liệu</h2><p>Chỉ hiển thị thông tin nhận dạng và vị trí lưu trữ.</p></div></div>
    {books.length === 0 ? <div className="empty"><BookOpen/><p>Không tìm thấy tài liệu phù hợp.</p></div> : <div className="book-list">
      {books.map(b => <button className={`book-row ${selected?.id===b.id?"chosen":""}`} key={b.id} onClick={()=>setSelected(selected?.id===b.id?null:b)}>
        <div className="book-icon"><BookOpen size={20}/></div><div className="book-info"><strong>{b.title}</strong><span>{b.code} · {fmt(b.author)}</span><small>{fmt(b.category)} · {fmt(b.status)}</small></div>
        <div className="loc"><MapPin size={14}/><span>Ngăn {b.location?.shelf_no ?? "—"}<br/>Tầng {b.location?.level_no ?? "—"} · VT {b.location?.position_no ?? "—"}</span></div>
      </button>)}
    </div>}
    {selected && <div className="location-panel"><div className="eyebrow">VỊ TRÍ ĐƯỢC CHỌN</div><h3>{selected.title}</h3><p>{catalog.cabinet.name} → Ngăn {selected.location?.shelf_no} → Tầng {selected.location?.level_no} → Vị trí {selected.location?.position_no}</p></div>}
    <div className="privacy-note"><ShieldCheck size={17}/><span>Danh mục không chứa bản scan, tệp PDF hoặc nội dung tài liệu.</span></div>
    <footer>HỆ THỐNG TRA CỨU TỦ SÁCH</footer>
  </main>;
}

function Admin() {
  const [session,setSession] = useState(null), [email,setEmail] = useState(""), [password,setPassword] = useState("");
  const [data,setData] = useState({ cabinets:[], books:[] }), [error,setError] = useState(""), [message,setMessage] = useState("");
  const [tab,setTab] = useState("books"), [editing,setEditing] = useState(null), [form,setForm] = useState({code:"",title:"",author:"",category:"",status:"Đang lưu trữ",cabinet_id:"",shelf_no:1,level_no:1,position_no:1});
  const [qr,setQr] = useState(null), [newCab,setNewCab] = useState({code:"",name:"",room:"",shelf_count:4});
  useEffect(()=>{ if(!supabase) return; supabase.auth.getSession().then(({data})=>setSession(data.session)); const {data:sub}=supabase.auth.onAuthStateChange((_e,s)=>setSession(s)); return ()=>sub.subscription.unsubscribe(); },[]);
  async function refresh(){ try { const d=await api.admin("list"); setData(d); setError(""); } catch(e){setError(e.message);} }
  useEffect(()=>{if(session) refresh();},[session]);
  async function login(e){e.preventDefault();setError("");const {data,error}=await supabase.auth.signInWithPassword({email,password});if(error)setError(error.message);else setSession(data.session);}
  async function logout(){await supabase.auth.signOut();setSession(null);}
  function flash(s){setMessage(s);setTimeout(()=>setMessage(""),3500);}
  function editBook(b){setEditing(b);setForm({...form,...b, cabinet_id:b.cabinet_id, shelf_no:b.location?.shelf_no||1,level_no:b.location?.level_no||1,position_no:b.location?.position_no||1});setTab("books");}
  async function saveBook(e){e.preventDefault();try{await api.admin(editing?"update_book":"create_book",{book:{...form,id:editing?.id}});setEditing(null);setForm({code:"",title:"",author:"",category:"",status:"Đang lưu trữ",cabinet_id:data.cabinets[0]?.id||"",shelf_no:1,level_no:1,position_no:1});await refresh();flash("Đã lưu tài liệu.");}catch(e){setError(e.message);}}
  async function removeBook(id){if(!confirm("Xóa tài liệu này khỏi danh mục?"))return;try{await api.admin("delete_book",{id});await refresh();flash("Đã xóa tài liệu.");}catch(e){setError(e.message);}}
  async function createCabinet(e){e.preventDefault();try{const d=await api.admin("create_cabinet",{cabinet:newCab});setQr({url:d.url,name:newCab.name,token:d.token});setNewCab({code:"",name:"",room:"",shelf_count:4});await refresh();flash("Đã tạo tủ và mã QR.");}catch(e){setError(e.message);}}
  async function rotateQr(c){if(!confirm("Tạo QR mới sẽ vô hiệu hóa QR cũ của tủ này. Tiếp tục?"))return;try{const d=await api.admin("rotate_qr",{cabinet_id:c.id});setQr({url:d.url,name:c.name,token:d.token});flash("Đã cấp QR mới; QR cũ bị thu hồi.");}catch(e){setError(e.message);}}
  async function downloadCsv(){try{const d=await api.admin("export");const rows=[["Mã","Tên tài liệu","Tác giả","Tủ","Ngăn","Tầng","Vị trí","Tình trạng"],...d.books.map(b=>[b.code,b.title,b.author,b.cabinet_code,b.shelf_no,b.level_no,b.position_no,b.status])];const csv=rows.map(r=>r.map(x=>`"${String(x??"").replaceAll('"','""')}"`).join(",")).join("\n");const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"}));a.download="danh-muc-tu-sach.csv";a.click();URL.revokeObjectURL(a.href);}catch(e){setError(e.message);}}
  if(!supabase) return <main className="center"><div className="empty"><h2>Chưa cấu hình Supabase</h2><p>Điền VITE_SUPABASE_URL và VITE_SUPABASE_ANON_KEY trong môi trường build.</p></div></main>;
  if(!session) return <main className="login-wrap"><form className="login-card" onSubmit={login}><div className="brand-mark"><ShieldCheck/></div><div className="eyebrow">KHU VỰC QUẢN TRỊ</div><h1>Đăng nhập</h1><p>Chỉ tài khoản được quản trị viên cấp quyền mới có thể truy cập.</p><Notice error>{error}</Notice><label>Email<input type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Mật khẩu<input type="password" required value={password} onChange={e=>setPassword(e.target.value)}/></label><button className="primary full"><LogIn size={17}/> Đăng nhập</button><a href="/" className="back-link">← Về trang chủ</a></form></main>;
  return <main className="admin-shell">
    <aside className="sidebar"><div className="side-brand"><div className="brand-mark"><BookOpen/></div><div><b>LIBRARY</b><small>MANAGEMENT</small></div></div><button className={tab==="books"?"nav active":"nav"} onClick={()=>setTab("books")}><BookOpen/> Tài liệu</button><button className={tab==="cabinets"?"nav active":"nav"} onClick={()=>setTab("cabinets")}><Boxes/> Tủ sách & QR</button><div className="side-bottom"><span>{session.user.email}</span><button className="nav" onClick={logout}><LogOut/> Đăng xuất</button></div></aside>
    <section className="admin-main"><header className="admin-top"><div><div className="eyebrow">QUẢN TRỊ HỆ THỐNG</div><h1>{tab==="books"?"Quản lý tài liệu":"Quản lý tủ sách"}</h1></div><button className="button ghost" onClick={refresh}><RefreshCw size={16}/> Làm mới</button></header>
      <Notice error>{error}</Notice><Notice>{message}</Notice>
      {tab==="books" ? <div className="admin-grid"><form className="panel form-panel" onSubmit={saveBook}><div className="panel-head"><h2>{editing?"Sửa tài liệu":"Thêm tài liệu"}</h2>{editing&&<button type="button" className="text-button" onClick={()=>{setEditing(null);setForm({...form,code:"",title:""});}}>Hủy sửa</button>}</div>
        <label>Mã tài liệu<input required value={form.code} onChange={e=>setForm({...form,code:e.target.value})}/></label><label>Tên tài liệu<input required value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></label><label>Tác giả / đơn vị biên soạn<input value={form.author||""} onChange={e=>setForm({...form,author:e.target.value})}/></label><label>Loại tài liệu<input value={form.category||""} onChange={e=>setForm({...form,category:e.target.value})}/></label>
        <label>Tủ sách<select required value={form.cabinet_id} onChange={e=>setForm({...form,cabinet_id:e.target.value})}><option value="">Chọn tủ</option>{data.cabinets.map(c=><option key={c.id} value={c.id}>{c.code} - {c.name}</option>)}</select></label>
        <div className="three-fields"><label>Ngăn<input type="number" min="1" value={form.shelf_no} onChange={e=>setForm({...form,shelf_no:+e.target.value})}/></label><label>Tầng<input type="number" min="1" value={form.level_no} onChange={e=>setForm({...form,level_no:+e.target.value})}/></label><label>Vị trí<input type="number" min="1" value={form.position_no} onChange={e=>setForm({...form,position_no:+e.target.value})}/></label></div>
        <label>Tình trạng<select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option>Đang lưu trữ</option><option>Đang cho mượn</option><option>Đang kiểm kê</option><option>Ngừng lưu trữ</option></select></label><button className="primary full"><Plus size={17}/>{editing?"Lưu thay đổi":"Thêm vào danh mục"}</button>
      </form><div className="panel"><div className="panel-head"><div><h2>Danh mục hiện có</h2><p>{data.books.length} tài liệu</p></div><button className="button ghost" onClick={downloadCsv}><Download size={16}/> CSV</button></div><div className="table-wrap"><table><thead><tr><th>Tài liệu</th><th>Vị trí</th><th></th></tr></thead><tbody>{data.books.map(b=><tr key={b.id}><td><b>{b.title}</b><small>{b.code} · {b.author||"—"}</small></td><td>{b.cabinet_code}<small>Ngăn {b.shelf_no} · Tầng {b.level_no} · VT {b.position_no}</small></td><td><div className="actions"><button title="Sửa" onClick={()=>editBook(b)}><Pencil size={16}/></button><button title="Xóa" onClick={()=>removeBook(b.id)}><Trash2 size={16}/></button></div></td></tr>)}</tbody></table>{!data.books.length&&<p className="muted pad">Chưa có tài liệu. Hãy thêm tủ trước.</p>}</div></div></div> :
      <div className="admin-grid"><form className="panel form-panel" onSubmit={createCabinet}><h2>Tạo tủ mới</h2><label>Mã tủ<input required value={newCab.code} onChange={e=>setNewCab({...newCab,code:e.target.value.toUpperCase()})} placeholder="A01"/></label><label>Tên tủ<input required value={newCab.name} onChange={e=>setNewCab({...newCab,name:e.target.value})} placeholder="Tủ tài liệu số 01"/></label><label>Phòng / khu vực<input value={newCab.room} onChange={e=>setNewCab({...newCab,room:e.target.value})}/></label><label>Số ngăn<input type="number" min="1" value={newCab.shelf_count} onChange={e=>setNewCab({...newCab,shelf_count:+e.target.value})}/></label><button className="primary full"><QrCode size={17}/> Tạo tủ và QR</button></form>
      <div className="panel"><div className="panel-head"><div><h2>Các tủ đang quản lý</h2><p>{data.cabinets.length} tủ</p></div></div>{data.cabinets.map(c=><div className="cabinet-row" key={c.id}><div className="book-icon"><Boxes/></div><div className="book-info"><b>{c.name}</b><span>{c.code} · {c.room||"Chưa có vị trí"}</span></div><button className="button ghost" onClick={()=>rotateQr(c)}><RefreshCw size={15}/> Cấp lại QR</button></div>)}</div></div>}
    </section>
    {qr&&<div className="modal-backdrop" onClick={()=>setQr(null)}><div className="qr-modal" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setQr(null)}>×</button><div className="eyebrow">MÃ QR ĐÃ TẠO</div><h2>{qr.name}</h2><div className="qr-paper"><QRCodeCanvas value={qr.url} size={220} includeMargin/></div><p>In mã này và dán bên trong khu vực được kiểm soát của tủ.</p><div className="url-box">{qr.url}</div><button className="primary full" onClick={()=>window.print()}><Download size={16}/> In / lưu QR</button><small>Hãy lưu hoặc in QR ngay. Token chỉ được hiển thị tại lần tạo này.</small></div></div>}
  </main>;
}

export default function App(){
  const token=getToken();
  if(token) return <PublicCatalog token={token}/>;
  if(location.pathname.startsWith("/admin")) return <Admin/>;
  return <main className="container landing"><div className="brand-mark"><BookOpen/></div><div className="eyebrow">PERSONAL LIBRARY CATALOG</div><h1>Tra cứu tủ sách<br/><em>nhanh chóng, chính xác.</em></h1><p>Quét mã QR trên tủ để xem danh mục và vị trí tài liệu. Không hiển thị nội dung sách.</p><a className="primary link-button" href="/admin"><ShieldCheck size={17}/> Khu vực quản trị</a><div className="landing-foot">HỆ THỐNG QUẢN LÝ VỊ TRÍ TÀI LIỆU</div></main>;
}