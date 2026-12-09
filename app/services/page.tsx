"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock3 } from "lucide-react";

const categories = ["ALL", "HAIR", "NAILS", "FACIAL", "LASHES & BROWS", "MAKEUP"];

const services = [
  { category: "HAIR", name: "Signature Cut & Style", description: "Precision cut tailored to your face shape with luxury blow-dry finish.", duration: "75 min", price: "₱650" },
  { category: "HAIR", name: "Color & Highlights", description: "Full color or dimensional highlights with toning and conditioning treatment.", duration: "150 min", price: "₱1,800" },
  { category: "HAIR", name: "Keratin Treatment", description: "Smoothing treatment that eliminates frizz and adds brilliant shine for weeks.", duration: "180 min", price: "₱2,500" },
  { category: "HAIR", name: "Blowout & Styling", description: "Voluminous blowout with heat-tool styling for any occasion.", duration: "60 min", price: "₱550" },
  { category: "NAILS", name: "Luxury Manicure", description: "Hand soak, cuticle care, shaping, massage and premium polish application.", duration: "45 min", price: "₱350" },
  { category: "NAILS", name: "Gel Manicure", description: "Long-lasting gel polish with LED cure for chip-free color up to 3 weeks.", duration: "60 min", price: "₱550" },
  { category: "NAILS", name: "Signature Pedicure", description: "Foot soak, callus treatment, massage and polished perfection.", duration: "75 min", price: "₱500" },
  { category: "NAILS", name: "Nail Art Design", description: "Custom nail art from minimal details to elaborate designs, one set at a time.", duration: "90 min", price: "₱800" },
  { category: "FACIAL", name: "Glow Facial", description: "A gentle cleanse, exfoliation and hydration ritual for a fresh, radiant finish.", duration: "60 min", price: "₱900" },
  { category: "LASHES & BROWS", name: "Brow Shape & Tint", description: "A considered brow shape with a soft tint to define your natural features.", duration: "40 min", price: "₱450" },
  { category: "LASHES & BROWS", name: "Lash Lift", description: "A low-maintenance lift that gives natural lashes a lasting curl and definition.", duration: "60 min", price: "₱850" },
  { category: "MAKEUP", name: "Event Makeup", description: "Personalized makeup for celebrations, evenings and special occasions.", duration: "75 min", price: "₱1,500" },
];

export default function ServicesPage() {
  const [activeCategory, setActiveCategory] = useState("ALL");
  const visibleServices = services.filter((service) => activeCategory === "ALL" || service.category === activeCategory);

  return (
    <main className="min-h-full bg-[#f7f6f3] text-[#28261f]">
      <section className="mx-auto max-w-[1440px] px-6 pb-20 pt-14 md:px-10 lg:px-16">
        <div className="flex flex-col justify-between gap-8 border-b border-[#dedbd2] pb-8 md:flex-row md:items-end">
          <div>
            <p className="mb-3 text-[9px] font-semibold tracking-[0.28em] text-[#97803a]">— OUR OFFERINGS</p>
            <h1 className="font-serif text-4xl leading-[0.95] md:text-5xl">
              Curated<br /><span className="italic text-[#c5a836]">Services</span>
            </h1>
          </div>
          <p className="max-w-[270px] text-[11px] leading-5 text-[#77746b] md:text-right">
            Every treatment is a ritual. We use only premium products and techniques to deliver results that speak for themselves.
          </p>
        </div>

        <div className="flex flex-wrap gap-1 border-b border-[#dedbd2] py-6" aria-label="Filter services by category">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setActiveCategory(category)}
              aria-pressed={activeCategory === category}
              className={`min-h-8 border px-4 text-[8px] font-semibold tracking-[0.16em] transition-colors ${
                activeCategory === category
                  ? "border-[#171715] bg-[#171715] text-[#f3f0e8]"
                  : "border-[#dedbd2] text-[#77746b] hover:border-[#c5a836] hover:text-[#28261f]"
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visibleServices.map((service) => (
            <article key={service.name} className="flex min-h-[175px] flex-col border-b border-r border-[#dedbd2] px-5 py-6 first:border-l-0 lg:px-6">
              <p className="mb-3 text-[8px] font-semibold tracking-[0.2em] text-[#b39a3c]">{service.category}</p>
              <h2 className="font-serif text-[17px] leading-tight">{service.name}</h2>
              <p className="mt-2 flex-1 text-[10px] leading-[1.65] text-[#77746b]">{service.description}</p>
              <div className="mt-4 flex items-center gap-4 text-[9px] text-[#77746b]">
                <span className="inline-flex items-center gap-1.5"><Clock3 size={11} /> {service.duration}</span>
                <span className="font-semibold text-[#28261f]">{service.price}</span>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-5 border-t border-[#dedbd2] pt-7 sm:flex-row sm:items-center">
          <p className="text-xs text-[#77746b]">Ready for a little time to yourself?</p>
          <Link href="/book" scroll={false} className="inline-flex min-h-10 items-center gap-3 bg-[#d0b442] px-5 text-[9px] font-bold tracking-[0.16em] text-[#171715] transition hover:bg-[#e1c85b]">
            BOOK AN APPOINTMENT <ArrowRight size={14} />
          </Link>
        </div>
      </section>
      <footer className="border-t border-[#b9a24c]/30 bg-[#111110] px-6 py-7 text-[9px] tracking-[0.16em] text-[#9b9686] md:px-10 lg:px-16">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <span>BINI&apos;S BEAUTY LOUNGE</span>
          <Link href="/contact" scroll={false} className="transition hover:text-[#d0b442]">CONTACT THE LOUNGE</Link>
        </div>
      </footer>
    </main>
  );
}