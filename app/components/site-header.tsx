"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";

export default function SiteHeader({
  onVisibilityChange,
}: {
  onVisibilityChange: (visible: boolean) => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/session", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to verify your session.");
        const data = await response.json();
        const verifiedRole = data.user?.role === "admin" || data.user?.role === "customer"
          ? data.user.role
          : null;
        if (active) {
          setRole(verifiedRole);
          onVisibilityChange(Boolean(verifiedRole));
        }
      })
      .catch((error) => {
        console.error(error);
        if (active) {
          setRole(null);
          onVisibilityChange(false);
        }
      });
    return () => {
      active = false;
    };
  }, [onVisibilityChange, pathname]);

  const navItems = [
    { label: "HOME", href: "/", active: pathname === "/" },
    { label: "ABOUT", href: "/about", active: pathname === "/about" },
    { label: "SERVICES", href: "/services", active: pathname === "/services" },
    { label: "CONTACT", href: "/contact", active: pathname === "/contact" },
  ];

  async function logout() {
    const previousRole = role;
    setRole(null);
    onVisibilityChange(false);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Unable to log out. Please try again.");
      window.dispatchEvent(new Event("bini-auth-changed"));
      router.push("/");
      router.refresh();
    } catch (error) {
      setRole(previousRole);
      onVisibilityChange(Boolean(previousRole));
      throw error;
    }
  }

  function handleLogout() {
    void logout().catch((error) => window.alert(error.message));
  }

  if (!role) return null;

  return (
    <header className="site-header relative z-30 flex h-[82px] items-center justify-between border-b border-[#b9a24c]/50 bg-[#111110] px-6 md:px-10 lg:px-16">
      <Link href="/" scroll={false} aria-label="BINI Beauty Lounge home" className="transition-transform duration-300 hover:scale-105 active:scale-95">
        <Image
          src="/logo-transparent.png"
          alt="BINI'S Beauty Lounge logo"
          width={112}
          height={112}
          priority
          className="h-14 w-14 rounded-full border border-[#b9a24c]/70 object-cover"
        />
      </Link>

      <nav className="hidden items-center gap-7 text-[9px] font-medium tracking-[0.18em] text-[#8f8b80] lg:flex">
        {navItems.map((item) => (
          <Link
            key={item.label}
            aria-current={item.active ? "page" : undefined}
            className={`relative py-2 transition duration-300 hover:-translate-y-0.5 hover:text-[#d0b442] active:scale-95 after:absolute after:-bottom-1 after:left-0 after:h-px after:w-full after:origin-center after:scale-x-0 after:bg-[#d0b442] after:transition-transform after:duration-300 hover:after:scale-x-100 ${item.active ? "text-[#d0b442]" : ""}`}
            href={item.href}
            scroll={false}
          >
            {item.label}
            {item.active && (
              <motion.span
                aria-hidden="true"
                layoutId="site-nav-underline"
                transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }}
                className="absolute -bottom-[9px] left-0 h-px w-full bg-[#d0b442]"
              />
            )}
          </Link>
        ))}
      </nav>

      <div className="flex items-center gap-3">
        <div className="hidden items-center gap-3 sm:flex">
          {role === "admin" ? (
            <Link href="/admin/dashboard" scroll={false} className="text-[9px] font-semibold tracking-[0.14em] text-[#b9b4a5] transition duration-300 hover:-translate-y-0.5 hover:text-[#d0b442] active:scale-95">ADMIN DASHBOARD</Link>
          ) : null}
        </div>
        <details className="relative">
          <summary className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-full border border-[#b9a24c]/50 text-[#d0b442] transition duration-300 hover:border-[#d0b442] hover:bg-[#171715] active:scale-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d0b442]" aria-label="Open account menu">
            <UserRound size={18} />
          </summary>
          <nav className="absolute right-0 top-12 z-40 grid min-w-40 gap-4 border border-[#b9a24c]/40 bg-[#171715] p-5 text-[10px] tracking-[0.12em] text-[#c7c1af] shadow-xl">
            {role === "customer" ? (
              <Link href="/dashboard/settings" scroll={false} className="transition duration-300 hover:translate-x-1 hover:text-[#d0b442]">SETTINGS</Link>
            ) : (
              <Link href="/admin/dashboard" scroll={false} className="transition duration-300 hover:translate-x-1 hover:text-[#d0b442]">ADMIN DASHBOARD</Link>
            )}
            <button type="button" onClick={handleLogout} className="text-left transition duration-300 hover:translate-x-1 hover:text-[#d0b442]">LOG OUT</button>
          </nav>
        </details>
        <details className="relative lg:hidden">
          <summary className="flex h-10 w-10 cursor-pointer list-none items-center justify-center text-[#d0b442] transition active:scale-90" aria-label="Open menu">
            <Menu size={20} />
          </summary>
          <nav className="absolute right-0 top-12 z-40 grid min-w-44 gap-4 border border-[#b9a24c]/40 bg-[#171715] p-5 text-[10px] tracking-[0.16em] text-[#c7c1af] shadow-xl">
            {navItems.map((item) => (
              <Link
                key={item.label}
                aria-current={item.active ? "page" : undefined}
                className={`transition duration-300 hover:translate-x-1 hover:text-[#d0b442] ${item.active ? "font-semibold text-[#d0b442]" : ""}`}
                href={item.href}
                scroll={false}
              >
                {item.label}
              </Link>
            ))}
            {role === "admin" ? (
              <Link href="/admin/dashboard" scroll={false} className="text-[#d0b442] transition duration-300 hover:translate-x-1">ADMIN DASHBOARD</Link>
            ) : null}
          </nav>
        </details>
      </div>
    </header>
  );
}