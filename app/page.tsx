import Image from "next/image";
import { Clock3, Mail, MapPin, Phone } from "lucide-react";
import CustomerHomeAppointments from "@/app/components/customer-home-appointments";
import StartupHero from "@/app/components/startup-hero";

const address = "SLW Building, E. Jacinto Street, Davao City, Philippines, 8000";
const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

export default function Home() {
  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-[#111110]">
      <CustomerHomeAppointments />
      <StartupHero />
      <footer className="mt-auto shrink-0 border-t border-[#b9a24c]/30 bg-[#111110] px-4 py-2 text-[8px] text-[#9b9686] sm:px-6 md:px-10">
        <div className="mx-auto grid max-w-[1440px] grid-cols-2 gap-x-5 gap-y-2 sm:grid-cols-4 sm:items-center">
          <div className="flex items-center gap-2">
            <Image src="/logo-transparent.png" alt="" width={36} height={36} className="h-8 w-8 shrink-0 rounded-full object-cover" />
            <p className="leading-4">Luxury beauty rituals in a warm, welcoming lounge.</p>
          </div>
          <a
            href={directionsUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-start gap-1.5 leading-4 transition hover:text-[#d0b442]"
          >
            <MapPin className="mt-0.5 shrink-0 text-[#d0b442]" size={12} aria-hidden="true" />
            <span>SLW Building, E. Jacinto Street, Davao City, Philippines, 8000</span>
          </a>
          <div className="grid gap-1">
            <a href="tel:09498932768" className="flex items-center gap-1.5 transition hover:text-[#d0b442]">
              <Phone className="shrink-0 text-[#d0b442]" size={12} aria-hidden="true" />
              09498932768
            </a>
            <a href="mailto:bini@beautylounge.com" className="flex items-center gap-1.5 break-all transition hover:text-[#d0b442]">
              <Mail className="shrink-0 text-[#d0b442]" size={12} aria-hidden="true" />
              bini@beautylounge.com
            </a>
          </div>
          <div className="flex items-start gap-1.5 leading-4">
            <Clock3 className="mt-0.5 shrink-0 text-[#d0b442]" size={12} aria-hidden="true" />
            <span>Monday – Sunday, 9:00 AM – 9:00 PM</span>
          </div>
        </div>
        <div className="mx-auto mt-2 flex max-w-[1440px] flex-col gap-1 border-t border-white/10 pt-2 text-[7px] tracking-[0.1em] text-[#666257] sm:flex-row sm:justify-between">
          <span>© 2026 BINI&apos;S BEAUTY LOUNGE. ALL RIGHTS RESERVED.</span>
          <span>BEAUTY, WITH INTENTION.</span>
        </div>
      </footer>
    </div>
  );
}
