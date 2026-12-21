import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const zero = () => new Prisma.Decimal(0);
const sum = (xs: Prisma.Decimal[]) => xs.reduce((a, b) => a.add(b), zero());

type ReceiptWithLines = {
    itemCode: string;
    purchasePrice: Prisma.Decimal;
    lines: { qty: number }[];
};

// Average purchase price per piece, per item, across all deliveries
function costMap(receipts: ReceiptWithLines[]) {
    const acc = new Map<string, { cost: Prisma.Decimal; qty: number }>();
    for (const r of receipts) {
        const q = r.lines.reduce((s, l) => s + l.qty, 0);
        const a = acc.get(r.itemCode) ?? { cost: zero(), qty: 0 };
        a.cost = a.cost.add(r.purchasePrice.mul(q));
        a.qty += q;
        acc.set(r.itemCode, a);
    }
    const out = new Map<string, Prisma.Decimal>();
    acc.forEach((a, code) => out.set(code, a.qty ? a.cost.div(a.qty) : zero()));
    return out;
}

export async function avgCostByItem(
    db: Pick<Prisma.TransactionClient, "stockReceipt"> = prisma
) {
    const receipts = await db.stockReceipt.findMany({ include: { lines: true } });
    return costMap(receipts);
}

export async function getBudget() {
    const [capital, expenses, receipts, sales, saleItems] = await Promise.all([
        prisma.capitalEntry.findMany({ orderBy: { addedAt: "desc" } }),
        prisma.expense.findMany({ orderBy: { spentAt: "desc" } }),
        prisma.stockReceipt.findMany({
            include: { lines: true, item: true },
            orderBy: { receivedAt: "desc" },
        }),
        prisma.sale.findMany({
            where: { status: "COMPLETED" },
            select: { grandTotal: true },
        }),
        prisma.saleItem.findMany({
            where: { sale: { status: "COMPLETED" } },
            select: { qty: true, stock: { select: { itemCode: true } } },
        }),
    ]);

    const costs = costMap(receipts);
    const pieces = (r: ReceiptWithLines) => r.lines.reduce((s, l) => s + l.qty, 0);

    const capitalTotal = sum(capital.map((c) => c.amount));
    const purchases = sum(receipts.map((r) => r.purchasePrice.mul(pieces(r))));
    const salesIncome = sum(sales.map((s) => s.grandTotal));
    const cogs = sum(
        saleItems.map((i) => (costs.get(i.stock.itemCode) ?? zero()).mul(i.qty))
    );
    const cashExpenses = sum(
        expenses.filter((e) => e.stockId === null).map((e) => e.total)
    );
    const clothingExpenses = sum(
        expenses.filter((e) => e.stockId !== null).map((e) => e.total)
    );

    const n = (d: Prisma.Decimal) => d.toNumber();
    return {
        capital,
        expenses,
        receipts,
        pieces,
        totals: {
            capital: n(capitalTotal),
            purchases: n(purchases),
            sales: n(salesIncome),
            expenses: n(cashExpenses.add(clothingExpenses)),
            cash: n(capitalTotal.add(salesIncome).sub(purchases).sub(cashExpenses)),
            stockValue: n(purchases.sub(cogs).sub(clothingExpenses)),
            profit: n(
                salesIncome.sub(cogs).sub(cashExpenses).sub(clothingExpenses)
            ),
        },
    };
}