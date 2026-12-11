import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { getAdminSession } from "@/lib/auth";

export const instant = false;

async function AdminGuard({ children }: { children: React.ReactNode }) {
  await connection();
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");
  return children;
}

export default function AdminDashboardLayout({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<main className="min-h-screen bg-[#0d1520]" />}>{<AdminGuard>{children}</AdminGuard>}</Suspense>;
}
