import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { getCustomerSession } from "@/lib/auth";

export const instant = false;

async function BookingGuard({ children }: { children: React.ReactNode }) {
  await connection();
  const customer = await getCustomerSession();
  if (!customer) redirect("/login?next=/book");
  return children;
}

export default function BookingLayout({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<main className="min-h-screen bg-[#111110]" />}><BookingGuard>{children}</BookingGuard></Suspense>;
}
