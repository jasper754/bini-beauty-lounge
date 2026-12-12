"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarDays, CheckCircle2, ChevronDown, Clock3, Plus, X } from "lucide-react";

type Service = {
  id: number;
  name: string;
  category: string;
  price: number;
  duration: number;
  isAvailable: boolean;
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

type ServiceChoice = {
  id: string;
  name: string;
  category: string;
  price: number;
  duration: number;
  isAvailable: boolean;
};

function AppointmentServicePicker({
  index,
  value,
  services,
  selectedServiceIds,
  onChange,
}: {
  index: number;
  value: string;
  services: Service[];
  selectedServiceIds: string[];
  onChange: (value: string) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlightedChoiceId, setHighlightedChoiceId] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const selectedService = services.find((service) => String(service.id) === value);
  const searchTerm = query.trim().toLowerCase();
  const choices: ServiceChoice[] = [
    ...(index === 0 && "general appointment".includes(searchTerm)
      ? [{ id: "", name: "General appointment", category: "", price: 0, duration: 0, isAvailable: true }]
      : []),
    ...services
      .filter((service) => !selectedServiceIds.some(
        (id, itemIndex) => itemIndex !== index && id === String(service.id),
      ))
      .filter((service) => `${service.name} ${service.category}`.toLowerCase().includes(searchTerm))
      .map((service) => ({
        id: String(service.id),
        name: service.name,
        category: service.category,
        price: service.price,
        duration: service.duration,
        isAvailable: service.isAvailable,
      })),
  ];
  const availableChoices = choices.filter((choice) => choice.isAvailable);
  const highlightedChoice =
    availableChoices.find((choice) => choice.id === highlightedChoiceId) ?? availableChoices[0];
  const listId = `appointment-service-options-${index}`;

  function closePicker() {
    setIsOpen(false);
    setQuery("");
    setHighlightedChoiceId("");
  }

  function chooseService(serviceId: string) {
    onChange(serviceId);
    closePicker();
  }

  function moveHighlight(direction: number) {
    if (!availableChoices.length) return;
    const currentIndex = availableChoices.findIndex((choice) => choice.id === highlightedChoice?.id);
    const nextIndex = currentIndex < 0
      ? direction > 0 ? 0 : availableChoices.length - 1
      : (currentIndex + direction + availableChoices.length) % availableChoices.length;
    setHighlightedChoiceId(availableChoices[nextIndex].id);
  }

  return (
    <div className="relative min-w-0 flex-1">
      <div className="relative">
        <input
          ref={inputRef}
          id={`appointment-service-${index}`}
          role="combobox"
          aria-label={`Appointment service ${index + 1}`}
          aria-describedby="service-search-hint"
          aria-autocomplete="list"
          aria-expanded={isOpen}
          aria-controls={isOpen ? listId : undefined}
          aria-activedescendant={
            isOpen && highlightedChoice
              ? `${listId}-option-${highlightedChoice.id || "general"}`
              : undefined
          }
          value={isOpen ? query : selectedService?.name ?? ""}
          placeholder={index === 0 ? "General appointment or choose a service" : "Select another service"}
          autoComplete="off"
          onFocus={() => {
            setIsOpen(true);
            setQuery("");
          }}
          onClick={() => {
            if (!isOpen) {
              setIsOpen(true);
              setQuery("");
            }
          }}
          onBlur={closePicker}
          onChange={(event) => {
            setQuery(event.target.value);
            setHighlightedChoiceId("");
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              if (!isOpen) setIsOpen(true);
              moveHighlight(event.key === "ArrowDown" ? 1 : -1);
            } else if (event.key === "Enter" && isOpen && highlightedChoice) {
              event.preventDefault();
              chooseService(highlightedChoice.id);
            } else if (event.key === "Escape" && isOpen) {
              event.preventDefault();
              closePicker();
              inputRef.current?.blur();
            }
          }}
          className="w-full rounded-none border border-[#b9a24c]/35 bg-[#171715] px-4 py-3 pr-10 text-[14px] font-normal text-[#f2eee4] outline-none transition placeholder:text-[14px] placeholder:text-[#77746b] focus:border-[#d0b442]"
        />
        <ChevronDown
          aria-hidden="true"
          size={15}
          className={`pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#d0b442] transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </div>
      {isOpen && (
        <div
          id={listId}
          role="listbox"
          aria-label={`Appointment service options ${index + 1}`}
          className="absolute left-0 right-0 top-full z-30 max-h-60 overflow-y-auto border border-[#b9a24c]/35 bg-[#171715] shadow-xl"
        >
          {choices.length ? choices.map((choice) => {
            const optionId = `${listId}-option-${choice.id || "general"}`;
            return (
              <button
                key={choice.id || "general"}
                id={optionId}
                type="button"
                role="option"
                aria-selected={choice.id === value}
                disabled={!choice.isAvailable}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => {
                  if (choice.isAvailable) setHighlightedChoiceId(choice.id);
                }}
                onClick={() => chooseService(choice.id)}
                className={`block w-full px-4 py-3 text-left text-[14px] font-normal ${
                  choice.id === highlightedChoice?.id ? "bg-white/10 text-[#d0b442]" : "text-[#f2eee4]"
                } disabled:cursor-not-allowed disabled:text-[#77746b]`}
              >
                <span>{choice.name}</span>
                {choice.category && (
                  <span className="ml-2 text-sm text-[#9b9686]">
                    {choice.category} · {choice.duration} min · ₱{choice.price.toLocaleString("en-PH")}
                    {!choice.isAvailable && " · Unavailable"}
                  </span>
                )}
              </button>
            );
          }) : (
            <p role="status" className="px-4 py-3 text-sm text-[#9b9686]">No matching services.</p>
          )}
        </div>
      )}
    </div>
  );
}

export default function BookingPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [availableTimes, setAvailableTimes] = useState<string[]>([]);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [guests, setGuests] = useState("1");
  const [serviceIds, setServiceIds] = useState([""]);
  const [tablePreference, setTablePreference] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [today, setToday] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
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
          serviceIds: serviceIds.filter(Boolean).map(Number),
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

  const fieldClass =
    "mt-2 w-full rounded-none border border-[#b9a24c]/35 bg-[#171715] px-4 py-3 text-sm font-normal text-[#f2eee4] outline-none transition placeholder:text-[#77746b] focus:border-[#d0b442]";
  const selectedServices = serviceIds.flatMap((id) => {
    const service = services.find((item) => item.id === Number(id));
    return service ? [service] : [];
  });
  const selectedServiceTotal = selectedServices.reduce((total, service) => total + service.price, 0);
  const availableServiceCount = services.filter((service) => service.isAvailable).length;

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
            <div className="sm:col-span-2">
              <label htmlFor="appointment-service-0" className="block text-[9px] font-semibold tracking-[0.14em] text-[#b9b4a5]">
                APPOINTMENT TYPE / SERVICE
              </label>
              <p id="service-search-hint" className="mt-1 text-[10px] text-[#9b9686]">
                Type in the dropdown to search. Unavailable services can&apos;t be booked.
              </p>
              <div className="mt-2 grid gap-3">
                {serviceIds.map((selectedServiceId, index) => (
                  <div key={index} className="flex items-start gap-2">
                    <AppointmentServicePicker
                      index={index}
                      value={selectedServiceId}
                      services={services}
                      selectedServiceIds={serviceIds}
                      onChange={(value) => {
                        setServiceIds((current) => current.map((id, itemIndex) => itemIndex === index ? value : id));
                      }}
                    />
                    {index > 0 && (
                      <button
                        type="button"
                        onClick={() => setServiceIds((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                        aria-label={`Remove service ${index + 1}`}
                        className="mt-2 inline-flex h-10 w-10 shrink-0 items-center justify-center border border-[#b9a24c]/35 text-[#c7c1af] hover:text-[#d0b442]"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
              {selectedServices.length > 0 && serviceIds.length < availableServiceCount && (
                <button
                  type="button"
                  onClick={() => setServiceIds((current) => [...current, ""])}
                  className="mt-3 inline-flex min-h-9 items-center gap-2 text-[9px] font-semibold tracking-[0.12em] text-[#d0b442] hover:text-[#eddb8a]"
                >
                  <Plus size={13} /> ADD ANOTHER SERVICE
                </button>
              )}
            </div>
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
              <div className="border-t border-[#b9a24c]/20 pt-4">
                <p className="mb-2 text-[9px] font-semibold tracking-[0.12em] text-[#d0b442]">SELECTED SERVICES</p>
                {selectedServices.length ? (
                  <ul className="space-y-2">
                    {selectedServices.map((service) => (
                      <li key={service.id} className="flex justify-between gap-3">
                        <span>{service.name}</span>
                        <span>₱{service.price.toLocaleString("en-PH")}</span>
                      </li>
                    ))}
                    <li className="flex justify-between gap-3 border-t border-[#b9a24c]/20 pt-2 font-semibold text-[#f2eee4]">
                      <span>ESTIMATED TOTAL</span>
                      <span>₱{selectedServiceTotal.toLocaleString("en-PH")}</span>
                    </li>
                  </ul>
                ) : (
                  <p>General appointment</p>
                )}
              </div>
            </div>
            {error && <p role="alert" className="mt-5 border border-red-400/30 bg-red-400/10 px-3 py-3 text-xs leading-5 text-red-200">{error}</p>}
            <button type="submit" disabled={submitting} className="mt-6 min-h-11 w-full bg-[#d0b442] px-5 text-[9px] font-bold tracking-[0.16em] text-[#171715] transition hover:bg-[#e1c85b] disabled:cursor-not-allowed disabled:opacity-60">
              {submitting ? "SUBMITTING..." : "SUBMIT RESERVATION"}
            </button>
          </aside>
        </form>

      </section>
    </main>
  );
}
