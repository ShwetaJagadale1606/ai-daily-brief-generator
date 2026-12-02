import type { ButtonHTMLAttributes } from "react";
import { Icon, type IconName } from "./Icon";

type Variant = "ink" | "outline" | "red" | "ghost";

export function Button({
  variant = "ink",
  icon,
  iconRight,
  children,
  className = "",
  ...rest
}: { variant?: Variant; icon?: IconName; iconRight?: IconName } & ButtonHTMLAttributes<HTMLButtonElement>) {
  const styles = {
    ink: "bg-ink text-on-ink hover:bg-ink-2",
    outline: "border border-rule-strong text-ink hover:border-ink hover:bg-paper-3",
    red: "bg-red text-on-red hover:bg-red-deep",
    ghost: "text-ink-2 hover:text-ink hover:bg-paper-3",
  }[variant];
  return (
    <button
      type="button"
      className={`inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium transition-[background-color,border-color,color,transform] duration-150 ease-out active:scale-[0.97] disabled:pointer-events-none disabled:opacity-45 ${styles} ${className}`}
      {...rest}
    >
      {icon && <Icon name={icon} className="size-4" />}
      {children}
      {iconRight && <Icon name={iconRight} className="size-4" />}
    </button>
  );
}

export function IconButton({ icon, label, className = "", ...rest }: { icon: IconName; label: string } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`grid size-11 shrink-0 place-items-center rounded-full text-ink-2 transition-colors duration-150 hover:bg-paper-3 hover:text-ink ${className}`}
      {...rest}
    >
      <Icon name={icon} className="size-5" />
    </button>
  );
}
