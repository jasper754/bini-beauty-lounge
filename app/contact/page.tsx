import Image from "next/image";
import { Clock3, MapPin } from "lucide-react";
import ContactDetails from "@/app/components/contact-details";
import CustomerHomeAppointments from "@/app/components/customer-home-appointments";

export default function ContactPage() {
  return (
    <main className="min-h-full bg-[#111110] text-[#f2eee4]">
      <CustomerHomeAppointments />
      <ContactDetails />

      <footer className="bg-[#111110] px-6 pb-7 pt-10 md:px-10 lg:px-16">
        <div className="mx-auto grid max-w-[1440px] gap-9 border-b border-white/10 pb-8 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <Image src="/logo-transparent.png" alt="BINI'S Beauty Lounge" width={112} height={112} className="mb-4 h-12 w-12 rounded-full object-cover" />
            <p className="max-w-[230px] text-[10px] leading-5 text-[#9b9686]">Luxury beauty rituals in a warm, welcoming lounge. Your time, your way.</p>
          </div>
          <div>
            <h2 className="mb-4 text-[8px] font-semibold tracking-[0.22em] text-[#d0b442]">VISIT</h2>
            <p className="flex items-start gap-2 text-[10px] leading-5 text-[#9b9686]"><MapPin className="mt-0.5 shrink-0 text-[#d0b442]" size={13} /> SLW BUILDING, E. JACINTO STREET, Davao City, Philippines, 8000</p>
          </div>
          <div>
            <h2 className="mb-4 text-[8px] font-semibold tracking-[0.22em] text-[#d0b442]">BUSINESS HOURS</h2>
            <p className="flex items-start gap-2 text-[10px] leading-5 text-[#9b9686]"><Clock3 className="mt-0.5 shrink-0 text-[#d0b442]" size={13} /> Monday – Sunday, 9:00 AM – 9:00 PM</p>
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