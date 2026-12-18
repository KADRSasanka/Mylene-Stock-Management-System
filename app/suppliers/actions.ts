"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";

export async function addSupplier(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const contactNo = String(formData.get("contactNo") ?? "").trim();

  if (!name || !contactNo) return;

  await prisma.supplier.create({ data: { name, contactNo } });
  revalidatePath("/suppliers"); // refresh the list
}