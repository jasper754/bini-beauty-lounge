import { NextResponse } from "next/server";
import { getAdminSession, getCustomerSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const admin = await getAdminSession();
  if (admin) return NextResponse.json({ user: { role: "admin", name: admin.email, imageUrl: admin.profileImageUrl } });
  const account = await getCustomerSession();
  if (!account) return NextResponse.json({ user: null });
  const customer = await prisma.customer.findUnique({
    where: { accountId: account.id },
    select: { name: true },
  });
  return NextResponse.json({
    user: { role: "customer", name: customer?.name ?? account.email, imageUrl: account.profileImageUrl },
  });
}
