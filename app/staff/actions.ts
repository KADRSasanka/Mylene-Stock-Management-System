"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { assertAccess } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

const isRole = (v: string): v is Role =>
  (Object.values(Role) as string[]).includes(v);

// Next free code: MLN001, MLN002, ...
async function nextEmployeeCode() {
  const all = await prisma.profile.findMany({ select: { employeeCode: true } });
  let max = 0;
  for (const p of all) {
    const m = /^MLN(\d+)$/.exec(p.employeeCode);
    if (m) max = Math.max(max, Number(m[1]));
  }
  return `MLN${String(max + 1).padStart(3, "0")}`;
}

export async function createStaff(formData: FormData) {
  await assertAccess("staff");

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const role = String(formData.get("role") ?? "");

  if (!name || !email.includes("@") || !isRole(role)) {
    redirect("/staff?error=invalid");
  }
  if (password.length < 8) redirect("/staff?error=weak");

  const exists = await prisma.profile.findUnique({ where: { email } });
  if (exists) redirect("/staff?error=exists");

  // 1. the login account
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: name },
  });
  if (error || !data.user) {
    console.error("createUser failed:", error?.message);
    redirect(
      error?.message.toLowerCase().includes("already")
        ? "/staff?error=exists"
        : "/staff?error=failed"
    );
  }

  // 2. the matching Profile row (retry if two admins grab the same code)
  let code = "";
  let saved = false;
  for (let attempt = 0; attempt < 3 && !saved; attempt++) {
    code = await nextEmployeeCode();
    try {
      await prisma.profile.create({
        data: { id: data.user.id, employeeCode: code, email, name, role },
      });
      saved = true;
    } catch (e) {
      console.error("profile create failed:", e);
    }
  }

  // If the Profile could not be saved, remove the login so nothing is half-created
  if (!saved) {
    await admin.auth.admin.deleteUser(data.user.id);
    redirect("/staff?error=failed");
  }

  revalidatePath("/staff");
  redirect(`/staff?created=${code}`);
}

export async function setStaffRole(formData: FormData) {
  const me = await assertAccess("staff");
  const id = String(formData.get("id") ?? "");
  const role = String(formData.get("role") ?? "");

  if (id === me.id) redirect("/staff?error=self");
  if (!isRole(role)) redirect("/staff?error=invalid");

  await prisma.profile.updateMany({ where: { id }, data: { role } });
  revalidatePath("/staff");
}

export async function setStaffActive(formData: FormData) {
  const me = await assertAccess("staff");
  const id = String(formData.get("id") ?? "");
  const active = String(formData.get("active") ?? "") === "true";

  if (id === me.id) redirect("/staff?error=self");

  await prisma.profile.updateMany({ where: { id }, data: { active } });
  revalidatePath("/staff");
}