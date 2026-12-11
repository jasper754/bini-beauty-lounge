"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarDays, CheckCircle2, Clock3 } from "lucide-react";

type Service = {
  id: number;
  name: string;
  price: number;
  duration: number;
};

type Confirmation = {
  id: number;
  reservationId: string;
  fullName: string;
  email: string | null;
  phone: string;
  date: string;
  time: string;
  guests: number;
  tablePreference: string | null;
  service: string;
  notes: string | null;
  submittedAt: string;
  status: string;
};

export default function BookingPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [availableTimes, setAvailableTimes] = useState<string[]>([]);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [guests, setGuests] = useState("1");
  const [serviceId, setServiceId] = useState("");
  const [tablePreference, setTablePreference] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [today, setToday] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [lookupCode, setLookupCode] = useState("");
  const [lookupEmail, setLookupEmail] = useState("");
  const [lookupResult, setLookupResult] = useState<Confirmation | null>(null);
  const [lookupError, setLookupError] = useState("");
  const [lookingUp, setLookingUp] = useState(false);
  const submissionKey = useRef("");

  useEffect(() => {
    fetch("/api/bookings", { cache: "no-store" })
      .then((response) => response.json())
      .then((data) => {
        setServices(data.services ?? []);
        setAvailableTimes(data.availableTimes ?? []);
        setToday(data.today ?? "");
        if (data.profile) {
          setFullName(data.profile.name ?? "");
          setEmail(data.profile.email ?? "");
          setPhone(data.profile.phone ?? "");
        }
      })
      .catch(() => setError("We could not load the available appointments."));
  }, []);

  useEffect(() => {
    if (!date) return;
    fetch(`/api/bookings?date=${encodeURIComponent(date)}`, { cache: "no-store" })
      .then((response) => response.json())
      .then((data) => setAvailableTimes(data.availableTimes ?? []))
      .catch(() => setError("We could not check availability for that date."));
  }, [date]);

  useEffect(() => {
    if (!confirmation?.reservationId || !confirmation.email) return;
    const refreshStatus = async () => {
      try {
        const response = await fetch(
          `/api/bookings/${encodeURIComponent(confirmation.reservationId)}?email=${encodeURIComponent(confirmation.email!)}`,
          { cache: "no-store" }
        );
        if (response.ok) setConfirmation(await response.json());
      } catch {
        // Keep the last successfully loaded reservation status visible.
      }
    };
    const interval = window.setInterval(refreshStatus, 10000);
    return () => window.clearInterval(interval);
  }, [confirmation?.reservationId, confirmation?.email]);

  useEffect(() => {
    if (!lookupResult?.reservationId || !lookupResult.email) return;
    const refreshStatus = async () => {
      try {
        const response = await fetch(
          `/api/bookings/${encodeURIComponent(lookupResult.reservationId)}?email=${encodeURIComponent(lookupResult.email!)}`,
          { cache: "no-store" }
        );
        if (response.ok) setLookupResult(await response.json());
      } catch {
        // Keep the last successfully loaded reservation status visible.
      }
    };
    const interval = window.setInterval(refreshStatus, 10000);
    return () => window.clearInterval(interval);
  }, [lookupResult?.reservationId, lookupResult?.email]);

  async function submitBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setConfirmation(null);

    if (!fullName.trim() || !email.trim() || !phone.trim() || !date || !time || !guests) {
      setError("Please complete all required fields before submitting.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    setSubmitting(true);
    try {
      if (!submissionKey.current) submissionKey.current = crypto.randomUUID();
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          phone,
          date,
          time,
          guests: Number(guests),
          serviceId,
          tablePreference,
          notes,
          submissionKey: submissionKey.current,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "We could not save your reservation.");
        if (date) {
          const availability = await fetch(`/api/bookings?date=${encodeURIComponent(date)}`, { cache: "no-store" }).then((item) => item.json());
          setAvailableTimes(availability.availableTimes ?? []);
        }
        return;
      }
      setConfirmation(data.confirmation);
    } catch {
      setError("We could not save your reservation. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function lookupReservation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLookupError("");
    setLookupResult(null);
    if (!lookupCode.trim() || !lookupEmail.trim()) {
      setLookupError("Enter your reservation ID and email address.");
      return;
    }
    setLookingUp(true);
    try {
      const response = await fetch(
        `/api/bookings/${encodeURIComponent(lookupCode.trim())}?email=${encodeURIComponent(lookupEmail.trim())}`,
        { cache: "no-store" }
      );
      const data = await response.json();
      if (!response.ok) {
        setLookupError(data.error || "We could not find that reservation.");
        return;
      }
      setLookupResult(data);
    } catch {
      setLookupError("We could not retrieve your reservation. Please try again.");
    } finally {
      setLookingUp(false);
    }
  }

  const fieldClass =
    "mt-2 w-full rounded-none border border-[#b9a24c]/35 bg-[#171715] px-4 py-3 text-sm text-[#f2eee4] outline-none transition placeholder:text-[#77746b] focus:border-[#d0b442]";

  if (confirmation) {
    return (
      <main className="min-h-full bg-[#f7f6f3] px-6 py-12 text-[#28261f] md:px-10 md:py-16 lg:px-16">
        <section className="mx-auto max-w-2xl border border-[#dedbd2] bg-white px-6 py-10 shadow-[0_20px_60px_rgba(40,38,31,.08)] md:px-10">
          <CheckCircle2 className="mb-5 text-[#97803a]" size={44} strokeWidth={1.5} />
          <p className="text-[9px] font-semibold tracking-[0.28em] text-[#97803a]">— RESERVATION RECEIVED</p>
          <h1 className="mt-3 font-serif text-4xl">We&apos;re looking forward to your visit.</h1>
          <p className="mt-4 text-sm text-[#77746b]">Reservation ID <strong className="text-[#28261f]">{confirmation.reservationId}</strong> · Status <strong className="text-[#97803a]">{confirmation.status}</strong></p>
          <div className="mt-8 grid gap-4 border-y border-[#dedbd2] py-6 sm:grid-cols-2">
            <div>
              <p className="text-[9px] font-semibold tracking-[0.16em] text-[#97803a]">CUSTOMER</p>
              <p className="mt-2 text-sm">{confirmation.fullName}</p>
              <p className="mt-1 text-xs text-[#77746b]">{confirmation.email}</p>
            </div>
            <div>
              <p className="text-[9px] font-semibold tracking-[0.16em] text-[#97803a]">APPOINTMENT</p>
              <p className="mt-2 inline-flex items-center gap-2 text-sm"><CalendarDays size={14} /> {confirmation.date}</p>
              <p className="mt-1 inline-flex items-center gap-2 text-xs text-[#77746b]"><Clock3 size={13} /> {confirmation.time}</p>
            </div>
            <div>
              <p className="text-[9px] font-semibold tracking-[0.16em] text-[#97803a]">SERVICE</p>
              <p className="mt-2 text-sm">{confirmation.service}</p>
            </div>
            <div>
              <p className="text-[9px] font-semibold tracking-[0.16em] text-[#97803a]">GUESTS</p>
              <p className="mt-2 text-sm">{confirmation.guests}</p>
            </div>
            <div>
              <p className="text-[9px] font-semibold tracking-[0.16em] text-[#97803a]">TABLE PREFERENCE</p>
              <p className="mt-2 text-sm">{confirmation.tablePreference || "No preference"}</p>
            </div>
            <div>
              <p className="text-[9px] font-semibold tracking-[0.16em] text-[#97803a]">SUBMITTED</p>
              <p className="mt-2 text-sm">{new Date(confirmation.submittedAt).toLocaleString()}</p>
            </div>
          </div>
          {confirmation.notes && (
            <div className="mt-5">
              <p className="text-[9px] font-semibold tracking-[0.16em] text-[#97803a]">SPECIAL REQUESTS</p>
              <p className="mt-2 text-sm leading-6 text-[#77746b]">{confirmation.notes}</p>
            </div>
          )}
          <Link href="/" scroll={false} className="mt-8 inline-flex min-h-11 items-center gap-2 bg-[#171715] px-6 text-[9px] font-bold tracking-[0.16em] text-[#f2eee4]">
            <ArrowLeft size={14} /> RETURN HOME
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-full bg-[#111110] px-6 py-10 text-[#f2eee4] md:px-10 md:py-14 lg:px-16">
      <section className="mx-auto max-w-[1100px]">
        <button type="button" onClick={() => window.history.back()} className="mb-8 inline-flex items-center gap-2 text-[9px] font-semibold tracking-[0.16em] text-[#c7c1af] hover:text-[#d0b442]">
          <ArrowLeft size={14} /> BACK
        </button>
        <div className="mb-8 border-b border-[#b9a24c]/30 pb-7">
          <p className="mb-3 text-[9px] font-semibold tracking-[0.28em] text-[#d0b442]">— RESERVE YOUR EXPERIENCE</p>
          <h1 className="font-serif text-4xl leading-[0.98] md:text-5xl">Book Your <span className="italic text-[#d0b442]">Appointment</span></h1>
        </div>

        <form onSubmit={submitBooking} className="grid gap-8 lg:grid-cols-[1fr_320px]" noValidate>
          <div className="grid gap-6 sm:grid-cols-2">
            <label className="text-[9px] font-semibold tracking-[0.14em] text-[#b9b4a5]">
              FULL NAME *
              <input value={fullName} onChange={(event) => setFullName(event.target.value)} className={fieldClass} placeholder="Your full name" autoComplete="name" />
            </label>
            <label className="text-[9px] font-semibold tracking-[0.14em] text-[#b9b4a5]">
              EMAIL ADDRESS *
              <input type="email" value={email} readOnly className={`${fieldClass} read-only:opacity-70`} placeholder="you@example.com" autoComplete="email" />
            </label>
            <label className="text-[9px] font-semibold tracking-[0.14em] text-[#b9b4a5]">
              CONTACT NUMBER *
              <input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} className={fieldClass} placeholder="09XXXXXXXXX" autoComplete="tel" />
            </label>
            <label className="text-[9px] font-semibold tracking-[0.14em] text-[#b9b4a5]">
              APPOINTMENT DATE *
              <input type="date" value={date} min={today} onChange={(event) => { setDate(event.target.value); setTime(""); setAvailableTimes([]); }} className={fieldClass} />
            </label>
            <label className="text-[9px] font-semibold tracking-[0.14em] text-[#b9b4a5]">
              AVAILABLE TIME *
              <select value={time} onChange={(event) => setTime(event.target.value)} className={fieldClass} disabled={!date}>
                <option value="">Select a time</option>
                {availableTimes.map((slot) => <option key={slot} value={slot}>{slot}</option>)}
              </select>
            </label>
            <label className="text-[9px] font-semibold tracking-[0.14em] text-[#b9b4a5]">
              NUMBER OF GUESTS *
              <select value={guests} onChange={(event) => setGuests(event.target.value)} className={fieldClass}>
                {[1, 2, 3, 4, 5, 6].map((count) => <option key={count} value={count}>{count}</option>)}
              </select>
            </label>
            <label className="text-[9px] font-semibold tracking-[0.14em] text-[#b9b4a5] sm:col-span-2">
              APPOINTMENT TYPE / SERVICE
              <select value={serviceId} onChange={(event) => setServiceId(event.target.value)} className={fieldClass}>
                <option value="">General appointment</option>
                {services.map((service) => <option key={service.id} value={service.id}>{service.name} - ₱{service.price.toLocaleString("en-PH")}</option>)}
              </select>
            </label>
            <label className="text-[9px] font-semibold tracking-[0.14em] text-[#b9b4a5] sm:col-span-2">
              TABLE PREFERENCE
              <select value={tablePreference} onChange={(event) => setTablePreference(event.target.value)} className={fieldClass}>
                <option value="">No preference</option>
                <option value="Indoor">Indoor</option>
                <option value="Window">Window</option>
              </select>
            </label>
            <label className="text-[9px] font-semibold tracking-[0.14em] text-[#b9b4a5] sm:col-span-2">
              SPECIAL REQUESTS / NOTES
              <textarea value={notes} onChange={(event) => setNotes(event.target.value)} className={`${fieldClass} min-h-28 resize-y`} placeholder="Tell us anything you'd like us to prepare." />
            </label>
          </div>

          <aside className="h-fit border border-[#b9a24c]/30 bg-[#171715] p-6">
            <h2 className="font-serif text-xl">Your Reservation</h2>
            <div className="mt-5 space-y-4 border-t border-[#b9a24c]/20 pt-5 text-xs text-[#aaa695]">
              <p className="flex items-center gap-3"><CalendarDays size={15} className="text-[#d0b442]" /> {date || "Date not selected"}</p>
              <p className="flex items-center gap-3"><Clock3 size={15} className="text-[#d0b442]" /> {time || "Time not selected"}</p>
              <p>{guests} {guests === "1" ? "guest" : "guests"}</p>
            </div>
            {error && <p role="alert" className="mt-5 border border-red-400/30 bg-red-400/10 px-3 py-3 text-xs leading-5 text-red-200">{error}</p>}
            <button type="submit" disabled={submitting} className="mt-6 min-h-11 w-full bg-[#d0b442] px-5 text-[9px] font-bold tracking-[0.16em] text-[#171715] transition hover:bg-[#e1c85b] disabled:cursor-not-allowed disabled:opacity-60">
              {submitting ? "SUBMITTING..." : "SUBMIT RESERVATION"}
            </button>
          </aside>
        </form>

        <section className="mt-12 border-t border-[#b9a24c]/25 pt-8">
          <h2 className="font-serif text-2xl">Check your reservation</h2>
          <p className="mt-2 text-xs text-[#9b9686]">Use the reservation ID from your confirmation and the email used to book. Status refreshes every 10 seconds.</p>
          <form onSubmit={lookupReservation} className="mt-5 grid gap-4 sm:grid-cols-3">
            <input value={lookupCode} onChange={(event) => setLookupCode(event.target.value)} placeholder="BINI-YYYY-0001" aria-label="Reservation ID" className={fieldClass} />
            <input type="email" value={lookupEmail} onChange={(event) => setLookupEmail(event.target.value)} placeholder="Booking email" aria-label="Booking email" className={fieldClass} />
            <button type="submit" disabled={lookingUp} className="min-h-11 bg-[#d0b442] px-5 text-[9px] font-bold tracking-[0.16em] text-[#171715] disabled:opacity-60">
              {lookingUp ? "CHECKING..." : "CHECK STATUS"}
            </button>
          </form>
          {lookupError && <p role="alert" className="mt-4 text-xs text-red-300">{lookupError}</p>}
          {lookupResult && (
            <div className="mt-5 border border-[#b9a24c]/30 bg-[#171715] p-5 text-sm">
              <p className="font-semibold text-[#d0b442]">{lookupResult.reservationId} · {lookupResult.status}</p>
              <p className="mt-2 text-[#c7c1af]">{lookupResult.fullName} · {lookupResult.date} at {lookupResult.time} · {lookupResult.guests} guests</p>
            </div>
          )}
        </section>
      </section>
    </main>
  );
}
