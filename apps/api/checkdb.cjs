const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
(async () => {
  const t = Date.now();
  await prisma.$queryRaw`SELECT 1`;
  console.log("SELECT 1 ok in", Date.now()-t, "ms");
  await prisma.$disconnect();
})().catch(e => { console.log("ERR", e.message); process.exit(0); });
