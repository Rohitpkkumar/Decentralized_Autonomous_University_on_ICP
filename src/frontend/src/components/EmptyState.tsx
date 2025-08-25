export default function EmptyState({
  title,
  subtitle,
  cta,
}: {
  title: string;
  subtitle?: string;
  cta?: React.ReactNode;
}) {
  return (
    <div className="text-center py-20 bg-white rounded-2xl border border-slate-100">
      <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
      {subtitle && <p className="text-slate-600 mt-2">{subtitle}</p>}
      {cta && <div className="mt-6">{cta}</div>}
    </div>
  );
}
