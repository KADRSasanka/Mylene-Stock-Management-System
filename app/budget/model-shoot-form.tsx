"use client";

import { useState, useTransition } from "react";
import { Plus, X } from "lucide-react";
import { addModelShoot } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Notice } from "@/components/ui/notice";

type Payment = "NONE" | "MONEY" | "CLOTHING";
type Row = { stockId: number; qty: string };

const PAYMENT_LABELS: Record<Payment, string> = {
  NONE: "Not paid",
  MONEY: "Money",
  CLOTHING: "Clothing",
};

export function ModelShootForm({
  stocks,
}: {
  stocks: { stockId: number; label: string }[];
}) {
  const firstRow = (): Row => ({ stockId: stocks[0]?.stockId ?? 0, qty: "1" });

  const [name, setName] = useState("");
  const [payment, setPayment] = useState<Payment>("NONE");
  const [amount, setAmount] = useState("");
  const [rows, setRows] = useState<Row[]>([firstRow()]);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null
  );
  const [pending, startTransition] = useTransition();

  const updateRow = (i: number, patch: Partial<Row>) =>
    setRows((r) => r.map((row, idx) => (idx === i ? { ...row, ...patch } : row)));

  const submit = () => {
    startTransition(async () => {
      const res = await addModelShoot({
        name,
        payment,
        amount,
        lines: rows.map((r) => ({ stockId: r.stockId, qty: Number(r.qty) })),
      });
      if (res.ok) {
        setMessage({ ok: true, text: "Model shoot saved." });
        setName("");
        setAmount("");
        setPayment("NONE");
        setRows([firstRow()]);
      } else {
        setMessage({ ok: false, text: res.error });
      }
    });
  };

  return (
    <div className="space-y-5">
      {message && (
        <Notice tone={message.ok ? "success" : "error"}>{message.text}</Notice>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="modelName">Model name</Label>
          <Input
            id="modelName"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label>How was the model paid?</Label>
          <div className="glass-soft flex w-fit rounded-xl p-1">
            {(Object.keys(PAYMENT_LABELS) as Payment[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPayment(p)}
                className={`rounded-lg px-3 py-1.5 text-sm transition-colors duration-300 ease-out ${
                  payment === p
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {PAYMENT_LABELS[p]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {payment === "MONEY" && (
        <div className="max-w-xs space-y-2">
          <Label htmlFor="modelAmount">Amount paid (Rs.)</Label>
          <Input
            id="modelAmount"
            type="number"
            min="0"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>
      )}

      {payment === "CLOTHING" && (
        <div className="glass-soft space-y-2 rounded-2xl p-3">
          {stocks.length === 0 ? (
            <p className="text-sm text-muted-foreground">No stock available.</p>
          ) : (
            <>
              {rows.map((row, i) => (
                <div key={i} className="grid grid-cols-[1fr_90px_40px] gap-2">
                  <NativeSelect
                    aria-label="Clothing item"
                    value={row.stockId}
                    onChange={(e) =>
                      updateRow(i, { stockId: Number(e.target.value) })
                    }
                  >
                    {stocks.map((s) => (
                      <option key={s.stockId} value={s.stockId}>
                        {s.label}
                      </option>
                    ))}
                  </NativeSelect>
                  <Input
                    aria-label="Quantity"
                    type="number"
                    min="1"
                    value={row.qty}
                    onChange={(e) => updateRow(i, { qty: e.target.value })}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Remove row"
                    disabled={rows.length === 1}
                    onClick={() =>
                      setRows((r) => r.filter((_, idx) => idx !== i))
                    }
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
                onClick={() => setRows((r) => [...r, firstRow()])}
              >
                <Plus /> Add item
              </Button>
              <p className="px-1 text-xs text-muted-foreground">
                These pieces leave your stock. Their cost counts as an expense,
                but no cash is spent.
              </p>
            </>
          )}
        </div>
      )}

      <div className="flex justify-end">
        <Button onClick={submit} disabled={pending}>
          {pending ? "Saving..." : "Save model shoot"}
        </Button>
      </div>
    </div>
  );
}