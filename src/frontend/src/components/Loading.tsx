export default function Loading({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="flex items-center justify-center py-16">
      <div className="animate-spin h-6 w-6 rounded-full border-2 border-brand-500 border-t-transparent mr-3" />
      <span className="text-slate-600">{label}</span>
    </div>
  );
}
