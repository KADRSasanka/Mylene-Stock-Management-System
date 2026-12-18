import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { ReceivingForm } from "./receiving-form";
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

export default async function ReceivingPage() {
  const [items, receipts] = await Promise.all([
    prisma.item.findMany({
      include: { supplier: true },
      orderBy: { itemName: "asc" },
    }),
    prisma.stockReceipt.findMany({
      take: 10,
      orderBy: { receivedAt: "desc" },
      include: { item: true, lines: true },
    }),
  ]);

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-6">
      <h1 className="text-2xl font-semibold">Receive stock</h1>

      <Card>
        <CardHeader>
          <CardTitle>New delivery</CardTitle>
        </CardHeader>
        <CardContent>
          {items.length === 0 ? (
            <p className="text-sm">
              Add an item first:{" "}
              <Link href="/items" className="underline">
                Items
              </Link>
            </p>
          ) : (
            <ReceivingForm
              items={items.map((i) => ({
                itemCode: i.itemCode,
                label: `${i.itemName} · ${i.supplier.name}`,
              }))}
            />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent deliveries</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Item</TableHead>
                <TableHead className="text-right">Total qty</TableHead>
                <TableHead className="text-right">Purchase price</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {receipts.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>
                    {r.receivedAt.toLocaleString("en-GB", {
                      timeZone: "Asia/Colombo",
                    })}
                  </TableCell>
                  <TableCell>
                    <span className="font-mono">{r.itemCode}</span> ·{" "}
                    {r.item.itemName}
                  </TableCell>
                  <TableCell className="text-right">
                    {r.lines.reduce((sum, l) => sum + l.qty, 0)}
                  </TableCell>
                  <TableCell className="text-right">
                    {r.purchasePrice.toFixed(2)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </main>
  );
}