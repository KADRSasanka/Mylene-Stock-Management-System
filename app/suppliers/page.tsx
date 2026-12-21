import { prisma } from "@/lib/prisma";
import { addSupplier } from "./actions";
import { PageHeader } from "@/components/page-header";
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
import { requireAccess } from "@/lib/auth";

export const dynamic = "force-dynamic"; // always read fresh data

export default async function SuppliersPage() {
  await requireAccess("suppliers");
  const suppliers = await prisma.supplier.findMany({
    orderBy: { id: "desc" },
  });

  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <PageHeader
        title="Suppliers"
        description="The people and shops you buy stock from."
      />

      <Card>
        <CardHeader>
          <CardTitle>Add Supplier</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            action={addSupplier}
            className="grid items-end gap-4 sm:grid-cols-[1fr_1fr_auto]"
          >
            <div className="space-y-2">
              <Label htmlFor="name">Supplier name</Label>
              <Input id="name" name="name" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="contactNo">Contact number</Label>
              <Input id="contactNo" name="contactNo" type="tel" required />
            </div>
            <Button type="submit">Add supplier</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>All Suppliers ({suppliers.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Contact</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {suppliers.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="text-muted-foreground">{s.id}</TableCell>
                  <TableCell className="font-medium">{s.name}</TableCell>
                  <TableCell>{s.contactNo}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </main>
  );
}
