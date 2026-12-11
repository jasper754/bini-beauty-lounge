"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Clock3, Mail, MapPin, Navigation, Phone } from "lucide-react";

const address = "SLW Building, E. Jacinto Street, Davao City, Philippines, 8000";
const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
const mapEmbedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(address)}&output=embed`;

const faqs = [
  {
    question: "How do I book an appointment?",
    answer: "Browse the services page, then use the booking page to choose an available date and time.",
  },
  {
    question: "How can I check available appointment times?",
    answer: "The booking calendar shows the latest available dates and times. Availability may change as appointments are reserved.",
  },
  {
    question: "Where is BINI'S Beauty Lounge?",
    answer: "We are at SLW Building on E. Jacinto Street in Davao City. Use the Google Maps link above for directions.",
  },
  {
    question: "How can I contact the lounge?",
    answer: "Call us at 09498932768 or email bini@beautylounge.com.",
  },
];

export default function ContactDetails() {
  const pathname = usePathname();

  if (pathname !== "/contact") return null;

  return (
    <section className="bg-[#171715] px-6 py-12 text-[#f2eee4] md:px-10 md:py-16 lg:px-16">
      <div className="mx-auto max-w-[1100px]">
        <div className="mb-8 border-b border-[#b9a24c]/30 pb-7">
          <p className="mb-3 text-[9px] font-semibold tracking-[0.28em] text-[#d0b442]">— GET IN TOUCH</p>
          <h1 className="font-serif text-4xl leading-[0.98] md:text-5xl">
            Contact<br /><span className="italic text-[#d0b442]">the lounge.</span>
          </h1>
          <p className="mt-4 max-w-xl text-xs leading-6 text-[#9b9686]">
            Visit us in Davao City, get in touch with our team, or find answers to common questions.
          </p>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <article className="overflow-hidden border border-[#b9a24c]/30 bg-[#111110]">
            <div className="p-5 md:p-6">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 shrink-0 text-[#d0b442]" size={18} aria-hidden="true" />
                <div>
                  <p className="text-[9px] font-semibold tracking-[0.2em] text-[#d0b442]">LOCATION</p>
                  <h2 className="mt-2 font-serif text-xl">Find the lounge</h2>
                  <p className="mt-2 text-xs leading-5 text-[#9b9686]">{address}</p>
                </div>
              </div>
            </div>
            <iframe
              title="BINI'S Beauty Lounge on Google Maps"
              src={mapEmbedUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="h-56 w-full border-0 grayscale-[0.35]"
            />
            <a
              href={directionsUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center gap-2 px-5 text-[9px] font-semibold tracking-[0.14em] text-[#d0b442] transition hover:text-[#eddb8a]"
            >
              OPEN IN GOOGLE MAPS <Navigation size={13} aria-hidden="true" />
            </a>
          </article>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
            <article className="border border-[#b9a24c]/30 bg-[#111110] p-5 md:p-6">
              <p className="text-[9px] font-semibold tracking-[0.2em] text-[#d0b442]">CONTACT INFORMATION</p>
              <h2 className="mt-2 font-serif text-xl">We&apos;re here to help</h2>
              <div className="mt-4 grid gap-3">
                <a href="tel:09498932768" className="inline-flex min-h-9 items-center gap-3 text-xs text-[#c7c1af] transition hover:text-[#d0b442]">
                  <Phone size={15} className="shrink-0 text-[#d0b442]" aria-hidden="true" />
                  09498932768
                </a>
                <a href="mailto:bini@beautylounge.com" className="inline-flex min-h-9 items-center gap-3 break-all text-xs text-[#c7c1af] transition hover:text-[#d0b442]">
                  <Mail size={15} className="shrink-0 text-[#d0b442]" aria-hidden="true" />
                  bini@beautylounge.com
                </a>
              </div>
            </article>

            <article className="border border-[#b9a24c]/30 bg-[#111110] p-5 md:p-6">
              <div className="flex items-start gap-3">
                <Clock3 className="mt-0.5 shrink-0 text-[#d0b442]" size={18} aria-hidden="true" />
                <div>
                  <p className="text-[9px] font-semibold tracking-[0.2em] text-[#d0b442]">BUSINESS HOURS</p>
                  <h2 className="mt-2 font-serif text-xl">Open daily</h2>
                  <p className="mt-2 text-xs leading-5 text-[#9b9686]">Monday – Sunday</p>
                  <p className="text-xs leading-5 text-[#c7c1af]">9:00 AM – 9:00 PM</p>
                </div>
              </div>
            </article>
          </div>
        </div>

        <div className="mt-12 border-t border-[#b9a24c]/30 pt-8">
          <p className="text-[9px] font-semibold tracking-[0.24em] text-[#d0b442]">GOOD TO KNOW</p>
          <h2 className="mt-2 font-serif text-3xl">Frequently asked questions</h2>
          <div className="mt-5 grid gap-x-8 md:grid-cols-2">
            {faqs.map((faq) => (
              <details key={faq.question} className="group border-b border-white/10 py-4">
                <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-4 text-xs font-medium text-[#c7c1af] transition hover:text-[#d0b442] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#d0b442]">
                  {faq.question}
                  <ChevronDown size={15} className="shrink-0 text-[#d0b442] transition group-open:rotate-180" aria-hidden="true" />
                </summary>
                <p className="pb-2 pr-7 text-xs leading-5 text-[#9b9686]">{faq.answer}</p>
              </details>
            ))}
          </div>
          <p className="mt-6 text-xs text-[#9b9686]">
            Need more help?{" "}
            <Link href="/book" scroll={false} className="text-[#d0b442] transition hover:text-[#eddb8a]">
              Visit our booking page.
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
