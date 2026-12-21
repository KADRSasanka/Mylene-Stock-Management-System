"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { homeFor } from "@/lib/permissions";

const CODE_RE = /^MLN\d{3,}$/;

// "mln002" -> the email stored for that employee; emails pass straight through
async function emailFor(identifier: string): Promise<string | null> {
  if (identifier.includes("@")) return identifier.toLowerCase();
  const code = identifier.toUpperCase();
  if (!CODE_RE.test(code)) return null;
  const p = await prisma.profile.findUnique({ where: { employeeCode: code } });
  return p?.email ?? null;
}

export async function login(formData: FormData) {
  const identifier = String(formData.get("identifier") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  const email = await emailFor(identifier);
  let destination = "/login?error=invalid";

  if (email) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (!error && data.user) {
      const profile = await prisma.profile.findFirst({
        where: { id: data.user.id, active: true },
      });
      destination = profile ? homeFor(profile.role) : "/no-access";
    }
  }

  redirect(destination); // kept outside any try/catch on purpose
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}