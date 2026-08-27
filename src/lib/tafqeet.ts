// تحويل الأرقام إلى كلمات باللغة العربية (تفقيط)

const ONES = ["", "واحد", "اثنان", "ثلاثة", "أربعة", "خمسة", "ستة", "سبعة", "ثمانية", "تسعة"];
const TEENS = ["عشرة", "أحد عشر", "اثنا عشر", "ثلاثة عشر", "أربعة عشر", "خمسة عشر", "ستة عشر", "سبعة عشر", "ثمانية عشر", "تسعة عشر"];
const TENS = ["", "عشرة", "عشرون", "ثلاثون", "أربعون", "خمسون", "ستون", "سبعون", "ثمانون", "تسعون"];
const HUNDREDS = ["", "مائة", "مئتان", "ثلاثمائة", "أربعمائة", "خمسمائة", "ستمائة", "سبعمائة", "ثمانمائة", "تسعمائة"];

function threeDigits(n: number): string {
  const h = Math.floor(n / 100);
  const rem = n % 100;
  const t = Math.floor(rem / 10);
  const o = rem % 10;
  const parts: string[] = [];
  if (h > 0) parts.push(HUNDREDS[h] ?? "");
  if (rem === 0) return parts.join(" و ");
  if (rem >= 10 && rem <= 19) {
    parts.push(TEENS[rem - 10] ?? "");
  } else {
    if (o > 0) parts.push(ONES[o] ?? "");
    if (t > 0) parts.push(TENS[t] ?? "");
  }
  return parts.join(" و ");
}

function underMillion(n: number): string {
  const thousands = Math.floor(n / 1000);
  const remainder = n % 1000;
  const parts: string[] = [];
  if (thousands > 0) {
    if (thousands === 1) parts.push("ألف");
    else if (thousands === 2) parts.push("ألفان");
    else if (thousands >= 3 && thousands <= 10) parts.push(`${ONES[thousands] ?? ""} آلاف`);
    else parts.push(threeDigits(thousands) + " ألفاً");
  }
  if (remainder > 0) parts.push(threeDigits(remainder));
  return parts.join(" و ");
}

/** يحوّل مبلغاً رقمياً إلى نص عربي مع العملة. يدعم الكسور (هللات) تقريبياً. */
export function tafqeet(amount: number, currency = "دولار أمريكي"): string {
  if (isNaN(amount) || amount <= 0) return "صفر";
  const whole = Math.floor(amount);
  const frac = Math.round((amount - whole) * 100);
  let text: string;
  if (whole >= 1_000_000) {
    const millions = Math.floor(whole / 1_000_000);
    const rest = whole % 1_000_000;
    const parts: string[] = [];
    if (millions === 1) parts.push("مليون");
    else if (millions === 2) parts.push("مليونان");
    else if (millions <= 10) parts.push(`${ONES[millions] ?? ""} ملايين`);
    else parts.push(underMillion(millions) + " مليوناً");
    if (rest > 0) parts.push(underMillion(rest));
    text = parts.join(" و ");
  } else {
    text = underMillion(whole);
  }
  if (frac > 0) text += ` و${underMillion(frac)} هللة`;
  return `فقط ${text} ${currency} لا غير`;
}
