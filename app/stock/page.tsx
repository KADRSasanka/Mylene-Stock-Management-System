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

export const dynamic = "force-dynamic";

const SIZES = ["XS", "S", "M", "L"] as const;
const LOW_STOCK = 3; // amber when this many or fewer are left

export default async function StockPage() {
  const items = await prisma.item.findMany({
    include: { supplier: true, stocks: true },
    orderBy: { itemName: "asc" },
  });

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold">Stock overview</h1>
        <p className="text-sm text-muted-foreground">
          Amber = {LOW_STOCK} or fewer left. A dash means none.
        </p>
      </div>

      {items.length === 0 && <p className="text-sm">No items yet.</p>}

      {items.map((item) => {
        const colors = Array.from(new Set(item.stocks.map((s) => s.color))).sort();
        const qty = (color: string, size: string) =>
          item.stocks.find((s) => s.color === color && s.size === size)
            ?.quantity ?? 0;
        const total = item.stocks.reduce((sum, s) => sum + s.quantity, 0);

        return (
          <Card key={item.itemCode}>
            <CardHeader>
              <CardTitle className="flex flex-wrap items-baseline justify-between gap-2">
                <span>
                  {item.itemName}{" "}
                  <span className="font-mono text-sm font-normal text-muted-foreground">
                    {item.itemCode} · {item.supplier.name}
                  </span>
                </span>
                <span className="text-sm font-normal">Total: {total}</span>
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
                        <TableCell>{color}</TableCell>
                        {SIZES.map((size) => {
                          const q = qty(color, size);
                          return (
                            <TableCell
                              key={size}
                              className={`text-center ${
                                q === 0
                                  ? "text-muted-foreground"
                                  : q <= LOW_STOCK
                                  ? "bg-amber-50 font-medium text-amber-700"
                                  : ""
                              }`}
                            >
                              {q === 0 ? "–" : q}
                            </TableCell>
                          );
                        })}
                        <TableCell className="text-right font-medium">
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