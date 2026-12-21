// Agent workspace — overview dashboard.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BadgeCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { apiErrorMessage } from "@/services/lib/api-error";
import { getAgentDashboard } from "@/services/api/dpa-agent.service";

function Kpi({ label, value, hint }) {
  return (
    <Card>
      <CardContent className="pt-6">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className="mt-1 font-display text-2xl font-bold text-brand">{value}</p>
        {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      </CardContent>
    </Card>
  );
}

export default function DpaAgentDashboardPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    document.title = "Agent Workspace — Overview";
  }, []);

  useEffect(() => {
    let cancelled = false;
    getAgentDashboard()
      .then((d) => !cancelled && setData(d))
      .catch((err) => !cancelled && setError(apiErrorMessage(err, "Couldn't load your dashboard.")));
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) return <p className="text-muted-foreground">{error}</p>;
  if (!data) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
    );
  }

  const a = data.agent;
  const c = data.commission;
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">
            Welcome, {a.applicant_name}
          </h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <BadgeCheck className="h-4 w-4 text-brand" /> {a.agent_code} ·{" "}
            {a.district_name ?? "Unassigned"} · {a.status}
          </p>
        </div>
        <Button asChild className="bg-brand-gradient text-brand-foreground">
          <Link to="/dpa-agent/referrals">Onboard a business</Link>
        </Button>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="Businesses onboarded" value={data.onboarded.total} hint={`${data.onboarded.verified} verified`} />
        <Kpi label="Paid subscriptions" value={data.subscriptions.attributed} hint={`${data.subscriptions.first_qualifying} first qualifying`} />
        <Kpi label="Commission earned" value={`${c.earned} GHS`} />
        <Kpi label="Commission paid" value={`${c.paid} GHS`} hint={`${c.approved} approved · ${c.pending} pending`} />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Kpi label="Buyers" value={data.onboarded.buyers} />
        <Kpi label="Suppliers" value={data.onboarded.suppliers} />
        <Kpi label="Transporters" value={data.onboarded.transporters} />
      </div>

      <Card>
        <CardContent className="pt-6">
          <p className="text-sm font-medium">This month</p>
          <div className="mt-3 grid gap-4 sm:grid-cols-4">
            <Kpi label="Referrals" value={data.month.referrals} />
            <Kpi label="Buyers" value={data.month.buyers} />
            <Kpi label="Suppliers" value={data.month.suppliers} />
            <Kpi label="Subscriptions" value={data.month.subscriptions} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
