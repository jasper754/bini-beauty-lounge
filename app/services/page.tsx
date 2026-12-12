"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, Clock3, Pencil, Plus, X } from "lucide-react";

type Service = {
  id: number;
  name: string;
  category: string;
  description: string;
  duration: number;
  price: number;
  isAvailable: boolean;
};

type ServiceDraft = {
  id: number | null;
  name: string;
  category: string;
  description: string;
  duration: string;
  price: string;
  isAvailable: boolean;
};

async function fetchServices(signal?: AbortSignal): Promise<Service[]> {
  const response = await fetch("/api/services", { cache: "no-store", signal });
  if (!response.ok) throw new Error("Unable to load services right now.");
  const data = (await response.json()) as { services: Service[] };
  return data.services;
}

export default function ServicesPage() {
  const [activeCategory, setActiveCategory] = useState("ALL");
  const [services, setServices] = useState<Service[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [editor, setEditor] = useState<ServiceDraft | null>(null);
  const [editorError, setEditorError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    fetch("/api/services", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to load services right now.");
        const data = (await response.json()) as { services: Service[] };
        setServices(data.services);
      })
      .catch((fetchError: unknown) => {
        if (fetchError instanceof Error && fetchError.name === "AbortError") return;
        setError("Unable to load services right now. Please try again later.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    fetch("/api/auth/session", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to verify your session.");
        const data = await response.json();
        if (!controller.signal.aborted) setIsAdmin(data.user?.role === "admin");
      })
      .catch((sessionError: unknown) => {
        if (sessionError instanceof Error && sessionError.name === "AbortError") return;
        console.error(sessionError);
        if (!controller.signal.aborted) setIsAdmin(false);
      });

    return () => controller.abort();
  }, []);

  function openNewService() {
    setEditorError("");
    setEditor({
      id: null,
      name: "",
      category: "Other",
      description: "",
      duration: "",
      price: "",
      isAvailable: true,
    });
  }

  function openEditService(service: Service) {
    setEditorError("");
    setEditor({
      id: service.id,
      name: service.name,
      category: service.category,
      description: service.description,
      duration: String(service.duration),
      price: String(service.price),
      isAvailable: service.isAvailable,
    });
  }

  async function saveService(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor || isSaving) return;
    setIsSaving(true);
    setEditorError("");

    try {
      const response = await fetch("/api/dashboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: editor.id === null ? "addService" : "updateService",
          payload: {
            ...(editor.id === null ? {} : { id: editor.id }),
            name: editor.name,
            category: editor.category,
            description: editor.description,
            price: Number(editor.price),
            duration: Number(editor.duration),
            isAvailable: editor.isAvailable,
          },
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save this service.");
      setServices(await fetchServices());
      setEditor(null);
    } catch (saveError: unknown) {
      setEditorError(saveError instanceof Error ? saveError.message : "Could not save this service.");
    } finally {
      setIsSaving(false);
    }
  }

  const categories = ["ALL", ...new Set(services.map((service) => service.category.toUpperCase()))];
  const visibleServices = services.filter(
    (service) => activeCategory === "ALL" || service.category.toUpperCase() === activeCategory,
  );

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
          <div className="flex flex-col gap-4 md:items-end">
            <p className="max-w-[270px] text-[11px] leading-5 text-[#77746b] md:text-right">
              Every treatment is a ritual. We use only premium products and techniques to deliver results that speak for themselves.
            </p>
            {isAdmin && (
              <button
                type="button"
                onClick={openNewService}
                className="inline-flex min-h-10 items-center gap-2 border border-[#b9a24c]/50 px-4 text-[9px] font-semibold tracking-[0.14em] text-[#6d5b22] transition hover:bg-[#e9e3ce]"
              >
                <Plus size={14} /> ADD SERVICE
              </button>
            )}
          </div>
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
          {isLoading ? (
            <p className="col-span-full py-12 text-center text-sm text-[#77746b]">Loading services...</p>
          ) : error ? (
            <p role="alert" className="col-span-full py-12 text-center text-sm text-red-700">{error}</p>
          ) : visibleServices.length ? visibleServices.map((service) => (
            <article key={service.id} className="flex min-h-[175px] flex-col border-b border-r border-[#dedbd2] px-5 py-6 first:border-l-0 lg:px-6">
              <div className="mb-3 flex items-center justify-between gap-3">
                <p className="text-[8px] font-semibold tracking-[0.2em] text-[#b39a3c]">{service.category}</p>
                <div className="flex items-center gap-2">
                  <p className={`text-[8px] font-semibold tracking-[0.12em] ${service.isAvailable ? "text-emerald-700" : "text-[#8f4b43]"}`}>
                    {service.isAvailable ? "Available" : "Unavailable"}
                  </p>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => openEditService(service)}
                      aria-label={`Edit ${service.name}`}
                      title={`Edit ${service.name}`}
                      className="inline-flex h-7 w-7 items-center justify-center border border-[#b9a24c]/40 text-[#8c742e] transition hover:bg-[#e9e3ce]"
                    >
                      <Pencil size={13} />
                    </button>
                  )}
                </div>
              </div>
              <h2 className="font-serif text-[17px] leading-tight">{service.name}</h2>
              <p className="mt-2 flex-1 text-[10px] leading-[1.65] text-[#77746b]">{service.description}</p>
              <div className="mt-4 flex items-center gap-4 text-[9px] text-[#77746b]">
                <span className="inline-flex items-center gap-1.5"><Clock3 size={11} /> {service.duration} min</span>
                <span className="font-semibold text-[#28261f]">₱{service.price.toLocaleString("en-PH")}</span>
              </div>
            </article>
          )) : (
            <p className="col-span-full py-12 text-center text-sm text-[#77746b]">
              {services.length ? "No services in this category yet." : "No services are currently available."}
            </p>
          )}
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-5 border-t border-[#dedbd2] pt-7 sm:flex-row sm:items-center">
          <p className="text-xs text-[#77746b]">Ready for a little time to yourself?</p>
          <Link href="/book" scroll={false} className="inline-flex min-h-10 items-center gap-3 bg-[#d0b442] px-5 text-[9px] font-bold tracking-[0.16em] text-[#171715] transition hover:bg-[#e1c85b]">
            BOOK AN APPOINTMENT <ArrowRight size={14} />
          </Link>
        </div>
      </section>
      {editor && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#171715]/65 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isSaving) setEditor(null);
          }}
        >
          <form
            onSubmit={saveService}
            role="dialog"
            aria-modal="true"
            aria-labelledby="service-editor-title"
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto border border-[#c9a227]/45 bg-[#f7f6f3] p-6 text-[#28261f] shadow-2xl sm:p-8"
          >
            <div className="mb-6 flex items-center justify-between gap-4 border-b border-[#dedbd2] pb-4">
              <div>
                <p className="mb-1 text-[9px] font-semibold tracking-[0.2em] text-[#97803a]">ADMIN SERVICE DETAILS</p>
                <h2 id="service-editor-title" className="font-serif text-2xl">
                  {editor.id === null ? "Add service" : "Edit service"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditor(null)}
                disabled={isSaving}
                aria-label="Close service editor"
                className="inline-flex h-9 w-9 items-center justify-center text-[#77746b] hover:bg-[#e9e3ce] disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1.5 text-xs font-medium">
                Service name
                <input
                  required
                  maxLength={120}
                  value={editor.name}
                  onChange={(event) => setEditor({ ...editor, name: event.target.value })}
                  className="min-h-10 border border-[#dedbd2] bg-white px-3 outline-none focus:border-[#b39a3c]"
                />
              </label>
              <label className="grid gap-1.5 text-xs font-medium">
                Category
                <input
                  required
                  maxLength={50}
                  value={editor.category}
                  onChange={(event) => setEditor({ ...editor, category: event.target.value })}
                  className="min-h-10 border border-[#dedbd2] bg-white px-3 outline-none focus:border-[#b39a3c]"
                />
              </label>
              <label className="grid gap-1.5 text-xs font-medium">
                Price (₱)
                <input
                  required
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={editor.price}
                  onChange={(event) => setEditor({ ...editor, price: event.target.value })}
                  className="min-h-10 border border-[#dedbd2] bg-white px-3 outline-none focus:border-[#b39a3c]"
                />
              </label>
              <label className="grid gap-1.5 text-xs font-medium">
                Duration (minutes)
                <input
                  required
                  type="number"
                  min="1"
                  step="1"
                  value={editor.duration}
                  onChange={(event) => setEditor({ ...editor, duration: event.target.value })}
                  className="min-h-10 border border-[#dedbd2] bg-white px-3 outline-none focus:border-[#b39a3c]"
                />
              </label>
              <label className="grid gap-1.5 text-xs font-medium sm:col-span-2">
                Description
                <textarea
                  maxLength={500}
                  rows={3}
                  value={editor.description}
                  onChange={(event) => setEditor({ ...editor, description: event.target.value })}
                  className="border border-[#dedbd2] bg-white px-3 py-2 outline-none focus:border-[#b39a3c]"
                />
              </label>
              <label className="grid gap-1.5 text-xs font-medium sm:col-span-2">
                Availability
                <select
                  value={editor.isAvailable ? "available" : "unavailable"}
                  onChange={(event) => setEditor({ ...editor, isAvailable: event.target.value === "available" })}
                  className="min-h-10 border border-[#dedbd2] bg-white px-3 outline-none focus:border-[#b39a3c]"
                >
                  <option value="available">Available</option>
                  <option value="unavailable">Unavailable</option>
                </select>
              </label>
            </div>

            {editorError && <p role="alert" className="mt-4 text-sm text-red-700">{editorError}</p>}

            <div className="mt-6 flex justify-end gap-3 border-t border-[#dedbd2] pt-4">
              <button
                type="button"
                onClick={() => setEditor(null)}
                disabled={isSaving}
                className="min-h-10 border border-[#dedbd2] px-4 text-xs text-[#77746b] hover:bg-[#eeeae0] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="min-h-10 bg-[#d0b442] px-5 text-xs font-semibold text-[#171715] hover:bg-[#e1c85b] disabled:opacity-50"
              >
                {isSaving ? "Saving..." : "Save service"}
              </button>
            </div>
          </form>
        </div>
      )}
      <footer className="border-t border-[#b9a24c]/30 bg-[#111110] px-6 py-7 text-[9px] tracking-[0.16em] text-[#9b9686] md:px-10 lg:px-16">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <span>BINI&apos;S BEAUTY LOUNGE</span>
          <Link href="/contact" scroll={false} className="transition hover:text-[#d0b442]">CONTACT THE LOUNGE</Link>
        </div>
      </footer>
    </main>
  );
}