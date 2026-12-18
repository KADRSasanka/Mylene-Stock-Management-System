"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Boxes,
  Users,
  Shirt,
  PackagePlus,
  ShoppingBag,
  LogOut,
} from "lucide-react";
import { logout } from "@/app/login/actions";
import { Button } from "@/components/ui/button";
import Image from "next/image";

const links = [
  { href: "/stock", label: "Stock", icon: Boxes },
  { href: "/suppliers", label: "Suppliers", icon: Users },
  { href: "/items", label: "Items", icon: Shirt },
  { href: "/receiving", label: "Receive", icon: PackagePlus },
  { href: "/sales", label: "Sales", icon: ShoppingBag },
];

export function Nav() {
  const pathname = usePathname();
  if (pathname.startsWith("/login")) return null;

  return (
    <header className="sticky top-0 z-40 px-4 pt-4 print:hidden">
      <nav className="glass mx-auto flex max-w-5xl items-center gap-2 rounded-2xl px-4 py-2.5">
        <Link href="/stock" className="mr-3 flex shrink-0 items-center gap-2.5">
          <Image
            src="/logo-mark-light.png"
            alt="Mylene"
            width={720}
            height={651}
            priority
            className="h-9 w-auto"
          />
          <Image
            src="/wordmark-light.png"
            alt=""
            width={560}
            height={162}
            className="hidden h-6 w-auto sm:block"
          />
        </Link>
        <div className="flex flex-1 items-center gap-1 overflow-x-auto">
          {links.map((l) => {
            const active = pathname.startsWith(l.href);
            const Icon = l.icon;
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm transition-all ${active
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-surface-hover hover:text-foreground"
                  }`}
              >
                <Icon className="size-4" />
                {l.label}
              </Link>
            );
          })}
        </div>
        <form action={logout}>
          <Button type="submit" variant="outline" size="sm">
            <LogOut /> Sign out
          </Button>
        </form>
      </nav>
    </header>
  );
}
