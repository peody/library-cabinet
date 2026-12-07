import React from "react";
import { Check, ArrowUp, Layers3 } from "lucide-react";
import { levelOf, number } from "../lib/catalog";
const COLORS = ["#bb8f53", "#486659", "#d3c39b", "#8b5244", "#617d87", "#9a8062", "#48584e", "#e1d0b1"];
function Spines({ count, level, decorative }) {
  const total = decorative ? 13 + (level % 3) : Math.min(20, count ? Math.max(4, count) : 0);
  return <div className="book-spines" aria-hidden="true">{Array.from({ length: total }, (_, i) => <i key={i} style={{ "--spine": COLORS[(i + level * 3) % COLORS.length], "--book-h": `${48 + ((i * 17 + level * 13) % 27)}px`, "--book-w": `${8 + ((i * 7) % 8)}px`, "--tilt": i === total - 1 ? "-9deg" : "0deg" }}/>)}</div>;
}
export default function CabinetMap({ cabinet, books = [], selectedLevel = null, onSelectLevel, decorative = false, compact = false }) {
  const floors = Math.max(1, Number(cabinet?.floor_count) || 4, ...books.map(book => Number(levelOf(book)) || 1));
  return <div className={`cabinet-map ${compact ? "cabinet-map-compact" : ""} ${decorative ? "cabinet-map-art" : ""}`}>
    {!decorative && <div className="map-topline"><span><Layers3 size={15}/> SƠ ĐỒ TỦ</span><small><ArrowUp size={12}/> Tầng 1 ở trên cùng</small></div>}
    <div className="wood-cabinet"><div className="cabinet-crown"/>
      <div className="cabinet-glass">
        {Array.from({ length: floors }, (_, index) => {
          const floor = index + 1;
          const count = books.filter(book => Number(levelOf(book)) === floor).length;
          const chosen = Number(selectedLevel) === floor;
          const Tag = onSelectLevel ? "button" : "div";
          return <Tag key={floor} {...(onSelectLevel ? { type: "button", onClick: () => onSelectLevel(chosen ? null : floor), "aria-pressed": chosen, "aria-label": `Tầng ${floor}, ${count} tài liệu${chosen ? ", đang chọn" : ""}` } : {})} className={`cabinet-floor ${chosen ? "floor-active" : ""}`}>
            <Spines count={count} level={floor} decorative={decorative}/>
            {!decorative && <div className="floor-label"><span>{chosen ? <Check size={12}/> : <span className="floor-dot"/>} Tầng {floor}</span><small>{number(count)} tài liệu</small></div>}
          </Tag>;
        })}
        <div className="cabinet-mullion" aria-hidden="true"/><div className="cabinet-handles" aria-hidden="true"><i/><i/></div>
      </div>
      <div className="cabinet-base"><span>{decorative ? "BỘ SƯU TẬP TRI THỨC" : cabinet?.code || "TỦ SÁCH"}</span></div><div className="cabinet-feet"/>
    </div>
    {!decorative && <p className="map-caption">{onSelectLevel ? "Chạm một tầng để chọn. " : ""}Gáy sách là hình minh họa; số tài liệu ghi trên nhãn.</p>}
  </div>;
}
