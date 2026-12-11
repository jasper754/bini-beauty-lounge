import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarDays, ChevronDown, Clock3, MapPin } from "lucide-react";

export default function ContactPage() {
  return (
    <main className="min-h-full bg-[#111110] text-[#f2eee4]">
      <section className="relative flex min-h-[390px] items-center justify-center overflow-hidden bg-[#d5b536] px-6 py-20 text-center text-[#201e17] md:min-h-[470px]">
        <div className="pointer-events-none absolute inset-y-0 left-[12%] hidden w-px bg-[#a98d24]/20 md:block" />
        <div className="pointer-events-none absolute inset-y-0 right-[12%] hidden w-px bg-[#a98d24]/20 md:block" />
        <div className="pointer-events-none absolute inset-y-0 left-1/2 hidden w-px bg-[#a98d24]/15 md:block" />
        <div className="relative z-10 max-w-xl">
          <p className="mb-4 text-[9px] font-semibold tracking-[0.28em] text-[#6e5a19]">— RESERVE YOUR EXPERIENCE</p>
          <h1 className="font-serif text-4xl leading-[0.98] md:text-5xl">
            Ready to Feel<br /><span className="italic">Beautiful?</span>
          </h1>
          <p className="mx-auto mt-5 max-w-sm text-[11px] leading-5 text-[#66581f]">
            Begin with a moment for yourself. Choose a service and a time that works for you.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link href="/book" scroll={false} className="inline-flex min-h-11 items-center gap-3 bg-[#171715] px-6 text-[9px] font-bold tracking-[0.17em] text-[#f2eee4] shadow-md transition hover:bg-[#302d22]">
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

      <footer className="bg-[#111110] px-6 pb-7 pt-10 md:px-10 lg:px-16">
        <div className="mx-auto grid max-w-[1440px] gap-9 border-b border-white/10 pb-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Image src="/logo-transparent.png" alt="BINI'S Beauty Lounge" width={112} height={112} className="mb-4 h-12 w-12 rounded-full object-cover" />
            <p className="max-w-[230px] text-[10px] leading-5 text-[#9b9686]">Luxury beauty rituals in a warm, welcoming lounge. Your time, your way.</p>
          </div>
          <div>
            <h2 className="mb-4 text-[8px] font-semibold tracking-[0.22em] text-[#d0b442]">VISIT</h2>
            <p className="flex items-start gap-2 text-[10px] leading-5 text-[#9b9686]"><MapPin className="mt-0.5 shrink-0 text-[#d0b442]" size={13} /> Location details are provided when you book.</p>
          </div>
          <div>
            <h2 className="mb-4 text-[8px] font-semibold tracking-[0.22em] text-[#d0b442]">APPOINTMENTS</h2>
            <p className="flex items-start gap-2 text-[10px] leading-5 text-[#9b9686]"><Clock3 className="mt-0.5 shrink-0 text-[#d0b442]" size={13} /> Select an available time through our booking page.</p>
            <Link href="/book" scroll={false} className="mt-3 inline-flex items-center gap-2 text-[9px] font-semibold tracking-[0.14em] text-[#d0b442] hover:text-[#eddb8a]">
              <CalendarDays size={13} /> BOOK AN APPOINTMENT
            </Link>
          </div>
          <div>
            <h2 className="mb-4 text-[8px] font-semibold tracking-[0.22em] text-[#d0b442]">EXPLORE</h2>
            <div className="flex flex-col items-start gap-3 text-[10px] text-[#9b9686]">
              <Link href="/services" scroll={false} className="hover:text-[#d0b442]">Our services</Link>
              <Link href="/about" scroll={false} className="hover:text-[#d0b442]">Our story</Link>
              <Link href="/login" scroll={false} className="hover:text-[#d0b442]">My account</Link>
            </div>
          </div>
        </div>
        <div className="mx-auto flex max-w-[1440px] flex-col gap-2 pt-5 text-[8px] tracking-[0.1em] text-[#666257] sm:flex-row sm:justify-between">
          <span>© 2026 BINI&apos;S BEAUTY LOUNGE. ALL RIGHTS RESERVED.</span>
          <span>BEAUTY, WITH INTENTION.</span>
        </div>
      </footer>
    </main>
  );
}