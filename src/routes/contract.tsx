import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  Printer,
  Folder,
  Check,
  Loader2,
  LogOut,
  Send,
  FileText,
  User,
  Calendar,
  Radio,
  MapPin,
  Phone,
  MessageCircle,
  Mail,
  Megaphone,
  Wallet,
  CreditCard,
  Percent,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import logo from "@/assets/mx-logo.png.asset.json";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { money, openWhatsApp, splitNumbers } from "@/lib/mx";
import { tafqeet } from "@/lib/tafqeet";
import {
  emptyContract,
  emptyInstallments,
  num,
  str,
  type ContractForm,
} from "@/lib/contract-types";
import {
  AD_TYPES,
  AD_SECONDS,
  AD_RESOLUTIONS,
  BROADCAST_FREQUENCIES,
  CONTRACT_DURATIONS,
  SCREEN_OPTIONS,
} from "@/lib/ad-options";


export const Route = createFileRoute("/contract")({
  validateSearch: (s: Record<string, unknown>) => ({
    id: (s['id'] as string) || undefined,
    account: (s['account'] as string) || undefined,
    slot: (s['slot'] as string) || undefined,
  }),

  head: () => ({
    meta: [
      { title: "عقد بث إعلاني | ماكسيمم للدعاية والإعلان" },
      {
        name: "description",
        content: "نموذج عقد بث إعلاني يشمل بيانات العميل والإعلان والقيمة المالية والدفعات وطريقة الدفع.",
      },
      { property: "og:title", content: "عقد بث إعلاني | ماكسيمم" },
      {
        property: "og:description",
        content: "إضافة وإدارة عقود البث الإعلاني لدى ماكسيمم للدعاية والإعلان.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Contract,
});

const PAY_METHODS = ["نقداً", "شيك / بنك", "جوال/ة", "فلوسك", "كريمي", "تحويل", "أخرى"];
const TERMS = [
  "يؤكد العميل صحة (بيانات العميل) و (البيانات الإعلانية) المذكورة أعلاه.",
  "يؤكد العميل صحة بيانات الكلفة الإعلانية وموافقته عليها والتزامه بها.",
  "يؤكد العميل مسؤوليته الكاملة على المادة الإعلانية المقدمة وهوية نشرها.",
  "تؤكد ماكسيموم التزامها بتنفيذ البث الإعلاني بحسب ما ذكر أعلاه.",
  "تؤكد ماكسيموم التزامها بتزويد العميل بشهادة البث الإعلاني شهرياً.",
  "يؤكد الطرفان الموقعان على هذا العقد صحة ما ذكر فيه وموافقتهما عليها والتزامهما بكل ما جاء فيها.",
  "الدفع لاحد الوسائل الموضحة في العقد معتمدة ولا تحتاج إلى سند ايصال من ماكسيمم.",
];

type Field = keyof ContractForm;

function Cell({
  value,
  onChange,
  type = "text",
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  type?: string;
  label?: string;
}) {
  return (
    <input
      type={type}
      value={value}
      aria-label={label}
      onChange={(e) => onChange(e.target.value)}
      className="mx-td h-11 w-full px-2 text-center text-sm outline-none"
    />
  );
}

function SelectCell({
  value,
  onChange,
  label,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  label?: string;
  options: { label: string; value: string }[];
}) {
  return (
    <div className="mx-td relative h-11 w-full">
      <select
        value={value}
        aria-label={label}
        onChange={(e) => onChange(e.target.value)}
        className="h-full w-full cursor-pointer bg-transparent px-1 text-center text-[12.5px] outline-none"
      >
        <option value="">—</option>
        {options.some((o) => o.value === value) || !value ? null : (
          <option value={value}>{value}</option>
        )}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}



function SectionLabel({ children }: { children: string }) {
  return (
    <div className="mx-chip flex h-9 items-center justify-center px-4 text-sm font-semibold">
      {children}
    </div>
  );
}

function Contract() {
  const navigate = useNavigate();
  const { id, account, slot } = Route.useSearch();
  const { session, loading } = useAuth();
  const [form, setForm] = useState<ContractForm>(emptyContract);
  const [saving, setSaving] = useState(false);
  const [currentId, setCurrentId] = useState<string | undefined>(id);
  const [confirmedAt, setConfirmedAt] = useState<string | null>(null);
  const [waNumbers, setWaNumbers] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [phone, setPhone] = useState<string>("");

  useEffect(() => {
    if (!loading && !session) navigate({ to: "/" });
  }, [loading, session, navigate]);

  useEffect(() => {
    if (!session) return;
    (async () => {
      let row: Record<string, unknown> | null = null;
      if (id) {
        const { data } = await supabase.from("contracts").select("*").eq("id", id).maybeSingle();
        row = (data as Record<string, unknown>) ?? null;
        if (!row) toast.error("تعذّر تحميل العقد");
      } else if (account && slot) {
        const { data } = await supabase
          .from("contracts")
          .select("*")
          .eq("account_no", account)
          .eq("slot_no", Number(slot))
          .maybeSingle();
        row = (data as Record<string, unknown>) ?? null;
      }

      let prefill: Partial<ContractForm> = {};
      if (account) {
        const { data: a } = await supabase
          .from("accounts")
          .select("client_name, client_manager, client_address, whatsapp, phone, mobile, email, notify_numbers")
          .eq("account_no", account)
          .maybeSingle();
        if (a) {
          prefill = {
            client_no: account,
            client_name: a.client_name ?? "",
            client_manager: a.client_manager ?? "",
            client_address: a.client_address ?? "",
          };
          setWaNumbers(a.whatsapp || a.notify_numbers || "");
          setEmail(a.email || "");
          setPhone(a.phone || a.mobile || "");
        }
      }

      if (!row) {
        setForm({
          ...emptyContract,
          ...prefill,
          contract_no: account && slot ? `${account}-${String(slot).padStart(2, "0")}` : "",
        });
        setCurrentId(undefined);
        setConfirmedAt(null);
        return;
      }

      setCurrentId(row['id'] as string);
      setConfirmedAt((row['confirmed_at'] as string) ?? null);
      setForm({
        ...emptyContract,
        ...Object.fromEntries(
          Object.keys(emptyContract).map((k) => {
            const v = row?.[k];
            if (k === "installments")
              return [k, (v as ContractForm["installments"]) ?? emptyInstallments];
            if (k === "signed") return [k, Boolean(v)];
            return [k, v == null ? "" : String(v)];
          }),
        ),
      } as ContractForm);
    })();
  }, [id, account, slot, session]);

  const set = (k: Field) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  // حساب عدد الأيام تلقائياً من تاريخ البداية والنهاية
  useEffect(() => {
    if (form.broadcast_start && form.broadcast_end) {
      const s = new Date(form.broadcast_start).getTime();
      const e = new Date(form.broadcast_end).getTime();
      if (!isNaN(s) && !isNaN(e)) {
        const diff = Math.max(1, Math.round((e - s) / 86400000));
        setForm((f) => (f.days_count === String(diff) ? f : { ...f, days_count: String(diff) }));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.broadcast_start, form.broadcast_end]);

  // الحسابات المالية التلقائية
  const totalCost = Number(form.ad_value) || 0;
  const discountPercent = Number(form.discount_percent) || 0;
  const finalCost = useMemo(
    () => Math.max(0, totalCost - (totalCost * discountPercent) / 100),
    [totalCost, discountPercent],
  );
  const paidAmount = Number(form.paid_amount) || 0;
  const remaining = useMemo(() => Math.max(0, finalCost - paidAmount), [finalCost, paidAmount]);
  const dailyRepeats = Number(form.daily_repeats) || 0;
  const screensCount = Number(form.screens_count) || 1;
  const totalSpots = useMemo(
    () => (Number(form.days_count) || 0) * dailyRepeats * screensCount,
    [form.days_count, dailyRepeats, screensCount],
  );

  // تفقيط تلقائي للمبلغ الصافي عند تغيّر القيمة/الخصم
  useEffect(() => {
    if (finalCost > 0) {
      const words = tafqeet(finalCost, "ريال يمني");
      setForm((f) => (f.value_in_words === words ? f : { ...f, value_in_words: words }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finalCost]);

  async function save(silent = false) {
    if (!session) return null;
    if (!form.contract_no.trim()) {
      toast.error("أدخل رقم العقد أولاً");
      return null;
    }
    setSaving(true);
    const payload = {
      user_id: session.user.id,
      account_no: account ?? null,
      slot_no: slot ? Number(slot) : null,
      contract_no: form.contract_no.trim(),
      contract_date: str(form.contract_date),
      client_no: str(form.client_no),
      client_name: str(form.client_name),
      client_manager: str(form.client_manager),
      client_address: str(form.client_address),
      ad_type: str(form.ad_type),
      product_type: str(form.product_type),
      product_name: str(form.product_name),
      ad_duration: str(form.ad_duration),
      screen: str(form.screen),
      resolution: str(form.resolution),
      days_count: num(form.days_count),
      bulletins_count: num(form.bulletins_count),
      seconds_count: num(form.seconds_count),
      daily_repeats: num(form.daily_repeats),
      screens_count: num(form.screens_count),
      broadcast_start: str(form.broadcast_start),
      broadcast_end: str(form.broadcast_end),
      ad_value: num(form.ad_value),
      unit_price: num(form.unit_price),
      value_seconds: num(form.value_seconds),
      discount_percent: num(form.discount_percent),
      paid_amount: num(form.paid_amount),
      value_in_words: str(form.value_in_words),
      installments: form.installments,
      payment_method: form.payment_method,
      signed: form.signed,
      status: confirmedAt ? "confirmed" : "draft",
    };

    const res = currentId
      ? await supabase.from("contracts").update(payload).eq("id", currentId).select("id").single()
      : await supabase.from("contracts").insert(payload).select("id").single();

    setSaving(false);
    if (res.error) {
      toast.error(
        res.error.code === "23505" ? "رقم العقد مستخدم مسبقاً" : "تعذّر الحفظ: " + res.error.message,
      );
      return null;
    }
    setCurrentId(res.data.id);
    if (!silent) toast.success("تم حفظ العقد");
    return res.data.id as string;
  }

  async function confirmExecution() {
    if (!session || !account) return;
    if (confirmedAt) return;
    const value = Number(form.ad_value);
    if (!value) {
      toast.error("أدخل قيمة الإعلان قبل التأكيد");
      return;
    }
    const cid = await save(true);
    if (!cid) return;
    const { error } = await supabase.from("ledger_entries").insert({
      user_id: session.user.id,
      account_no: account,
      contract_id: cid,
      entry_date: form.contract_date || new Date().toISOString().slice(0, 10),
      description: `عقد بث إعلاني رقم ${form.contract_no}`,
      debit: value,
      credit: 0,
    });
    if (error) {
      toast.error("تعذّر ترحيل المبلغ: " + error.message);
      return;
    }
    const stamp = new Date().toISOString();
    await supabase
      .from("contracts")
      .update({ confirmed_at: stamp, status: "confirmed" })
      .eq("id", cid);
    setConfirmedAt(stamp);
    toast.success("تم تأكيد العقد وترحيل المبلغ إلى حساب العميل");
  }

  function sendWhatsApp() {
    const nums = splitNumbers(waNumbers);
    const text =
      `عقد بث إعلاني رقم ${form.contract_no}\n` +
      `العميل: ${form.client_name || "—"}\n` +
      `المنتج: ${form.product_name || "—"}\n` +
      `فترة البث: ${form.broadcast_start || "—"} إلى ${form.broadcast_end || "—"}\n` +
      `قيمة الإعلان: ${money(Number(form.ad_value))}\n` +
      `ماكسيمم للدعاية والإعلان`;
    if (!openWhatsApp(nums, text))
      toast.error("أضف أرقام واتساب في بيانات العميل داخل صفحة الحساب");
    else toast.info("احفظ العقد PDF بزر الطباعة ثم أرفقه في واتساب");
  }

  function reset() {
    setForm(emptyContract);
    setCurrentId(undefined);
    setConfirmedAt(null);
    navigate({ to: "/contract", search: { id: undefined, account: undefined, slot: undefined } });
    toast.info("عقد جديد");
  }


  if (loading || !session) {
    return (
      <div className="mx-app-bg flex min-h-screen items-center justify-center">
        <Loader2 className="size-8 animate-spin" style={{ color: "var(--mx-blue-700)" }} />
      </div>
    );
  }

  return (
    <main dir="rtl" className="mx-app-bg min-h-screen p-3 md:p-6">
      {/* شريط الأدوات */}
      <div className="mx-noprint mx-auto mb-4 flex max-w-[900px] flex-wrap items-center justify-center gap-2">
        {account && (
          <button
            onClick={() => navigate({ to: "/account/$no", params: { no: account } })}
            className="mx-chip h-10 px-4 text-sm font-bold"
          >
            رجوع لحساب {account}
          </button>
        )}
        <button onClick={() => navigate({ to: "/accounts" })} className="mx-chip h-10 px-4 text-sm font-bold">
          أرقام الحسابات
        </button>
        <button onClick={reset} className="mx-chip h-10 px-4 text-sm font-bold">
          عقد جديد
        </button>
        <button
          onClick={() => void save()}
          disabled={saving}
          className="mx-btn flex h-10 items-center gap-2 px-5 text-sm font-bold disabled:opacity-70"
        >
          {saving ? <Loader2 className="size-4 animate-spin" /> : <Folder className="size-4" />}
          {currentId ? "حفظ التعديلات" : "حفظ"}
        </button>
        <button onClick={() => window.print()} className="mx-chip flex h-10 items-center gap-2 px-4 text-sm font-bold">
          <Printer className="size-4" style={{ color: "var(--mx-blue-700)" }} /> طباعة
        </button>
        <button onClick={sendWhatsApp} className="mx-chip flex h-10 items-center gap-2 px-4 text-sm font-bold">
          <Send className="size-4" style={{ color: "var(--mx-blue-700)" }} /> واتساب
        </button>
        {account && (
          <button
            onClick={confirmExecution}
            disabled={saving || Boolean(confirmedAt)}
            className="mx-btn flex h-10 items-center gap-2 px-5 text-sm font-bold disabled:opacity-60"
          >
            <Check className="size-4" />
            {confirmedAt ? "تم تأكيد التنفيذ" : "تأكيد التنفيذ"}
          </button>
        )}
        <button
          onClick={async () => {
            await supabase.auth.signOut();
            navigate({ to: "/" });
          }}
          className="mx-chip flex size-10 items-center justify-center rounded-full"
          aria-label="خروج"
        >
          <LogOut className="size-4" style={{ color: "var(--mx-blue-700)" }} />
        </button>
      </div>

      {/* ورقة العقد A4 */}
      <div className="mx-print-area mx-sheet mx-auto w-full max-w-[900px] p-5 md:p-7">
        {/* الترويسة */}
        <header className="flex items-start justify-between gap-4">
          <div className="mx-card w-[230px] p-2">
            {(
              [
                [FileText, "رقم العقد", "contract_no", "text"],
                [User, "رقم العميل", "client_no", "text"],
                [Calendar, "التاريخ", "contract_date", "date"],
              ] as [typeof FileText, string, Field, string][]
            ).map(([Icon, label, key, type]) => (
              <div key={key} className="flex items-center gap-2 py-1">
                <Icon className="size-4 shrink-0" style={{ color: "var(--mx-blue-700)" }} />
                <span className="w-20 text-[12px] font-bold">{label}</span>
                <input
                  type={type}
                  aria-label={label}
                  value={form[key] as string}
                  onChange={(e) => set(key)(e.target.value)}
                  className="mx-dot flex-1 px-1 text-center text-[13px] font-semibold outline-none"
                />
              </div>
            ))}
          </div>

          <img src={logo.url} alt="ماكسيمم للدعاية والإعلان" className="h-24 object-contain" />

          <div className="mx-sec flex h-12 items-center gap-2 px-5 text-lg font-bold">
            <Radio className="size-5" />
            عقد بث إعلاني
          </div>
        </header>

        {/* بيانات العميل */}
        <Sec icon={User}>بيانات العميل</Sec>
        <div className="mx-card mt-2 space-y-2 p-3">
          <div className="grid gap-2 md:grid-cols-2">
            <LineField label="اسم العميل" value={form.client_name} onChange={set("client_name")} />
            <LineField
              label="عنوان العميل"
              icon={MapPin}
              value={form.client_address}
              onChange={set("client_address")}
            />
          </div>
          <div className="grid gap-2 md:grid-cols-2">
            <LineField label="اسم المسؤول" value={form.client_manager} onChange={set("client_manager")} />
            <LineField label="الأستاذ /" icon={User} value={form.client_manager} onChange={set("client_manager")} />
          </div>
          <div className="grid gap-2 md:grid-cols-3">
            <BoxField label="الهاتف" icon={Phone} value={phone} onChange={setPhone} />
            <BoxField label="واتساب" icon={MessageCircle} value={waNumbers} onChange={setWaNumbers} />
            <BoxField label="الإيميل" icon={Mail} value={email} onChange={setEmail} />
          </div>
        </div>

        {/* بيانات الإعلان */}
        <Sec icon={Megaphone}>بيانات الإعلان</Sec>
        <div className="mt-2 space-y-2">
          {(
            [
              [
                ["نوع الإعلان", "ad_type", "text", AD_TYPES.map((t) => ({ label: t, value: t }))],
                ["نوع المنتج", "product_type", "text"],
                ["اسم المنتج", "product_name", "text"],
                [
                  "المدة الإعلانية",
                  "ad_duration",
                  "text",
                  CONTRACT_DURATIONS.map((d) => ({ label: d.label, value: d.label })),
                ],
                ["الشاشة", "screen", "text", SCREEN_OPTIONS],
              ],
              [
                ["دقة العرض", "resolution", "text", AD_RESOLUTIONS.map((r) => ({ label: r, value: r }))],
                [
                  "التكرار اليومي",
                  "daily_repeats",
                  "number",
                  BROADCAST_FREQUENCIES.map((f) => ({ label: f.label, value: String(f.value) })),
                ],
                [
                  "مدة الإعلان (ث)",
                  "seconds_count",
                  "number",
                  AD_SECONDS.map((s) => ({ label: s.label, value: String(s.value) })),
                ],
                ["تاريخ البدء", "broadcast_start", "date"],
                ["تاريخ النهاية", "broadcast_end", "date"],
              ],
              [
                ["عدد الأيام", "days_count", "number", CONTRACT_DURATIONS.filter((d) => d.days > 0).map((d) => ({ label: `${d.days} يوم`, value: String(d.days) }))],
                ["عدد الشاشات", "screens_count", "number"],
                ["عدد النشرات", "bulletins_count", "number"],
                ["إجمالي الومضات", "__spots__", "text"],
                ["", "__blank__", "text"],
              ],
            ] as [string, Field | string, string, { label: string; value: string }[]?][][]
          ).map((row, i) => (
            <div key={i} className="mx-grid grid" style={{ gridTemplateColumns: "repeat(5, 1fr)" }}>
              {row.map(([h]) => (
                <div key={h} className="mx-hd px-1 py-2 text-center text-[12.5px]">
                  {h}
                </div>
              ))}
              {row.map(([h, key, type, options]) => {
                if (key === "__spots__") {
                  return (
                    <div
                      key={`c-${h}`}
                      className="mx-td flex h-11 items-center justify-center text-[12.5px] font-black"
                      style={{ color: "oklch(0.45 0.13 76)" }}
                    >
                      {totalSpots.toLocaleString("ar-EG")}
                    </div>
                  );
                }
                if (key === "__blank__") {
                  return <div key={`c-${h}`} className="mx-td h-11" />;
                }
                const fk = key as Field;
                return options ? (
                  <SelectCell
                    key={`c-${h}`}
                    label={h}
                    options={options}
                    value={form[fk] as string}
                    onChange={set(fk)}
                  />
                ) : (
                  <Cell key={`c-${h}`} label={h} type={type} value={form[fk] as string} onChange={set(fk)} />
                );
              })}
            </div>
          ))}
        </div>


        {/* القيمة المالية */}
        <Sec icon={Wallet}>القيمة المالية</Sec>
        <div className="mt-2 space-y-2">
          <div className="mx-grid grid" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
            {["القيمة الإعلانية", "السعر (لكل ثانية)", "عدد الثواني"].map((h) => (
              <div key={h} className="mx-hd px-1 py-2 text-center text-[12.5px]">
                {h}
              </div>
            ))}
            <Cell label="القيمة الإعلانية" type="number" value={form.ad_value} onChange={set("ad_value")} />
            <Cell label="السعر" type="number" value={form.unit_price} onChange={set("unit_price")} />
            <Cell label="عدد الثواني" type="number" value={form.value_seconds} onChange={set("value_seconds")} />
          </div>

          {/* الخصم والمدفوع والمتبقي — حساب تلقائي */}
          <div className="mx-grid grid" style={{ gridTemplateColumns: "repeat(4, 1fr)" }}>
            {["نسبة الخصم %", "المبلغ بعد الخصم", "المدفوع مقدماً", "المبلغ المتبقي"].map((h) => (
              <div key={h} className="mx-hd px-1 py-2 text-center text-[12.5px]">
                {h}
              </div>
            ))}
            <Cell label="نسبة الخصم" type="number" value={form.discount_percent} onChange={set("discount_percent")} />
            <div
              className="mx-td flex h-11 items-center justify-center text-[13px] font-black"
              style={{ color: "oklch(0.4 0.13 150)" }}
            >
              {money(finalCost)}
            </div>
            <Cell label="المدفوع مقدماً" type="number" value={form.paid_amount} onChange={set("paid_amount")} />
            <div
              className="mx-td flex h-11 items-center justify-center text-[13px] font-black"
              style={{ color: remaining === 0 ? "oklch(0.4 0.13 150)" : "oklch(0.55 0.19 20)" }}
            >
              {money(remaining)}
            </div>
          </div>

          {/* شريط حالة السداد */}
          <div
            className="mx-td flex items-center justify-center gap-2 px-3 py-1.5 text-[12.5px] font-bold"
            style={{
              color: remaining === 0 ? "oklch(0.4 0.13 150)" : paidAmount > 0 ? "oklch(0.5 0.13 76)" : "oklch(0.55 0.19 20)",
            }}
          >
            {remaining === 0 ? (
              <><Check className="size-4" /> مسدد بالكامل</>
            ) : paidAmount > 0 ? (
              <><Percent className="size-4" /> متبقي دفعة</>
            ) : (
              <><Wallet className="size-4" /> غير مسدد</>
            )}
          </div>

          <div className="mx-card flex items-center gap-3 px-3 py-2">
            <Sparkles className="size-4 shrink-0" style={{ color: "oklch(0.5 0.13 76)" }} />
            <span className="shrink-0 text-[13px] font-bold">القيمة كتابة (تفقيط آلي)</span>
            <input
              aria-label="القيمة كتابة"
              value={form.value_in_words}
              onChange={(e) => set("value_in_words")(e.target.value)}
              className="mx-dot flex-1 px-2 py-1 text-center text-[13px] outline-none"
            />
          </div>
        </div>

        {/* الدفعات المالية */}
        <Sec icon={CreditCard}>الدفعات المالية</Sec>
        <div
          className="mx-grid mt-2 grid"
          style={{ gridTemplateColumns: "48px 1.1fr 0.7fr 2.2fr 1.1fr" }}
        >
          {["م", "المبلغ", "النسبة", "المبلغ كتابة", "تاريخ الاستحقاق"].map((h) => (
            <div key={h} className="mx-hd px-1 py-2 text-center text-[12.5px]">
              {h}
            </div>
          ))}
          {form.installments.map((inst, idx) => {
            const upd = (field: "amount" | "words" | "due") => (v: string) =>
              setForm((f) => ({
                ...f,
                installments: f.installments.map((it, i) => (i === idx ? { ...it, [field]: v } : it)),
              }));
            const total = Number(form.ad_value) || 0;
            const pct = total ? Math.round(((Number(inst.amount) || 0) / total) * 100) : 0;
            return (
              <div key={idx} className="contents">
                <div className="mx-cl flex h-10 items-center justify-center text-[13px] font-bold">{idx + 1}</div>
                <Cell label="المبلغ" type="number" value={inst.amount} onChange={upd("amount")} />
                <div className="mx-cl flex h-10 items-center justify-center text-[13px]">{pct}%</div>
                <Cell label="المبلغ كتابة" value={inst.words} onChange={upd("words")} />
                <Cell label="تاريخ الاستحقاق" type="date" value={inst.due} onChange={upd("due")} />
              </div>
            );
          })}
        </div>

        {/* طريقة الدفع */}
        <Sec icon={CreditCard}>طريقة الدفع</Sec>
        <div
          className="mx-grid mt-2 grid"
          style={{ gridTemplateColumns: `repeat(${PAY_METHODS.length}, 1fr)` }}
        >
          {PAY_METHODS.map((m) => (
            <div key={m} className="mx-hd px-1 py-2 text-center text-[12.5px]">
              {m}
            </div>
          ))}
          {PAY_METHODS.map((m) => (
            <button
              key={`p-${m}`}
              type="button"
              onClick={() => setForm((f) => ({ ...f, payment_method: m }))}
              className="mx-cl flex h-10 items-center justify-center"
              aria-pressed={form.payment_method === m}
              aria-label={m}
            >
              {form.payment_method === m ? (
                <span
                  className="flex size-5 items-center justify-center rounded-full"
                  style={{ background: "var(--mx-blue-700)" }}
                >
                  <Check className="size-3.5" style={{ color: "#fff" }} />
                </span>
              ) : (
                <span
                  className="block size-5 rounded-full"
                  style={{ border: "1.5px solid oklch(0.8 0.02 258)" }}
                />
              )}
            </button>
          ))}
        </div>

        {/* الشروط والأحكام */}
        <Sec icon={FileText}>الشروط والأحكام</Sec>
        <ul className="mx-card mt-2 space-y-1 p-3 text-[12.5px]">
          {TERMS.map((t) => (
            <li key={t} className="flex items-start justify-end gap-2">
              <span>{t}</span>
              <span
                className="mt-1.5 block size-2 shrink-0 rotate-45"
                style={{ background: "var(--mx-blue-700)" }}
              />
            </li>
          ))}
        </ul>

        {/* التواقيع */}
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {[
            ["توقيع العميل", "ختم العميل"],
            ["توقيع شركة ماكسيمم", "ختم الشركة"],
          ].map(([title, stamp]) => (
            <div key={title} className="mx-card p-3">
              <p className="text-[14px] font-bold" style={{ color: "var(--mx-blue-700)" }}>
                {title}
              </p>
              <div className="mt-2 flex items-center gap-3">
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="w-12 text-[12.5px] font-bold">الاسم:</span>
                    <span className="mx-dot h-5 flex-1" />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-12 text-[12.5px] font-bold">التاريخ:</span>
                    <span className="mx-dot h-5 flex-1" />
                  </div>
                </div>
                <div
                  className="flex size-20 shrink-0 items-center justify-center rounded-full text-[11px]"
                  style={{ border: "1.5px dashed oklch(0.8 0.02 258)" }}
                >
                  {stamp}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}

function Sec({ icon: Icon, children }: { icon: typeof User; children: string }) {
  return (
    <div className="mt-4 flex justify-end">
      <div className="mx-sec flex h-9 items-center gap-2 px-4 text-[13.5px] font-bold">
        <Icon className="size-4" />
        {children}
      </div>
    </div>
  );
}

function LineField({
  label,
  value,
  onChange,
  icon: Icon,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  icon?: typeof User;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-24 shrink-0 text-[13px] font-bold">{label}</span>
      {Icon && <Icon className="size-4 shrink-0" style={{ color: "var(--mx-blue-700)" }} />}
      <input
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mx-dot flex-1 px-2 py-1 text-[13px] outline-none"
      />
    </div>
  );
}

function BoxField({
  label,
  value,
  onChange,
  icon: Icon,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  icon: typeof User;
}) {
  return (
    <div className="mx-card flex items-center gap-2 px-3 py-1.5">
      <span className="shrink-0 text-[12.5px] font-bold">{label}</span>
      <input
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mx-dot flex-1 px-1 py-0.5 text-center text-[12.5px] outline-none"
      />
      <Icon className="size-4 shrink-0" style={{ color: "var(--mx-blue-700)" }} />
    </div>
  );
}

