import React from "react";
import { Check, ArrowUp, Layers3 } from "lucide-react";
import { countCopies, floorCountOf, levelOf, number } from "../lib/catalog";
export default function CabinetMap({ cabinet, books = [], selectedLevel = null, onSelectLevel, compact = false }) {
  const cabinetBooks = cabinet?.id ? books.filter(book => book.cabinet_id === cabinet.id) : books;
  const floors = floorCountOf(cabinet, cabinetBooks);
  if (!floors) return <div className="map-unconfigured"><Layers3 size={22}/><p>Chưa có thông tin số tầng của tủ.</p></div>;
  return <div className={`cabinet-map ${compact ? "cabinet-map-compact" : ""}`}>
    <div className="map-topline"><span><Layers3 size={15}/> SƠ ĐỒ TỦ</span><small><ArrowUp size={12}/> Tầng 1 ở trên cùng</small></div>
    <div className="wood-cabinet"><div className="cabinet-crown"/>
      <div className="cabinet-glass">
        {Array.from({ length: floors }, (_, index) => {
          const floor = index + 1;
          const items = cabinetBooks.filter(book => Number(levelOf(book)) === floor);
          const count = items.length;
          const copies = countCopies(items);
          const unknown = items.filter(book => book.quantity == null).length;
          const chosen = Number(selectedLevel) === floor;
          const Tag = onSelectLevel ? "button" : "div";
          return <Tag key={floor} {...(onSelectLevel ? { type: "button", onClick: () => onSelectLevel(chosen ? null : floor), "aria-pressed": chosen, "aria-label": `Tầng ${floor}, ${count} tài liệu${chosen ? ", đang chọn" : ""}` } : {})} className={`cabinet-floor ${chosen ? "floor-active" : ""} ${count ? "" : "floor-empty"}`}>
            <div className="floor-label"><span>{chosen ? <Check size={12}/> : <span className="floor-dot"/>} Tầng {floor}</span></div>
            <div className="floor-inventory">
              <div><strong>{number(count)}</strong><span>tài liệu</span></div>
              {count ? <div><strong>{number(copies)}{unknown ? "+" : ""}</strong><span>bản đã ghi</span></div> : <div className="floor-empty-note">Chưa ghi nhận<br/>tài liệu</div>}
            </div>
          </Tag>;
        })}
        <div className="cabinet-mullion" aria-hidden="true"/><div className="cabinet-handles" aria-hidden="true"><i/><i/></div>
      </div>
      <div className="cabinet-base"><span>{cabinet?.code || "TỦ SÁCH"}</span></div><div className="cabinet-feet"/>
    </div>
    <p className="map-caption">{onSelectLevel ? "Chạm một tầng để chọn. " : ""}Số liệu theo danh mục từng tầng.{cabinetBooks.some(book => book.quantity == null) ? " Dấu + cho biết còn tài liệu chưa ghi số lượng." : ""}</p>
  </div>;
}
