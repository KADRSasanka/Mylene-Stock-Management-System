"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeftRight, ExternalLink, LogOut, Ruler, Users, Wallet } from "lucide-react";
import { logout } from "@/app/login/actions";
import Link from "next/link";
import { canAccess, canUseSizeChart, ROLE_LABEL, type Role } from "@/lib/permissions";

function Avatar({
    name,
    url,
    className,
}: {
    name: string;
    url?: string | null;
    className: string;
}) {
    if (url) {
        return (
            // eslint-disable-next-line @next/next/no-img-element
            <img
                src={url}
                alt=""
                referrerPolicy="no-referrer"
                className={`${className} rounded-full object-cover ring-1 ring-primary/30`}
            />
        );
    }
    return (
        <span
            className={`${className} flex items-center justify-center rounded-full bg-primary/15 font-medium text-primary uppercase ring-1 ring-primary/30`}
        >
            {name.charAt(0)}
        </span>
    );
}

const sizeChartUrl = process.env.NEXT_PUBLIC_SIZE_CHART_URL;

export function UserMenu({
    name,
    email,
    avatarUrl,
    role,
    employeeCode,
}: {
    name: string;
    email?: string | null;
    avatarUrl?: string | null;
    role?: Role | null;
    employeeCode?: string | null;
}) {
    const showSizeChart = !!sizeChartUrl && canUseSizeChart(role);
    const showBudget = canAccess(role, "budget");
    const showStaff = canAccess(role, "staff");
    const [open, setOpen] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);

    // Close on outside click or Escape
    useEffect(() => {
        if (!open) return;
        const onDown = (e: MouseEvent) => {
            if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
        };
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                setOpen(false);
                buttonRef.current?.focus();
            }
        };
        document.addEventListener("mousedown", onDown);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("mousedown", onDown);
            document.removeEventListener("keydown", onKey);
        };
    }, [open]);

    return (
        <div ref={rootRef} className="relative">
            <button
                ref={buttonRef}
                type="button"
                aria-haspopup="menu"
                aria-expanded={open}
                onClick={() => setOpen((o) => !o)}
                className="flex items-center gap-2.5 rounded-full py-1 pr-1.5 pl-3 transition-colors duration-300 ease-out outline-none hover:bg-surface-hover focus-visible:ring-3 focus-visible:ring-ring/40 md:pl-3.5"
            >
                <span className="hidden max-w-32 truncate text-sm capitalize md:block">
                    {name}
                </span>
                <Avatar name={name} url={avatarUrl} className="size-9 text-sm" />
            </button>

            <div
                role="menu"
                aria-hidden={!open}
                className={`absolute top-full right-0 z-50 mt-3 w-72 origin-top-right rounded-2xl border border-glass-border bg-popover p-2 shadow-2xl shadow-black/50 transition-[opacity,transform,visibility] duration-200 ease-out ${open
                    ? "visible translate-y-0 scale-100 opacity-100"
                    : "invisible -translate-y-1 scale-95 opacity-0"
                    }`}
            >
                {/* Profile header: picture left, name and email stacked right */}
                <div className="flex items-center gap-3 px-2.5 py-2.5">
                    <Avatar name={name} url={avatarUrl} className="size-11 text-base" />
                    <div className="min-w-0">
                        <div className="truncate text-sm font-medium capitalize">
                            {name}
                        </div>
                        {email && (
                            <div className="truncate text-xs text-muted-foreground">
                                {email}
                            </div>
                        )}
                        {role && (
                            <div className="mt-1.5 inline-flex rounded-full bg-primary/15 px-2 py-0.5 text-[0.65rem] font-medium tracking-wide text-primary uppercase">
                                {employeeCode ? `${employeeCode} · ` : ""}
                                {ROLE_LABEL[role]}
                            </div>
                        )}
                    </div>
                </div>

                {/* <Link
                    href="/budget"
                    role="menuitem"
                    onClick={() => setOpen(false)}
                    className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm transition-colors duration-200 ease-out outline-none hover:bg-surface-hover focus-visible:bg-surface-hover"
                >
                    <Wallet className="size-4 text-muted-foreground" />
                    Budget
                </Link> */}

                <div className="my-1.5 h-px bg-line" />

                {(showBudget || showStaff || showSizeChart) && (
                    <>
                        {showBudget && (
                            <Link
                                href="/budget"
                                role="menuitem"
                                onClick={() => setOpen(false)}
                                className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm transition-colors duration-200 ease-out outline-none hover:bg-surface-hover focus-visible:bg-surface-hover"
                            >
                                <Wallet className="size-4 text-muted-foreground" />
                                Budget
                            </Link>
                        )}
                        {showSizeChart && (
                            <a
                                href={sizeChartUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                role="menuitem"
                                className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm transition-colors duration-200 ease-out outline-none hover:bg-surface-hover focus-visible:bg-surface-hover"
                            >
                                <Ruler className="size-4 text-muted-foreground" />
                                Size chart maker
                                <ExternalLink className="ml-auto size-3.5 text-muted-foreground" />
                            </a>
                        )}
                        {showStaff && (
                            <Link
                                href="/staff"
                                role="menuitem"
                                onClick={() => setOpen(false)}
                                className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm transition-colors duration-200 ease-out outline-none hover:bg-surface-hover focus-visible:bg-surface-hover"
                            >
                                <Users className="size-4 text-muted-foreground" />
                                Staff
                            </Link>
                        )}
                        <div className="my-1.5 h-px bg-line" />
                    </>
                )}

                <form action={logout}>
                    <button
                        type="submit"
                        role="menuitem"
                        className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm transition-colors duration-200 ease-out outline-none hover:bg-surface-hover focus-visible:bg-surface-hover"
                    >
                        <ArrowLeftRight className="size-4 text-muted-foreground" />
                        Switch user
                    </button>
                </form>
                <form action={logout}>
                    <button
                        type="submit"
                        role="menuitem"
                        className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm transition-colors duration-200 ease-out outline-none hover:bg-surface-hover focus-visible:bg-surface-hover"
                    >
                        <LogOut className="size-4 text-muted-foreground" />
                        Sign out
                    </button>
                </form>
            </div>
        </div>
    );
}