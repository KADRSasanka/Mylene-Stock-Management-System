"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { assertAccess } from "@/lib/auth";
import { createClient as createStatelessClient } from "@supabase/supabase-js";
import { getCurrentProfile } from "@/lib/auth";
import { canAccess, OVERRIDE_ROLES, REVOKE_DIRECT_ROLES } from "@/lib/permissions";

class SaleError extends Error {}

type Result = { ok: true; saleId: number } | { ok: false; error: string };

export async function createSale(input: {
  customerContactNo: string;
  lines: { stockId: number; qty: number }[];
}): Promise<Result> {
  await assertAccess("sales");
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

type RevokeResult = { ok: true } | { ok: false; error: string };

async function doRevoke(
  saleId: number,
  reason: string,
  revokedById: string,
  approvedById: string | null
): Promise<RevokeResult> {
  try {
    await prisma.$transaction(
      async (tx) => {
        // only a COMPLETED sale can be revoked, and only once
        const res = await tx.sale.updateMany({
          where: { id: saleId, status: "COMPLETED" },
          data: {
            status: "REVOKED",
            revokedAt: new Date(),
            revokedById,
            approvedById,
            revokeReason: reason || null,
          },
        });
        if (res.count === 0) {
          throw new SaleError("This sale is already revoked or does not exist.");
        }

        // put every piece back into stock
        const items = await tx.saleItem.findMany({ where: { saleId } });
        for (const i of items) {
          await tx.itemStock.update({
            where: { id: i.stockId },
            data: { quantity: { increment: i.qty } },
          });
        }
      },
      { maxWait: 10000, timeout: 30000 }
    );
  } catch (e) {
    if (e instanceof SaleError) return { ok: false, error: e.message };
    console.error("revoke failed:", e);
    return { ok: false, error: "Could not revoke the sale. Nothing was changed." };
  }

  revalidatePath("/sales");
  revalidatePath(`/sales/${saleId}`);
  revalidatePath("/stock");
  revalidatePath("/budget");
  return { ok: true };
}

// Admin / Manager / Officer: revoke on their own
export async function revokeSale(input: {
  saleId: number;
  reason: string;
}): Promise<RevokeResult> {
  const me = await getCurrentProfile();
  if (!me || !canAccess(me.role, "sales")) {
    return { ok: false, error: "Not allowed." };
  }
  if (!REVOKE_DIRECT_ROLES.includes(me.role)) {
    return { ok: false, error: "An admin's authorization is needed to revoke a sale." };
  }
  return doRevoke(input.saleId, input.reason.trim(), me.id, null);
}

// Everyone else: an admin types their email and password
export async function revokeSaleWithAuth(input: {
  saleId: number;
  reason: string;
  email: string;
  password: string;
}): Promise<RevokeResult> {
  const me = await getCurrentProfile();
  if (!me || !canAccess(me.role, "sales")) {
    return { ok: false, error: "Not allowed." };
  }

  const email = input.email.trim().toLowerCase();
  if (!email || !input.password) {
    return { ok: false, error: "Enter the admin's email and password." };
  }

  // Check the credentials on a throw-away client, so the cashier stays signed in as themselves
  const checker = createStatelessClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }
  );
  const { data, error } = await checker.auth.signInWithPassword({
    email,
    password: input.password,
  });
  if (error || !data.user) return { ok: false, error: "Wrong email or password." };

  const approver = await prisma.profile.findFirst({
    where: { id: data.user.id, active: true },
  });
  if (!approver || !OVERRIDE_ROLES.includes(approver.role)) {
    return { ok: false, error: "That account is not allowed to authorize a revoke." };
  }

  return doRevoke(input.saleId, input.reason.trim(), me.id, approver.id);
}