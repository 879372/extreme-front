export const brl = (value: string | number) => Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const pad = (n: number) => String(n).padStart(2, "0");
export const isoDay = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const isoMonth = (d = new Date()) => isoDay(d).slice(0, 7);
export const day = (iso: string) => new Date(`${iso}T12:00:00`);
export const shortDate = (iso: string) => day(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
export const monthName = (month: string, style: "long" | "short" = "long") => {
  const text = day(`${month}-01`).toLocaleDateString("pt-BR", style === "long" ? { month: "long", year: "numeric" } : { month: "short" }).replace(".", "");
  return text[0].toUpperCase() + text.slice(1);
};
export const moveMonth = (month: string, delta: number) => { const d = day(`${month}-01`); d.setMonth(d.getMonth() + delta); return isoMonth(d); };
export const time = (iso: string) => new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
export const toLocalInput = (iso: string) => { const d = new Date(iso); return `${isoDay(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
export const when = (left: number) => left === 0 ? "Hoje" : left === 1 ? "Amanhã" : left === -1 ? "Venceu ontem" : left < 0 ? `Venceu há ${-left} dias` : `Em ${left} dias`;

export const maskMoney = (value: string) => brl(Number(value.replace(/\D/g, "")) / 100);
export const readMoney = (value: FormDataEntryValue | null) => (Number(String(value || "").replace(/\D/g, "")) / 100).toFixed(2);
export const maskPhone = (value: string) => {
  const d = value.replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "").slice(0, 11);
  if (d.length <= 2) return d;
  const cut = d.length > 10 ? 7 : 6;
  return `(${d.slice(0, 2)}) ${d.slice(2, cut)}${d.length > cut ? `-${d.slice(cut)}` : ""}`;
};
export const whatsappLink = (phone: string, text: string) => {
  const d = phone.replace(/\D/g, "");
  return `https://wa.me/${d.length <= 11 ? `55${d}` : d}?text=${encodeURIComponent(text)}`;
};
