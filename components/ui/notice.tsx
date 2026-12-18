import { cn } from "@/lib/utils";

export function Notice({
  tone = "error",
  className,
  children,
}: {
  tone?: "error" | "success";
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "rounded-xl border px-4 py-3 text-sm backdrop-blur-sm",
        tone === "error"
          ? "border-rose-400/30 bg-rose-500/10 text-rose-200"
          : "border-emerald-400/30 bg-emerald-500/10 text-emerald-200",
        className
      )}
    >
      {children}
    </p>
  );
}
