"use client";

import { useRef, useState, useTransition } from "react";
import { Undo2 } from "lucide-react";
import { revokeSale, revokeSaleWithAuth } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Notice } from "@/components/ui/notice";

export function RevokeSaleButton({
  saleId,
  direct,
}: {
  saleId: number;
  direct: boolean; // true = Admin/Manager/Officer, false = needs an admin's login
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const open = () => {
    setError(null);
    dialogRef.current?.showModal();
  };
  const close = () => {
    setPassword("");
    dialogRef.current?.close();
  };

  const submit = () => {
    setError(null);
    startTransition(async () => {
      const res = direct
        ? await revokeSale({ saleId, reason })
        : await revokeSaleWithAuth({ saleId, reason, email, password });
      if (res.ok) {
        setReason("");
        setEmail("");
        close();
      } else {
        setError(res.error);
        setPassword("");
      }
    });
  };

  return (
    <>
      <Button type="button" variant="ghost" size="sm" onClick={open}>
        <Undo2 /> Revoke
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
              {direct ? `Revoke sale #${saleId}?` : "Authorization needed"}
            </h2>
            <p className="whitespace-pre-line text-sm text-muted-foreground">
              {direct
                ? "The sale is cancelled and its pieces go back into stock."
                : `An admin must approve revoking sale #${saleId}. \nAsk them to enter their email and password.`}
            </p>
          </div>

          {error && <Notice>{error}</Notice>}

          {!direct && (
            <>
              <div className="space-y-2">
                <Label htmlFor={`rv-email-${saleId}`}>Admin email</Label>
                <Input
                  id={`rv-email-${saleId}`}
                  type="email"
                  autoComplete="off"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor={`rv-pw-${saleId}`}>Password</Label>
                <Input
                  id={`rv-pw-${saleId}`}
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </>
          )}

          <div className="space-y-2">
            <Label htmlFor={`rv-reason-${saleId}`}>Reason (optional)</Label>
            <Input
              id={`rv-reason-${saleId}`}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Customer returned the item"
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={close}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Checking..." : direct ? "Revoke sale" : "Authorize and revoke"}
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}