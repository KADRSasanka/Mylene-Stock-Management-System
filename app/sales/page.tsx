import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { SalesForm } from "./sales-form";
import { formatLKR } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requireAccess } from "@/lib/auth";
import { REVOKE_DIRECT_ROLES } from "@/lib/permissions";
import { RevokeSaleButton } from "./revoke-button";

const me = await requireAccess("sales");
const canRevokeDirectly = REVOKE_DIRECT_ROLES.includes(me.role);

export const dynamic = "force-dynamic";

export default async function SalesPage() {
  const [stocks, sales] = await Promise.all([
    prisma.itemStock.findMany({
      where: { quantity: { gt: 0 } },
      include: { item: { include: { supplier: true } } },
      orderBy: { item: { itemName: "asc" } },
    }),
    prisma.sale.findMany({
      take: 10,
      orderBy: { id: "desc" },
      include: { items: true },
    }),
  ]);

  // Show only the item name; add the supplier only if two items share a name
  const codesByName = new Map<string, Set<string>>();
  for (const s of stocks) {
    const set = codesByName.get(s.item.itemName) ?? new Set<string>();
    set.add(s.itemCode);
    codesByName.set(s.item.itemName, set);
  }

  const options = stocks.map((s) => ({
    stockId: s.id,
    itemCode: s.itemCode,
    itemName: s.item.itemName,
    label:
      codesByName.get(s.item.itemName)!.size > 1
        ? `${s.item.itemName} · ${s.item.supplier.name}`
        : s.item.itemName,
    size: s.size,
    color: s.color,
    quantity: s.quantity,
    price: s.item.sellingPrice.toFixed(2),
  }));

  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <PageHeader
        title="New Sale"
        description="Build a cart, add the customer's number, and complete the sale."
      />

      <Card>
        <CardHeader>
          <CardTitle>Sale</CardTitle>
        </CardHeader>
        <CardContent>
          {options.length === 0 ? (
            <p className="text-sm">
              No stock available. Receive stock first:{" "}
              <Link href="/receiving" className="text-primary underline">
                Receive Stock
              </Link>
            </p>
          ) : (
            <SalesForm options={options} />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent Sales</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Sale ID</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Items</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {sales.map((s) => {
                const revoked = s.status === "REVOKED";
                return (
                  <TableRow key={s.id} className={revoked ? "opacity-60" : ""}>
                    <TableCell>
                      <Link
                        href={`/sales/${s.id}`}
                        className="font-medium text-primary underline-offset-4 hover:underline"
                      >
                        #{s.id}
                      </Link>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {s.saleDateTime.toLocaleString("en-GB", { timeZone: "Asia/Colombo" })}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {s.items.reduce((sum, i) => sum + i.qty, 0)}
                    </TableCell>
                    <TableCell
                      className={`text-right tabular-nums ${revoked ? "line-through" : ""}`}
                    >
                      {formatLKR(s.grandTotal)}
                    </TableCell>
                    <TableCell>{s.customerContactNo}</TableCell>
                    <TableCell>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs ${revoked
                            ? "bg-rose-500/10 text-rose-200 ring-1 ring-rose-400/30"
                            : "glass-soft"
                          }`}
                      >
                        {revoked ? "Revoked" : "Completed"}
                      </span>
                    </TableCell>
                    <TableCell>
                      {!revoked && (
                        <RevokeSaleButton saleId={s.id} direct={canRevokeDirectly} />
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </main>
  );
}
