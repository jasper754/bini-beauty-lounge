import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarDays, Clock3 } from "lucide-react";
import { connection } from "next/server";
import { getCustomerSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const instant = false;

export default async function CustomerDashboardPage() {
  await connection();
  const account = await getCustomerSession();
  if (!account) redirect("/login");

  const customer = await prisma.customer.findUnique({
    where: { accountId: account.id },
    include: {
      appointments: {
        include: { service: true },
        orderBy: [{ date: "asc" }, { time: "asc" }],
      },
    },
  });
  if (!customer) redirect("/login");

  return (
    <main className="min-h-full bg-[#111110] px-6 py-10 text-[#f2eee4] md:px-10 md:py-14 lg:px-16">
      <section className="mx-auto max-w-[1100px]">
        <p className="text-[9px] font-semibold tracking-[0.28em] text-[#d0b442]">— CUSTOMER ACCOUNT</p>
        <div className="mt-3 flex flex-col gap-5 border-b border-[#b9a24c]/30 pb-7 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-serif text-4xl">Welcome, <span className="italic text-[#d0b442]">{customer.name}</span></h1>
            <p className="mt-2 text-sm text-[#9b9686]">{account.email}</p>
          </div>
          <Link href="/book" scroll={false} className="inline-flex min-h-11 items-center justify-center bg-[#d0b442] px-6 text-[9px] font-bold tracking-[0.16em] text-[#171715] transition hover:bg-[#e1c85b]">
            BOOK AN APPOINTMENT
          </Link>
        </div>

        <div id="appointments" className="mt-9">
          <h2 className="font-serif text-2xl">Your appointments</h2>
          {customer.appointments.length === 0 ? (
            <div className="mt-5 border border-[#b9a24c]/25 bg-[#171715] p-6 text-sm text-[#9b9686]">
              You do not have any appointments yet. Choose a service and reserve a time that works for you.
              <Link href="/services" scroll={false} className="mt-4 block text-[9px] font-semibold tracking-[0.14em] text-[#d0b442] hover:text-[#eddb8a]">BROWSE SERVICES</Link>
            </div>
          ) : (
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {customer.appointments.map((appointment) => (
                <article key={appointment.id} className="border border-[#b9a24c]/25 bg-[#171715] p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-serif text-xl">{appointment.service?.name ?? "General Appointment"}</p>
                      <p className="mt-2 text-xs text-[#9b9686]">{appointment.reservationCode ?? `BINI-${appointment.date.slice(0, 4)}-${String(appointment.id).padStart(4, "0")}`}</p>
                    </div>
                    <span className="border border-[#b9a24c]/35 px-2 py-1 text-[9px] font-semibold tracking-[0.1em] text-[#d0b442]">{appointment.status}</span>
                  </div>
                  <p className="mt-5 flex items-center gap-2 text-xs text-[#c7c1af]"><CalendarDays size={14} className="text-[#d0b442]" /> {appointment.date}</p>
                  <p className="mt-2 flex items-center gap-2 text-xs text-[#c7c1af]"><Clock3 size={14} className="text-[#d0b442]" /> {appointment.time}</p>
                  {["PENDING", "CONFIRMED", "APPROVED"].includes(appointment.status.toUpperCase()) ? (
                    <form action="/api/customer/appointments/cancel" method="post" className="mt-5">
                      <input type="hidden" name="appointmentId" value={appointment.id} />
                      <button type="submit" className="text-[9px] font-semibold tracking-[0.14em] text-[#c7c1af] underline decoration-[#b9a24c]/50 underline-offset-4 hover:text-[#d0b442]">CANCEL APPOINTMENT</button>
                    </form>
                  ) : null}
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
