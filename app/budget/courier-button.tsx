"use client";

import { useRef, useState, useTransition } from "react";
import { Pencil, Truck } from "lucide-react";
import { updateCourier } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Notice } from "@/components/ui/notice";

export function CourierButton({
  receiptId,
  title,
  amount,
  note,
}: {
  receiptId: number;
  title: string; // e.g. "Waist Gathered Top · 12/12/2026"
  amount: string; // current charge, e.g. "350.00"
  note: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [amountVal, setAmountVal] = useState(amount);
  const [noteVal, setNoteVal] = useState(note);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const hasCharge = Number(amount) > 0 || note !== "";

  const open = () => {
    setAmountVal(Number(amount) > 0 ? amount : "");
    setNoteVal(note);
    setError(null);
    dialogRef.current?.showModal();
  };

  const submit = () => {
    setError(null);
    startTransition(async () => {
      const res = await updateCourier({
        receiptId,
        amount: amountVal,
        note: noteVal,
      });
      if (res.ok) dialogRef.current?.close();
      else setError(res.error);
    });
  };

  return (
    <>
      <Button type="button" variant="ghost" size="sm" onClick={open}>
        {hasCharge ? <Pencil /> : <Truck />}
        {hasCharge ? "Edit" : "Add courier"}
      </Button>

      <dialog
        ref={dialogRef}
        className="m-auto w-full max-w-md rounded-3xl border border-glass-border bg-popover p-0 text-foreground shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="space-y-5 p-6"
        >
          <div className="space-y-1">
            <h2 className="font-heading text-2xl font-semibold">
              Courier charge
            </h2>
            <p className="text-sm text-muted-foreground">{title}</p>
          </div>

          {error && <Notice>{error}</Notice>}

          <div className="space-y-2">
            <Label htmlFor={`cr-amount-${receiptId}`}>Charge (Rs.)</Label>
            <Input
              id={`cr-amount-${receiptId}`}
              type="number"
              min="0"
              step="0.01"
              value={amountVal}
              onChange={(e) => setAmountVal(e.target.value)}
              placeholder="0.00"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor={`cr-note-${receiptId}`}>Description / notes</Label>
            <textarea
              id={`cr-note-${receiptId}`}
              value={noteVal}
              onChange={(e) => setNoteVal(e.target.value)}
              rows={3}
              placeholder="e.g. Pronto courier, waybill 12345"
              className="w-full rounded-xl border border-input bg-surface px-3 py-2 text-sm shadow-xs outline-none transition-[color,background-color,border-color,box-shadow] duration-300 ease-out placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => dialogRef.current?.close()}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving..." : "Save"}
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}