"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, LockKeyhole } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submitLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!email.trim() || !password) {
      setError("Enter both your administrator email and password.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Login failed.");
        return;
      }
      router.push("/admin/dashboard");
    } catch {
      setError("Login failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-full bg-[#111110] px-6 py-12 text-[#f2eee4] md:px-10">
      <section className="mx-auto max-w-md">
        <Link href="/" scroll={false} className="mb-8 inline-flex items-center gap-2 text-[9px] font-semibold tracking-[0.16em] text-[#b9b4a5] hover:text-[#d0b442]">
          <ArrowLeft size={14} /> RETURN TO WEBSITE
        </Link>
        <div className="border border-[#b9a24c]/35 bg-[#171715] p-7 shadow-[0_20px_60px_rgba(0,0,0,.25)] md:p-9">
          <LockKeyhole className="mb-5 text-[#d0b442]" size={30} strokeWidth={1.5} />
          <p className="text-[9px] font-semibold tracking-[0.24em] text-[#d0b442]">— ADMINISTRATOR ACCESS</p>
          <h1 className="mt-3 font-serif text-3xl">Secure Login</h1>
          <form onSubmit={submitLogin} className="mt-7 space-y-5" noValidate>
            <label className="block text-[9px] font-semibold tracking-[0.14em] text-[#b9b4a5]">
              EMAIL ADDRESS
              <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="username" className="mt-2 w-full border border-[#b9a24c]/35 bg-[#111110] px-4 py-3 text-sm text-[#f2eee4] outline-none focus:border-[#d0b442]" />
            </label>
            <label className="block text-[9px] font-semibold tracking-[0.14em] text-[#b9b4a5]">
              PASSWORD
              <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" className="mt-2 w-full border border-[#b9a24c]/35 bg-[#111110] px-4 py-3 text-sm text-[#f2eee4] outline-none focus:border-[#d0b442]" />
            </label>
            {error && <p role="alert" className="border border-red-400/30 bg-red-400/10 px-3 py-3 text-xs text-red-200">{error}</p>}
            <button type="submit" disabled={submitting} className="min-h-11 w-full bg-[#d0b442] px-5 text-[9px] font-bold tracking-[0.16em] text-[#171715] transition hover:bg-[#e1c85b] disabled:opacity-60">
              {submitting ? "SIGNING IN..." : "SIGN IN"}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
