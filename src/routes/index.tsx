import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { User, Lock, Loader2 } from "lucide-react";
import { toast } from "sonner";
import icon from "@/assets/mx-icon.png.asset.json";
import wordmark from "@/assets/mx-wordmark-white.png.asset.json";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, toEmail } from "@/hooks/useAuth";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ماكسيمم للدعاية والإعلان | تسجيل الدخول" },
      {
        name: "description",
        content: "صفحة الدخول لبرنامج عقود البث الإعلاني الخاص بماكسيمم للدعاية والإعلان.",
      },
      { property: "og:title", content: "ماكسيمم للدعاية والإعلان | تسجيل الدخول" },
      {
        property: "og:description",
        content: "الدخول إلى برنامج إدارة عقود البث الإعلاني من ماكسيمم.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Login,
});

function Login() {
  const navigate = useNavigate();
  const { session, loading } = useAuth();
  const [user, setUser] = useState("");
  const [pass, setPass] = useState("");
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && session) navigate({ to: "/accounts" });
  }, [loading, session, navigate]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!user.trim() || !pass) {
      toast.error("أدخل اسم المستخدم وكلمة المرور");
      return;
    }
    setBusy(true);
    const email = toEmail(user);
    const { error } =
      mode === "signin"
        ? await supabase.auth.signInWithPassword({ email, password: pass })
        : await supabase.auth.signUp({
            email,
            password: pass,
            options: {
              emailRedirectTo: `${window.location.origin}/contract`,
              data: { full_name: user.trim() },
            },
          });
    setBusy(false);
    if (error) {
      toast.error(
        error.message.includes("Invalid login")
          ? "اسم المستخدم أو كلمة المرور غير صحيحة"
          : error.message.includes("already registered")
            ? "هذا المستخدم مسجّل مسبقاً"
            : error.message,
      );
      return;
    }
    toast.success(mode === "signin" ? "تم الدخول" : "تم إنشاء الحساب");
    navigate({ to: "/accounts" });
  }

  return (
    <main
      dir="rtl"
      className="mx-login-bg flex min-h-screen flex-col items-center justify-center px-4"
    >
      <h1 className="sr-only">ماكسيمم للدعاية والإعلان — تسجيل الدخول</h1>

      <img src={icon.url} alt="شعار ماكسيمم" className="w-40 rounded-full md:w-52" />

      <form className="mt-8 w-full max-w-xl" onSubmit={submit}>
        <div className="flex overflow-hidden">
          <input
            value={user}
            onChange={(e) => setUser(e.target.value)}
            placeholder="اسم المستخدم"
            autoComplete="username"
            className="mx-login-input h-14 flex-1 px-4 text-base outline-none"
            aria-label="اسم المستخدم"
          />
          <div className="mx-login-input flex h-14 w-16 items-center justify-center">
            <User className="size-6" style={{ color: "var(--mx-blue-700)" }} />
          </div>
        </div>
        <div className="mt-1 flex overflow-hidden">
          <input
            type="password"
            value={pass}
            onChange={(e) => setPass(e.target.value)}
            placeholder="كلمة المرور"
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            className="mx-login-input h-14 flex-1 px-4 text-base outline-none"
            aria-label="كلمة المرور"
          />
          <div className="mx-login-input flex h-14 w-16 items-center justify-center">
            <Lock className="size-6" style={{ color: "var(--mx-blue-700)" }} />
          </div>
        </div>
        <button
          type="submit"
          disabled={busy}
          className="mx-btn mt-6 flex h-12 w-full items-center justify-center gap-2 text-lg font-bold disabled:opacity-70"
        >
          {busy && <Loader2 className="size-5 animate-spin" />}
          {mode === "signin" ? "دخول" : "إنشاء حساب"}
        </button>
        <button
          type="button"
          onClick={() => setMode((m) => (m === "signin" ? "signup" : "signin"))}
          className="mt-4 w-full text-sm text-white/85 underline underline-offset-4"
        >
          {mode === "signin" ? "ليس لديك حساب؟ إنشاء حساب جديد" : "لدي حساب — تسجيل الدخول"}
        </button>
      </form>

      <img src={wordmark.url} alt="ماكسيمم للدعاية والإعلان" className="mt-14 w-56 md:w-64" />
    </main>
  );
}
