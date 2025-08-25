import * as React from "react";
export function Card({
  className = "",
  children,
}: React.PropsWithChildren<{ className?: string }>) {
  return <div className={`card p-5 ${className}`}>{children}</div>;
}
export function CardHeader({
  className = "",
  children,
}: React.PropsWithChildren<{ className?: string }>) {
  return <div className={`mb-3 ${className}`}>{children}</div>;
}
export function CardTitle({
  className = "",
  children,
}: React.PropsWithChildren<{ className?: string }>) {
  return (
    <h3 className={`text-xl font-semibold text-slate-900 ${className}`}>
      {children}
    </h3>
  );
}
export function CardContent({
  className = "",
  children,
}: React.PropsWithChildren<{ className?: string }>) {
  return <div className={className}>{children}</div>;
}
