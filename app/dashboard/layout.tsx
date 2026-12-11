import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { getCustomerSession } from "@/lib/auth";

export const instant = false;

async function CustomerGuard({ children }: { children: React.ReactNode }) {
  await connection();
  const customer = await getCustomerSession();
  if (!customer) redirect("/login");
  return children;
}

export default function CustomerDashboardLayout({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<main className="min-h-screen bg-[#111110]" />}><CustomerGuard>{children}</CustomerGuard></Suspense>;
}
