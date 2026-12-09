"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";

export default function SiteHeader() {
  const pathname = usePathname();
  const navItems = [
    { label: "HOME", href: "/", active: pathname === "/" },
    { label: "ABOUT", href: "/about", active: pathname === "/about" },
    { label: "SERVICES", href: "/services", active: pathname === "/services" },
    { label: "CONTACT", href: "/contact", active: pathname === "/contact" },
  ];

  return (
    <header className="relative z-30 flex h-[82px] items-center justify-between border-b border-[#b9a24c]/50 bg-[#111110] px-6 md:px-10 lg:px-16">
      <Link href="/" scroll={false} aria-label="BINI Beauty Lounge home">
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
            className={`relative py-2 transition hover:text-[#d0b442] ${item.active ? "text-[#d0b442]" : ""}`}
            href={item.href}
            scroll={false}
          >
            {item.label}
            {item.active && <span aria-hidden="true" className="absolute -bottom-[9px] left-0 h-px w-full bg-[#d0b442]" />}
          </Link>
        ))}
      </nav>

      <div className="hidden items-center gap-3 sm:flex">
        <Link href="/" scroll={false} className="text-[9px] font-semibold tracking-[0.14em] text-[#b9b4a5] hover:text-[#d0b442]">USER</Link>
        <Link href="/admin/login" scroll={false} className="text-[9px] font-semibold tracking-[0.14em] text-[#b9b4a5] hover:text-[#d0b442]">ADMIN</Link>
        <Link href="/book" scroll={false} className="border border-[#b9a24c] px-5 py-2.5 text-[9px] font-semibold tracking-[0.18em] text-[#d0b442] transition hover:bg-[#d0b442] hover:text-[#111110]">
          BOOK NOW
        </Link>
      </div>
      <details className="relative lg:hidden">
        <summary className="flex h-10 w-10 cursor-pointer list-none items-center justify-center text-[#d0b442]" aria-label="Open menu">
          <Menu size={20} />
        </summary>
        <nav className="absolute right-0 top-12 z-40 grid min-w-44 gap-4 border border-[#b9a24c]/40 bg-[#171715] p-5 text-[10px] tracking-[0.16em] text-[#c7c1af] shadow-xl">
          {navItems.map((item) => (
            <Link
              key={item.label}
              aria-current={item.active ? "page" : undefined}
              className={item.active ? "font-semibold text-[#d0b442]" : "transition hover:text-[#d0b442]"}
              href={item.href}
              scroll={false}
            >
              {item.label}
            </Link>
          ))}
          <Link href="/" scroll={false} className="text-[#b9b4a5]">USER</Link>
          <Link href="/admin/login" scroll={false} className="text-[#b9b4a5]">ADMIN</Link>
          <Link href="/book" scroll={false} className="text-[#d0b442]">BOOK NOW</Link>
        </nav>
      </details>
    </header>
  );
}