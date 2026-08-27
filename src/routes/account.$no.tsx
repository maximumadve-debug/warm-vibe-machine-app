import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Loader2,
  ArrowRight,
  Save,
  Printer,
  Send,
  Plus,
  FileText,
  Wallet,
  User,
  X,
  Trash2,
  Search,
  ArrowUpDown,
  FileDown,
  Sheet,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";
import logo from "@/assets/mx-logo.png.asset.json";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { money, openWhatsApp, splitNumbers } from "@/lib/mx";


export const Route = createFileRoute("/account/$no")({
  head: ({ params }) => ({
    meta: [
      { title: `حساب رقم ${params.no} | ماكسيمم للدعاية والإعلان` },
      {
        name: "description",
        content: "بيانات العميل والحساب المالي وكشف الحساب وعقود العميل لرقم الحساب.",
      },
      { property: "og:title", content: `حساب رقم ${params.no} | ماكسيمم` },
      {
        property: "og:description",
        content: "بيانات العميل وحسابه المالي وعقوده في مكان واحد.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AccountPage,
});

const SLOTS = 20;

type AccountRow = {
  id?: string;
  account_no: string;
  reserved: boolean;
  client_name: string;
  client_manager: string;
  client_address: string;
  whatsapp: string;
  phone: string;
  mobile: string;
  email: string;
  notify_numbers: string;
};

type Ledger = {
  id: string;
  entry_date: string;
  description: string;
  debit: number;
  credit: number;
  contract_id: string | null;
};


type Slot = {
  id: string;
  slot_no: number;
  contract_no: string;
  ad_value: number | null;
  confirmed_at: string | null;
};

const emptyAccount = (no: string): AccountRow => ({
  account_no: no,
  reserved: true,
  client_name: "",
  client_manager: "",
  client_address: "",
  whatsapp: "",
  phone: "",
  mobile: "",
  email: "",
  notify_numbers: "",
});

function AccountPage() {
  const { no } = Route.useParams();
  const navigate = useNavigate();
  const { session, loading } = useAuth();
  const [tab, setTab] = useState<"client" | "money" | "contracts">("client");
  const [acc, setAcc] = useState<AccountRow>(emptyAccount(no));
  const [exists, setExists] = useState(false);
  const [ledger, setLedger] = useState<Ledger[]>([]);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [busy, setBusy] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statement, setStatement] = useState(false);
  const [range, setRange] = useState({ from: "", to: "" });
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<{
    key: "seq" | "date" | "contract" | "amount";
    dir: "asc" | "desc";
  }>({ key: "seq", dir: "asc" });
  const [refFilter, setRefFilter] = useState("");
  const [kind, setKind] = useState<"all" | "debit" | "credit">("all");
  const [amountRange, setAmountRange] = useState({ min: "", max: "" });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [printAll, setPrintAll] = useState(false);
  const [detail, setDetail] = useState<null | {
    id: string;
    entry_date: string;
    description: string;
    debit: number;
    credit: number;
    running: number;
    seq: number;
    contract_no: string;
    contract_id: string | null;
    slot_no: number | null;
  }>(null);
  const [pay, setPay] = useState({ amount: "", date: "", note: "" });


  useEffect(() => {
    if (!loading && !session) navigate({ to: "/" });
  }, [loading, session, navigate]);

  const load = useCallback(async () => {
    if (!session) return;
    const [a, l, c] = await Promise.all([
      supabase.from("accounts").select("*").eq("account_no", no).maybeSingle(),
      supabase
        .from("ledger_entries")
        .select("id, entry_date, description, debit, credit, contract_id")
        .eq("account_no", no)
        .order("entry_date")
        .order("created_at"),
      supabase
        .from("contracts")
        .select("id, slot_no, contract_no, ad_value, confirmed_at")
        .eq("account_no", no)
        .order("slot_no"),
    ]);
    if (a.data) {
      setExists(true);
      const d = a.data as Record<string, unknown>;
      setAcc({
        ...emptyAccount(no),
        ...Object.fromEntries(
          Object.keys(emptyAccount(no)).map((k) => [
            k,
            k === "reserved" ? Boolean(d[k]) : ((d[k] as string) ?? ""),
          ]),
        ),
        id: d['id'] as string,
      } as AccountRow);
    }
    setLedger((l.data ?? []) as Ledger[]);
    setSlots(((c.data ?? []) as Slot[]).filter((s) => s.slot_no != null));
    setBusy(false);
  }, [no, session]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalDebit = ledger.reduce((s, e) => s + Number(e.debit || 0), 0);
  const totalCredit = ledger.reduce((s, e) => s + Number(e.credit || 0), 0);
  const balance = totalDebit - totalCredit;

  // كشف حساب بنكي: رصيد افتتاحي + حركات الفترة + رصيد جارٍ
  const contractById = useMemo(
    () => new Map(slots.map((s) => [s.id, s] as const)),
    [slots],
  );
  const before = ledger.filter((e) => range.from && e.entry_date < range.from);
  const opening = before.reduce((s, e) => s + Number(e.debit || 0) - Number(e.credit || 0), 0);
  const periodRows = ledger.filter(
    (e) =>
      (!range.from || e.entry_date >= range.from) && (!range.to || e.entry_date <= range.to),
  );
  let runningBal = opening;
  const chronoRows = periodRows.map((e, i) => {
    runningBal += Number(e.debit || 0) - Number(e.credit || 0);
    const c = e.contract_id ? contractById.get(e.contract_id) : undefined;
    return {
      ...e,
      seq: i + 1,
      running: runningBal,
      contract_no: c?.contract_no ?? "",
      slot_no: c?.slot_no ?? null,
    };
  });
  const q = search.trim().toLowerCase();
  const refQ = refFilter.trim().toLowerCase();
  const minAmt = amountRange.min === "" ? null : Number(amountRange.min);
  const maxAmt = amountRange.max === "" ? null : Number(amountRange.max);
  const searchedRows = chronoRows.filter((e) => {
    if (
      q &&
      ![e.contract_no, e.description, e.entry_date, String(e.debit), String(e.credit)]
        .join(" ")
        .toLowerCase()
        .includes(q)
    )
      return false;
    if (refQ && !`${e.contract_no} ${e.id}`.toLowerCase().includes(refQ)) return false;
    if (kind === "debit" && !(Number(e.debit) > 0)) return false;
    if (kind === "credit" && !(Number(e.credit) > 0)) return false;
    const amt = Number(e.debit || 0) + Number(e.credit || 0);
    if (minAmt !== null && !Number.isNaN(minAmt) && amt < minAmt) return false;
    if (maxAmt !== null && !Number.isNaN(maxAmt) && amt > maxAmt) return false;
    return true;
  });
  const stmtRows = [...searchedRows].sort((a, b) => {
    const dir = sort.dir === "asc" ? 1 : -1;
    if (sort.key === "contract") return a.contract_no.localeCompare(b.contract_no) * dir;
    if (sort.key === "amount")
      return (a.debit - a.credit - (b.debit - b.credit)) * dir;
    if (sort.key === "date") return a.entry_date.localeCompare(b.entry_date) * dir || (a.seq - b.seq) * dir;
    return (a.seq - b.seq) * dir;
  });
  const pageCount = Math.max(1, Math.ceil(stmtRows.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const visibleRows =
    printAll || pageSize >= 100000
      ? stmtRows
      : stmtRows.slice((safePage - 1) * pageSize, safePage * pageSize);
  const periodDebit = searchedRows.reduce((s, e) => s + Number(e.debit || 0), 0);
  const periodCredit = searchedRows.reduce((s, e) => s + Number(e.credit || 0), 0);
  const closing = opening + periodDebit - periodCredit;
  const lastMovement = ledger.length ? ledger[ledger.length - 1]!.entry_date : "—";

  function toggleSort(key: "seq" | "date" | "contract" | "amount") {
    setSort((s) => ({ key, dir: s.key === key && s.dir === "asc" ? "desc" : "asc" }));
    setPage(1);
  }

  function resetFilters() {
    setRange({ from: "", to: "" });
    setSearch("");
    setRefFilter("");
    setKind("all");
    setAmountRange({ min: "", max: "" });
    setSort({ key: "seq", dir: "asc" });
    setPage(1);
  }

  function exportCsv() {
    const head = ["م", "التاريخ", "رقم العقد", "البيان", "مدين", "دائن", "الرصيد", "ح/م"];
    const lines = stmtRows.map((e) =>
      [
        e.seq,
        e.entry_date,
        e.contract_no || "-",
        e.description,
        e.debit || 0,
        e.credit || 0,
        e.running,
        e.running >= 0 ? "مدين" : "دائن",
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(","),
    );
    const csv = "\uFEFF" + [head.join(","), ...lines].join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `كشف-حساب-${no}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`تم تصدير ${stmtRows.length} حركة إلى CSV (يفتح في Excel)`);
  }

  function printStatement() {
    setPrintAll(true);
    setTimeout(() => {
      window.print();
      setPrintAll(false);
    }, 60);
  }

  function openEntryContract(contractId: string | null, slotNo: number | null) {
    if (!contractId || slotNo == null) {
      toast.info("هذه الحركة غير مرتبطة بعقد");
      return;
    }
    navigate({
      to: "/contract",
      search: { id: undefined, account: no, slot: String(slotNo) },
    });
  }





  async function saveAccount() {
    if (!session) return;
    if (!acc.client_name.trim()) {
      toast.error("أدخل اسم العميل أولاً");
      return;
    }
    setSaving(true);
    const payload = {
      user_id: session.user.id,
      account_no: no,
      reserved: acc.reserved,
      client_name: acc.client_name.trim(),
      client_manager: acc.client_manager,
      client_address: acc.client_address,
      whatsapp: acc.whatsapp,
      phone: acc.phone,
      mobile: acc.mobile,
      email: acc.email,
      notify_numbers: acc.notify_numbers,
    };
    const res = await supabase
      .from("accounts")
      .upsert(payload, { onConflict: "user_id,account_no" })
      .select("id")
      .single();
    setSaving(false);
    if (res.error) {
      toast.error("تعذّر الحفظ: " + res.error.message);
      return;
    }
    setExists(true);
    toast.success("تم حفظ بيانات العميل");
  }

  async function addPayment() {
    if (!session) return;
    const amount = Number(pay.amount);
    if (!amount) {
      toast.error("أدخل مبلغ الدفعة");
      return;
    }
    const { error } = await supabase.from("ledger_entries").insert({
      user_id: session.user.id,
      account_no: no,
      entry_date: pay.date || new Date().toISOString().slice(0, 10),
      description: pay.note.trim() || "دفعة نقدية",
      debit: 0,
      credit: amount,
    });
    if (error) {
      toast.error("تعذّر إضافة الدفعة");
      return;
    }
    setPay({ amount: "", date: "", note: "" });
    toast.success("تمت إضافة الدفعة");
    void load();
  }

  async function delEntry(id: string) {
    await supabase.from("ledger_entries").delete().eq("id", id);
    void load();
    toast.info("تم حذف القيد");
  }

  async function clearAccount() {
    if (!exists) return;
    if (!confirm("تحرير الرقم سيحذف بيانات العميل وقيوده. متابعة؟")) return;
    await supabase.from("ledger_entries").delete().eq("account_no", no);
    await supabase.from("accounts").delete().eq("account_no", no);
    toast.success("تم تحرير الرقم");
    navigate({ to: "/accounts" });
  }

  function sendStatement() {
    const nums = splitNumbers(acc.notify_numbers || acc.whatsapp);
    const text =
      `كشف حساب — ${acc.client_name || "عميل"} (رقم ${no})\n` +
      `إجمالي الالتزامات: ${money(totalDebit)}\n` +
      `إجمالي المدفوعات: ${money(totalCredit)}\n` +
      `الرصيد المستحق: ${money(balance)}\n` +
      `ماكسيمم للدعاية والإعلان`;
    if (!openWhatsApp(nums, text)) toast.error("أضف رقم واتساب في بيانات العميل أولاً");
    else toast.info("احفظ الكشف PDF بزر الطباعة ثم أرفقه في واتساب");
  }

  if (loading || !session || busy) {
    return (
      <div className="mx-app-bg flex min-h-screen items-center justify-center">
        <Loader2 className="size-8 animate-spin" style={{ color: "var(--mx-blue-700)" }} />
      </div>
    );
  }

  const field = (label: string, key: keyof AccountRow, type = "text") => (
    <div className="flex items-center gap-2">
      <div className="mx-btn flex h-11 w-44 items-center justify-center text-sm font-bold">
        {label}
      </div>
      <input
        type={type}
        value={acc[key] as string}
        onChange={(e) => setAcc((a) => ({ ...a, [key]: e.target.value }))}
        aria-label={label}
        className="mx-field h-11 flex-1 px-4 outline-none"
      />
    </div>
  );

  return (
    <main dir="rtl" className="mx-app-bg min-h-screen p-4 md:p-6">
      <div className="mx-auto max-w-[1200px]">
        <div className="mx-panel mx-noprint flex flex-wrap items-center justify-between gap-3 p-4">
          <button
            onClick={() => navigate({ to: "/accounts" })}
            className="mx-chip flex h-11 items-center gap-2 px-4 text-sm font-bold"
          >
            <ArrowRight className="size-5" style={{ color: "var(--mx-blue-700)" }} />
            أرقام الحسابات
          </button>
          <h1 className="mx-btn flex h-11 items-center px-8 text-lg font-bold">
            حساب رقم {no} {acc.client_name && `— ${acc.client_name}`}
          </h1>
          <img src={logo.url} alt="ماكسيمم للدعاية والإعلان" className="w-32" />
        </div>

        <div className="mx-noprint mt-4 flex gap-2">
          {(
            [
              ["client", "بيانات العميل", User],
              ["money", "الحساب المالي", Wallet],
              ["contracts", "عقود العميل", FileText],
            ] as const
          ).map(([k, label, Icon]) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              className={
                tab === k
                  ? "mx-btn flex h-12 flex-1 items-center justify-center gap-2 font-bold"
                  : "mx-chip flex h-12 flex-1 items-center justify-center gap-2 font-bold"
              }
            >
              <Icon className="size-5" style={{ color: tab === k ? "#fff" : "var(--mx-blue-700)" }} />
              {label}
            </button>
          ))}
        </div>

        {tab === "client" && (
          <div className="mx-panel mx-noprint mt-4 flex flex-col gap-2 p-5">
            {field("إسم العميل", "client_name")}
            {field("إسم الشخص المسؤول", "client_manager")}
            {field("عنوان العميل", "client_address")}
            {field("رقم واتساب العميل", "whatsapp")}
            {field("رقم التلفون", "phone")}
            {field("رقم الجوال", "mobile")}
            {field("الإيميل", "email", "email")}
            {field("أرقام إرسال الكشوفات (واتساب)", "notify_numbers")}
            <div className="mt-4 flex flex-wrap gap-3">
              <button
                onClick={saveAccount}
                disabled={saving}
                className="mx-btn flex h-12 items-center gap-2 px-8 font-bold disabled:opacity-70"
              >
                {saving ? <Loader2 className="size-5 animate-spin" /> : <Save className="size-5" />}
                حفظ البيانات
              </button>
              {exists && (
                <button
                  onClick={clearAccount}
                  className="mx-chip flex h-12 items-center gap-2 px-6 font-bold"
                >
                  <Trash2 className="size-5" style={{ color: "oklch(0.55 0.2 25)" }} />
                  تحرير الرقم (جعله متاح)
                </button>
              )}
              <span className="mx-chip flex h-12 items-center px-5 text-sm font-bold">
                الحالة: {exists ? "غير متاح" : "متاح"}
              </span>
            </div>
          </div>
        )}

        {tab === "money" && (
          <div className="mt-4">
            <div className="mx-noprint grid gap-3 md:grid-cols-3">
              <div className="mx-panel p-5 text-center">
                <p className="text-sm text-muted-foreground">إجمالي المدفوعات</p>
                <p className="mt-2 text-2xl font-bold" style={{ color: "oklch(0.5 0.13 150)" }}>
                  {money(totalCredit)}
                </p>
              </div>
              <div className="mx-panel p-5 text-center">
                <p className="text-sm text-muted-foreground">إجمالي الالتزامات</p>
                <p className="mt-2 text-2xl font-bold" style={{ color: "var(--mx-blue-700)" }}>
                  {money(totalDebit)}
                </p>
              </div>
              <button onClick={() => setStatement(true)} className="mx-panel p-5 text-center">
                <p className="text-sm text-muted-foreground">الرصيد المستحق (اضغط للكشف)</p>
                <p className="mt-2 text-2xl font-bold" style={{ color: "oklch(0.55 0.2 25)" }}>
                  {money(balance)}
                </p>
              </button>
            </div>

            <div className="mx-panel mx-noprint mt-4 p-5">
              <h2 className="mb-3 text-base font-bold">إضافة دفعة</h2>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="number"
                  value={pay.amount}
                  onChange={(e) => setPay((p) => ({ ...p, amount: e.target.value }))}
                  placeholder="المبلغ"
                  aria-label="المبلغ"
                  className="mx-field h-11 w-40 px-3 outline-none"
                />
                <input
                  type="date"
                  value={pay.date}
                  onChange={(e) => setPay((p) => ({ ...p, date: e.target.value }))}
                  aria-label="التاريخ"
                  className="mx-field h-11 w-44 px-3 outline-none"
                />
                <input
                  value={pay.note}
                  onChange={(e) => setPay((p) => ({ ...p, note: e.target.value }))}
                  placeholder="البيان"
                  aria-label="البيان"
                  className="mx-field h-11 flex-1 px-3 outline-none"
                />
                <button onClick={addPayment} className="mx-btn flex h-11 items-center gap-2 px-6 font-bold">
                  <Plus className="size-5" />
                  إضافة
                </button>
              </div>
            </div>
          </div>
        )}

        {tab === "contracts" && (
          <div className="mx-panel mx-noprint mt-4 p-5">
            <h2 className="mb-4 text-base font-bold">عقود العميل (20 عقد)</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
              {Array.from({ length: SLOTS }, (_, i) => i + 1).map((slot) => {
                const c = slots.find((s) => s.slot_no === slot);
                return (
                  <button
                    key={slot}
                    onClick={() =>
                      navigate({
                        to: "/contract",
                        search: { id: undefined, account: no, slot: String(slot) },
                      })
                    }
                    className="mx-chip flex h-24 flex-col items-center justify-center gap-1 px-2"
                  >
                    <span className="text-sm font-bold" style={{ color: "var(--mx-blue-900)" }}>
                      عقد {slot}
                    </span>
                    {c ? (
                      <>
                        <span className="text-xs">رقم {c.contract_no}</span>
                        <span className="text-xs font-semibold">{money(c.ad_value)}</span>
                        <span
                          className="text-[11px]"
                          style={{
                            color: c.confirmed_at ? "oklch(0.5 0.13 150)" : "oklch(0.55 0.15 70)",
                          }}
                        >
                          {c.confirmed_at ? "مؤكد" : "مسودة"}
                        </span>
                      </>
                    ) : (
                      <span className="text-xs text-muted-foreground">فارغ</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {statement && (
        <div className="fixed inset-0 z-50 overflow-auto bg-black/50 p-4 print:bg-white print:p-0">
          <div className="mx-auto max-w-3xl rounded-2xl bg-white p-6 print:max-w-none print:rounded-none">
            <div className="mx-noprint mb-4 flex flex-wrap items-center justify-between gap-2">
              <button
                onClick={() => setStatement(false)}
                className="mx-chip flex h-10 items-center gap-2 px-4 text-sm font-bold"
              >
                <X className="size-4" style={{ color: "var(--mx-blue-700)" }} />
                إغلاق
              </button>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={printStatement}
                  className="mx-btn flex h-10 items-center gap-2 px-5 text-sm font-bold"
                >
                  <Printer className="size-4" />
                  طباعة
                </button>
                <button
                  onClick={printStatement}
                  className="mx-btn flex h-10 items-center gap-2 px-5 text-sm font-bold"
                  title="يفتح نافذة الطباعة — اختر «حفظ كـ PDF» للحصول على نفس تنسيق الطباعة"
                >
                  <FileDown className="size-4" />
                  تصدير PDF
                </button>
                <button
                  onClick={exportCsv}
                  className="mx-btn flex h-10 items-center gap-2 px-5 text-sm font-bold"
                >
                  <Sheet className="size-4" />
                  تصدير Excel / CSV
                </button>
                <button
                  onClick={sendStatement}
                  className="mx-btn flex h-10 items-center gap-2 px-5 text-sm font-bold"
                >
                  <Send className="size-4" />
                  إرسال واتساب
                </button>
              </div>
            </div>

            <div className="mx-noprint mb-3 space-y-2 rounded-xl border p-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold">فترة الكشف:</span>
                <input
                  type="date"
                  value={range.from}
                  onChange={(e) => {
                    setRange((r) => ({ ...r, from: e.target.value }));
                    setPage(1);
                  }}
                  aria-label="من تاريخ"
                  className="mx-field h-10 px-3 outline-none"
                />
                <span className="text-sm">إلى</span>
                <input
                  type="date"
                  value={range.to}
                  onChange={(e) => {
                    setRange((r) => ({ ...r, to: e.target.value }));
                    setPage(1);
                  }}
                  aria-label="إلى تاريخ"
                  className="mx-field h-10 px-3 outline-none"
                />
                <div className="relative flex-1 min-w-52">
                  <Search className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 opacity-60" />
                  <input
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    placeholder="بحث برقم العقد أو البيان أو التاريخ…"
                    aria-label="بحث في الحركات"
                    className="mx-field h-10 w-full pr-9 pl-3 outline-none"
                  />
                </div>
                <select
                  value={`${sort.key}:${sort.dir}`}
                  onChange={(e) => {
                    const [key, dir] = e.target.value.split(":");
                    setSort({ key: key as typeof sort.key, dir: dir as "asc" | "desc" });
                    setPage(1);
                  }}
                  aria-label="ترتيب الحركات"
                  className="mx-field h-10 px-3 outline-none text-sm"
                >
                  <option value="seq:asc">الترتيب: التسلسل</option>
                  <option value="date:asc">التاريخ: الأقدم أولاً</option>
                  <option value="date:desc">التاريخ: الأحدث أولاً</option>
                  <option value="contract:asc">رقم العقد: تصاعدي</option>
                  <option value="contract:desc">رقم العقد: تنازلي</option>
                  <option value="amount:desc">المبلغ: الأكبر أولاً</option>
                  <option value="amount:asc">المبلغ: الأصغر أولاً</option>
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold">حالة الحركة:</span>
                {(
                  [
                    ["all", "الكل"],
                    ["debit", "مدين"],
                    ["credit", "دائن"],
                  ] as const
                ).map(([k, label]) => (
                  <button
                    key={k}
                    onClick={() => {
                      setKind(k);
                      setPage(1);
                    }}
                    className={`h-9 rounded-lg px-4 text-sm font-bold ${kind === k ? "mx-btn" : "mx-chip"}`}
                  >
                    {label}
                  </button>
                ))}
                <span className="text-sm font-bold">المبلغ من</span>
                <input
                  type="number"
                  value={amountRange.min}
                  onChange={(e) => {
                    setAmountRange((r) => ({ ...r, min: e.target.value }));
                    setPage(1);
                  }}
                  aria-label="أقل مبلغ"
                  className="mx-field h-10 w-28 px-3 outline-none"
                  dir="ltr"
                />
                <span className="text-sm">إلى</span>
                <input
                  type="number"
                  value={amountRange.max}
                  onChange={(e) => {
                    setAmountRange((r) => ({ ...r, max: e.target.value }));
                    setPage(1);
                  }}
                  aria-label="أعلى مبلغ"
                  className="mx-field h-10 w-28 px-3 outline-none"
                  dir="ltr"
                />
                <input
                  value={refFilter}
                  onChange={(e) => {
                    setRefFilter(e.target.value);
                    setPage(1);
                  }}
                  placeholder="رقم المرجع / العقد"
                  aria-label="رقم المرجع"
                  className="mx-field h-10 w-44 px-3 outline-none"
                />
                <button onClick={resetFilters} className="mx-chip h-10 px-4 text-sm font-bold">
                  مسح الفلاتر
                </button>
                <span className="text-xs text-muted-foreground">
                  {stmtRows.length} حركة بعد الفلترة
                </span>
              </div>
            </div>

            <div className="mx-noprint mb-4 grid grid-cols-3 gap-3 text-center text-sm">
              <div className="rounded-lg border p-3">
                <p className="text-xs text-muted-foreground">إجمالي المدين (بعد الفلترة)</p>
                <p className="font-bold">{money(periodDebit)}</p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="text-xs text-muted-foreground">إجمالي الدائن (بعد الفلترة)</p>
                <p className="font-bold">{money(periodCredit)}</p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="text-xs text-muted-foreground">الرصيد الإجمالي</p>
                <p className="font-bold">
                  {money(closing)} {closing >= 0 ? "مدين" : "دائن"}
                </p>
              </div>
            </div>



            <div className="mx-print-area" dir="rtl">
              <div
                className="flex items-start justify-between border-b-2 pb-3"
                style={{ borderColor: "var(--mx-blue-700)" }}
              >
                <img src={logo.url} alt="ماكسيمم" className="w-32" />
                <div className="text-center">
                  <p className="text-lg font-bold" style={{ color: "var(--mx-blue-900)" }}>
                    كشف حساب تفصيلي
                  </p>
                  <p className="text-xs text-muted-foreground">Account Statement</p>
                </div>
                <div className="text-left text-xs leading-6">
                  <p>
                    رقم الحساب: <strong>{no}</strong>
                  </p>
                  <p>
                    الفترة: {range.from || "البداية"} — {range.to || "الآن"}
                  </p>
                  <p>تاريخ الإصدار: {new Date().toISOString().slice(0, 10)}</p>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1 rounded-lg border p-3 text-sm">
                <p>
                  اسم العميل: <strong>{acc.client_name || "—"}</strong>
                </p>
                <p>الشخص المسؤول: {acc.client_manager || "—"}</p>
                <p>العنوان: {acc.client_address || "—"}</p>
                <p dir="ltr" className="text-right">
                  {acc.mobile || acc.phone || acc.whatsapp || "—"}
                </p>
                <p>العملة: دولار أمريكي (USD)</p>
                <p>آخر حركة: {lastMovement}</p>
              </div>

              <table className="mt-4 w-full border-collapse text-[13px]">
                <thead>
                  <tr style={{ background: "var(--mx-blue-900)", color: "#fff" }}>
                    {(
                      [
                        ["م", "seq"],
                        ["التاريخ", "date"],
                        ["رقم العقد", "contract"],
                        ["البيان", null],
                        ["مدين", "amount"],
                        ["دائن", "amount"],
                        ["الرصيد", null],
                        ["ح/م", null],
                      ] as const
                    ).map(([h, key], i) => (
                      <th key={i} className="border p-2 text-center font-bold">
                        {key ? (
                          <button
                            onClick={() => toggleSort(key)}
                            className="mx-auto flex items-center gap-1"
                          >
                            {h}
                            <ArrowUpDown className="size-3 mx-noprint" />
                          </button>
                        ) : (
                          h
                        )}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr className="font-semibold" style={{ background: "oklch(0.96 0.01 250)" }}>
                    <td className="border p-2 text-center">—</td>
                    <td className="border p-2 text-center">{range.from || "—"}</td>
                    <td className="border p-2 text-center">—</td>
                    <td className="border p-2">رصيد ما قبل الفترة (افتتاحي)</td>
                    <td className="border p-2 text-center">—</td>
                    <td className="border p-2 text-center">—</td>
                    <td className="border p-2 text-center">{money(opening)}</td>
                    <td className="border p-2 text-center">{opening >= 0 ? "مدين" : "دائن"}</td>
                  </tr>
                  {visibleRows.map((e) => (
                    <tr
                      key={e.id}
                      onClick={() => setDetail(e)}
                      className="cursor-pointer even:bg-[oklch(0.98_0.005_250)] hover:bg-[oklch(0.94_0.03_250)]"
                      title="عرض تفاصيل الحركة"
                    >
                      <td className="border p-2 text-center">{e.seq}</td>
                      <td className="border p-2 text-center">{e.entry_date}</td>
                      <td className="border p-2 text-center">
                        {e.contract_no ? (
                          <span className="inline-flex items-center gap-1 font-semibold">
                            {e.contract_no}
                            <ExternalLink className="size-3 mx-noprint" />
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="border p-2">{e.description}</td>
                      <td className="border p-2 text-center">{e.debit ? money(e.debit) : "—"}</td>
                      <td className="border p-2 text-center">{e.credit ? money(e.credit) : "—"}</td>
                      <td className="border p-2 text-center font-semibold">{money(e.running)}</td>
                      <td className="border p-2 text-center">{e.running >= 0 ? "مدين" : "دائن"}</td>
                    </tr>
                  ))}
                  {stmtRows.length === 0 && (
                    <tr>
                      <td className="border p-4 text-center" colSpan={8}>
                        لا توجد حركات مطابقة خلال هذه الفترة
                      </td>
                    </tr>
                  )}
                </tbody>
                <tfoot>
                  <tr className="font-bold" style={{ background: "oklch(0.94 0.02 250)" }}>
                    <td className="border p-2 text-center" colSpan={4}>
                      إجمالي حركة الفترة
                    </td>
                    <td className="border p-2 text-center">{money(periodDebit)}</td>
                    <td className="border p-2 text-center">{money(periodCredit)}</td>
                    <td className="border p-2 text-center">{money(closing)}</td>
                    <td className="border p-2 text-center">{closing >= 0 ? "مدين" : "دائن"}</td>
                  </tr>
                </tfoot>
              </table>

              <div className="mx-noprint mt-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm">
                  <span>عرض</span>
                  <select
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setPage(1);
                    }}
                    aria-label="عدد الحركات في الصفحة"
                    className="mx-field h-9 px-2 outline-none text-sm"
                  >
                    {[10, 25, 50, 100].map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                    <option value={100000}>الكل</option>
                  </select>
                  <span>حركة بالصفحة</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={safePage <= 1}
                    className="mx-chip h-9 px-4 text-sm font-bold disabled:opacity-40"
                  >
                    السابق
                  </button>
                  <span className="text-sm font-bold">
                    صفحة {safePage} من {pageCount}
                  </span>
                  <button
                    onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
                    disabled={safePage >= pageCount}
                    className="mx-chip h-9 px-4 text-sm font-bold disabled:opacity-40"
                  >
                    التالي
                  </button>
                </div>
              </div>


              <div className="mt-4 grid grid-cols-3 gap-3 text-center text-sm">
                <div className="rounded-lg border p-3">
                  <p className="text-xs text-muted-foreground">إجمالي الالتزامات</p>
                  <p className="font-bold">{money(totalDebit)}</p>
                </div>
                <div className="rounded-lg border p-3">
                  <p className="text-xs text-muted-foreground">إجمالي المدفوعات</p>
                  <p className="font-bold">{money(totalCredit)}</p>
                </div>
                <div
                  className="rounded-lg border p-3"
                  style={{ background: "oklch(0.96 0.02 250)" }}
                >
                  <p className="text-xs text-muted-foreground">الرصيد الختامي المستحق</p>
                  <p className="font-bold">{money(balance)}</p>
                </div>
              </div>

              <div className="mt-4 flex items-end justify-between border-t pt-3 text-xs text-muted-foreground">
                <p>
                  هذا الكشف صادر آلياً من نظام ماكسيمم للدعاية والإعلان ولا يحتاج إلى توقيع.
                  <br />
                  يُرجى مراجعة الحسابات خلال 15 يوماً من تاريخ الإصدار لأي اعتراض.
                </p>
                <p className="text-center">
                  المحاسب / الإدارة المالية
                  <br />
                  ..............................
                </p>
              </div>
            </div>

            <div className="mx-noprint mt-4 flex flex-wrap gap-2">
              {ledger.map((e) => (
                <button
                  key={e.id}
                  onClick={() => delEntry(e.id)}
                  className="mx-chip flex h-9 items-center gap-2 px-3 text-xs"
                >
                  <Trash2 className="size-4" style={{ color: "oklch(0.55 0.2 25)" }} />
                  حذف: {e.description}
                </button>
              ))}
            </div>
          </div>

          {detail && (
            <div
              className="mx-noprint fixed inset-0 z-[60] flex justify-start bg-black/40"
              onClick={() => setDetail(null)}
            >
              <div
                dir="rtl"
                onClick={(ev) => ev.stopPropagation()}
                className="h-full w-full max-w-sm overflow-auto bg-white p-5 shadow-2xl"
              >
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-lg font-bold" style={{ color: "var(--mx-blue-900)" }}>
                    تفاصيل الحركة
                  </h3>
                  <button
                    onClick={() => setDetail(null)}
                    className="mx-chip flex size-9 items-center justify-center"
                    aria-label="إغلاق التفاصيل"
                  >
                    <X className="size-4" />
                  </button>
                </div>
                <dl className="space-y-2 text-sm">
                  {(
                    [
                      ["التسلسل", String(detail.seq)],
                      ["التاريخ", detail.entry_date],
                      ["رقم العقد / المرجع", detail.contract_no || "غير مرتبط بعقد"],
                      ["البيان", detail.description],
                      ["مدين", detail.debit ? money(detail.debit) : "—"],
                      ["دائن", detail.credit ? money(detail.credit) : "—"],
                      ["الرصيد الجاري", `${money(detail.running)} ${detail.running >= 0 ? "مدين" : "دائن"}`],
                      ["رقم الحساب", no],
                      ["اسم العميل", acc.client_name || "—"],
                    ] as const
                  ).map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-3 rounded-lg border p-2">
                      <dt className="text-muted-foreground">{k}</dt>
                      <dd className="font-semibold text-left">{v}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-4 flex flex-col gap-2">
                  <button
                    onClick={() => openEntryContract(detail.contract_id, detail.slot_no)}
                    disabled={!detail.contract_id}
                    className="mx-btn flex h-10 items-center justify-center gap-2 px-4 text-sm font-bold disabled:opacity-40"
                  >
                    <ExternalLink className="size-4" />
                    فتح صفحة العقد
                  </button>
                  <button
                    onClick={() => {
                      delEntry(detail.id);
                      setDetail(null);
                    }}
                    className="mx-chip flex h-10 items-center justify-center gap-2 px-4 text-sm font-bold"
                  >
                    <Trash2 className="size-4" style={{ color: "oklch(0.55 0.2 25)" }} />
                    حذف الحركة
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

    </main>
  );
}
