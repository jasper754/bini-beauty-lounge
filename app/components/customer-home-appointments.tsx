"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Clock3 } from "lucide-react";
import { useEffect, useState } from "react";

type CustomerAppointment = {
  id: number;
  reservationCode: string | null;
  serviceName: string | null;
  date: string;
  time: string;
  status: string;
};

type AppointmentData = {
  customerName: string;
  appointments: CustomerAppointment[];
};

export default function CustomerHomeAppointments() {
  const pathname = usePathname();
  const [data, setData] = useState<AppointmentData | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "unauthenticated" | "error">("loading");

  useEffect(() => {
    if (pathname !== "/") return;

    let active = true;
    fetch("/api/customer/appointments", { cache: "no-store" })
      .then(async (response) => {
        if (response.status === 401) {
          if (active) setStatus("unauthenticated");
          return;
        }
        if (!response.ok) throw new Error("Unable to load your appointments.");
        const appointmentData: AppointmentData = await response.json();
        if (active) {
          setData(appointmentData);
          setStatus("ready");
        }
      })
      .catch((error) => {
        console.error(error);
        if (active) setStatus("error");
      });

    return () => {
      active = false;
    };
  }, [pathname]);

  if (pathname !== "/" || status === "loading" || status === "unauthenticated") return null;

  return (
    <section id="appointments" className="min-h-0 flex-1 overflow-y-auto bg-[#111110] px-6 py-10 text-[#f2eee4] md:px-10 md:py-14 lg:px-16">
      <div className="mx-auto max-w-[1100px]">
        <p className="text-[9px] font-semibold tracking-[0.28em] text-[#d0b442]">— CUSTOMER ACCOUNT</p>
        <div className="mt-3 flex flex-col gap-5 border-b border-[#b9a24c]/30 pb-7 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-serif text-3xl">{data ? <>Your appointments, <span className="italic text-[#d0b442]">{data.customerName}</span></> : "Your appointments"}</h2>
            <p className="mt-2 text-sm text-[#9b9686]">Review and manage your upcoming visits.</p>
          </div>
          <Link href="/book" scroll={false} className="inline-flex min-h-11 items-center justify-center bg-[#d0b442] px-6 text-[9px] font-bold tracking-[0.16em] text-[#171715] transition hover:bg-[#e1c85b]">
            BOOK AN APPOINTMENT
          </Link>
        </div>

        {status === "error" ? (
          <p role="alert" className="mt-5 border border-red-400/30 bg-red-400/10 p-5 text-sm text-red-200">
            We could not load your appointments. Please try again later.
          </p>
        ) : data?.appointments.length === 0 ? (
          <div className="mt-5 border border-[#b9a24c]/25 bg-[#171715] p-6 text-sm text-[#9b9686]">
            You do not have any appointments yet. Choose a service and reserve a time that works for you.
            <Link href="/services" scroll={false} className="mt-4 block text-[9px] font-semibold tracking-[0.14em] text-[#d0b442] hover:text-[#eddb8a]">BROWSE SERVICES</Link>
          </div>
        ) : (
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {data?.appointments.map((appointment) => (
              <article key={appointment.id} className="border border-[#b9a24c]/25 bg-[#171715] p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-serif text-xl">{appointment.serviceName ?? "General Appointment"}</p>
                    <p className="mt-2 text-xs text-[#9b9686]">{appointment.reservationCode ?? `BINI-${appointment.date.slice(0, 4)}-${String(appointment.id).padStart(4, "0")}`}</p>
                  </div>
                  <span className="border border-[#b9a24c]/35 px-2 py-1 text-[9px] font-semibold tracking-[0.1em] text-[#d0b442]">{appointment.status}</span>
                </div>
                <p className="mt-5 flex items-center gap-2 text-xs text-[#c7c1af]"><CalendarDays size={14} className="text-[#d0b442]" /> {appointment.date}</p>
                <p className="mt-2 flex items-center gap-2 text-xs text-[#c7c1af]"><Clock3 size={14} className="text-[#d0b442]" /> {appointment.time}</p>
                {["PENDING", "CONFIRMED", "APPROVED"].includes(appointment.status.toUpperCase()) ? (
                  <form action="/api/customer/appointments/cancel" method="post" className="mt-5">
                    <input type="hidden" name="appointmentId" value={appointment.id} />
                    <input type="hidden" name="returnTo" value="/" />
                    <button type="submit" className="text-[9px] font-semibold tracking-[0.14em] text-[#c7c1af] underline decoration-[#b9a24c]/50 underline-offset-4 hover:text-[#d0b442]">CANCEL APPOINTMENT</button>
                  </form>
                ) : null}
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
