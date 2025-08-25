export default function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-100">
      <div className="container-xxl py-8 text-sm text-slate-500">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>
            © {new Date().getFullYear()} Decentralized Autonomous University
          </p>
          <p className="text-slate-400">
            Built on ICP • Light blue × white theme
          </p>
        </div>
      </div>
    </footer>
  );
}
