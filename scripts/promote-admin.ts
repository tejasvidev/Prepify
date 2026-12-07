import "dotenv/config";
import { prisma } from "../src/lib/db/prisma";

const emailArgumentIndex = process.argv.indexOf("--email");
const emailArgument = process.argv[emailArgumentIndex + 1];
const email = emailArgument?.trim().toLowerCase();

if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error("Usage: npm run auth:promote-admin -- --email user@example.com");
  process.exitCode = 1;
} else {
  try {
    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true, role: true },
    });

    if (!existingUser) {
      console.error("No account was found for that email address.");
      process.exitCode = 1;
    } else if (existingUser.role === "admin") {
      console.log("That account already has administrator access.");
    } else if (existingUser.role !== "student") {
      console.error("That account has an unsupported role and was not changed.");
      process.exitCode = 1;
    } else {
      await prisma.$transaction([
        prisma.user.update({
          where: { id: existingUser.id },
          data: { role: "admin" },
        }),
        prisma.auditLog.create({
          data: {
            actorSource: "local-cli",
            action: "role.promoted",
            targetUserId: existingUser.id,
            targetType: "user",
            targetId: existingUser.id,
            details: { previousRole: "student", newRole: "admin" },
          },
        }),
      ]);
      console.log("Administrator role assigned and recorded.");
    }
  } catch {
    console.error("Could not update the account. Check the email and database access.");
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}
