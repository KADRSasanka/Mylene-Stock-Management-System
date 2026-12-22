"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ExpenseCategory, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { avgCostByItem } from "@/lib/budget";
import { assertAccess } from "@/lib/auth";

class ShootError extends Error {}

const toDecimal = (v: FormDataEntryValue | string | null | undefined) => {
  const s = String(v ?? "").trim();
  if (!s || Number.isNaN(Number(s))) return null;
  return new Prisma.Decimal(s);
};

const parseDate = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "").trim();
  if (!s) return undefined;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? undefined : d;
};

export async function addCapital(formData: FormData) {
  await assertAccess("budget");
  const amount = toDecimal(formData.get("amount"));
  if (!amount || amount.lte(0)) redirect("/budget?error=capital");

  await prisma.capitalEntry.create({
    data: {
      amount,
      note: String(formData.get("note") ?? "").trim(),
      addedAt: parseDate(formData.get("date")),
    },
  });
  revalidatePath("/budget");
  redirect("/budget");
}

export async function addExpense(formData: FormData) {
  await assertAccess("budget");
  const category = String(formData.get("category") ?? "") as ExpenseCategory;
  const description = String(formData.get("description") ?? "").trim();
  const qty = Number(formData.get("qty") || 1);
  const unitCost = toDecimal(formData.get("unitCost"));

  if (
    !Object.values(ExpenseCategory).includes(category) ||
    !description ||
    !Number.isInteger(qty) ||
    qty < 1 ||
    !unitCost ||
    unitCost.lt(0)
  ) {
    redirect("/budget?error=expense");
  }

  await prisma.expense.create({
    data: {
      category,
      description,
      qty,
      unitCost,
      total: unitCost.mul(qty),
      spentAt: parseDate(formData.get("date")),
    },
  });
  revalidatePath("/budget");
  redirect("/budget");
}

export async function deleteExpense(formData: FormData) {
  await assertAccess("budget");
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return;

  await prisma.$transaction(
    async (tx) => {
      const e = await tx.expense.findUnique({ where: { id } });
      if (!e) return;
      await tx.expense.delete({ where: { id } });
      // a model paid in clothing: put the pieces back in stock
      if (e.stockId) {
        await tx.itemStock.update({
          where: { id: e.stockId },
          data: { quantity: { increment: e.qty } },
        });
      }
    },
    { maxWait: 10000, timeout: 30000 }
  );
  revalidatePath("/budget");
  revalidatePath("/stock");
}

export async function deleteCapital(formData: FormData) {
  await assertAccess("budget");
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return;
  await prisma.capitalEntry.deleteMany({ where: { id } });
  revalidatePath("/budget");
}

type ShootInput = {
  name: string;
  payment: "NONE" | "MONEY" | "CLOTHING";
  amount: string;
  lines: { stockId: number; qty: number }[];
};
type ShootResult = { ok: true } | { ok: false; error: string };

export async function addModelShoot(input: ShootInput): Promise<ShootResult> {
  await assertAccess("budget");
  const name = input.name.trim();
  if (!name) return { ok: false, error: "Enter the model's name." };

  try {
    await prisma.$transaction(
      async (tx) => {
        if (input.payment === "NONE") {
          await tx.expense.create({
            data: {
              category: "MODEL",
              description: `Model: ${name} (unpaid)`,
              qty: 1,
              unitCost: 0,
              total: 0,
            },
          });
        } else if (input.payment === "MONEY") {
          const amount = toDecimal(input.amount);
          if (!amount || amount.lte(0)) {
            throw new ShootError("Enter the amount paid.");
          }
          await tx.expense.create({
            data: {
              category: "MODEL",
              description: `Model: ${name}`,
              qty: 1,
              unitCost: amount,
              total: amount,
            },
          });
        } else {
          const lines = input.lines.filter(
            (l) => Number.isInteger(l.qty) && l.qty > 0
          );
          if (lines.length === 0) {
            throw new ShootError("Add at least one clothing item.");
          }
          const costs = await avgCostByItem(tx);

          for (const l of lines) {
            const stock = await tx.itemStock.findUnique({
              where: { id: l.stockId },
              include: { item: true },
            });
            if (!stock) throw new ShootError("Stock entry not found.");

            const res = await tx.itemStock.updateMany({
              where: { id: l.stockId, quantity: { gte: l.qty } },
              data: { quantity: { decrement: l.qty } },
            });
            if (res.count === 0) {
              throw new ShootError(
                `Not enough stock for ${stock.item.itemName} (${stock.size}, ${stock.color}).`
              );
            }

            const unitCost = costs.get(stock.itemCode) ?? new Prisma.Decimal(0);
            await tx.expense.create({
              data: {
                category: "MODEL",
                description: `Model: ${name} · ${stock.item.itemName} (${stock.size}, ${stock.color})`,
                qty: l.qty,
                unitCost,
                total: unitCost.mul(l.qty),
                stockId: l.stockId,
              },
            });
          }
        }
      },
      { maxWait: 10000, timeout: 30000 }
    );
  } catch (e) {
    if (e instanceof ShootError) return { ok: false, error: e.message };
    console.error("addModelShoot failed:", e);
    return { ok: false, error: "Could not save. Nothing was changed." };
  }

  revalidatePath("/budget");
  revalidatePath("/stock");
  return { ok: true };
}

export async function updateCourier(input: {
  receiptId: number;
  amount: string;
  note: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  await assertAccess("budget");

  if (!Number.isInteger(input.receiptId)) {
    return { ok: false, error: "Delivery not found." };
  }
  // an empty box means no courier charge
  const amount =
    input.amount.trim() === "" ? new Prisma.Decimal(0) : toDecimal(input.amount);
  if (!amount || amount.lt(0)) {
    return { ok: false, error: "Enter the courier charge (0 or more)." };
  }

  try {
    await prisma.stockReceipt.update({
      where: { id: input.receiptId },
      data: { courierCharge: amount, courierNote: input.note.trim() },
    });
  } catch (e) {
    console.error("updateCourier failed:", e);
    return { ok: false, error: "Could not save. Please try again." };
  }

  revalidatePath("/budget");
  return { ok: true };
}