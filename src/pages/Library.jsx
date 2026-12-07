import React, { useEffect, useState } from "react";
import { ArrowDown, ArrowRight, BookOpen, Layers3, MapPin, QrCode, RefreshCw, ShieldCheck } from "lucide-react";
import { api } from "../api";
import { Brand, Empty, Loading } from "../components/UI";
import { number } from "../lib/catalog";

// A cabinet outline, not an inventory illustration: only its real floor count is drawn.
function CabinetOutline({ cabinet }) {
  const count = Number(cabinet.floor_count);
  const floors = Number.isInteger(count) && count > 0 && count <= 30 ? count : 0;
  return <div className="library-cabinet-art" aria-hidden="true">
    <span className="library-art-halo"/>
    <div className="library-cabinet-outline">
      <div className="library-outline-crown"/>
      <div className="library-outline-glass" style={{ gridTemplateRows: floors ? `repeat(${floors}, 1fr)` : "1fr" }}>
        {Array.from({ length: floors }, (_, index) => <span className="library-outline-floor" key={index}><small>{String(index + 1).padStart(2, "0")}</small></span>)}
        <i className="library-outline-join"/><i className="library-outline-handle left"/><i className="library-outline-handle right"/>
      </div>
      <div className="library-outline-base"><span>{cabinet.code}</span></div>
      <i className="library-outline-feet"/>
    </div>
    <span className="library-art-caption">TỦ → TẦNG → TÀI LIỆU</span>
  </div>;
}

export function LibraryPage({ token }) {
  const [library, setLibrary] = useState(null), [error, setError] = useState(""), [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLibrary(null); setError("");
    if (!/^[a-f0-9]{64}$/.test(token)) { setError("Đường dẫn QR chưa đúng định dạng. Hãy quét lại mã trên bảng tủ sách."); return () => controller.abort(); }
    api.library(token, controller.signal).then(setLibrary).catch(err => { if (err.name !== "AbortError") setError(err.message); });
    return () => controller.abort();
  }, [token, attempt]);
  const header = <header className="site-header shell"><Brand/><span className="header-caption"><span className="status-dot"/> MỘT MÃ QR · CẢ TỦ SÁCH</span></header>;
  if (error) return <div className="public-page library-page">{header}<main className="error-page"><Empty title="Chưa mở được danh mục chung" icon={QrCode}>{error}</Empty><button className="button primary" type="button" onClick={() => setAttempt(n => n + 1)}><RefreshCw size={17}/> Thử lại</button><p className="muted">Nếu QR đã được cấp lại, hãy quét mã mới trên bảng tủ sách.</p></main></div>;
  if (!library) return <div className="public-page library-page">{header}<Loading>Đang mở không gian tủ sách…</Loading></div>;
  const cabinets = library.cabinets || [];
  return <div className="public-page library-page">
    {header}
    <main className="shell">
      <section className="library-hero" aria-labelledby="library-title">
        <div className="library-hero-copy"><p className="eyebrow"><span/> KHÔNG GIAN LƯU GIỮ TRI THỨC</p><h1 id="library-title">{cabinets.length === 3 ? "Ba tủ sách." : "Tủ sách của bạn."}<br/><em>Một điểm hẹn.</em></h1><p>Chọn một tủ để khám phá danh mục.<br/> Tìm cuốn bạn cần, biết ngay tầng lưu trữ.</p><a href="#chon-tu" className="library-start">Chọn tủ để bắt đầu <ArrowDown size={17}/></a></div>
        <div className="library-hero-note"><span className="library-note-mark" aria-hidden="true"><BookOpen size={42} strokeWidth={1.1}/></span><span className="eyebrow">CÙNG MỘT MÃ QR</span><strong>{number(cabinets.length)}<em>tủ sách</em></strong><span className="library-note-line"/><p>Một lần quét.<br/>Nhiều điều để tìm.</p><span className="library-note-star" aria-hidden="true">✳</span></div>
      </section>
      <div className="library-overview" aria-label="Thống kê danh mục chung"><div><strong>{number(library.total_books || 0)}</strong><span>tài liệu trong danh mục</span></div><div><strong>{number(library.total_copies || 0)}{library.unknown_quantity_count ? "+" : ""}</strong><span>bản đã ghi số lượng</span></div><p><ShieldCheck size={21}/><span>Tra cứu danh mục và nơi lưu.<br/> Nội dung tài liệu được giữ tại tủ.</span></p></div>
      <section className="library-selection" id="chon-tu" aria-labelledby="cabinet-selection-title">
        <div className="library-section-heading"><div><span className="eyebrow">01 / CHỌN TỦ SÁCH</span><h2 id="cabinet-selection-title">Bạn muốn tìm ở tủ nào<span>?</span></h2></div><p>Chọn tủ → Tìm tài liệu → Xem tầng</p></div>
        {cabinets.length ? <div className="library-cabinet-grid">{cabinets.map((cabinet, index) => <a className={`library-cabinet-card library-tone-${index % 3}`} key={cabinet.id} href={`/library/${token}/c/${cabinet.id}`} aria-label={`Mở ${cabinet.name}`}>
          <div className="library-card-eyebrow"><span>{cabinet.code}</span><span><Layers3 size={13}/>{cabinet.floor_count ? `${cabinet.floor_count} tầng` : "Chưa ghi số tầng"}</span></div>
          <CabinetOutline cabinet={cabinet}/>
          <div className="library-card-content"><h3>{cabinet.name}</h3>{cabinet.room && <p className="library-card-room"><MapPin size={13}/>{cabinet.room}</p>}<div className="library-card-counts"><span><b>{number(cabinet.book_count || 0)}</b> tài liệu</span><span><b>{number(cabinet.copy_count || 0)}{cabinet.unknown_quantity_count ? "+" : ""}</b> bản đã ghi</span></div><div className="library-card-open"><span>Mở danh mục</span><span className="library-open-arrow"><ArrowRight size={19}/></span></div></div>
        </a>)}</div> : <Empty title="Chưa có tủ trong danh mục">Quản trị viên có thể thêm tủ và xếp tài liệu để bắt đầu tra cứu.</Empty>}
      </section>
      <section className="library-help"><span className="library-help-icon"><MapPin size={24}/></span><div><h2>Chọn đúng tủ, tìm đúng tầng.</h2><p>Trong mỗi tủ, bạn có thể tìm theo tên tài liệu, tác giả, loại tài liệu hoặc chọn trực tiếp tầng trên sơ đồ.</p></div><span className="library-help-end" aria-hidden="true">✳</span></section>
    </main>
    <footer className="site-footer shell"><Brand/><p>Mỗi tài liệu có một nơi. Mỗi tìm kiếm có một lối.</p><span>TRA CỨU TỦ SÁCH · V3.2</span></footer>
  </div>;
}
