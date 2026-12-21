// Shell for the agent workspace: top nav + outlet. DPA applicant session.
import { NavLink, Outlet, useNavigate } from "react-router-dom";

import Logo from "@/components/common/Logo";
import ThemeToggle from "@/components/common/ThemeToggle";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { dpaTokenStore } from "@/services/api/dpa.service";

const LINKS = [
  { to: "/dpa-agent", label: "Overview", end: true },
  { to: "/dpa-agent/referrals", label: "Referrals" },
  { to: "/dpa-agent/commissions", label: "Commissions" },
  { to: "/dpa-agent/statements", label: "Statements" },
  { to: "/dpa-agent/performance", label: "Performance" },
];

export default function DpaAgentLayout() {
  const navigate = useNavigate();

  const logout = () => {
    dpaTokenStore.clear();
    navigate("/dpa/login");
  };

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-lg">
        <div className="container flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Logo imgClassName="h-9" />
            <span className="hidden text-sm font-semibold sm:block">
              Agent Workspace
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
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Button variant="outline" size="sm" onClick={logout}>
              Sign out
            </Button>
          </div>
        </div>
      </header>
      <main className="container py-8">
        <Outlet />
      </main>
    </div>
  );
}
