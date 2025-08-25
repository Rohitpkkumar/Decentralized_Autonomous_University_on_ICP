import * as React from "react";
import { cx } from "../../lib/ui";

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "outline";
};
export function Button({ className, variant = "primary", ...props }: Props) {
  const base =
    "rounded-2xl px-4 py-2 font-medium transition active:scale-[.98]";
  const styles =
    variant === "primary"
      ? "bg-brand-500 text-white hover:bg-brand-600 shadow-soft"
      : "bg-white text-brand-700 border border-brand-200 hover:bg-brand-50";
  return <button className={cx(base, styles, className || "")} {...props} />;
}
export default Button;
