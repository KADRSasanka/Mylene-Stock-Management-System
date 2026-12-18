import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PrintButton } from "@/components/print-button";

export const dynamic = "force-dynamic";

export default async function SaleReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const saleId = Number(id);
  if (!Number.isInteger(saleId)) notFound();

  const sale = await prisma.sale.findUnique({
    where: { id: saleId },
    include: { items: { include: { stock: { include: { item: true } } } } },
  });
  if (!sale) notFound();

  const totalItems = sale.items.reduce((sum, i) => sum + i.qty, 0);

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-6 print:max-w-none print:p-0">
      <Card className="print:border-0 print:shadow-none">
        <CardHeader>
          <CardTitle>Mylene · Sale #{sale.id}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2 text-sm sm:grid-cols-3">
            <div>
              <div className="text-muted-foreground">Date and time</div>
              {sale.saleDateTime.toLocaleString("en-GB", {
                timeZone: "Asia/Colombo",
              })}
            </div>
            <div>
              <div className="text-muted-foreground">Items sold</div>
              {totalItems}
            </div>
            <div>
              <div className="text-muted-foreground">Customer contact</div>
              {sale.customerContactNo}
            </div>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead>Code</TableHead>
                <TableHead>Size</TableHead>
                <TableHead>Color</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sale.items.map((i) => (
                <TableRow key={i.id}>
                  <TableCell>{i.stock.item.itemName}</TableCell>
                  <TableCell className="font-mono">{i.stock.itemCode}</TableCell>
                  <TableCell>{i.stock.size}</TableCell>
                  <TableCell>{i.stock.color}</TableCell>
                  <TableCell className="text-right">{i.qty}</TableCell>
                  <TableCell className="text-right">
                    {i.unitPrice.toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right">
                    {i.lineTotal.toFixed(2)}
                  </TableCell>
                </TableRow>
              ))}
              <TableRow>
                <TableCell colSpan={6} className="text-right font-semibold">
                  Grand total
                </TableCell>
                <TableCell className="text-right font-semibold">
                  {sale.grandTotal.toFixed(2)}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>

          <p className="hidden text-center text-sm print:block">
            Thank you for shopping with us!
          </p>

          <div className="flex items-center gap-4 print:hidden">
            <PrintButton />
            <Link href="/sales" className="text-sm underline">
              ← New sale
            </Link>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}