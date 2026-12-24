import { cn } from "@/lib/cn";

export function Card({ className, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("rounded-card border border-line/70 bg-surface shadow-[0_1px_2px_rgba(27,42,75,0.04)]", className)}
      {...rest}
    />
  );
}

export function SectionHeading({ children, className }: { children: React.ReactNode; className?: string }) {
  return <h2 className={cn("text-lg font-bold text-navy", className)}>{children}</h2>;
}
