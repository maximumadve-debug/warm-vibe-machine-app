// خيارات المادة الإعلانية والشاشات والمدد المعتمدة في النظام

export const AD_TYPES = [
  "فيديو موشن جرافيك (Motion Graphic)",
  "فيديو تصوير سينمائي (Cinematic Video)",
  "تصميم إعلاني ثابت (Static Graphic)",
  "فيديو مدمج مع مؤثرات (VFX / Mixed Media)",
  "بث مباشر / تغطية تفاعلية (Live Feed)",
  "شريط إخباري / نصوص متحرّكة (Ticker / Text)",
];

export const AD_RESOLUTIONS = [
  "1920x1080 (Full HD - أفقي 16:9)",
  "1080x1920 (Full HD - عمودي 9:16)",
  "3840x2160 (4K Ultra HD)",
  "1280x720 (HD Ready)",
  "مقاس مخصص بحسب أبعاد الشاشة (Custom LED Pixel)",
];

export const BROADCAST_FREQUENCIES = [
  { label: "60 بث يومياً (كل 15 دقيقة)", value: 60 },
  { label: "120 بث يومياً (كل 8 دقائق)", value: 120 },
  { label: "180 بث يومياً (كل 5 دقائق)", value: 180 },
  { label: "240 بث يومياً (كل 3.5 دقائق)", value: 240 },
  { label: "بث مكثف مستمر (حملات كبرى)", value: 360 },
];

export const AD_SECONDS = [
  { label: "10 ثوانٍ (سريع)", value: 10 },
  { label: "15 ثانية (معياري)", value: 15 },
  { label: "20 ثانية", value: 20 },
  { label: "30 ثانية (موسع)", value: 30 },
  { label: "60 ثانية (فيلم قصير)", value: 60 },
];

export const CONTRACT_DURATIONS = [
  { label: "أسبوع واحد (7 أيام)", days: 7 },
  { label: "شهر واحد (30 يوماً)", days: 30 },
  { label: "3 أشهر (ربع سنوي - 90 يوماً)", days: 90 },
  { label: "6 أشهر (نصف سنوي - 180 يوماً)", days: 180 },
  { label: "سنة كاملة (سنوي - 365 يوماً)", days: 365 },
  { label: "مدة مخصصة (تحديد تاريخ البداية والنهاية)", days: 0 },
];

export interface ScreenItem {
  id: string;
  name: string;
  location: string;
  city: string;
  dimensions: string;
  resolution: string;
  type: "outdoor_led" | "indoor_led" | "mega_screen";
  trafficRate: string;
  status: "active" | "maintenance";
  basePricePerMonth: number;
}

export const SYSTEM_SCREENS: ScreenItem[] = [
  {
    id: "scr-01",
    name: "شاشة حدة الكبرى (Mega Screen)",
    location: "شارع حدة - أمام مركز الكميم",
    city: "صنعاء",
    dimensions: "12m × 6m",
    resolution: "1920x1080",
    type: "outdoor_led",
    trafficRate: "+180,000 مشاهدة يومياً",
    status: "active",
    basePricePerMonth: 2500,
  },
  {
    id: "scr-02",
    name: "شاشة تقاطع السبعين",
    location: "ميدان السبعين - التقاطع الرئيسي",
    city: "صنعاء",
    dimensions: "10m × 5m",
    resolution: "1920x1080",
    type: "outdoor_led",
    trafficRate: "+220,000 مشاهدة يومياً",
    status: "active",
    basePricePerMonth: 2200,
  },
  {
    id: "scr-03",
    name: "شاشة شارع الستين الغربي",
    location: "شارع الستين - جولة عصر",
    city: "صنعاء",
    dimensions: "8m × 4m",
    resolution: "1280x720",
    type: "outdoor_led",
    trafficRate: "+150,000 مشاهدة يومياً",
    status: "active",
    basePricePerMonth: 1800,
  },
  {
    id: "scr-04",
    name: "شاشة شارع الزبيري",
    location: "شارع الزبيري - تقاطع هائل",
    city: "صنعاء",
    dimensions: "9m × 4.5m",
    resolution: "1920x1080",
    type: "outdoor_led",
    trafficRate: "+190,000 مشاهدة يومياً",
    status: "active",
    basePricePerMonth: 2000,
  },
  {
    id: "scr-05",
    name: "شاشة جولة ريماس التجارية",
    location: "شارع حدة - جولة ريماس",
    city: "صنعاء",
    dimensions: "14m × 7m",
    resolution: "3840x2160 (4K)",
    type: "mega_screen",
    trafficRate: "+250,000 مشاهدة يومياً",
    status: "active",
    basePricePerMonth: 3000,
  },
  {
    id: "scr-06",
    name: "شاشة المطار الدولي",
    location: "طريق مطار صنعاء الدولي",
    city: "صنعاء",
    dimensions: "10m × 5m",
    resolution: "1920x1080",
    type: "outdoor_led",
    trafficRate: "+120,000 مشاهدة يومياً",
    status: "active",
    basePricePerMonth: 1700,
  },
];

export const SCREEN_OPTIONS = SYSTEM_SCREENS.map((s) => ({
  label: `${s.name} - ${s.location} (${s.dimensions})`,
  value: s.name,
}));
