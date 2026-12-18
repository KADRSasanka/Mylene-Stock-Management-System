"use client";

import { useState, useTransition } from "react";
import { Plus, X } from "lucide-react";
import { receiveStock } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Notice } from "@/components/ui/notice";

const SIZES = ["XS", "S", "M", "L"] as const;
type Size = (typeof SIZES)[number];
type Row = { size: Size; color: string; qty: string };

const emptyRow = (): Row => ({ size: "M", color: "", qty: "" });

export function ReceivingForm({
  items,
}: {
  items: { itemCode: string; label: string }[];
}) {
  const [itemCode, setItemCode] = useState(items[0]?.itemCode ?? "");
  const [price, setPrice] = useState("");
  const [rows, setRows] = useState<Row[]>([emptyRow()]);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null
  );
  const [pending, startTransition] = useTransition();

  const updateRow = (i: number, patch: Partial<Row>) =>
    setRows((r) => r.map((row, idx) => (idx === i ? { ...row, ...patch } : row)));

  const totalPieces = rows.reduce((sum, r) => sum + (Number(r.qty) || 0), 0);

  const submit = () => {
    startTransition(async () => {
      const res = await receiveStock({
        itemCode,
        purchasePrice: price,
        lines: rows.map((r) => ({
          size: r.size,
          color: r.color,
          qty: Number(r.qty),
        })),
      });
      if (res.ok) {
        setMessage({ ok: true, text: "Stock received." });
        setPrice("");
        setRows([emptyRow()]);
      } else {
        setMessage({ ok: false, text: res.error ?? "Something went wrong." });
      }
    });
  };

  return (
    <div className="space-y-6">
      {message && (
        <Notice tone={message.ok ? "success" : "error"}>{message.text}</Notice>
      )}

      <section className="space-y-3">
        <h3 className="text-sm font-medium text-foreground">Delivery details</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="item">Item</Label>
            <NativeSelect
              id="item"
              value={itemCode}
              onChange={(e) => setItemCode(e.target.value)}
            >
              {items.map((i) => (
                <option key={i.itemCode} value={i.itemCode}>
                  {i.label}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="space-y-2">
            <Label htmlFor="price">Purchase price, this delivery (Rs.)</Label>
            <Input
              id="price"
              type="number"
              step="0.01"
              min="0"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-foreground">
            Sizes, colors and quantities
          </h3>
          <span className="glass-soft rounded-full px-3 py-1 text-xs font-medium">
            {totalPieces} pieces
          </span>
        </div>

        <div className="glass-soft space-y-2 rounded-2xl p-3">
          <div className="hidden grid-cols-[100px_1fr_110px_40px] gap-2 px-1 text-xs font-medium tracking-wider text-muted-foreground uppercase sm:grid">
            <span>Size</span>
            <span>Color</span>
            <span>Qty</span>
            <span />
          </div>
          {rows.map((row, i) => (
            <div
              key={i}
              className="grid grid-cols-[90px_1fr_90px_40px] gap-2 sm:grid-cols-[100px_1fr_110px_40px]"
            >
              <NativeSelect
                aria-label="Size"
                value={row.size}
                onChange={(e) => updateRow(i, { size: e.target.value as Size })}
              >
                {SIZES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </NativeSelect>
              <Input
                aria-label="Color"
                placeholder="e.g. Rose pink"
                value={row.color}
                onChange={(e) => updateRow(i, { color: e.target.value })}
              />
              <Input
                aria-label="Quantity"
                type="number"
                min="1"
                placeholder="Qty"
                value={row.qty}
                onChange={(e) => updateRow(i, { qty: e.target.value })}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Remove row"
                disabled={rows.length === 1}
                onClick={() => setRows((r) => r.filter((_, idx) => idx !== i))}
              >
                <X />
              </Button>
            </div>
          ))}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-primary"
            onClick={() => setRows((r) => [...r, emptyRow()])}
          >
            <Plus /> Add row
          </Button>
        </div>
      </section>

      <div className="flex justify-end">
        <Button size="lg" onClick={submit} disabled={pending}>
          {pending ? "Saving..." : "Receive stock"}
        </Button>
      </div>
    </div>
  );
}
