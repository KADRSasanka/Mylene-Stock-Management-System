"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";
import { createSale } from "./actions";
import { formatLKR } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Notice } from "@/components/ui/notice";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const SIZES = ["XS", "S", "M", "L"] as const;
type Size = (typeof SIZES)[number];

export type Option = {
  stockId: number;
  itemCode: string;
  itemName: string;
  label: string;
  size: Size;
  color: string;
  quantity: number;
  price: string;
};

export function SalesForm({ options }: { options: Option[] }) {
  const router = useRouter();
  const [itemSel, setItemSel] = useState("");
  const [sizeSel, setSizeSel] = useState("");
  const [stockSel, setStockSel] = useState<number | null>(null);
  const [qty, setQty] = useState("1");
  const [cart, setCart] = useState<{ stockId: number; qty: number }[]>([]);
  const [contact, setContact] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Dropdowns narrow down: item -> sizes in stock -> colors in stock
  const items = options.filter(
    (o, i, arr) => arr.findIndex((x) => x.itemCode === o.itemCode) === i
  );
  const itemCode = items.some((i) => i.itemCode === itemSel)
    ? itemSel
    : items[0]?.itemCode;
  const forItem = options.filter((o) => o.itemCode === itemCode);
  const sizes = SIZES.filter((s) => forItem.some((o) => o.size === s));
  const size = sizes.includes(sizeSel as Size) ? (sizeSel as Size) : sizes[0];
  const colors = forItem.filter((o) => o.size === size);
  const selected = colors.find((c) => c.stockId === stockSel) ?? colors[0];

  const byId = new Map(options.map((o) => [o.stockId, o]));
  const inCart = (id: number) => cart.find((c) => c.stockId === id)?.qty ?? 0;
  const grandTotal = cart.reduce(
    (sum, l) => sum + Number(byId.get(l.stockId)!.price) * l.qty,
    0
  );

  const addToCart = () => {
    setError(null);
    const n = Number(qty);
    if (!selected || !Number.isInteger(n) || n < 1) {
      return setError("Enter a valid quantity.");
    }
    const available = selected.quantity - inCart(selected.stockId);
    if (n > available) {
      return setError(`Only ${available} left for this size and color.`);
    }
    setCart((c) =>
      c.some((l) => l.stockId === selected.stockId)
        ? c.map((l) =>
            l.stockId === selected.stockId ? { ...l, qty: l.qty + n } : l
          )
        : [...c, { stockId: selected.stockId, qty: n }]
    );
    setQty("1");
  };

  const complete = () => {
    setError(null);
    startTransition(async () => {
      const res = await createSale({ customerContactNo: contact, lines: cart });
      if (res.ok) router.push(`/sales/${res.saleId}`);
      else setError(res.error);
    });
  };

  return (
    <div className="space-y-6">
      {error && <Notice>{error}</Notice>}

      <section className="space-y-3">
        <h3 className="text-sm font-medium">Pick a piece</h3>
        <div className="glass-soft grid gap-3 rounded-2xl p-4 sm:grid-cols-2 lg:grid-cols-[1.6fr_0.8fr_1.4fr_0.7fr_auto] lg:items-end">
          <div className="space-y-2">
            <Label>Item</Label>
            <NativeSelect
              value={itemCode}
              onChange={(e) => setItemSel(e.target.value)}
            >
              {items.map((i) => (
                <option key={i.itemCode} value={i.itemCode}>
                  {i.label}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="space-y-2">
            <Label>Size</Label>
            <NativeSelect
              value={size}
              onChange={(e) => setSizeSel(e.target.value)}
            >
              {sizes.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </NativeSelect>
          </div>
          <div className="space-y-2">
            <Label>Color</Label>
            <NativeSelect
              value={selected?.stockId}
              onChange={(e) => setStockSel(Number(e.target.value))}
            >
              {colors.map((c) => (
                <option key={c.stockId} value={c.stockId}>
                  {c.color} ({c.quantity - inCart(c.stockId)} left)
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="space-y-2">
            <Label>Qty</Label>
            <Input
              type="number"
              min="1"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
            />
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={addToCart}
            className="sm:col-span-2 lg:col-span-1"
          >
            <Plus /> Add
          </Button>
        </div>
      </section>

      {cart.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-sm font-medium">Cart</h3>
          <div className="glass-soft rounded-2xl p-2">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item</TableHead>
                  <TableHead>Size</TableHead>
                  <TableHead>Color</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                  <TableHead className="text-right">Price</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {cart.map((l) => {
                  const o = byId.get(l.stockId)!;
                  return (
                    <TableRow key={l.stockId}>
                      <TableCell>
                        <span className="font-medium">{o.itemName}</span>{" "}
                        <span className="font-mono text-xs text-muted-foreground">
                          ({o.itemCode})
                        </span>
                      </TableCell>
                      <TableCell>{o.size}</TableCell>
                      <TableCell>{o.color}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {l.qty}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatLKR(o.price)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatLKR(Number(o.price) * l.qty)}
                      </TableCell>
                      <TableCell>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label="Remove from cart"
                          onClick={() =>
                            setCart((c) =>
                              c.filter((x) => x.stockId !== l.stockId)
                            )
                          }
                        >
                          <X />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </section>
      )}

      <section className="glass-soft grid gap-4 rounded-2xl p-4 sm:grid-cols-[1fr_auto_auto] sm:items-end">
        <div className="space-y-2">
          <Label htmlFor="contact">Customer contact number</Label>
          <Input
            id="contact"
            type="tel"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
          />
        </div>
        <div className="sm:text-right">
          <div className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
            Grand total
          </div>
          <div className="font-heading text-3xl font-semibold tabular-nums">
            {formatLKR(grandTotal)}
          </div>
        </div>
        <Button
          size="lg"
          onClick={complete}
          disabled={pending || cart.length === 0}
        >
          {pending ? "Saving..." : "Complete sale"}
        </Button>
      </section>
    </div>
  );
}
