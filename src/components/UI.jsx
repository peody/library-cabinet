import React, { useEffect, useId, useRef } from "react";
import { BookOpen, X, AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
export function Brand({ admin = false }) {
  return <a className={`brand ${admin ? "brand-admin" : ""}`} href={admin ? "/admin" : "/"} aria-label={admin ? "Quản trị Tủ sách" : "Trang chủ Tủ sách"}>
    <span className="brand-symbol"><BookOpen size={23} strokeWidth={1.6}/></span>
    <span className="brand-type">Tủ sách<span>{admin ? "KHÔNG GIAN QUẢN TRỊ" : "MỘT KHO TÀNG, TRONG TẦM TAY"}</span></span>
  </a>;
}
export function Notice({ children, kind = "info", onClose }) {
  if (!children) return null;
  const Icon = kind === "error" ? AlertCircle : CheckCircle2;
  return <div className={`notice notice-${kind}`} role={kind === "error" ? "alert" : "status"}>
    <Icon size={18}/><div>{children}</div>{onClose && <button type="button" className="icon-button" aria-label="Đóng thông báo" onClick={onClose}><X size={16}/></button>}
  </div>;
}
export function Loading({ children = "Đang tải danh mục…" }) {
  return <div className="loading" role="status"><Loader2 className="spin" size={26}/><p>{children}</p></div>;
}
export function Empty({ title, children, icon: Icon = BookOpen }) {
  return <div className="empty-state"><span className="empty-icon"><Icon size={27} strokeWidth={1.5}/></span><h3>{title}</h3><p>{children}</p></div>;
}
export function Modal({ title, eyebrow, onClose, children, wide = false }) {
  const panel = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const active = document.activeElement;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.focus();
    const keydown = (event) => {
      if (event.key === "Escape") closeRef.current();
      if (event.key === "Tab") {
        const buttons = [...(panel.current?.querySelectorAll('button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]') || [])];
        if (!buttons.length) { event.preventDefault(); return; }
        if (event.shiftKey && (document.activeElement === buttons[0] || document.activeElement === panel.current)) { event.preventDefault(); buttons.at(-1).focus(); }
        else if (!event.shiftKey && document.activeElement === buttons.at(-1)) { event.preventDefault(); buttons[0].focus(); }
      }
    };
    document.addEventListener("keydown", keydown);
    return () => { document.body.style.overflow = oldOverflow; document.removeEventListener("keydown", keydown); active?.focus?.(); };
  }, []);
  return <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
    <section className={`modal ${wide ? "modal-wide" : ""}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={panel}>
      <header className="modal-heading"><div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h2>{title}</h2></div><button className="icon-button" type="button" aria-label="Đóng cửa sổ" onClick={onClose}><X size={21}/></button></header>
      {children}
    </section>
  </div>;
}
export function Field({ label, children, hint, className = "" }) {
  const fieldId = useId();
  const labelId = `${fieldId}-label`;
  const hintId = `${fieldId}-hint`;
  const controls = React.Children.map(children, child => {
    if (!React.isValidElement(child) || !["input", "select", "textarea"].includes(child.type)) return child;
    const labelProps = child.props["aria-label"] || child.props["aria-labelledby"] ? {} : { "aria-labelledby": labelId };
    const hintProps = hint ? { "aria-describedby": [child.props["aria-describedby"], hintId].filter(Boolean).join(" ") } : {};
    return React.cloneElement(child, { ...labelProps, ...hintProps });
  });
  return <label className={`field ${className}`}><span id={labelId}>{label}</span>{controls}{hint && <small id={hintId}>{hint}</small>}</label>;
}
