export const pad4 = (n: number | string) => String(n).padStart(4, "0");

export const money = (v: number | null | undefined) =>
  (Number(v) || 0).toLocaleString("en-US", { maximumFractionDigits: 2 });

/** ينظف الرقم ليصلح لرابط واتساب (يفترض اليمن 967 عند غياب مفتاح الدولة) */
export function waNumber(raw: string) {
  let n = raw.replace(/[^\d+]/g, "").replace(/^\+/, "");
  if (n.startsWith("00")) n = n.slice(2);
  if (n.startsWith("0")) n = n.slice(1);
  if (n.length <= 9) n = "967" + n;
  return n;
}

export function openWhatsApp(numbers: string[], text: string) {
  const list = numbers.map((n) => n.trim()).filter(Boolean);
  if (list.length === 0) return false;
  list.forEach((n, i) => {
    const url = `https://wa.me/${waNumber(n)}?text=${encodeURIComponent(text)}`;
    setTimeout(() => window.open(url, "_blank", "noopener"), i * 400);
  });
  return true;
}

export const splitNumbers = (s: string | null | undefined) =>
  (s ?? "")
    .split(/[,،\s]+/)
    .map((x) => x.trim())
    .filter(Boolean);
