// Shell for the DPA admin console: top nav + outlet. Platform-auth session.
import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { LayoutDashboard, Menu, X } from "lucide-react";

import Logo from "@/components/common/Logo";
import ThemeToggle from "@/components/common/ThemeToggle";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuth } from "@/services/context/app.context";

const LINKS = [
  { to: "/dpa-admin", label: "Dashboard", end: true, icon: LayoutDashboard },
  { to: "/dpa-admin/applications", label: "Applications" },
  { to: "/dpa-admin/verifications", label: "Verification" },
  { to: "/dpa-admin/agents", label: "Agents" },
  { to: "/dpa-admin/deployment", label: "Deployment" },
  { to: "/dpa-admin/referrals", label: "Referrals" },
  { to: "/dpa-admin/commissions", label: "Commissions" },
  { to: "/dpa-admin/payouts", label: "Payouts" },
];

export default function DpaAdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-lg">
        <div className="container flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Logo imgClassName="h-9" />
            <span className="hidden text-sm font-semibold sm:block">
              DPA Admin Console
            </span>
          </div>
          <nav className="hidden items-center gap-1 md:flex">
            {LINKS.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                className={({ isActive }) =>
                  cn(
                    "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-brand text-brand-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )
                }
              >
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="hidden items-center gap-3 md:flex">
            <ThemeToggle />
            <span className="text-xs text-muted-foreground">{user}</span>
            <Button variant="outline" size="sm" onClick={handleLogout}>
              Sign out
            </Button>
          </div>
          <button
            className="md:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
        {open && (
          <nav className="flex flex-col gap-1 border-t border-border/60 px-4 py-3 md:hidden">
            {LINKS.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  cn(
                    "rounded-md px-3 py-2 text-sm font-medium",
                    isActive
                      ? "bg-brand text-brand-foreground"
                      : "text-muted-foreground",
                  )
                }
              >
                {l.label}
              </NavLink>
            ))}
            <Button variant="outline" size="sm" onClick={handleLogout} className="mt-2">
              Sign out
            </Button>
          </nav>
        )}
      </header>
      <main className="container py-8">
        <Outlet />
      </main>
    </div>
  );
}
