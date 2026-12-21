import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatLKR } from "@/lib/format";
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
import Image from "next/image";
import { requireAccess } from "@/lib/auth";
import { Notice } from "@/components/ui/notice";

export const dynamic = "force-dynamic";

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="glass-soft rounded-xl p-3">
      <div className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
        {label}
      </div>
      <div className="mt-1 text-sm font-medium">{children}</div>
    </div>
  );
}

export default async function SaleReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAccess("sales");
  const { id } = await params;
  const saleId = Number(id);
  if (!Number.isInteger(saleId)) notFound();

  const sale = await prisma.sale.findUnique({
    where: { id: saleId },
    include: {
      items: { include: { stock: { include: { item: true } } } },
      revokedBy: true,
      approvedBy: true,
    },
  });
  if (!sale) notFound();

  const totalItems = sale.items.reduce((sum, i) => sum + i.qty, 0);

  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-8 sm:px-6 print:max-w-none print:p-0">
      <Card>
        <div className="hidden justify-center pt-2 print:flex">
          <Image
            src="/logo-mark.png"
            alt="Mylene"
            width={720}
            height={651}
            priority
            className="h-14 w-auto"
          />
        </div>
        <CardHeader>
          <CardTitle className="text-3xl">Mylene · Sale #{sale.id}</CardTitle>
        </CardHeader>
        {sale.status === "REVOKED" && (
          <div className="px-(--card-spacing)">
            <Notice>
              This sale was revoked on{" "}
              {sale.revokedAt?.toLocaleString("en-GB", { timeZone: "Asia/Colombo" })}
              {sale.revokedBy ? ` by ${sale.revokedBy.name}` : ""}
              {sale.approvedBy ? `, authorized by ${sale.approvedBy.name}` : ""}.
              {/* {sale.revokeReason ? ` Reason: ${sale.revokeReason}` : ""} */}
              {sale.revokeReason && (
                <>
                  <br />
                  Reason: {sale.revokeReason}
                </>
              )}
            </Notice>
          </div>
        )}
        <CardContent className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <Detail label="Date and time">
              {sale.saleDateTime.toLocaleString("en-GB", {
                timeZone: "Asia/Colombo",
              })}
            </Detail>
            <Detail label="Items sold">{totalItems}</Detail>
            <Detail label="Customer contact">{sale.customerContactNo}</Detail>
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
                  <TableCell className="font-medium">
                    {i.stock.item.itemName}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {i.stock.itemCode}
                  </TableCell>
                  <TableCell>{i.stock.size}</TableCell>
                  <TableCell>{i.stock.color}</TableCell>
                  <TableCell className="text-right tabular-nums">{i.qty}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatLKR(i.unitPrice)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatLKR(i.lineTotal)}
                  </TableCell>
                </TableRow>
              ))}
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={6} className="text-right font-semibold">
                  Grand total
                </TableCell>
                <TableCell className="text-right font-heading text-xl font-semibold tabular-nums">
                  {formatLKR(sale.grandTotal)}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>

          <p className="hidden text-center text-sm print:block">
            Thank you for shopping with us!
          </p>

          <div className="flex items-center gap-4 print:hidden">
            <PrintButton />
            <Link
              href="/sales"
              className="text-sm text-primary underline-offset-4 hover:underline"
            >
              ← New sale
            </Link>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
