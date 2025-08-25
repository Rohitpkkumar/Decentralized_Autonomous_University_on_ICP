import { Link, NavLink, useNavigate } from "react-router-dom";
import { Button } from "./ui/button";
import { login, logout, getAuthClient } from "../lib/ic";
import { useEffect, useState } from "react";

export default function Navbar() {
  const [principal, setPrincipal] = useState<string | undefined>();
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      const client = await getAuthClient();
      if (await client.isAuthenticated()) {
        setPrincipal(client.getIdentity().getPrincipal().toString());
      }
    })();
  }, []);

  return (
    <header className="sticky top-0 z-40 backdrop-blur bg-white/80 border-b border-slate-100">
      <div className="container-xxl flex items-center justify-between h-16">
        <Link to="/" className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-2xl bg-brand-500" />
          <span className="font-semibold text-slate-900">DA University</span>
        </Link>
        <nav className="hidden md:flex items-center gap-6 text-slate-700">
          <NavLink
            to="/"
            className={({ isActive }) => (isActive ? "text-brand-700" : "")}
          >
            Catalog
          </NavLink>
          <NavLink
            to="/governance"
            className={({ isActive }) => (isActive ? "text-brand-700" : "")}
          >
            Governance
          </NavLink>
          <NavLink
            to="/dashboard"
            className={({ isActive }) => (isActive ? "text-brand-700" : "")}
          >
            Dashboard
          </NavLink>
          <NavLink
            to="/certificates"
            className={({ isActive }) => (isActive ? "text-brand-700" : "")}
          >
            Certificates
          </NavLink>
        </nav>
        <div className="flex items-center gap-3">
          {principal ? (
            <>
              <span className="hidden sm:block text-xs text-slate-600 bg-slate-50 px-3 py-1 rounded-2xl border border-slate-200">
                {principal.slice(0, 5)}...{principal.slice(-5)}
              </span>
              <Button
                variant="outline"
                onClick={async () => {
                  await logout();
                  setPrincipal(undefined);
                  navigate("/");
                }}
              >
                Logout
              </Button>
            </>
          ) : (
            <Button
              onClick={async () => {
                const p = await login();
                if (p) setPrincipal(p);
              }}
            >
              Login
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
