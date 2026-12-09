import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getAdminSession } from "@/lib/auth";

async function LegacyGuard({ children }: { children: React.ReactNode }) {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");
  return children;
}

export default function LegacyDashboardLayout({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<main className="min-h-screen bg-[#0d1520]" />}><LegacyGuard>{children}</LegacyGuard></Suspense>;
}
