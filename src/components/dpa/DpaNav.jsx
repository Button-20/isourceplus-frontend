import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import Logo from "@/components/common/Logo";
import ThemeToggle from "@/components/common/ThemeToggle";
import { getDpaCohorts } from "@/services/api/dpa.service";

// In-page anchors for the DPA landing sections; routed via /dpa#hash so they
// work from any of the portal's own pages too.
const LINKS = [
  { label: "Overview", hash: "overview" },
  { label: "What agents do", hash: "responsibilities" },
  { label: "Eligibility", hash: "eligibility" },
  { label: "Commission", hash: "commission" },
  { label: "How it works", hash: "process" },
  { label: "Training", hash: "training" },
  { label: "FAQ", hash: "faq" },
  { label: "Dates", hash: "dates" },
];

function DpaSectionLink({ hash, className, onClick, children }) {
  const { pathname } = useLocation();
  if (pathname === "/dpa") {
    return (
      <a href={`#${hash}`} className={className} onClick={onClick}>
        {children}
      </a>
    );
  }
  return (
    <Link to={`/dpa#${hash}`} className={className} onClick={onClick}>
      {children}
    </Link>
  );
}

export default function DpaNav() {
  const [open, setOpen] = useState(false);
  const [applyOpen, setApplyOpen] = useState(false);

  // Apply Now is only active while some published intake accepts submissions
  // (open or closing soon) — same server-side rule the register API enforces.
  useEffect(() => {
    let cancelled = false;
    getDpaCohorts()
      .then((cohorts) => {
        if (cancelled) return;
        setApplyOpen(
          cohorts.some((c) => c.status === "open" || c.status === "closing_soon"),
        );
      })
      .catch(() => {
        /* keep Apply disabled when the status can't be confirmed */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const applyButton = (fullWidth = false) =>
    applyOpen ? (
      <Button
        asChild
        className={
          "bg-brand-gradient text-brand-foreground shadow-lg shadow-brand/25 hover:opacity-90" +
          (fullWidth ? " w-full" : "")
        }
      >
        <Link to="/dpa/apply">Apply Now</Link>
      </Button>
    ) : (
      <Button
        disabled
        title="Applications open when an intake is published"
        className={
          "bg-brand-gradient text-brand-foreground shadow-lg shadow-brand/25 opacity-70" +
          (fullWidth ? " w-full" : "")
        }
      >
        Apply Now
      </Button>
    );

  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/70 backdrop-blur-lg">
      <nav className="container flex h-16 items-center justify-between">
        <Link to="/dpa" className="flex items-center gap-2">
          <Logo imgClassName="h-10" />
          <span className="hidden text-sm font-semibold sm:block">
            Digital Procurement Agents
          </span>
        </Link>

        <div className="hidden items-center gap-5 lg:flex">
          {LINKS.map((l) => (
            <DpaSectionLink
              key={l.hash}
              hash={l.hash}
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {l.label}
            </DpaSectionLink>
          ))}
        </div>

        <div className="hidden items-center gap-3 md:flex">
          <ThemeToggle />
          <Button
            asChild
            className="bg-brand-gradient text-brand-foreground shadow-lg shadow-brand/25 hover:opacity-90"
          >
            <Link to="/dpa/login">Login / Continue Application</Link>
          </Button>
          {applyButton()}
        </div>

        <button
          className="inline-flex h-10 w-10 items-center justify-center rounded-md lg:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {open && (
        <div className="border-t border-border/60 bg-background px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-3">
            {LINKS.map((l) => (
              <DpaSectionLink
                key={l.hash}
                hash={l.hash}
                onClick={() => setOpen(false)}
                className="text-sm font-medium text-muted-foreground"
              >
                {l.label}
              </DpaSectionLink>
            ))}
            <div className="mt-2 flex gap-3">
              <Button asChild className="flex-1 bg-brand-gradient text-brand-foreground">
                <Link to="/dpa/login" onClick={() => setOpen(false)}>
                  Login / Continue
                </Link>
              </Button>
              <div className="flex-1">
                {applyButton(true)}
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
