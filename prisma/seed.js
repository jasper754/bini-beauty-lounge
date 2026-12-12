const { PrismaClient } = require("@prisma/client");
const crypto = require("node:crypto");
require("@next/env").loadEnvConfig(process.cwd());

const prisma = new PrismaClient();
const curatedServices = [
  { category: "HAIR", name: "Signature Cut & Style", description: "Precision cut tailored to your face shape with luxury blow-dry finish.", duration: 75, price: 650 },
  { category: "HAIR", name: "Color & Highlights", description: "Full color or dimensional highlights with toning and conditioning treatment.", duration: 150, price: 1800 },
  { category: "HAIR", name: "Keratin Treatment", description: "Smoothing treatment that eliminates frizz and adds brilliant shine for weeks.", duration: 180, price: 2500 },
  { category: "HAIR", name: "Blowout & Styling", description: "Voluminous blowout with heat-tool styling for any occasion.", duration: 60, price: 550 },
  { category: "NAILS", name: "Luxury Manicure", description: "Hand soak, cuticle care, shaping, massage and premium polish application.", duration: 45, price: 350 },
  { category: "NAILS", name: "Gel Manicure", description: "Long-lasting gel polish with LED cure for chip-free color up to 3 weeks.", duration: 60, price: 550 },
  { category: "NAILS", name: "Signature Pedicure", description: "Foot soak, callus treatment, massage and polished perfection.", duration: 75, price: 500 },
  { category: "NAILS", name: "Nail Art Design", description: "Custom nail art from minimal details to elaborate designs, one set at a time.", duration: 90, price: 800 },
  { category: "FACIAL", name: "Glow Facial", description: "A gentle cleanse, exfoliation and hydration ritual for a fresh, radiant finish.", duration: 60, price: 900 },
  { category: "LASHES & BROWS", name: "Brow Shape & Tint", description: "A considered brow shape with a soft tint to define your natural features.", duration: 40, price: 450 },
  { category: "LASHES & BROWS", name: "Lash Lift", description: "A low-maintenance lift that gives natural lashes a lasting curl and definition.", duration: 60, price: 850 },
  { category: "MAKEUP", name: "Event Makeup", description: "Personalized makeup for celebrations, evenings and special occasions.", duration: 75, price: 1500 },
];

async function main() {
  if (!process.argv.includes("--services-only")) {
    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;
    if (!adminEmail || !adminPassword) {
      throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD before creating the administrator account.");
    }
    const salt = crypto.randomBytes(16).toString("hex");
    const passwordHash = `scrypt$${salt}$${crypto.scryptSync(adminPassword, salt, 64).toString("hex")}`;
    await prisma.account.upsert({
      where: { email: adminEmail },
      update: { passwordHash, role: "admin" },
      create: { email: adminEmail, passwordHash, role: "admin" },
    });
  }

  for (const service of curatedServices) {
    const existing = await prisma.service.findFirst({
      where: { name: service.name },
      select: { id: true },
    });
    if (!existing) await prisma.service.create({ data: service });
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
