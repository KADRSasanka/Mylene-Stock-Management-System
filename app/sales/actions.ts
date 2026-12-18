"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";

class SaleError extends Error {}

type Result = { ok: true; saleId: number } | { ok: false; error: string };

export async function createSale(input: {
  customerContactNo: string;
  lines: { stockId: number; qty: number }[];
}): Promise<Result> {
  const contact = input.customerContactNo.trim();
  const lines = input.lines.filter((l) => Number.isInteger(l.qty) && l.qty > 0);

  if (!contact || lines.length === 0) {
    return {
      ok: false,
      error: "Enter the customer contact number and add at least one item.",
    };
  }

  try {
    const saleId = await prisma.$transaction(async (tx) => {
      const sale = await tx.sale.create({ data: { customerContactNo: contact } });
      let grand = new Prisma.Decimal(0);

      for (const l of lines) {
        const stock = await tx.itemStock.findUnique({
          where: { id: l.stockId },
          include: { item: true },
        });
        if (!stock) throw new SaleError("Stock entry not found.");

        // deduct only if enough stock is left (safe if 2 users sell at once)
        const res = await tx.itemStock.updateMany({
          where: { id: l.stockId, quantity: { gte: l.qty } },
          data: { quantity: { decrement: l.qty } },
        });
        if (res.count === 0) {
          throw new SaleError(
            `Not enough stock for ${stock.item.itemName} (${stock.size}, ${stock.color}).`
          );
        }

        // price comes from the database, never from the browser
        const unitPrice = stock.item.sellingPrice;
        const lineTotal = unitPrice.mul(l.qty);
        grand = grand.add(lineTotal);

        await tx.saleItem.create({
          data: { saleId: sale.id, stockId: l.stockId, qty: l.qty, unitPrice, lineTotal },
        });
      }

      await tx.sale.update({ where: { id: sale.id }, data: { grandTotal: grand } });
      return sale.id;
    },
    { maxWait: 10000, timeout: 30000 });

    revalidatePath("/sales");
    return { ok: true, saleId };
  } catch (e) {
    if (e instanceof SaleError) return { ok: false, error: e.message };
    return { ok: false, error: "Could not save the sale. Nothing was changed." };
  }
}