"use client";

import { useState, useTransition } from "react";
import { receiveStock } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const SIZES = ["XS", "S", "M", "L"] as const;
type Size = (typeof SIZES)[number];
type Row = { size: Size; color: string; qty: string };

const emptyRow = (): Row => ({ size: "M", color: "", qty: "" });
const selectClass =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm";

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
    <div className="space-y-4">
      {message && (
        <p
          className={`rounded-md p-3 text-sm ${
            message.ok ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
          }`}
        >
          {message.text}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="item">Item</Label>
          <select
            id="item"
            className={selectClass}
            value={itemCode}
            onChange={(e) => setItemCode(e.target.value)}
          >
            {items.map((i) => (
              <option key={i.itemCode} value={i.itemCode}>
                {i.label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="price">Purchase price (this delivery)</Label>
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

      <div className="space-y-2">
        <Label>Sizes, colors and quantities</Label>
        {rows.map((row, i) => (
          <div key={i} className="grid grid-cols-[90px_1fr_100px_auto] gap-2">
            <select
              className={selectClass}
              value={row.size}
              onChange={(e) => updateRow(i, { size: e.target.value as Size })}
            >
              {SIZES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <Input
              placeholder="Color"
              value={row.color}
              onChange={(e) => updateRow(i, { color: e.target.value })}
            />
            <Input
              type="number"
              min="1"
              placeholder="Qty"
              value={row.qty}
              onChange={(e) => updateRow(i, { qty: e.target.value })}
            />
            <Button
              type="button"
              variant="outline"
              disabled={rows.length === 1}
              onClick={() => setRows((r) => r.filter((_, idx) => idx !== i))}
            >
              ✕
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          onClick={() => setRows((r) => [...r, emptyRow()])}
        >
          + Add row
        </Button>
      </div>

      <Button onClick={submit} disabled={pending}>
        {pending ? "Saving..." : "Receive stock"}
      </Button>
    </div>
  );
}