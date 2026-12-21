import { prisma } from "@/lib/prisma";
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

const SIZES = ["XS", "S", "M", "L"] as const;
const LOW_STOCK = 3; // amber when this many or fewer are left

function QtyChip({ q }: { q: number }) {
  if (q === 0) return <span className="text-muted-foreground/50">–</span>;
  const low = q <= LOW_STOCK;
  return (
    <span
      className={`inline-flex min-w-9 items-center justify-center rounded-full px-2.5 py-0.5 text-sm font-medium ring-1 ${
        low
          ? "bg-amber-400/15 text-amber-300 ring-amber-400/30"
          : "bg-surface text-foreground ring-line"
      }`}
    >
      {q}
    </span>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="glass rounded-2xl p-5">
      <div className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
        {label}
      </div>
      <div className="mt-1 font-heading text-4xl font-semibold">{value}</div>
    </div>
  );
}

export default async function StockPage() {
  await requireAccess("stock");
  const items = await prisma.item.findMany({
    include: { supplier: true, stocks: true },
    orderBy: { itemName: "asc" },
  });

  const allStocks = items.flatMap((i) => i.stocks);
  const totalPieces = allStocks.reduce((sum, s) => sum + s.quantity, 0);
  const lowCount = allStocks.filter(
    (s) => s.quantity > 0 && s.quantity <= LOW_STOCK
  ).length;

  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <PageHeader
        title="Stock Overview"
        description={`Amber chips mean ${LOW_STOCK} or fewer left. A dash means none.`}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Items" value={items.length} />
        <Stat label="Pieces in stock" value={totalPieces} />
        <Stat label="Running low" value={lowCount} />
      </div>

      {items.length === 0 && (
        <p className="text-sm text-muted-foreground">No items yet.</p>
      )}

      {items.map((item) => {
        const colors = Array.from(new Set(item.stocks.map((s) => s.color))).sort();
        const qty = (color: string, size: string) =>
          item.stocks.find((s) => s.color === color && s.size === size)
            ?.quantity ?? 0;
        const total = item.stocks.reduce((sum, s) => sum + s.quantity, 0);

        return (
          <Card key={item.itemCode}>
            <CardHeader>
              <CardTitle className="flex flex-wrap items-center justify-between gap-3">
                <span className="flex flex-wrap items-baseline gap-x-3">
                  {item.itemName}
                  <span className="font-sans text-xs font-normal tracking-wide text-muted-foreground">
                    <span className="font-mono">{item.itemCode}</span> ·{" "}
                    {item.supplier.name}
                  </span>
                </span>
                <span className="glass-soft rounded-full px-3 py-1 font-sans text-sm font-medium">
                  Total: {total}
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {colors.length === 0 ? (
                <p className="text-sm text-muted-foreground">No stock yet.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Color</TableHead>
                      {SIZES.map((s) => (
                        <TableHead key={s} className="text-center">
                          {s}
                        </TableHead>
                      ))}
                      <TableHead className="text-right">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {colors.map((color) => (
                      <TableRow key={color}>
                        <TableCell className="font-medium">{color}</TableCell>
                        {SIZES.map((size) => (
                          <TableCell key={size} className="text-center">
                            <QtyChip q={qty(color, size)} />
                          </TableCell>
                        ))}
                        <TableCell className="text-right font-semibold">
                          {SIZES.reduce((sum, size) => sum + qty(color, size), 0)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        );
      })}
    </main>
  );
}
