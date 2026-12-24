import Link from "next/link";
import { cn } from "@/lib/cn";

/**
 * The three strips under the stat grid: amber for the PDF upload and the
 * Social Media Champion prompt, grey for the subscription. Kept to one line
 * of 15px text where it fits, as the published app does — these are prompts
 * above the ward list, not headings.
 */
export function Banner({
  icon: Icon,
  children,
  href,
  tone = "accent",
  iconClassName,
}: {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  children: React.ReactNode;
  href?: string;
  tone?: "accent" | "muted";
  /** Tints the icon alone, e.g. the green tick on the subscription strip. */
  iconClassName?: string;
}) {
  const classes = cn(
    "flex items-start gap-2.5 rounded-card px-3.5 py-3 text-[15px] font-semibold leading-snug",
    tone === "accent" ? "bg-accent-soft text-accent-dark" : "bg-subtle text-navy",
  );

  const content = (
    <>
      <Icon size={19} className={cn("mt-0.5 shrink-0", iconClassName)} />
      <span className="flex-1">{children}</span>
    </>
  );

  if (href) {
    return (
      <Link href={href} className={cn(classes, "tap transition hover:brightness-[0.98]")}>
        {content}
      </Link>
    );
  }

  return <div className={classes}>{content}</div>;
}
