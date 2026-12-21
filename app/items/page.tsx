import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { addItem } from "./actions";
import { formatLKR } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Notice } from "@/components/ui/notice";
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

export default async function ItemsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireAccess("items");
  const { error } = await searchParams;

  const [suppliers, items] = await Promise.all([
    prisma.supplier.findMany({ orderBy: { name: "asc" } }),
    prisma.item.findMany({
      include: { supplier: true },
      orderBy: { itemCode: "desc" },
    }),
  ]);

  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <PageHeader
        title="Items"
        description="Each item has a supplier and a selling price."
      />

      <Card>
        <CardHeader>
          <CardTitle>Add Item</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {error === "duplicate" && (
            <Notice>This supplier already has an item with that name.</Notice>
          )}

          {suppliers.length === 0 ? (
            <p className="text-sm">
              Add a supplier first:{" "}
              <Link href="/suppliers" className="text-primary underline">
                Suppliers
              </Link>
            </p>
          ) : (
            <form
              action={addItem}
              className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_auto]"
            >
              <div className="space-y-2">
                <Label htmlFor="itemName">Item name</Label>
                <Input id="itemName" name="itemName" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="supplierId">Supplier</Label>
                <NativeSelect id="supplierId" name="supplierId" required>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </NativeSelect>
              </div>
              <div className="space-y-2">
                <Label htmlFor="sellingPrice">Selling price (Rs.)</Label>
                <Input
                  id="sellingPrice"
                  name="sellingPrice"
                  type="number"
                  step="0.01"
                  min="0"
                  required
                />
              </div>
              <Button type="submit" className="sm:col-span-2 lg:col-span-1">
                Add item
              </Button>
            </form>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>All Items ({items.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Supplier</TableHead>
                <TableHead className="text-right">Selling price</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((i) => (
                <TableRow key={i.itemCode}>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {i.itemCode}
                  </TableCell>
                  <TableCell className="font-medium">{i.itemName}</TableCell>
                  <TableCell>{i.supplier.name}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatLKR(i.sellingPrice)}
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
