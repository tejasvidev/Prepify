import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { executeAdaptiveEvaluation } from "@/lib/adaptive/evaluation";
import { prisma } from "@/lib/db/prisma";
import { syncPlatform } from "@/lib/platforms/adapters";

function authorized(request: Request) {
  const secret = process.env.SCHEDULER_SECRET;
  const header = request.headers.get("authorization") ?? "";
  if (!/^Bearer\s+/i.test(header)) return false;
  const supplied = header.replace(/^Bearer\s+/i, "");
  if (!secret || !supplied) return false;
  const expectedBytes = Buffer.from(secret);
  const suppliedBytes = Buffer.from(supplied);
  return expectedBytes.length === suppliedBytes.length && timingSafeEqual(expectedBytes, suppliedBytes);
}

function weeklyKey(date: Date) {
  const monday = new Date(date);
  monday.setUTCHours(0, 0, 0, 0);
  const weekday = monday.getUTCDay();
  monday.setUTCDate(monday.getUTCDate() - ((weekday + 6) % 7));
  return `weekly:${monday.toISOString().slice(0, 10)}`;
}

async function synchronizeAvailableSources(userId: string) {
  const connections = await prisma.connectedPlatform.findMany({ where: { userId, disconnectedAt: null }, select: { id: true, platform: true } });
  let unavailableCount = 0;
  for (const connection of connections) {
    const startedAt = new Date();
    try {
      const outcome = await syncPlatform(connection.platform);
      await prisma.platformSync.create({ data: {
        connectionId: connection.id,
        status: outcome.available ? "SUCCEEDED" : "UNAVAILABLE",
        startedAt,
        finishedAt: new Date(),
        activityCount: 0,
        availableFields: outcome.availableFields,
        errorCode: outcome.available ? null : outcome.errorCode,
        safeMessage: outcome.message,
      } });
      if (!outcome.available) unavailableCount += 1;
    } catch {
      unavailableCount += 1;
      await prisma.platformSync.create({ data: {
        connectionId: connection.id, status: "FAILED", startedAt, finishedAt: new Date(), activityCount: 0,
        availableFields: [], errorCode: "SYNC_FAILED", safeMessage: "The source could not be checked during this evaluation.",
      } }).catch(() => undefined);
    }
  }
  return unavailableCount ? `${unavailableCount} platform source(s) have no configured authorized data access; saved activity was still evaluated.` : null;
}

export async function POST(request: Request) {
  if (!authorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const key = weeklyKey(new Date());
  const learners = await prisma.user.findMany({ where: { role: "student" }, select: { id: true } });
  await prisma.adaptiveEvaluationRun.createMany({
    data: learners.map(({ id }) => ({ userId: id, trigger: "WEEKLY" as const, idempotencyKey: key, status: "QUEUED" as const })),
    skipDuplicates: true,
  });
  const staleBefore = new Date(Date.now() - 30 * 60 * 1000);
  await prisma.adaptiveEvaluationRun.updateMany({
    where: { trigger: "WEEKLY", idempotencyKey: key, status: "RUNNING", startedAt: { lt: staleBefore } },
    data: { status: "QUEUED", startedAt: null, errorCode: "STALE_RUN_REQUEUED", summary: "A stale weekly run was safely queued for retry." },
  });
  const pending = await prisma.adaptiveEvaluationRun.findMany({
    where: { trigger: "WEEKLY", idempotencyKey: key, status: { in: ["QUEUED", "FAILED"] }, attempt: { lt: 3 } },
    orderBy: { createdAt: "asc" }, take: 25, select: { id: true },
  });
  let succeeded = 0;
  let partial = 0;
  let failed = 0;
  let skipped = 0;
  for (const run of pending) {
    const result = await executeAdaptiveEvaluation(run.id, synchronizeAvailableSources);
    if (result.status === "SUCCEEDED") succeeded += 1;
    else if (result.status === "PARTIAL") partial += 1;
    else if (result.status === "FAILED") failed += 1;
    else skipped += 1;
  }
  const queuedRemaining = await prisma.adaptiveEvaluationRun.count({ where: { trigger: "WEEKLY", idempotencyKey: key, status: { in: ["QUEUED", "FAILED"] }, attempt: { lt: 3 } } });
  return NextResponse.json({ processed: pending.length, succeeded, partial, failed, skipped, queuedRemaining });
}
