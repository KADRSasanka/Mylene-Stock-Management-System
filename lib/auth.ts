import { cache } from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { canAccess, homeFor, type Section } from "@/lib/permissions";

// cache() = one lookup per request, shared by layout and page
export const getAuthUser = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});

export const getCurrentProfile = cache(async () => {
  const user = await getAuthUser();
  if (!user) return null;
  return prisma.profile.findFirst({ where: { id: user.id, active: true } });
});

// For pages: send people somewhere they are allowed to be
export async function requireAccess(section: Section) {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/no-access");
  if (!canAccess(profile.role, section)) redirect(homeFor(profile.role));
  return profile;
}

// For server actions: actions are public endpoints, so check there too
export async function assertAccess(section: Section) {
  const profile = await getCurrentProfile();
  if (!profile || !canAccess(profile.role, section)) {
    throw new Error("Forbidden");
  }
  return profile;
}