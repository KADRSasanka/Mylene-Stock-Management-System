"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { assertAccess } from "@/lib/auth";

// Generates ITM-0001, ITM-0002, ...
async function nextItemCode() {
  const last = await prisma.item.findFirst({
    orderBy: { itemCode: "desc" },
    select: { itemCode: true },
  });
  const n = last ? parseInt(last.itemCode.replace("ITM-", ""), 10) + 1 : 1;
  return `ITM-${String(n).padStart(4, "0")}`;
}

export async function addItem(formData: FormData) {
  await assertAccess("items");
  const itemName = String(formData.get("itemName") ?? "").trim();
  const supplierId = Number(formData.get("supplierId"));
  const sellingPrice = String(formData.get("sellingPrice") ?? "");

  if (!itemName || !supplierId || !sellingPrice) return;

  let duplicate = false;
  try {
    await prisma.item.create({
      data: {
        itemCode: await nextItemCode(),
        itemName,
        supplierId,
        sellingPrice,
      },
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      duplicate = true; // same name + same supplier
    } else {
      throw e;
    }
  }

  if (duplicate) redirect("/items?error=duplicate");
  revalidatePath("/items");
  redirect("/items");
}