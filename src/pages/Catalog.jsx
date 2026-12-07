import React, { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowDown, ArrowUpRight, BookOpen, CircleHelp, LayoutGrid, List, MapPin, Search, ShieldCheck, X, RefreshCw, ArrowRight, QrCode } from "lucide-react";
import { api } from "../api";
import { Brand, Empty, Loading, Modal } from "../components/UI";
import CabinetMap from "../components/CabinetMap";
import { countCopies, floorCountOf, levelOf, matchesSearch, number } from "../lib/catalog";

function BookTile({ book, onClick, index }) {
  const swatches = ["moss", "terracotta", "ochre", "slate"];
  const tone = swatches[(String(book.category || "").length + index) % swatches.length];
  return <button className={`catalog-card card-${tone}`} onClick={() => onClick(book)} type="button">
    <div className="card-top"><span className="type-tag">{book.category || "Chưa phân loại"}</span><ArrowUpRight size={18}/></div>
    <span className="book-mark" aria-hidden="true"><BookOpen size={28} strokeWidth={1.2}/></span>
    <div className="card-copy"><span className="book-code">{book.code}</span><h3>{book.title}</h3><p>{book.author || "Chưa ghi tác giả"}</p></div>
    <div className="card-bottom"><span><MapPin size={14}/>{levelOf(book) ? `Tầng ${levelOf(book)}` : "Chờ xếp vị trí"}</span><small>{book.quantity == null ? "Số lượng chưa ghi" : `${book.quantity} bản`}</small></div>
  </button>;
}

export function CatalogPage({ token, libraryToken = null, cabinetId = null }) {
  const libraryHref = libraryToken ? `/library/${libraryToken}` : null;
  const [catalog, setCatalog] = useState(null), [error, setError] = useState(""), [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState(""), [category, setCategory] = useState(""), [group, setGroup] = useState(""), [floor, setFloor] = useState(null);
  const [view, setView] = useState("cards"), [selected, setSelected] = useState(null), [limit, setLimit] = useState(24);
  useEffect(() => {
    const controller = new AbortController();
    setError(""); setCatalog(null);
    const load = libraryToken ? api.libraryCatalog(libraryToken, cabinetId, controller.signal) : api.catalog(token, controller.signal);
    load.then(setCatalog).catch(e => { if (e.name !== "AbortError") setError(e.message); });
    return () => controller.abort();
  }, [token, libraryToken, cabinetId, attempt]);
  useEffect(() => setLimit(24), [query, category, group, floor]);
  const books = catalog?.books || [];
  const categories = useMemo(() => [...new Set(books.map(b => b.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, "vi")), [catalog]);
  const groups = useMemo(() => [...new Set(books.map(b => b.source_group).filter(Boolean))].sort((a, b) => a.localeCompare(b, "vi")), [catalog]);
  const filtered = useMemo(() => books.filter(b => matchesSearch(b, query) && (!category || b.category === category) && (!group || b.source_group === group) && (!floor || Number(levelOf(b)) === Number(floor))), [catalog, query, category, group, floor]);
  const clear = () => { setQuery(""); setCategory(""); setGroup(""); setFloor(null); };
  const unknownCopies = books.filter(b => b.quantity == null).length;
  if (error) return <div className="public-page"><header className="site-header shell"><Brand/></header><main className="error-page"><Empty title="Chưa mở được tủ sách" icon={QrCode}>{error}</Empty><button className="button primary" onClick={() => setAttempt(a => a + 1)}><RefreshCw size={17}/> Thử lại</button><p className="muted">Nếu QR đã được cấp lại, hãy quét mã mới trên tủ.</p>{libraryHref && <a className="text-link library-error-back" href={libraryHref}><ArrowLeft size={16}/> Chọn tủ khác</a>}</main></div>;
  if (!catalog) return <div className="public-page"><header className="site-header shell"><Brand/></header><Loading>Đang mở tủ sách của bạn…</Loading></div>;
  const cabinet = catalog.cabinet;
  const floorCount = floorCountOf(cabinet, books);
  return <div className="public-page">
    <header className="site-header shell"><Brand/><span className="header-caption"><span className="status-dot"/> DANH MỤC TỦ SÁCH</span></header>
    <main>
      {libraryHref && <nav className="shared-catalog-nav shell" aria-label="Điều hướng tủ sách"><a href={libraryHref}><ArrowLeft size={17}/> Chọn tủ khác</a><span>Danh mục chung <span aria-hidden="true">/</span> <b>{cabinet.name}</b></span></nav>}
      <section className="catalog-hero shell">
        <div className="hero-copy"><p className="eyebrow"><span/> MỞ DANH MỤC · TÌM TRI THỨC</p><h1>Mỗi cuốn sách,<br/><em>một nơi để tìm.</em></h1><p className="hero-description">Khám phá danh mục, tìm đúng tài liệu và biết ngay sách đang ở tầng nào.</p><a className="text-link" href="#danh-muc">Bắt đầu tra cứu <ArrowDown size={15}/></a></div>
        <div className="cabinet-identity"><span className="identity-deco" aria-hidden="true">✳</span><span className="eyebrow">BẠN ĐANG XEM</span><h2>{cabinet.name}</h2><span className="identity-code">{cabinet.code}</span>{cabinet.room && <p><MapPin size={14}/>{cabinet.room}</p>}<div className="identity-bottom"><BookOpen size={17}/><span>{libraryToken ? "Danh mục của tủ bạn đã chọn" : "Danh mục của tủ vừa quét QR"}</span></div></div>
      </section>
      <section className="catalog-stats shell" aria-label="Thống kê tủ"><div><strong>{number(books.length)}</strong><span>tài liệu</span></div><div><strong>{number(countCopies(books))}{unknownCopies ? "+" : ""}</strong><span>bản đã ghi số lượng</span></div><div><strong>{floorCount ? number(floorCount) : "—"}</strong><span>tầng lưu trữ</span></div><p><ShieldCheck size={21}/><span>Tra cứu thông tin và nơi lưu.<br/>Nội dung tài liệu được giữ tại tủ.</span></p></section>
      <div className="catalog-workspace shell" id="danh-muc">
        <aside className="catalog-aside"><div className="aside-title"><span className="section-number">01 /</span><h2>Nhìn tủ, chọn tầng</h2></div><CabinetMap cabinet={cabinet} books={books} selectedLevel={selected ? levelOf(selected) : floor} onSelectLevel={level => { setFloor(level); setSelected(null); }}/><button className={`all-floors ${!floor ? "active" : ""}`} type="button" onClick={() => setFloor(null)}><LayoutGrid size={16}/> Xem tất cả các tầng <span>{books.length}</span></button><div className="aside-note"><CircleHelp size={16}/><p>Chọn một tầng trên sơ đồ để lọc danh mục. Chọn tài liệu để xem thông tin và tầng lưu trữ.</p></div></aside>
        <section className="catalog-results" aria-label="Kết quả tra cứu"><div className="results-heading"><div><span className="section-number">02 / DANH MỤC</span><h2>Tìm cuốn bạn cần<span>.</span></h2></div><div className="view-switch"><button type="button" aria-label="Xem dạng thẻ" aria-pressed={view === "cards"} className={view === "cards" ? "active" : ""} onClick={() => setView("cards")}><LayoutGrid size={17}/></button><button type="button" aria-label="Xem dạng danh sách" aria-pressed={view === "list"} className={view === "list" ? "active" : ""} onClick={() => setView("list")}><List size={19}/></button></div></div>
          <div className="catalog-search"><Search size={21}/><input aria-label="Tìm tài liệu" placeholder="Tên sách, tác giả hoặc mã tài liệu…" value={query} onChange={e => setQuery(e.target.value)}/>{query && <button type="button" className="icon-button" aria-label="Xóa từ khóa" onClick={() => setQuery("")}><X size={16}/></button>}<kbd>TÌM</kbd></div>
          <div className="catalog-filters"><label><span className="sr-only">Loại tài liệu</span><select value={category} onChange={e => setCategory(e.target.value)}><option value="">Tất cả loại tài liệu</option>{categories.map(c => <option key={c}>{c}</option>)}</select></label>{groups.length > 0 && <label><span className="sr-only">Nhóm sách</span><select value={group} onChange={e => setGroup(e.target.value)}><option value="">Tất cả nhóm sách</option>{groups.map(g => <option key={g}>{g}</option>)}</select></label>}<label><span className="sr-only">Tầng</span><select value={floor || ""} onChange={e => setFloor(e.target.value ? Number(e.target.value) : null)}><option value="">Tất cả tầng</option>{Array.from({ length: floorCount }, (_, i) => <option key={i} value={i + 1}>Tầng {i + 1}</option>)}</select></label></div>
          <div className="result-count" aria-live="polite"><span><b>{number(filtered.length)}</b> tài liệu{floor ? ` · Tầng ${floor}` : " trong danh mục"}</span>{(query || category || group || floor) && <button type="button" className="text-button" onClick={clear}>Bỏ bộ lọc <X size={12}/></button>}</div>
          {filtered.length ? <><div className={`catalog-books ${view === "list" ? "catalog-list" : ""}`}>{filtered.slice(0, limit).map((book, index) => <BookTile key={book.id} book={book} index={index} onClick={setSelected}/>)}</div>{filtered.length > limit && <button className="button secondary load-more" onClick={() => setLimit(n => n + 24)}>Xem thêm {Math.min(24, filtered.length - limit)} tài liệu <ArrowDown size={16}/></button>}</> : <Empty title={books.length ? "Chưa tìm thấy tài liệu phù hợp" : "Chưa có tài liệu trong danh mục tủ"}>{books.length ? "Thử từ khóa ngắn hơn hoặc bỏ bớt bộ lọc." : "Danh mục sẽ xuất hiện sau khi quản trị viên gán tài liệu vào tủ này."}</Empty>}
        </section>
      </div>
    </main>
    <footer className="site-footer shell"><Brand/><p>Mỗi tài liệu có một nơi. Mỗi tìm kiếm có một lối.</p><span>TRA CỨU TỦ SÁCH · V3.2</span></footer>
    {selected && <Modal title="Thông tin tài liệu" eyebrow={`${cabinet.code} / DANH MỤC`} onClose={() => setSelected(null)} wide><div className="book-detail"><div><span className="type-tag">{selected.category || "Chưa phân loại"}</span><h3>{selected.title}</h3><p className="detail-author">{selected.author || "Chưa ghi tác giả"}</p><dl className="detail-facts"><div><dt>Mã tài liệu</dt><dd>{selected.code}</dd></div><div><dt>Năm xuất bản</dt><dd>{selected.publication_year || "Chưa ghi"}</dd></div><div><dt>Số lượng</dt><dd>{selected.quantity == null ? "Chưa ghi" : `${selected.quantity} bản`}</dd></div><div><dt>Nhóm sách</dt><dd>{selected.source_group || "Chưa ghi"}</dd></div><div><dt>Tình trạng</dt><dd>{selected.status || "Chưa cập nhật"}</dd></div></dl><div className="location-callout"><MapPin size={23}/><div><small>NƠI LƯU TRỮ</small><strong>{cabinet.name} · Tầng {levelOf(selected) || "chưa xếp"}</strong></div></div></div><CabinetMap cabinet={cabinet} books={books} selectedLevel={levelOf(selected)} compact/></div></Modal>}
  </div>;
}

export function LandingPage() {
  return <div className="public-page landing-page"><header className="site-header shell"><Brand/><a className="button subtle" href="/admin">Quản trị <ArrowUpRight size={16}/></a></header><main className="landing-hero shell"><div className="hero-copy"><p className="eyebrow"><span/> KHÔNG GIAN LƯU GIỮ TRI THỨC</p><h1>Tủ sách quen.<br/><em>Cách tìm mới.</em></h1><p className="hero-description">Quét QR chung, chọn tủ sách rồi tìm tài liệu và tầng lưu trữ. Tất cả ngay trên điện thoại.</p><div className="scan-instruction"><QrCode size={27}/><span>Mở camera điện thoại<br/><strong>Quét mã QR chung của tủ sách</strong></span><ArrowRight size={21}/></div><a className="text-link" href="/admin">Mở trang quản trị <ArrowUpRight size={15}/></a></div><div className="landing-art"><span className="art-ring"/><section className="landing-guide" aria-label="Cách tra cứu"><span className="eyebrow">MỘT MÃ QR · CHỌN TỦ · TRA CỨU</span><h2>Tìm đúng tài liệu.<br/><em>Đến đúng tầng.</em></h2><ol><li><span>01</span><div><b>Quét QR chung</b><p>Mở camera và quét mã trên bảng tủ sách.</p></div></li><li><span>02</span><div><b>Chọn tủ sách</b><p>Chạm vào tủ bạn muốn tra cứu danh mục.</p></div></li><li><span>03</span><div><b>Tìm tài liệu, xem tầng lưu trữ</b><p>Tìm theo tên, tác giả hoặc chọn tầng trên sơ đồ.</p></div></li></ol></section><span className="art-caption"><span/> TỦ → TẦNG → TÌM THẤY</span></div></main><footer className="site-footer shell"><p>Danh mục và nơi lưu trữ tài liệu.</p><span>TRA CỨU TỦ SÁCH · V3.2</span></footer></div>;
}
