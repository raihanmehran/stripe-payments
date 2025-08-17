import { prisma } from "../src/lib/prisma";

async function main() {
  // No-op; Prisma schema has no static seed
  console.log("DB seed OK");
}

main().catch(e => { console.error(e); process.exit(1); }).finally(async () => prisma.$disconnect());
