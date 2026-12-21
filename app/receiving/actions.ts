"use server";

import { revalidatePath } from "next/cache";
import { Size } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { assertAccess } from "@/lib/auth";

type Line = { size: Size; color: string; qty: number };

// "  rED " -> "Red", so Red/red/RED don't become 3 different colors
const cleanColor = (c: string) => {
  const t = c.trim().toLowerCase();
  return t.charAt(0).toUpperCase() + t.slice(1);
};

export async function receiveStock(input: {
  itemCode: string;
  purchasePrice: string;
  lines: Line[];
}): Promise<{ ok: boolean; error?: string }> {
  await assertAccess("receiving");
  const lines = input.lines
    .map((l) => ({ ...l, color: cleanColor(l.color), qty: Number(l.qty) }))
    .filter((l) => l.color && l.qty > 0);

  if (!input.itemCode || !input.purchasePrice || lines.length === 0) {
    return { ok: false, error: "Fill in the item, price and at least one row." };
  }

  try {
    await prisma.$transaction(async (tx) => {
      const receipt = await tx.stockReceipt.create({
        data: {
          itemCode: input.itemCode,
          purchasePrice: input.purchasePrice,
        },
      });

      for (const l of lines) {
        // add to existing size/color row, or create it
        const stock = await tx.itemStock.upsert({
          where: {
            itemCode_size_color: {
              itemCode: input.itemCode,
              size: l.size,
              color: l.color,
            },
          },
          update: { quantity: { increment: l.qty } },
          create: {
            itemCode: input.itemCode,
            size: l.size,
            color: l.color,
            quantity: l.qty,
          },
        });

        await tx.stockReceiptLine.create({
          data: { receiptId: receipt.id, stockId: stock.id, qty: l.qty },
        });
      }
    },
    { maxWait: 10000, timeout: 30000 });
  } catch (e) {
    console.error("receiveStock failed:", e);
    return { ok: false, error: "Could not save. Nothing was changed." };
  }

  revalidatePath("/receiving");
  return { ok: true };
}