import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { SalesForm } from "./sales-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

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
    <main className="mx-auto max-w-4xl space-y-6 p-6">
      <h1 className="text-2xl font-semibold">New sale</h1>

      <Card>
        <CardHeader>
          <CardTitle>Cart</CardTitle>
        </CardHeader>
        <CardContent>
          {options.length === 0 ? (
            <p className="text-sm">
              No stock available. Receive stock first:{" "}
              <Link href="/receiving" className="underline">
                Receive stock
              </Link>
            </p>
          ) : (
            <SalesForm options={options} />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent sales</CardTitle>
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
              </TableRow>
            </TableHeader>
            <TableBody>
              {sales.map((s) => (
                <TableRow key={s.id}>
                  <TableCell>
                    <Link href={`/sales/${s.id}`} className="underline">
                      #{s.id}
                    </Link>
                  </TableCell>
                  <TableCell>
                    {s.saleDateTime.toLocaleString("en-GB", {
                      timeZone: "Asia/Colombo",
                    })}
                  </TableCell>
                  <TableCell className="text-right">
                    {s.items.reduce((sum, i) => sum + i.qty, 0)}
                  </TableCell>
                  <TableCell className="text-right">
                    {s.grandTotal.toFixed(2)}
                  </TableCell>
                  <TableCell>{s.customerContactNo}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </main>
  );
}