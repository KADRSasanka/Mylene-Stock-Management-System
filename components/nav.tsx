"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/app/login/actions";
import { Button } from "@/components/ui/button";

const links = [
  { href: "/stock", label: "Stock" },
  { href: "/suppliers", label: "Suppliers" },
  { href: "/items", label: "Items" },
  { href: "/receiving", label: "Receive" },
  { href: "/sales", label: "Sales" },
];

export function Nav() {
  const pathname = usePathname();
  if (pathname.startsWith("/login")) return null;

  return (
    <nav className="border-b print:hidden">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-1 p-3">
        <span className="mr-4 font-semibold">Mylene Stock</span>
        {links.map((l) => {
          const active = pathname.startsWith(l.href);
          return (
            <Link
              key={l.href}
              href={l.href}
              className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
                active
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted"
              }`}
            >
              {l.label}
            </Link>
          );
        })}
        <form action={logout} className="ml-auto">
          <Button type="submit" variant="outline" size="sm">
            Sign out
          </Button>
        </form>
      </div>
    </nav>
  );
}