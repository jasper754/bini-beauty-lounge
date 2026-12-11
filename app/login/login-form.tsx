"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, LockKeyhole } from "lucide-react";

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next");
  const safeNext = next?.startsWith("/") && !next.startsWith("//") ? next : null;
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!email.trim() || !password || (mode === "signup" && !name.trim())) {
      setError("Complete all required fields.");
      return;
    }
    if (mode === "signup" && !/^[^\s@]+@gmail\.com$/i.test(email.trim())) {
      setError("Enter a valid Gmail address ending in @gmail.com.");
      return;
    }
    if (mode === "login" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Enter a valid email address.");
      return;
    }
    if (mode === "signup" && password.length < 12) {
      setError("Use a password with at least 12 characters.");
      return;
    }
    if (mode === "signup" && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(mode === "login" ? "/api/auth/login" : "/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Authentication failed. Please try again.");
        return;
      }
      router.push(data.role === "admin" ? "/admin/dashboard" : (safeNext ?? "/dashboard"));
      router.refresh();
    } catch (requestError) {
      console.error("Authentication request failed:", requestError);
      setError("We could not reach the server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const fieldClass = "mt-2 w-full border border-[#b9a24c]/35 bg-[#111110] px-4 py-3 text-sm text-[#f2eee4] outline-none transition placeholder:text-[#77746b] focus:border-[#d0b442]";

  return (
    <main className="min-h-full bg-[#111110] px-6 py-10 text-[#f2eee4] md:px-10 md:py-14">
      <section className="mx-auto max-w-md">
        <Link href="/" scroll={false} className="mb-7 inline-flex items-center gap-2 text-[9px] font-semibold tracking-[0.16em] text-[#b9b4a5] hover:text-[#d0b442]">
          <ArrowLeft size={14} /> RETURN TO WEBSITE
        </Link>
        <div className="border border-[#b9a24c]/35 bg-[#171715] p-7 shadow-[0_20px_60px_rgba(0,0,0,.25)] md:p-9">
          <LockKeyhole className="mb-5 text-[#d0b442]" size={30} strokeWidth={1.5} />
          <p className="text-[9px] font-semibold tracking-[0.24em] text-[#d0b442]">— BINI&apos;S BEAUTY LOUNGE</p>
          <h1 className="mt-3 font-serif text-3xl">{mode === "login" ? "Welcome Back" : "Create Your Account"}</h1>
          <p className="mt-2 text-xs leading-5 text-[#9b9686]">
            {mode === "login" ? "Sign in to continue to your appointments." : "Join us to book and manage your appointments."}
          </p>

          <form onSubmit={submit} className="mt-7 space-y-5" noValidate>
            {mode === "signup" && (
              <label className="block text-[9px] font-semibold tracking-[0.14em] text-[#b9b4a5]">
                FULL NAME
                <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" maxLength={120} className={fieldClass} />
              </label>
            )}
            <label className="block text-[9px] font-semibold tracking-[0.14em] text-[#b9b4a5]">
              {mode === "signup" ? "GMAIL ADDRESS" : "EMAIL ADDRESS"}
              <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" maxLength={254} placeholder={mode === "signup" ? "you@gmail.com" : undefined} className={fieldClass} />
            </label>
            <label className="block text-[9px] font-semibold tracking-[0.14em] text-[#b9b4a5]">
              PASSWORD
              <span className="relative mt-2 block">
                <input type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={mode === "login" ? "current-password" : "new-password"} maxLength={128} className={`${fieldClass} mt-0 pr-12`} />
                <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-[#b9b4a5] hover:text-[#d0b442]">
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </span>
            </label>
            {mode === "signup" && (
              <label className="block text-[9px] font-semibold tracking-[0.14em] text-[#b9b4a5]">
                CONFIRM PASSWORD
                <span className="relative mt-2 block">
                  <input type={showConfirmPassword ? "text" : "password"} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} autoComplete="new-password" maxLength={128} className={`${fieldClass} mt-0 pr-12`} />
                  <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"} className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-[#b9b4a5] hover:text-[#d0b442]">
                    {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </span>
              </label>
            )}
            {mode === "login" && (
              <div className="-mt-2 text-right">
                <Link href="/contact" scroll={false} className="text-[10px] text-[#d0b442] hover:text-[#eddb8a]">Forgot password?</Link>
              </div>
            )}
            {error && <p role="alert" className="border border-red-400/30 bg-red-400/10 px-3 py-3 text-xs leading-5 text-red-200">{error}</p>}
            <button type="submit" disabled={submitting} className="min-h-11 w-full bg-[#d0b442] px-5 text-[9px] font-bold tracking-[0.16em] text-[#171715] transition hover:bg-[#e1c85b] disabled:cursor-not-allowed disabled:opacity-60">
              {submitting ? "PLEASE WAIT..." : mode === "login" ? "SIGN IN" : "CREATE ACCOUNT"}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-[#9b9686]">
            {mode === "login" ? "New to BINI'S?" : "Already have an account?"}{" "}
            <button type="button" onClick={() => { setMode(mode === "login" ? "signup" : "login"); setError(""); }} className="font-semibold text-[#d0b442] hover:text-[#eddb8a]">
              {mode === "login" ? "Sign up" : "Log in"}
            </button>
          </p>
        </div>
      </section>
    </main>
  );
}
