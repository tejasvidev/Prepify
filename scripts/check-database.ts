import "dotenv/config";
import { prisma } from "../src/lib/db/prisma";

async function checkDatabase() {
  try {
    const rows = await prisma.$queryRaw<
      Array<{ connected: number | bigint | string }>
    >`SELECT 1 AS connected`;

    if (String(rows[0]?.connected) !== "1") {
      throw new Error("MySQL returned an unexpected connectivity result.");
    }

    console.log("MySQL connection verified.");
  } catch {
    console.error(
      "MySQL connection failed. Check that the service is running and DATABASE_URL has valid credentials and database permissions.",
    );
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

await checkDatabase();
