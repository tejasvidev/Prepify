import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

export async function requireUser() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect("/sign-in");
  }

  return session.user;
}

export async function requireStudent() {
  const user = await requireUser();

  if (user.role !== "student") {
    redirect(user.role === "admin" ? "/admin" : "/sign-in");
  }

  return user;
}

export async function requireAdmin() {
  const user = await requireUser();

  if (user.role !== "admin") {
    redirect(user.role === "student" ? "/dashboard" : "/sign-in");
  }

  return user;
}
