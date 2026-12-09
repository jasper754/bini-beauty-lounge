import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getAdminSession } from "@/lib/auth";

async function AdminGuard({ children }: { children: React.ReactNode }) {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");
  return children;
}

export default function AdminDashboardLayout({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<main className="min-h-screen bg-[#0d1520]" />}>{<AdminGuard>{children}</AdminGuard>}</Suspense>;
}
