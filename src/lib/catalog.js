export const fold = (value = "") => String(value).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d").toLocaleLowerCase("vi").trim();
export const levelOf = (book) => book.level_no ?? book.location?.level_no ?? null;
export const isPlaced = (book) => Boolean(book.cabinet_id && levelOf(book));
export const locationText = (book) => isPlaced(book) ? `${book.cabinet_code || "Tủ đã chọn"} · Tầng ${levelOf(book)}` : "Chờ xếp vị trí";
export const matchesSearch = (book, query) => fold([book.title, book.code, book.author, book.category, book.source_group, book.publication_year].filter(Boolean).join(" ")).includes(fold(query));
export const number = (value) => new Intl.NumberFormat("vi-VN").format(value);
export const countCopies = (books) => books.reduce((sum, book) => sum + (Number.isInteger(book.quantity) ? book.quantity : 0), 0);
export const floorCountOf = (cabinet, books = []) => {
  const configured = Number(cabinet?.floor_count);
  if (Number.isInteger(configured) && configured > 0) return configured;
  return Math.max(0, ...books.map(book => Number(levelOf(book))).filter(level => Number.isInteger(level) && level > 0));
};
export const emptyBook = () => ({ code: "", title: "", author: "", doc_type_id: "", status: "Chưa cập nhật", cabinet_id: "", level_no: "", quantity: "", publication_year: "", source_group: "" });
export const emptyCabinet = () => ({ code: "", name: "", room: "", floor_count: "" });
export function makeBookPayload(form) {
  return { ...form, author: form.author.trim() || null, doc_type_id: form.doc_type_id || null, cabinet_id: form.cabinet_id || null,
    level_no: form.cabinet_id && form.level_no !== "" ? Number(form.level_no) : null,
    quantity: form.quantity === "" || form.quantity == null ? null : Number(form.quantity),
    publication_year: form.publication_year === "" || form.publication_year == null ? null : Number(form.publication_year),
    source_group: form.source_group.trim() || null };
}
