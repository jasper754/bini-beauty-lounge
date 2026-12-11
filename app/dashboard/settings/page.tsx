import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, KeyRound, UserRound } from "lucide-react";
import { connection } from "next/server";
import { getCustomerSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const instant = false;

export default async function CustomerSettingsPage() {
  await connection();
  const account = await getCustomerSession();
  if (!account) redirect("/login");

  const customer = await prisma.customer.findUnique({
    where: { accountId: account.id },
    select: { name: true, phone: true },
  });
  if (!customer) redirect("/login");

  return (
    <main className="min-h-full bg-[#111110] px-6 py-10 text-[#f2eee4] md:px-10 md:py-14 lg:px-16">
      <section className="mx-auto max-w-[900px]">
        <Link href="/dashboard" scroll={false} className="inline-flex items-center gap-2 text-[9px] font-semibold tracking-[0.16em] text-[#b9b4a5] transition hover:text-[#d0b442]">
          <ArrowLeft size={14} /> BACK TO MY APPOINTMENTS
        </Link>
        <p className="mt-8 text-[9px] font-semibold tracking-[0.28em] text-[#d0b442]">— ACCOUNT PREFERENCES</p>
        <h1 className="mt-3 font-serif text-4xl">Settings</h1>
        <p className="mt-2 text-sm text-[#9b9686]">Review your account details and get help with account access.</p>

        <div className="mt-8 grid gap-5 md:grid-cols-2">
          <section className="border border-[#b9a24c]/25 bg-[#171715] p-6">
            <div className="flex items-center gap-3">
              <UserRound size={18} className="text-[#d0b442]" />
              <h2 className="font-serif text-xl">Account details</h2>
            </div>
            <dl className="mt-6 space-y-5 text-sm">
              <div>
                <dt className="text-[9px] font-semibold tracking-[0.14em] text-[#9b9686]">FULL NAME</dt>
                <dd className="mt-1 text-[#f2eee4]">{customer.name}</dd>
              </div>
              <div>
                <dt className="text-[9px] font-semibold tracking-[0.14em] text-[#9b9686]">EMAIL ADDRESS</dt>
                <dd className="mt-1 break-all text-[#f2eee4]">{account.email}</dd>
              </div>
              <div>
                <dt className="text-[9px] font-semibold tracking-[0.14em] text-[#9b9686]">PHONE NUMBER</dt>
                <dd className="mt-1 text-[#f2eee4]">{customer.phone || "Not provided"}</dd>
              </div>
            </dl>
          </section>

          <section className="border border-[#b9a24c]/25 bg-[#171715] p-6">
            <div className="flex items-center gap-3">
              <KeyRound size={18} className="text-[#d0b442]" />
              <h2 className="font-serif text-xl">Password &amp; security</h2>
            </div>
            <p className="mt-4 text-sm leading-6 text-[#9b9686]">
              Forgot your password? Automated password reset is not available yet. Contact the lounge for help accessing your account.
            </p>
            <Link href="/contact" scroll={false} className="mt-5 inline-flex min-h-10 items-center text-[9px] font-semibold tracking-[0.14em] text-[#d0b442] transition hover:text-[#eddb8a]">
              GET ACCOUNT HELP
            </Link>
          </section>
        </div>
      </section>
    </main>
  );
}
