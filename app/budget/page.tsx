import { prisma } from "@/lib/prisma";
import { getBudget } from "@/lib/budget";
import { formatLKR } from "@/lib/format";
import {
    addCapital,
    addExpense,
    deleteCapital,
    deleteExpense,
} from "./actions";
import { ModelShootForm } from "./model-shoot-form";
import { DeleteButton } from "./delete-button";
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

const CATEGORIES = [
    ["PACKAGING", "Packaging"],
    ["TRANSPORT", "Transport"],
    ["ADVERTISING", "Advertising"],
    ["MODEL", "Model"],
    ["EQUIPMENT", "Equipment (hangers, etc.)"],
    ["OTHER", "Other"],
] as const;
const CATEGORY_LABEL: Record<string, string> = Object.fromEntries(CATEGORIES);

const fmtDate = (d: Date) =>
    d.toLocaleDateString("en-GB", { timeZone: "Asia/Colombo" });

function Tile({
    label,
    value,
    tone,
    small,
}: {
    label: string;
    value: number;
    tone?: "auto";
    small?: boolean;
}) {
    const color =
        tone === "auto"
            ? value < 0
                ? "text-rose-300"
                : "text-emerald-300"
            : "";
    return (
        <div className={`glass rounded-2xl ${small ? "p-4" : "p-5"}`}>
            <div className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                {label}
            </div>
            <div
                className={`mt-1 font-heading font-semibold tabular-nums ${small ? "text-2xl" : "text-4xl"
                    } ${color}`}
            >
                {formatLKR(value)}
            </div>
        </div>
    );
}

export default async function BudgetPage({
    searchParams,
}: {
    searchParams: Promise<{ error?: string }>;
}) {

    await requireAccess("budget");
    const { error } = await searchParams;

    const [{ capital, expenses, receipts, pieces, totals }, stocks] =
        await Promise.all([
            getBudget(),
            prisma.itemStock.findMany({
                where: { quantity: { gt: 0 } },
                include: { item: true },
                orderBy: { item: { itemName: "asc" } },
            }),
        ]);

    const byCategory = new Map<string, number>();
    for (const e of expenses) {
        byCategory.set(e.category, (byCategory.get(e.category) ?? 0) + Number(e.total));
    }

    return (
        <main className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 sm:px-6">
            <PageHeader
                title="Budget"
                description="Where the money is, what's on the shelf, and whether Mylene is making a profit."
            />

            {error === "capital" && (
                <Notice>Enter a capital amount greater than zero.</Notice>
            )}
            {error === "expense" && (
                <Notice>
                    Check the expense: a category, description, quantity and cost are
                    needed.
                </Notice>
            )}

            <div className="grid gap-4 sm:grid-cols-3">
                <Tile label="Cash on hand" value={totals.cash} tone="auto" />
                <Tile label="Stock value (at cost)" value={totals.stockValue} />
                <Tile label="Profit so far" value={totals.profit} tone="auto" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Tile small label="Capital put in" value={totals.capital} />
                <Tile small label="Sales income" value={totals.sales} />
                <Tile small label="Stock bought" value={totals.purchases} />
                <Tile small label="Other expenses" value={totals.expenses} />
            </div>
            <p className="text-xs text-muted-foreground">
                Cash = capital + sales − stock bought − cash expenses. Profit = sales −
                cost of the pieces sold − all expenses. Clothing given to models counts
                as an expense at cost, not as cash.
            </p>

            {byCategory.size > 0 && (
                <div className="flex flex-wrap gap-2">
                    {CATEGORIES.filter(([k]) => byCategory.has(k)).map(([k, label]) => (
                        <span
                            key={k}
                            className="glass-soft rounded-full px-3 py-1 text-xs"
                        >
                            {label}:{" "}
                            <span className="font-medium tabular-nums">
                                {formatLKR(byCategory.get(k)!)}
                            </span>
                        </span>
                    ))}
                </div>
            )}

            <div className="grid gap-6 lg:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle>Add capital</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form action={addCapital} className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-2">
                                <Label htmlFor="cap-amount">Amount (Rs.)</Label>
                                <Input
                                    id="cap-amount"
                                    name="amount"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="cap-date">Date (optional)</Label>
                                <Input id="cap-date" name="date" type="date" />
                            </div>
                            <div className="space-y-2 sm:col-span-2">
                                <Label htmlFor="cap-note">Note</Label>
                                <Input
                                    id="cap-note"
                                    name="note"
                                    placeholder="e.g. Starting capital"
                                />
                            </div>
                            <Button type="submit" className="sm:col-span-2">
                                Add capital
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Add expense</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form action={addExpense} className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-2">
                                <Label htmlFor="exp-category">Category</Label>
                                <NativeSelect id="exp-category" name="category" required>
                                    {CATEGORIES.map(([k, label]) => (
                                        <option key={k} value={k}>
                                            {label}
                                        </option>
                                    ))}
                                </NativeSelect>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="exp-date">Date (optional)</Label>
                                <Input id="exp-date" name="date" type="date" />
                            </div>
                            <div className="space-y-2 sm:col-span-2">
                                <Label htmlFor="exp-desc">Description</Label>
                                <Input
                                    id="exp-desc"
                                    name="description"
                                    placeholder="e.g. Poly mailer bags"
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="exp-qty">Quantity</Label>
                                <Input
                                    id="exp-qty"
                                    name="qty"
                                    type="number"
                                    min="1"
                                    defaultValue="1"
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="exp-unit">Price per piece (Rs.)</Label>
                                <Input
                                    id="exp-unit"
                                    name="unitCost"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    required
                                />
                            </div>
                            <Button type="submit" className="sm:col-span-2">
                                Add expense
                            </Button>
                        </form>
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Model shoot</CardTitle>
                </CardHeader>
                <CardContent>
                    <ModelShootForm
                        stocks={stocks.map((s) => ({
                            stockId: s.id,
                            label: `${s.item.itemName} · ${s.size} · ${s.color} (${s.quantity} left)`,
                        }))}
                    />
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Expenses ({expenses.length})</CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Date</TableHead>
                                <TableHead>Category</TableHead>
                                <TableHead>Description</TableHead>
                                <TableHead className="text-right">Qty</TableHead>
                                <TableHead className="text-right">Each</TableHead>
                                <TableHead className="text-right">Total</TableHead>
                                <TableHead>Paid by</TableHead>
                                <TableHead />
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {expenses.map((e) => (
                                <TableRow key={e.id}>
                                    <TableCell className="text-muted-foreground">
                                        {fmtDate(e.spentAt)}
                                    </TableCell>
                                    <TableCell>{CATEGORY_LABEL[e.category]}</TableCell>
                                    <TableCell className="max-w-64 truncate" title={e.description}>
                                        {e.description}
                                    </TableCell>
                                    <TableCell className="text-right tabular-nums">{e.qty}</TableCell>
                                    <TableCell className="text-right tabular-nums">
                                        {formatLKR(e.unitCost)}
                                    </TableCell>
                                    <TableCell className="text-right font-medium tabular-nums">
                                        {formatLKR(e.total)}
                                    </TableCell>
                                    <TableCell>
                                        <span className="glass-soft rounded-full px-2.5 py-0.5 text-xs">
                                            {e.stockId ? "Clothing" : "Cash"}
                                        </span>
                                    </TableCell>
                                    <TableCell>
                                        <DeleteButton
                                            action={deleteExpense}
                                            id={e.id}
                                            message={
                                                e.stockId
                                                    ? "Delete this entry? The pieces go back into stock."
                                                    : "Delete this expense?"
                                            }
                                        />
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            <div className="grid gap-6 lg:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle>Stock bought</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Item</TableHead>
                                    <TableHead className="text-right">Pcs</TableHead>
                                    <TableHead className="text-right">Each</TableHead>
                                    <TableHead className="text-right">Total</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {receipts.map((r) => (
                                    <TableRow key={r.id}>
                                        <TableCell className="text-muted-foreground">
                                            {fmtDate(r.receivedAt)}
                                        </TableCell>
                                        <TableCell>{r.item.itemName}</TableCell>
                                        <TableCell className="text-right tabular-nums">
                                            {pieces(r)}
                                        </TableCell>
                                        <TableCell className="text-right tabular-nums">
                                            {formatLKR(r.purchasePrice)}
                                        </TableCell>
                                        <TableCell className="text-right tabular-nums">
                                            {formatLKR(r.purchasePrice.mul(pieces(r)))}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Capital</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Note</TableHead>
                                    <TableHead className="text-right">Amount</TableHead>
                                    <TableHead />
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {capital.map((c) => (
                                    <TableRow key={c.id}>
                                        <TableCell className="text-muted-foreground">
                                            {fmtDate(c.addedAt)}
                                        </TableCell>
                                        <TableCell>{c.note || "-"}</TableCell>
                                        <TableCell className="text-right tabular-nums">
                                            {formatLKR(c.amount)}
                                        </TableCell>
                                        <TableCell>
                                            <DeleteButton
                                                action={deleteCapital}
                                                id={c.id}
                                                message="Delete this capital entry?"
                                            />
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </main>
    );
}