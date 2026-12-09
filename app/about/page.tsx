import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function AboutPage() {
  return (
    <main className="min-h-full bg-[#111110] text-[#f2eee4]">
      <section className="grid min-h-[calc(100svh-82px)] bg-[#e8e3d3] text-[#25231d] md:grid-cols-2">
        <div className="flex flex-col justify-center px-8 py-16 md:px-12 lg:px-[16%]">
          <p className="mb-4 text-[9px] font-semibold tracking-[0.28em] text-[#8d7833]">A MOMENT FOR YOURSELF</p>
          <h1 className="max-w-md font-serif text-4xl leading-tight md:text-5xl">A sanctuary for the modern woman</h1>
          <p className="mt-5 max-w-md text-sm leading-6 text-[#716d60]">Thoughtful care, considered details, and beauty that feels entirely your own.</p>
          <Link href="/services" scroll={false} className="mt-8 inline-flex min-h-10 w-fit items-center gap-3 bg-[#d0b442] px-5 text-[9px] font-bold tracking-[0.16em] text-[#171715] transition hover:bg-[#e1c85b]">
            DISCOVER OUR SERVICES <ArrowRight size={14} />
          </Link>
        </div>
        <div className="relative min-h-[320px] overflow-hidden bg-[#c9c1a8] md:min-h-full">
          <div
            role="img"
            aria-label="A calm, light-filled beauty salon"
            className="absolute inset-0 bg-cover bg-center"
            style={{
              backgroundImage: "linear-gradient(135deg, rgba(39,35,25,.1), rgba(39,35,25,.4)), url('https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=1400&q=85')",
            }}
          />
          <div className="absolute bottom-8 left-8 border-l border-[#d0b442] pl-4 text-[9px] tracking-[0.22em] text-white">THE BINI&apos;S EXPERIENCE</div>
        </div>
      </section>
      <footer className="flex flex-col gap-3 border-t border-[#b9a24c]/25 bg-[#111110] px-6 py-7 text-[9px] tracking-[0.16em] text-[#888478] md:flex-row md:items-center md:justify-between md:px-12">
        <span>BINI&apos;S BEAUTY LOUNGE</span>
        <Link href="/contact" scroll={false} className="transition hover:text-[#d0b442]">CONTACT THE LOUNGE</Link>
      </footer>
    </main>
  );
}