"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Boxes,
  Users,
  Shirt,
  PackagePlus,
  ShoppingBag,
  type LucideIcon,
} from "lucide-react";
import { UserMenu } from "@/components/user-menu";
import { canAccess, homeFor, type Role, type Section } from "@/lib/permissions";

const links: {
  href: string;
  label: string;
  icon: LucideIcon;
  section: Section;
}[] = [
  { href: "/stock", label: "Stock", icon: Boxes, section: "stock" },
  { href: "/suppliers", label: "Suppliers", icon: Users, section: "suppliers" },
  { href: "/items", label: "Items", icon: Shirt, section: "items" },
  { href: "/receiving", label: "Receive", icon: PackagePlus, section: "receiving" },
  { href: "/sales", label: "Sales", icon: ShoppingBag, section: "sales" },
];

export function Nav({
  userName,
  userEmail,
  userAvatar,
  role,
  employeeCode,
}: {
  userName?: string | null;
  userEmail?: string | null;
  userAvatar?: string | null;
  role?: Role | null;
  employeeCode?: string | null;
}) {
  const pathname = usePathname();
  const fadeRef = useRef<HTMLDivElement>(null);

  // Fade strength follows scroll position (0 at top, full after 160px)
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const p = Math.min(Math.max(window.scrollY / 160, 0), 1);
      const eased = p * p * (3 - 2 * p); // smoothstep
      if (fadeRef.current) fadeRef.current.style.opacity = String(eased);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  if (pathname.startsWith("/login")) return null;

  // Only the tabs this role is allowed to open
  const visibleLinks = links.filter((l) => canAccess(role, l.section));

  return (
    <header className="sticky top-0 z-40 px-4 pt-4 print:hidden">
      <div className="relative mx-auto max-w-5xl">
        {/* Soft fade just below the navbar, same width, dissolving at the ends */}
        <div
          ref={fadeRef}
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-full h-14 backdrop-blur-[6px] transition-opacity duration-300 ease-out"
          style={{
            opacity: 0,
            background:
              "linear-gradient(to bottom, color-mix(in oklab, var(--background) 85%, transparent), transparent)",
            maskImage:
              "linear-gradient(to bottom, black, transparent), linear-gradient(to right, transparent, black 8%, black 92%, transparent)",
            maskComposite: "intersect",
            WebkitMaskImage:
              "linear-gradient(to bottom, black, transparent), linear-gradient(to right, transparent, black 8%, black 92%, transparent)",
            WebkitMaskComposite: "source-in",
          }}
        />

        <nav className="glass relative flex w-full items-center gap-2 rounded-4xl px-5.5 py-4">
          <Link
            href={homeFor(role)}
            className="mr-3 flex shrink-0 items-center gap-2.5"
          >
            <Image
              src="/logo-mark-light.png"
              alt="Mylene Logo"
              width={720}
              height={651}
              priority
              className="h-9 w-auto"
            />
            <Image
              src="/wordmark-light.png"
              alt="Mylene Wordmark"
              width={560}
              height={162}
              className="hidden h-6 w-auto sm:block"
            />
          </Link>

          <div className="flex flex-1 items-center gap-1 overflow-x-auto">
            {visibleLinks.map((l) => {
              const active = pathname.startsWith(l.href);
              const Icon = l.icon;
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm transition-colors duration-300 ease-out ${
                    active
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

          {userName && (
            <UserMenu
              name={userName}
              email={userEmail}
              avatarUrl={userAvatar}
              role={role}
              employeeCode={employeeCode}
            />
          )}
        </nav>
      </div>
    </header>
  );
}