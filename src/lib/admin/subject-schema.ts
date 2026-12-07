import { z } from "zod";

function toSlug(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export const subjectFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Enter a subject name between 2 and 120 characters.")
    .max(120, "Enter a subject name between 2 and 120 characters.")
    .refine((name) => toSlug(name).length > 0, "Use at least one letter or number."),
  description: z
    .string()
    .trim()
    .max(1000, "Keep the description under 1000 characters.")
    .transform((value) => value || null),
  sortOrder: z.coerce.number().int().min(0).max(9999),
});

export const subjectIdSchema = z.string().trim().min(1).max(191);

export function subjectSlug(name: string): string {
  return toSlug(name);
}
