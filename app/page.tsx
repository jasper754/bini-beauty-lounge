import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";

export default function Home() {
  return (
    <main className="min-h-full overflow-hidden bg-[#111110] text-[#f2eee4]">
      <section className="relative flex min-h-[calc(100svh-82px)] items-center border-b border-[#b9a24c]/25 px-6 py-20 md:px-12 lg:px-[11%]">
        <Image
          src="/logo-transparent.png"
          alt=""
          aria-hidden="true"
          width={900}
          height={900}
          priority
          className="pointer-events-none absolute left-1/2 top-1/2 z-0 h-[340px] w-[340px] -translate-x-1/2 -translate-y-1/2 select-none object-contain opacity-[0.07] md:h-[540px] md:w-[540px] lg:h-[650px] lg:w-[650px]"
        />
        <div className="pointer-events-none absolute inset-y-[12%] right-[8%] hidden w-[34%] border-r border-[#b9a24c]/30 md:block" />
        <div className="pointer-events-none absolute bottom-[15%] right-[8%] hidden h-px w-[20%] bg-[#b9a24c]/35 md:block" />

        <div className="relative z-10 max-w-[650px]">
          <p className="mb-6 flex items-center gap-3 text-[9px] font-medium tracking-[0.34em] text-[#c4a943]">
            <span className="h-px w-7 bg-[#c4a943]" /> LUXURY BEAUTY EXPERIENCE
          </p>
          <h1 className="font-serif text-[clamp(52px,7vw,92px)] font-normal leading-[0.98]">
            Where Beauty<br />Meets <span className="text-[#c4a943]">Art</span>
          </h1>
          <p className="mt-7 max-w-[390px] text-[12px] leading-6 text-[#96938a] md:text-[13px]">
            Bini&apos;s Beauty Lounge offers curated beauty rituals in an atmosphere of refined elegance. Every visit is a sanctuary for your senses.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/services" scroll={false} className="flex min-h-10 items-center gap-3 bg-[#d0b442] px-5 text-[9px] font-bold tracking-[0.16em] text-[#15140f] transition hover:bg-[#e3cc69]">
              EXPLORE SERVICES <ArrowRight size={14} />
            </Link>
            <Link href="/about" scroll={false} className="flex min-h-10 items-center border border-[#b9a24c]/60 px-5 text-[9px] font-semibold tracking-[0.16em] text-[#b8b4a9] transition hover:border-[#d0b442] hover:text-[#d0b442]">
              OUR STORY
            </Link>
          </div>
        </div>
      </section>

    </main>
  );
}
