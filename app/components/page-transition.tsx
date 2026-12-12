"use client";

import type { ReactNode } from "react";
import { useEffect, useState, type MouseEvent } from "react";
import { usePathname, useRouter } from "next/navigation";
import SiteHeader from "@/app/components/site-header";

export default function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isDashboard = pathname === "/dashboard" || pathname.startsWith("/admin");
  const [authenticatedHeaderVisible, setAuthenticatedHeaderVisible] = useState(false);

  useEffect(() => {
    const logo = new Image();
    logo.src = "/logo-transparent.png";
    void logo.decode?.().catch(() => undefined);

    const salon = new Image();
    salon.src = "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=1400&q=85";
    void salon.decode?.().catch(() => undefined);
  }, []);

  function handleClickCapture(event: MouseEvent<HTMLDivElement>) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) return;

    const target = event.target;
    if (!(target instanceof Element)) return;

    const anchor = target.closest<HTMLAnchorElement>("a[href]");
    if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;

    const destination = new URL(anchor.href);
    if (destination.origin !== window.location.origin || destination.pathname === pathname) return;

    const protectedRoute = destination.pathname === "/book"
      || destination.pathname === "/dashboard"
      || destination.pathname.startsWith("/admin")
      || destination.pathname === "/login";
    if (protectedRoute) return;

    event.preventDefault();
    event.stopPropagation();
    router.push(destination.pathname, { scroll: false });
  }

  return (
    <div className="fixed inset-0 isolate overflow-hidden bg-[#111110]" onClickCapture={handleClickCapture}>
      <SiteHeader onVisibilityChange={setAuthenticatedHeaderVisible} />
      <div className={`absolute inset-x-0 bottom-0 overflow-hidden bg-[#111110] ${authenticatedHeaderVisible ? "top-[82px]" : "top-0"}`}>
        <div
          key={pathname}
          className="absolute inset-0 isolate overflow-hidden bg-[#111110]"
          style={{ contain: "layout paint", clipPath: "inset(0)" }}
        >
          <div className={`absolute inset-0 overflow-x-hidden overflow-y-auto overscroll-y-contain ${isDashboard ? "bg-[#111110]" : pathname === "/services" ? "bg-[#f7f6f3]" : "bg-[#111110]"}`}>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
