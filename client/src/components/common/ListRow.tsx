import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * The repeating row used by Creative Studio, Team and Settings: a coloured
 * rounded-square icon plate, a title, a subtitle and a chevron. One
 * component, because all three screens use the identical row.
 */
export interface ListRowProps {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  iconClassName?: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  href?: string;
  onClick?: () => void;
  trailing?: React.ReactNode;
  disabled?: boolean;
  className?: string;
}

export function ListRow({
  icon: Icon,
  iconClassName = "bg-navy",
  title,
  subtitle,
  href,
  onClick,
  trailing,
  disabled,
  className,
}: ListRowProps) {
  const content = (
    <>
      <span
        className={cn(
          "grid size-12 shrink-0 place-items-center rounded-[15px] text-white",
          iconClassName,
        )}
        aria-hidden
      >
        <Icon size={22} />
      </span>

      <span className="min-w-0 flex-1">
        <span className="block text-[17px] font-bold leading-snug text-navy">{title}</span>
        {subtitle && (
          <span className="mt-0.5 block text-[15px] leading-snug text-muted">{subtitle}</span>
        )}
      </span>

      {trailing ?? <ChevronRight size={22} className="shrink-0 text-navy-500" aria-hidden />}
    </>
  );

  const classes = cn(
    "tap flex w-full items-center gap-4 rounded-card border border-line/70 bg-surface px-4 py-4 text-left",
    "shadow-[0_1px_2px_rgba(27,42,75,0.04)] transition",
    !disabled && (href || onClick) && "hover:border-line active:bg-cream",
    disabled && "opacity-60",
    className,
  );

  if (href && !disabled) {
    return (
      <Link href={href} className={classes}>
        {content}
      </Link>
    );
  }

  if (onClick && !disabled) {
    return (
      <button type="button" onClick={onClick} className={classes}>
        {content}
      </button>
    );
  }

  return <div className={classes}>{content}</div>;
}
