"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createSale } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

const selectClass =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm";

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
    <div className="space-y-4">
      {error && (
        <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>
      )}

      <div className="grid gap-3 sm:grid-cols-5">
        <div className="space-y-2">
          <Label>Item</Label>
          <select
            className={selectClass}
            value={itemCode}
            onChange={(e) => setItemSel(e.target.value)}
          >
            {items.map((i) => (
              <option key={i.itemCode} value={i.itemCode}>
                {i.label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <Label>Size</Label>
          <select
            className={selectClass}
            value={size}
            onChange={(e) => setSizeSel(e.target.value)}
          >
            {sizes.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <Label>Color</Label>
          <select
            className={selectClass}
            value={selected?.stockId}
            onChange={(e) => setStockSel(Number(e.target.value))}
          >
            {colors.map((c) => (
              <option key={c.stockId} value={c.stockId}>
                {c.color} ({c.quantity - inCart(c.stockId)} left)
              </option>
            ))}
          </select>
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
        <div className="flex items-end">
          <Button type="button" variant="outline" onClick={addToCart}>
            + Add
          </Button>
        </div>
      </div>

      {cart.length > 0 && (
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
                    {o.itemName}{" "}
                    <span className="font-mono text-xs">({o.itemCode})</span>
                  </TableCell>
                  <TableCell>{o.size}</TableCell>
                  <TableCell>{o.color}</TableCell>
                  <TableCell className="text-right">{l.qty}</TableCell>
                  <TableCell className="text-right">{o.price}</TableCell>
                  <TableCell className="text-right">
                    {(Number(o.price) * l.qty).toFixed(2)}
                  </TableCell>
                  <TableCell>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setCart((c) => c.filter((x) => x.stockId !== l.stockId))
                      }
                    >
                      ✕
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
            <TableRow>
              <TableCell colSpan={5} className="text-right font-semibold">
                Grand total
              </TableCell>
              <TableCell className="text-right font-semibold">
                {grandTotal.toFixed(2)}
              </TableCell>
              <TableCell />
            </TableRow>
          </TableBody>
        </Table>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="contact">Customer contact number</Label>
          <Input
            id="contact"
            type="tel"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
          />
        </div>
        <div className="flex items-end">
          <Button onClick={complete} disabled={pending || cart.length === 0}>
            {pending ? "Saving..." : "Complete sale"}
          </Button>
        </div>
      </div>
    </div>
  );
}