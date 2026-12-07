import React, { forwardRef, useEffect, useId, useRef, useState } from "react";
import { ArrowUpRight, Check, Copy, Download, Printer } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Notice } from "./UI";
import "./shared-qr-poster.css";

const POSTER_WIDTH = 840;
const POSTER_HEIGHT = 1188;
const FONT = "Arial, Helvetica, sans-serif";
const SERIF = "Georgia, 'Times New Roman', serif";

function sharedUrl(value) {
  try {
    const parsed = new URL(value);
    return /^https?:$/.test(parsed.protocol) && /^\/library\/[a-f0-9]{64}\/?$/i.test(parsed.pathname) && !parsed.username && !parsed.password && !parsed.search && !parsed.hash ? parsed : null;
  } catch { return null; }
}

function shortLines(value, maxLength = 20, maxLines = 2) {
  const words = String(value || "").trim().split(/\s+/);
  const lines = [];
  let current = "";
  for (const word of words) {
    if ((current ? `${current} ${word}` : word).length <= maxLength) current = current ? `${current} ${word}` : word;
    else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  const result = lines.slice(0, maxLines).map(line => line.length > maxLength ? `${line.slice(0, maxLength - 1)}…` : line);
  if (lines.length > maxLines) result[maxLines - 1] = `${result[maxLines - 1].slice(0, maxLength - 1).replace(/…$/, "")}…`;
  return result;
}

function CabinetSymbol({ x, y, width = 45, height = 54 }) {
  return <g transform={`translate(${x} ${y})`} fill="none" stroke="#aa8659" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
    <path d={`M-2 0h${width + 4}M0 0v${height}h${width}V0M${width / 2} 0v${height}M0 ${height - 8}h${width}M4 ${height}v4M${width - 4} ${height}v4`}/>
    <rect x="5" y="6" width={width / 2 - 10} height={height - 20} rx="1" strokeOpacity=".5"/>
    <rect x={width / 2 + 5} y="6" width={width / 2 - 10} height={height - 20} rx="1" strokeOpacity=".5"/>
    <path d={`M${width / 2 - 4} ${height / 2 - 5}v10M${width / 2 + 4} ${height / 2 - 5}v10`} strokeWidth="2.3"/>
  </g>;
}

/** All poster artwork is inline vector content, including the actual QR. */
export const SharedQrPoster = forwardRef(function SharedQrPoster({ url, cabinets = [] }, ref) {
  const titleId = useId();
  const descriptionId = useId();
  const parsed = sharedUrl(url);
  if (!parsed) return null;
  const allCabinets = cabinets.filter(cabinet => cabinet && typeof cabinet.name === "string");
  const shown = allCabinets.slice(0, 3);
  const columnWidth = 684 / Math.max(shown.length, 1);
  const host = parsed.host.length > 54 ? `${parsed.host.slice(0, 51)}…` : parsed.host;
  return <svg ref={ref} className="shared-qr-art" xmlns="http://www.w3.org/2000/svg" width={POSTER_WIDTH} height={POSTER_HEIGHT} viewBox={`0 0 ${POSTER_WIDTH} ${POSTER_HEIGHT}`} role="img" aria-labelledby={`${titleId} ${descriptionId}`}>
    <title id={titleId}>QR chung tra cứu tủ sách</title>
    <desc id={descriptionId}>Mở camera điện thoại, quét mã rồi chọn tủ để tra cứu tài liệu và tầng lưu trữ. {allCabinets.map(cabinet => cabinet.name).join(", ")}.</desc>
    <rect width="840" height="1188" fill="#f5f0e5"/>
    <rect x="19" y="19" width="802" height="1150" rx="7" fill="none" stroke="#b79a70" strokeWidth="1"/>
    <rect x="28" y="28" width="784" height="250" rx="5" fill="#173f33"/>
    <g fill="none" stroke="#c1a16f" strokeOpacity=".23" aria-hidden="true">
      <circle cx="791" cy="49" r="81"/><circle cx="791" cy="49" r="101"/><circle cx="791" cy="49" r="121"/>
      <circle cx="49" cy="264" r="68"/><circle cx="49" cy="264" r="88"/>
    </g>
    <g fontFamily={FONT} textAnchor="middle">
      <text x="420" y="76" fill="#cfbb92" fontSize="13" fontWeight="600" letterSpacing="3.3">KHÔNG GIAN LƯU GIỮ TRI THỨC</text>
      <text x="420" y="176" fill="#fcf7e9" fontFamily={SERIF} fontSize="92" letterSpacing="-2">Tủ sách</text>
      <path d="M304 208h78m76 0h78" stroke="#bfa06c" strokeWidth="1"/>
      <path d="m420 202 6 6-6 6-6-6Z" fill="#c8aa77"/>
      <text x="420" y="246" fill="#e4dfcc" fontSize="21">Một mã quét. Cả không gian sách.</text>

      <text x="420" y="321" fill="#446354" fontSize="14" fontWeight="700" letterSpacing="2.4">QUÉT MÃ ĐỂ BẮT ĐẦU</text>
      <rect x="180" y="347" width="480" height="480" rx="22" fill="#e8e1d3"/>
      <rect x="180" y="341" width="480" height="480" rx="22" fill="#ffffff" stroke="#ddd5c5"/>
      <g fill="none" stroke="#9a7748" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
        <path d="M167 387v-36q0-23 23-23h36M614 328h36q23 0 23 23v36M167 775v36q0 23 23 23h36M614 834h36q23 0 23-23v-36"/>
      </g>
      <QRCodeSVG x="220" y="381" value={url} size={400} marginSize={4} level="M" bgColor="#ffffff" fgColor="#12362c" title={undefined} aria-hidden="true" focusable="false"/>
      <text x="420" y="869" fill="#173f33" fontFamily={SERIF} fontSize="29">Biết tủ. Biết tầng. Tìm đúng sách.</text>

      {shown.length > 0 ? <g>
        <rect x="78" y="894" width="684" height="128" rx="10" fill="#eae8dc" stroke="#dbdece"/>
        {shown.map((cabinet, index) => {
          const center = 78 + columnWidth * (index + .5);
          const lines = shortLines(cabinet.name, 20, 2);
          return <g key={cabinet.id || `${cabinet.code}-${index}`}>
            {index > 0 && <path d={`M${78 + columnWidth * index} 915v85`} stroke="#cfd5c3"/>}
            <CabinetSymbol x={center - 18} y={908} width={36} height={43}/>
            {lines.map((line, lineIndex) => <text key={lineIndex} x={center} y={lines.length === 1 ? 988 : 977 + lineIndex * 22} fill="#365644" fontSize={lines.length === 1 ? 24 : 18} fontFamily={SERIF}>{line}</text>)}
          </g>;
        })}
      </g> : <text x="420" y="970" fill="#446354" fontSize="22">Chọn tủ trong danh mục sau khi quét</text>}
      {allCabinets.length > 3 && <text x="420" y="1046" fill="#5d725f" fontSize="14">Và {allCabinets.length - 3} tủ khác trong danh mục</text>}

      <g transform={`translate(0 ${allCabinets.length > 3 ? 17 : 0})`}>
        <g fontSize="15" fill="#3d5848">
          <circle cx="146" cy="1066" r="14" fill="#214b3c"/><text x="146" y="1071" fill="#f8f1df" fontSize="13" fontWeight="700">1</text><text x="228" y="1071">Mở camera</text>
          <path d="m317 1062 5 4-5 4" fill="none" stroke="#9a9b7d" strokeWidth="1.6"/>
          <circle cx="360" cy="1066" r="14" fill="#214b3c"/><text x="360" y="1071" fill="#f8f1df" fontSize="13" fontWeight="700">2</text><text x="432" y="1071">Quét mã</text>
          <path d="m518 1062 5 4-5 4" fill="none" stroke="#9a9b7d" strokeWidth="1.6"/>
          <circle cx="563" cy="1066" r="14" fill="#214b3c"/><text x="563" y="1071" fill="#f8f1df" fontSize="13" fontWeight="700">3</text><text x="642" y="1071">Chọn tủ</text>
        </g>
        <text x="420" y="1110" fill="#74816c" fontSize="13">Tra cứu tên tài liệu và tầng lưu trữ ngay trên điện thoại.</text>
        <text x="420" y="1142" fill="#8a8e78" fontSize="11" letterSpacing=".4">{host}</text>
      </g>
    </g>
  </svg>;
});

export function serializeSharedQrPoster(svg) {
  if (!(svg instanceof SVGSVGElement)) throw new Error("Mẫu QR chưa sẵn sàng. Hãy thử lại.");
  const clone = svg.cloneNode(true);
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", String(POSTER_WIDTH));
  clone.setAttribute("height", String(POSTER_HEIGHT));
  clone.removeAttribute("class");
  return `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(clone)}`;
}

function saveBlob(blob, name) {
  const address = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = address;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(address), 10000);
}

async function makePng(svg) {
  const blob = new Blob([serializeSharedQrPoster(svg)], { type: "image/svg+xml;charset=utf-8" });
  const address = URL.createObjectURL(blob);
  try {
    const image = new Image();
    image.decoding = "async";
    await new Promise((resolve, reject) => { image.onload = resolve; image.onerror = () => reject(new Error("Chưa xuất được ảnh QR. Bạn có thể tải SVG hoặc in mẫu.")); image.src = address; });
    const canvas = document.createElement("canvas");
    canvas.width = POSTER_WIDTH * 3;
    canvas.height = POSTER_HEIGHT * 3;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Trình duyệt chưa hỗ trợ xuất ảnh. Hãy tải SVG hoặc dùng nút In / Lưu PDF.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve, reject) => canvas.toBlob(result => result ? resolve(result) : reject(new Error("Chưa xuất được ảnh QR. Hãy thử lại.")), "image/png"));
  } finally { URL.revokeObjectURL(address); }
}

/** Print only a cloned poster at A4 size; no admin UI or catalog is printed. */
function preparePrint(svg) {
  if (!svg) throw new Error("Mẫu QR chưa sẵn sàng.");
  const root = document.createElement("div");
  root.className = "shared-qr-print-only";
  root.setAttribute("aria-hidden", "true");
  root.appendChild(svg.cloneNode(true));
  const title = document.title;
  document.body.appendChild(root);
  document.body.classList.add("printing-shared-qr");
  document.title = "QR-chung-tu-sach";
  const media = window.matchMedia("print");
  let cleaned = false;
  const onMediaChange = event => { if (!event.matches) cleanup(); };
  function cleanup() {
    if (cleaned) return;
    cleaned = true;
    root.remove();
    document.body.classList.remove("printing-shared-qr");
    document.title = title;
    window.removeEventListener("afterprint", cleanup);
    media.removeEventListener?.("change", onMediaChange);
  }
  window.addEventListener("afterprint", cleanup, { once: true });
  media.addEventListener?.("change", onMediaChange);
  return cleanup;
}

export default function SharedQrPanel({ url, cabinets = [], onError }) {
  const svg = useRef(null);
  const printCleanup = useRef(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const parsed = sharedUrl(url);
  useEffect(() => { setCopied(false); setError(""); }, [url]);
  useEffect(() => () => printCleanup.current?.(), []);
  function report(error) {
    const message = error?.message || "Chưa thực hiện được thao tác. Hãy thử lại.";
    setError(message);
    onError?.(message);
  }
  async function download(format) {
    setBusy(format); setError("");
    try {
      if (format === "svg") saveBlob(new Blob([serializeSharedQrPoster(svg.current)], { type: "image/svg+xml;charset=utf-8" }), "qr-chung-tu-sach.svg");
      else saveBlob(await makePng(svg.current), "qr-chung-tu-sach.png");
    } catch (error) { report(error); }
    finally { setBusy(""); }
  }
  async function copy() {
    setError("");
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Trình duyệt chưa cho phép sao chép. Mở trang chọn tủ rồi sao chép đường dẫn trên thanh địa chỉ.");
      await navigator.clipboard.writeText(url); setCopied(true);
    } catch { report(new Error("Chưa sao chép được. Mở trang chọn tủ rồi sao chép đường dẫn trên thanh địa chỉ.")); }
  }
  function print() {
    setError("");
    try {
      printCleanup.current?.();
      printCleanup.current = preparePrint(svg.current);
      window.print();
    } catch (error) { printCleanup.current?.(); report(error); }
  }
  if (!parsed) return <Notice kind="error">QR chung chưa sẵn sàng. Hãy tạo hoặc mở mã QR chung hiện tại.</Notice>;
  return <section className="shared-qr-panel" aria-label="Mẫu in QR chung">
    <div className="shared-qr-preview"><SharedQrPoster ref={svg} url={url} cabinets={cabinets}/></div>
    <div className="shared-qr-tools">
      <div className="shared-qr-print-note"><strong>Sẵn sàng để in & dán lên tủ.</strong><p>Mẫu A4 dọc. Một mã dùng chung cho toàn bộ tủ trong danh mục.</p></div>
      <Notice kind="error">{error}</Notice>
      <div className="shared-qr-downloads">
        <button type="button" className="button primary" disabled={Boolean(busy)} onClick={() => download("png")}><Download size={16}/>{busy === "png" ? "Đang xuất ảnh…" : "Tải PNG"}</button>
        <button type="button" className="button secondary" disabled={Boolean(busy)} onClick={() => download("svg")}><Download size={16}/>{busy === "svg" ? "Đang xuất…" : "Tải SVG"}</button>
        <button type="button" className="button secondary" disabled={Boolean(busy)} onClick={print}><Printer size={16}/>In / Lưu PDF</button>
      </div>
      <p className="shared-qr-export-note">PNG: 2520 × 3564 px. SVG giữ nét khi phóng lớn. Khi in, chọn khổ A4, chiều dọc và tắt đầu trang/chân trang.</p>
      <div className="shared-qr-link-actions"><button type="button" className="text-button" onClick={copy}>{copied ? <Check size={15}/> : <Copy size={15}/>}<span role="status">{copied ? "Đã sao chép link" : "Sao chép link"}</span></button><a className="text-link" href={url} target="_blank" rel="noreferrer">Mở trang chọn tủ <ArrowUpRight size={16}/></a></div>
    </div>
  </section>;
}
