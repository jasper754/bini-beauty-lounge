"use client";

import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
import { useEffect, useState } from "react";

type StartupState = "checking" | "visible" | "hidden" | "error";

export default function StartupHero() {
  const [state, setState] = useState<StartupState>("checking");

  useEffect(() => {
    let active = true;

    async function checkSession() {
      try {
        const response = await fetch("/api/auth/session", { cache: "no-store" });
        if (!response.ok) throw new Error("Unable to verify your session.");
        const data: unknown = await response.json();
        if (!data || typeof data !== "object" || !("user" in data)) {
          throw new Error("Session response was invalid.");
        }
        if (active) setState(data.user === null ? "visible" : "hidden");
      } catch (error) {
        console.error(error);
        if (active) setState("error");
      }
    }

    void checkSession();
    window.addEventListener("bini-auth-changed", checkSession);
    return () => {
      active = false;
      window.removeEventListener("bini-auth-changed", checkSession);
    };
  }, []);

  if (state === "checking") {
    return <div aria-hidden="true" className="min-h-0 flex-1 bg-[#d5b536]" />;
  }

  if (state === "hidden") return null;

  if (state === "error") {
    return (
      <p role="alert" className="flex min-h-0 flex-1 items-center justify-center bg-[#d5b536] px-6 text-center text-sm text-[#201e17]">
        We couldn&apos;t verify your sign-in status. Please refresh the page.
      </p>
    );
  }

  return (
    <section className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-[#d5b536] px-6 py-5 text-center text-[#201e17] md:py-10">
      <div className="pointer-events-none absolute inset-y-0 left-[12%] hidden w-px bg-[#a98d24]/20 md:block" />
      <div className="pointer-events-none absolute inset-y-0 right-[12%] hidden w-px bg-[#a98d24]/20 md:block" />
      <div className="pointer-events-none absolute inset-y-0 left-1/2 hidden w-px bg-[#a98d24]/15 md:block" />
      <div className="relative z-10 max-w-xl">
        <p className="mb-4 text-[9px] font-semibold tracking-[0.28em] text-[#6e5a19]">— RESERVE YOUR EXPERIENCE</p>
        <h1 className="font-serif text-3xl leading-[0.98] sm:text-4xl md:text-5xl">
          Ready to Feel<br /><span className="italic">Beautiful?</span>
        </h1>
        <p className="mx-auto mt-4 max-w-sm text-[11px] leading-5 text-[#66581f]">
          Begin with a moment for yourself. Choose a service and a time that works for you.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <Link href="/login?next=/book" scroll={false} className="inline-flex min-h-11 items-center gap-3 bg-[#171715] px-6 text-[9px] font-bold tracking-[0.17em] text-[#f2eee4] shadow-md hover:bg-[#302d22]">
            BOOK YOUR APPOINTMENT <ArrowRight size={14} />
          </Link>
          <details className="group relative text-left">
            <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 border border-[#201e17]/50 px-6 text-[9px] font-bold tracking-[0.17em] text-[#201e17] transition hover:bg-[#201e17]/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#201e17]">
              EXPLORE <ChevronDown size={14} className="transition group-open:rotate-180" />
            </summary>
            <nav className="absolute left-0 top-full z-20 mt-2 grid min-w-full gap-1 border border-[#b9a24c]/50 bg-[#171715] p-2 text-left shadow-lg">
              <Link href="/services" scroll={false} className="whitespace-nowrap px-3 py-2 text-[9px] font-semibold tracking-[0.14em] text-[#f2eee4] transition hover:bg-white/5 hover:text-[#d0b442]">
                OUR SERVICES
              </Link>
              <Link href="/about" scroll={false} className="whitespace-nowrap px-3 py-2 text-[9px] font-semibold tracking-[0.14em] text-[#f2eee4] transition hover:bg-white/5 hover:text-[#d0b442]">
                OUR STORY
              </Link>
            </nav>
          </details>
        </div>
      </div>
    </section>
  );
}
