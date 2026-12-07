"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth-guards";
import { prisma } from "@/lib/db/prisma";
import { provisionalConfiguration, scoringConfigurationSchema, weightsSchema } from "@/lib/competency/schema";

export async function createWeightVersion(form: FormData) {
  const admin = await requireAdmin();
  const dimensions = ["DSA", "CONSISTENCY", "PRACTICE_DEPTH", "TOPIC_BREADTH"] as const;
  const features = ["solved", "difficulty", "recency", "coverage"] as const;
  const candidate = Object.fromEntries(dimensions.map((dimension) => [dimension, Object.fromEntries(features.map((feature) => {
    const value = form.get(`${dimension}.${feature}`);
    return [feature, typeof value === "string" && value.trim() !== "" ? Number(value) : Number.NaN];
  }))]));
  const weights = weightsSchema.safeParse(candidate);
  if (!weights.success) redirect("/admin/competency?notice=invalid-weights");
  const activeVersion = await prisma.competencyWeightVersion.findFirst({ where: { isActive: true }, orderBy: { version: "desc" } });
  const currentConfiguration = activeVersion ? scoringConfigurationSchema.safeParse(activeVersion.configuration) : null;
  const configuration = {
    ...(currentConfiguration?.success ? currentConfiguration.data : provisionalConfiguration),
    weights: weights.data,
  };
  const maximum = await prisma.competencyWeightVersion.aggregate({ _max: { version: true } });
  const nextVersion = (maximum._max.version ?? 0) + 1;
  try {
    await prisma.$transaction(async (tx) => {
      await tx.competencyWeightVersion.updateMany({ where: { isActive: true }, data: { isActive: false } });
      const version = await tx.competencyWeightVersion.create({ data: {
        version: nextVersion,
        label: `Admin configured v${nextVersion}`,
        rulesetVersion: "rule-v1",
        configuration,
        isActive: true,
        createdByUserId: admin.id,
      } });
      await tx.auditLog.create({ data: { actorUserId: admin.id, actorSource: "admin-ui", action: "competency.weights.versioned", targetType: "competency-weight-version", targetId: version.id, details: { version: nextVersion, weights: weights.data } } });
    });
  } catch { redirect("/admin/competency?notice=save-failed"); }
  revalidatePath("/admin/competency");
  revalidatePath("/competency");
  redirect("/admin/competency?notice=weights-saved");
}
