"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStudent } from "@/lib/auth-guards";
import { executeAdaptiveEvaluation, requestEvaluationRun } from "@/lib/adaptive/evaluation";

export async function requestAdaptiveEvaluation() {
  const student = await requireStudent();
  const run = await requestEvaluationRun(student.id, "MANUAL", `manual:${randomUUID()}`);
  if (!run) redirect("/competency?notice=evaluation-queue-failed");
  const result = await executeAdaptiveEvaluation(run.id);
  revalidatePath("/competency");
  revalidatePath("/gaps");
  revalidatePath("/roadmap");
  revalidatePath("/dashboard");
  redirect(result.status === "FAILED" ? "/competency?notice=evaluation-failed" : `/competency?notice=evaluation-${result.status.toLowerCase()}`);
}
