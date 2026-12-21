import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { ReceivingForm } from "./receiving-form";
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

export const dynamic = "force-dynamic";

export default async function ReceivingPage() {
  await requireAccess("receiving");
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
    <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <PageHeader
        title="Receive Stock"
        description="Record a new delivery from a supplier."
      />

      <Card>
        <CardHeader>
          <CardTitle>New Delivery</CardTitle>
        </CardHeader>
        <CardContent>
          {items.length === 0 ? (
            <p className="text-sm">
              Add an item first:{" "}
              <Link href="/items" className="text-primary underline">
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
          <CardTitle>Recent Deliveries</CardTitle>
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
                  <TableCell className="text-muted-foreground">
                    {r.receivedAt.toLocaleString("en-GB", {
                      timeZone: "Asia/Colombo",
                    })}
                  </TableCell>
                  <TableCell>
                    <span className="font-mono text-xs text-muted-foreground">
                      {r.itemCode}
                    </span>{" "}
                    · <span className="font-medium">{r.item.itemName}</span>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {r.lines.reduce((sum, l) => sum + l.qty, 0)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatLKR(r.purchasePrice)}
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
