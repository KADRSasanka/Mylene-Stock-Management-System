import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { addItem } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

export default async function ItemsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  const [suppliers, items] = await Promise.all([
    prisma.supplier.findMany({ orderBy: { name: "asc" } }),
    prisma.item.findMany({
      include: { supplier: true },
      orderBy: { itemCode: "desc" },
    }),
  ]);

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-6">
      <h1 className="text-2xl font-semibold">Items</h1>

      <Card>
        <CardHeader>
          <CardTitle>Add item</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {error === "duplicate" && (
            <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">
              This supplier already has an item with that name.
            </p>
          )}

          {suppliers.length === 0 ? (
            <p className="text-sm">
              Add a supplier first:{" "}
              <Link href="/suppliers" className="underline">
                Suppliers
              </Link>
            </p>
          ) : (
            <form action={addItem} className="grid gap-4 sm:grid-cols-4">
              <div className="space-y-2">
                <Label htmlFor="itemName">Item name</Label>
                <Input id="itemName" name="itemName" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="supplierId">Supplier</Label>
                <select
                  id="supplierId"
                  name="supplierId"
                  required
                  className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                >
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="sellingPrice">Selling price</Label>
                <Input
                  id="sellingPrice"
                  name="sellingPrice"
                  type="number"
                  step="0.01"
                  min="0"
                  required
                />
              </div>
              <div className="flex items-end">
                <Button type="submit">Add</Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>All items ({items.length})</CardTitle>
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
                  <TableCell className="font-mono">{i.itemCode}</TableCell>
                  <TableCell>{i.itemName}</TableCell>
                  <TableCell>{i.supplier.name}</TableCell>
                  <TableCell className="text-right">
                    {i.sellingPrice.toFixed(2)}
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