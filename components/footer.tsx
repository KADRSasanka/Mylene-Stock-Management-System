import Image from "next/image";

export function Footer() {
  return (
    <footer className="mt-auto px-4 pb-6 pt-5 print:hidden">
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-3 border-t border-line pt-6 text-center">
        <Image
          src="/logo-mark-light.png"
          alt=""
          width={720}
          height={651}
          className="h-7 w-auto opacity-70"
        />
        <p className="text-xs tracking-wide text-muted-foreground">
          © {new Date().getFullYear()} Mylene. All rights reserved.
        </p>
        <p className="text-[0.65rem] tracking-[0.25em] text-muted-foreground/60 uppercase">
          Stock Management System
        </p>
      </div>
    </footer>
  );
}