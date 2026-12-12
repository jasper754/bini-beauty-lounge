import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const services = await prisma.service.findMany({
    where: { archivedAt: null },
    select: { id: true, name: true, category: true, description: true, price: true, duration: true, isAvailable: true },
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });

  return NextResponse.json(
    { services },
    { headers: { "Cache-Control": "no-store" } },
  );
}
