"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth-guards";
import { prisma } from "@/lib/db/prisma";
import { benchmarkInputSchema } from "@/lib/benchmark-schema";
import { dimensions } from "@/lib/competency/schema";

function readInput(formData: FormData) {
  const targets = Object.fromEntries(dimensions.map((dimension) => {
    const rawValue = formData.get(`target.${dimension}`);
    return [dimension, typeof rawValue === "string" && rawValue.trim() ? Number(rawValue) : undefined];
  }));
  return benchmarkInputSchema.safeParse({
    placementGoal: formData.get("placementGoal"),
    label: formData.get("label"),
    rationale: formData.get("rationale"),
    targets,
  });
}

export async function createBenchmarkVersion(formData: FormData) {
  const admin = await requireAdmin();
  const parsed = readInput(formData);
  if (!parsed.success) redirect("/admin/benchmarks?notice=invalid-input");
  const input = parsed.data;

  try {
    await prisma.$transaction(async (tx) => {
      const previous = await tx.benchmarkVersion.findFirst({
        where: { placementGoal: input.placementGoal },
        orderBy: { version: "desc" },
        select: { version: true },
      });
      const version = (previous?.version ?? 0) + 1;
      await tx.benchmarkVersion.updateMany({ where: { placementGoal: input.placementGoal, isActive: true }, data: { isActive: false } });
      const created = await tx.benchmarkVersion.create({
        data: {
          placementGoal: input.placementGoal,
          version,
          label: input.label,
          rationale: input.rationale,
          isActive: true,
          createdByUserId: admin.id,
          targets: { create: dimensions.map((dimension) => ({ dimension, targetValue: input.targets[dimension] })) },
        },
      });
      await tx.auditLog.create({ data: {
        actorUserId: admin.id,
        actorSource: "admin-ui",
        action: "benchmark.version.created",
        targetType: "benchmark-version",
        targetId: created.id,
        details: { placementGoal: input.placementGoal, version, targets: input.targets, rationale: input.rationale },
      } });
    });
  } catch {
    redirect("/admin/benchmarks?notice=save-failed");
  }
  revalidatePath("/admin/benchmarks");
  revalidatePath("/gaps");
  redirect("/admin/benchmarks?notice=saved");
}

export async function deactivateBenchmarkVersion(formData: FormData) {
  const admin = await requireAdmin();
  const id = formData.get("benchmarkVersionId");
  if (typeof id !== "string" || id.length < 1 || id.length > 191) redirect("/admin/benchmarks?notice=invalid-input");
  const version = await prisma.benchmarkVersion.findUnique({ where: { id }, select: { id: true, placementGoal: true, version: true, isActive: true } });
  if (!version) redirect("/admin/benchmarks?notice=not-found");
  if (!version.isActive) redirect("/admin/benchmarks?notice=already-inactive");
  try {
    await prisma.$transaction([
      prisma.benchmarkVersion.update({ where: { id }, data: { isActive: false } }),
      prisma.auditLog.create({ data: {
        actorUserId: admin.id,
        actorSource: "admin-ui",
        action: "benchmark.version.deactivated",
        targetType: "benchmark-version",
        targetId: id,
        details: { placementGoal: version.placementGoal, version: version.version },
      } }),
    ]);
  } catch {
    redirect("/admin/benchmarks?notice=save-failed");
  }
  revalidatePath("/admin/benchmarks");
  revalidatePath("/gaps");
  redirect("/admin/benchmarks?notice=deactivated");
}
