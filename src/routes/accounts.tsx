import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Loader2,
  LogOut,
  Search,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";
import logo from "@/assets/mx-logo.png.asset.json";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { pad4, money } from "@/lib/mx";

export const Route = createFileRoute("/accounts")({
  head: () => ({
    meta: [
      { title: "قائمة أرقام الحسابات | ماكسيمم للدعاية والإعلان" },
      {
        name: "description",
        content:
          "قائمة أرقام حسابات العملاء من 0001 إلى 9999 مع بيانات العميل والحساب المالي والعقود وحالة الحساب.",
      },
      { property: "og:title", content: "قائمة أرقام الحسابات | ماكسيمم" },
      {
        property: "og:description",
        content: "إدارة أرقام حسابات العملاء وبياناتهم وحساباتهم المالية وعقودهم.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Accounts,
});

const PAGE = 50;
const TOTAL = 9999;

type Row = {
  account_no: string;
  client_name: string | null;
  client_manager: string | null;
  client_address: string | null;
  whatsapp: string | null;
  mobile: string | null;
  email: string | null;
  approved: boolean;
  status: string;
};

type Money = { revenue: number; liability: number };

function Accounts() {
  const navigate = useNavigate();
  const { session, loading } = useAuth();
  const [rows, setRows] = useState<Record<string, Row>>({});
  const [sums, setSums] = useState<Record<string, Money>>({});
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "free" | "used">("all");
  const [page, setPage] = useState(0);
  const [busy, setBusy] = useState(true);

  useEffect(() => {
    if (!loading && !session) navigate({ to: "/" });
  }, [loading, session, navigate]);

  const load = useCallback(async () => {
    if (!session) return;
    const [a, l, c] = await Promise.all([
      supabase
        .from("accounts")
        .select(
          "account_no, client_name, client_manager, client_address, whatsapp, mobile, email, approved, status",
        )
        .order("account_no"),
      supabase.from("ledger_entries").select("account_no, debit, credit"),
      supabase.from("contracts").select("account_no"),
    ]);
    const map: Record<string, Row> = {};
    (a.data ?? []).forEach((r) => (map[r.account_no] = r as Row));
    const s: Record<string, Money> = {};
    (l.data ?? []).forEach((e) => {
      const k = e.account_no as string;
      if (!s[k]) s[k] = { revenue: 0, liability: 0 };
      s[k].revenue += Number(e.credit) || 0;
      s[k].liability += Number(e.debit) || 0;
    });
    const cc: Record<string, number> = {};
    (c.data ?? []).forEach((r) => {
      const k = r.account_no as string | null;
      if (k) cc[k] = (cc[k] ?? 0) + 1;
    });
    setRows(map);
    setSums(s);
    setCounts(cc);
    setBusy(false);
  }, [session]);

  useEffect(() => {
    void load();
  }, [load]);

  const numbers = useMemo(() => {
    const all = Array.from({ length: TOTAL }, (_, i) => pad4(i + 1));
    const term = q.trim();
    return all.filter((no) => {
      const r = rows[no];
      const used = Boolean(r);
      if (filter === "free" && used) return false;
      if (filter === "used" && !used) return false;
      if (!term) return true;
      return no.includes(term) || (r?.client_name ?? "").includes(term);
    });
  }, [rows, q, filter]);

  useEffect(() => setPage(0), [q, filter]);

  const pages = Math.max(1, Math.ceil(numbers.length / PAGE));
  const slice = numbers.slice(page * PAGE, page * PAGE + PAGE);
  const usedCount = Object.keys(rows).length;

  const grand = useMemo(() => {
    let revenue = 0;
    let liability = 0;
    Object.values(sums).forEach((v) => {
      revenue += v.revenue;
      liability += v.liability;
    });
    return { revenue, liability, balance: liability - revenue };
  }, [sums]);

  async function patch(no: string, patchData: Partial<Row>) {
    const r = rows[no];
    if (!r) {
      toast.error("أدخل بيانات العميل أولاً لهذا الرقم");
      return;
    }
    setRows((p) => ({ ...p, [no]: { ...p[no]!, ...patchData } }));
    const { error } = await supabase.from("accounts").update(patchData).eq("account_no", no);
    if (error) {
      toast.error("تعذر الحفظ");
      void load();
    }
  }

  async function saveField(no: string, field: keyof Row, value: string) {
    const current = rows[no];
    const oldVal = (current?.[field] as string | null) ?? "";
    if (value.trim() === (oldVal ?? "")) return;
    const base: Row =
      current ?? {
        account_no: no,
        client_name: null,
        client_manager: null,
        client_address: null,
        whatsapp: null,
        mobile: null,
        email: null,
        approved: false,
        status: "نشط",
      };
    const next = { ...base, [field]: value.trim() || null };
    setRows((p) => ({ ...p, [no]: next }));
    const payload = {
      client_name: next.client_name,
      client_manager: next.client_manager,
      client_address: next.client_address,
      whatsapp: next.whatsapp,
      mobile: next.mobile,
      email: next.email,
    };
    const { error } = current
      ? await supabase.from("accounts").update(payload).eq("account_no", no)
      : await supabase
          .from("accounts")
          .insert({
            account_no: no,
            user_id: session!.user.id,
            approved: next.approved,
            status: next.status,
            ...payload,
          });
    if (error) {
      toast.error("تعذر الحفظ");
      void load();
    } else {
      toast.success("تم الحفظ", { duration: 1200 });
    }
  }

  async function toggleApprove(no: string) {
    const current = rows[no];
    if (current) {
      await patch(no, { approved: !current.approved });
      return;
    }
    const next: Row = {
      account_no: no,
      client_name: null,
      client_manager: null,
      client_address: null,
      whatsapp: null,
      mobile: null,
      email: null,
      approved: true,
      status: "نشط",
    };
    setRows((p) => ({ ...p, [no]: next }));
    const { error } = await supabase
      .from("accounts")
      .insert({ account_no: no, user_id: session!.user.id, approved: true, status: "نشط" });
    if (error) {
      toast.error("تعذر الحفظ");
      void load();
    }
  }


  if (loading || !session || busy) {
    return (
      <div className="mx-app-bg flex min-h-screen items-center justify-center">
        <Loader2 className="size-8 animate-spin" style={{ color: "var(--mx-blue-700)" }} />
      </div>
    );
  }

  return (
    <main dir="rtl" className="mx-app-bg min-h-screen p-4 md:p-6">
      <div className="mx-auto max-w-[1600px]">
        <div className="mx-panel flex flex-wrap items-center justify-between gap-4 p-4">
          <img src={logo.url} alt="ماكسيمم للدعاية والإعلان" className="w-36" />
          <h1 className="mx-btn flex h-11 items-center px-8 text-lg font-bold">
            قائمة أرقام الحسابات
          </h1>
          <div className="flex items-center gap-3 text-sm">
            <span className="mx-chip flex h-9 items-center px-3">مستخدم: {usedCount}</span>
            <span className="mx-chip flex h-9 items-center px-3">متاح: {TOTAL - usedCount}</span>
            <button
              onClick={async () => {
                await supabase.auth.signOut();
                navigate({ to: "/" });
              }}
              className="mx-chip flex size-11 items-center justify-center rounded-2xl"
              aria-label="خروج"
            >
              <LogOut className="size-5" style={{ color: "var(--mx-blue-700)" }} />
            </button>
          </div>
        </div>

        <div className="mx-panel mt-4 grid gap-3 p-4 sm:grid-cols-3">
          <Total label="الإجمالي الكلي لإيرادات كافة الحسابات" value={grand.revenue} />
          <Total label="الإجمالي الكلي لالتزامات كافة الحسابات" value={grand.liability} />
          <Total label="الإجمالي الكلي لرصيد كافة الحسابات" value={grand.balance} />
        </div>

        <div className="mx-panel mt-4 flex flex-wrap items-center gap-3 p-4">
          <div className="mx-field flex h-11 flex-1 items-center gap-2 px-3">
            <Search className="size-5" style={{ color: "var(--mx-blue-700)" }} />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="ابحث برقم الحساب أو اسم العميل"
              aria-label="بحث"
              className="h-full flex-1 bg-transparent outline-none"
            />
          </div>
          <div className="flex gap-2">
            {(
              [
                ["all", "الكل"],
                ["free", "متاح"],
                ["used", "غير متاح"],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                onClick={() => setFilter(k)}
                className={
                  filter === k
                    ? "mx-btn h-11 px-5 text-sm font-bold"
                    : "mx-chip h-11 px-5 text-sm font-bold"
                }
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="mx-panel mt-4 overflow-x-auto p-3">
          <table className="mx-table w-full min-w-[1400px] text-center text-[13px]">
            <thead>
              <tr>
                <th rowSpan={2}>م</th>
                <th rowSpan={2}>تأكيد المدير</th>
                <th rowSpan={2}>رقم الحساب</th>
                <th colSpan={6}>بيانات العميل</th>
                <th colSpan={3}>الحساب المالي للعميل</th>
                <th rowSpan={2}>العقود (20)</th>
                <th rowSpan={2}>حالة الحساب</th>
              </tr>
              <tr>
                <th>اسم العميل</th>
                <th>اسم المختص</th>
                <th>العنوان</th>
                <th>رقم جوال الواتساب</th>
                <th>رقم جوال</th>
                <th>الإيميل</th>
                <th>الإيرادات</th>
                <th>الالتزامات</th>
                <th>الرصيد</th>
              </tr>
            </thead>
            <tbody>
              {slice.map((no, i) => {
                const r = rows[no];
                const m = sums[no] ?? { revenue: 0, liability: 0 };
                const balance = m.liability - m.revenue;
                const open = () => navigate({ to: "/account/$no", params: { no } });
                return (
                  <tr key={no}>
                    <td>{page * PAGE + i + 1}</td>
                    <td>
                      {(() => {
                        const ok = Boolean(r?.approved);
                        return (
                          <button
                            onClick={() => void toggleApprove(no)}
                            className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[12px] font-bold"
                            style={{
                              color: ok ? "oklch(0.45 0.13 150)" : "oklch(0.55 0.19 20)",
                              borderColor: ok ? "oklch(0.8 0.09 150)" : "oklch(0.85 0.09 20)",
                              background: ok ? "oklch(0.96 0.04 150)" : "oklch(0.97 0.03 20)",
                            }}
                          >
                            {ok ? <CheckCircle2 className="size-3.5" /> : <AlertCircle className="size-3.5" />}
                            {ok ? "مسموح" : "غير مسموح"}
                          </button>
                        );
                      })()}
                    </td>
                    <td>
                      <button onClick={open} className="font-bold underline-offset-4 hover:underline">
                        {no}
                      </button>
                    </td>
                    <td>
                      <CellInput disabled={!r?.approved} value={r?.client_name ?? ""} onSave={(v) => void saveField(no, "client_name", v)} placeholder="اسم العميل" className="min-w-[140px]" />
                    </td>
                    <td>
                      <CellInput disabled={!r?.approved} value={r?.client_manager ?? ""} onSave={(v) => void saveField(no, "client_manager", v)} placeholder="اسم المختص" className="min-w-[110px]" />
                    </td>
                    <td>
                      <CellInput disabled={!r?.approved} value={r?.client_address ?? ""} onSave={(v) => void saveField(no, "client_address", v)} placeholder="العنوان" className="min-w-[120px]" />
                    </td>
                    <td>
                      <CellInput disabled={!r?.approved} value={r?.whatsapp ?? ""} onSave={(v) => void saveField(no, "whatsapp", v)} placeholder="واتساب" dir="ltr" className="min-w-[110px]" />
                    </td>
                    <td>
                      <CellInput disabled={!r?.approved} value={r?.mobile ?? ""} onSave={(v) => void saveField(no, "mobile", v)} placeholder="جوال" dir="ltr" className="min-w-[110px]" />
                    </td>
                    <td>
                      <CellInput disabled={!r?.approved} value={r?.email ?? ""} onSave={(v) => void saveField(no, "email", v)} placeholder="الإيميل" dir="ltr" className="min-w-[130px]" />
                    </td>

                    <td>{money(m.revenue)}</td>
                    <td>{money(m.liability)}</td>
                    <td>
                      <button onClick={open} className="font-bold underline-offset-4 hover:underline">
                        {money(balance)}
                      </button>
                    </td>
                    <td>
                      <button onClick={open} className="mx-chip px-3 py-1 text-[12px] font-bold">
                        {counts[no] ?? 0} / 20
                      </button>
                    </td>
                    <td>
                      <button
                        onClick={() =>
                          r && void patch(no, { status: r.status === "نشط" ? "موقف" : "نشط" })
                        }
                        className="mx-chip px-3 py-1 text-[12px] font-bold"
                      >
                        {r ? r.status : "متاح"}
                      </button>
                    </td>
                  </tr>
                );
              })}
              {slice.length === 0 && (
                <tr>
                  <td colSpan={14} className="py-8 text-sm">
                    لا توجد نتائج مطابقة
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          <div className="mt-4 flex items-center justify-center gap-4">
            <button
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={page === 0}
              className="mx-chip flex size-10 items-center justify-center rounded-xl disabled:opacity-40"
              aria-label="السابق"
            >
              <ChevronRight className="size-5" style={{ color: "var(--mx-blue-700)" }} />
            </button>
            <span className="text-sm font-semibold">
              صفحة {page + 1} من {pages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(pages - 1, p + 1))}
              disabled={page >= pages - 1}
              className="mx-chip flex size-10 items-center justify-center rounded-xl disabled:opacity-40"
              aria-label="التالي"
            >
              <ChevronLeft className="size-5" style={{ color: "var(--mx-blue-700)" }} />
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}

function CellInput({
  value,
  onSave,
  placeholder,
  dir,
  className = "",
  disabled = false,
}: {
  value: string;
  onSave: (v: string) => void;
  placeholder?: string;
  dir?: "ltr" | "rtl";
  className?: string;
  disabled?: boolean;
}) {
  const [v, setV] = useState(value);
  const spanRef = useRef<HTMLSpanElement>(null);
  const [width, setWidth] = useState<number>(0);
  useEffect(() => setV(value), [value]);
  useEffect(() => {
    if (spanRef.current) {
      // measure the rendered text width, add padding
      setWidth(spanRef.current.offsetWidth + 20);
    }
  }, [v, placeholder]);
  const commit = () => {
    if (v !== value) onSave(v);
  };
  return (
    <span className="relative inline-block">
      <span
        ref={spanRef}
        aria-hidden
        className="pointer-events-none absolute left-0 top-0 whitespace-pre text-[13px] opacity-0"
        style={{ paddingLeft: 8, paddingRight: 8 }}
      >
        {v || placeholder || ""}
      </span>
      <input
        value={v}
        dir={dir}
        disabled={disabled}
        title={disabled ? "غير مسموح — فعّل تأكيد المدير أولاً" : undefined}
        placeholder={disabled ? "—" : placeholder}
        aria-label={placeholder}
        onChange={(e) => setV(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
        }}
        style={width ? { width } : undefined}
        className={`h-9 rounded-lg border border-transparent bg-transparent px-2 text-center text-[13px] outline-none transition focus:border-[var(--mx-blue-700)] focus:bg-white disabled:cursor-not-allowed disabled:opacity-45 ${className}`}
      />
    </span>

  );
}

function Total({ label, value }: { label: string; value: number }) {
  return (
    <div className="mx-chip flex flex-col items-center justify-center gap-1 p-3 text-center">
      <span className="text-[12px] font-semibold">{label}</span>
      <span className="text-lg font-bold" style={{ color: "var(--mx-blue-900)" }}>
        {money(value)}
      </span>
    </div>
  );
}
