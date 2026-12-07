import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";
import { readPrivateResume } from "@/lib/resume-storage";
import { resumeVersionIdSchema } from "@/lib/resume-schema";

function downloadName(originalName: string) {
  const fallback = originalName.replace(/[^\x20-\x7e]|["\\]/g, "_");
  const encoded = encodeURIComponent(originalName).replace(/[!'()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
  return `attachment; filename="${fallback}"; filename*=UTF-8''${encoded}`;
}

export async function GET(_request: Request, { params }: { params: Promise<{ versionId: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || session.user.role !== "student") return new Response("Not found", { status: 404 });
  const { versionId: rawId } = await params;
  const versionId = resumeVersionIdSchema.safeParse(rawId);
  if (!versionId.success) return new Response("Not found", { status: 404 });
  const version = await prisma.resumeVersion.findFirst({
    where: { id: versionId.data, resume: { userId: session.user.id } },
    select: { storageKey: true, mimeType: true, originalFilename: true, sizeBytes: true },
  });
  if (!version) return new Response("Not found", { status: 404 });
  try {
    const bytes = await readPrivateResume(version.storageKey);
    return new Response(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "Content-Type": version.mimeType,
        "Content-Length": String(version.sizeBytes),
        "Content-Disposition": downloadName(version.originalFilename),
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
