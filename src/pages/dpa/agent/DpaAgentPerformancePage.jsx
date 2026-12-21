// Agent workspace — performance: targets vs actuals.
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { apiErrorMessage } from "@/services/lib/api-error";
import { getAgentPerformance } from "@/services/api/dpa-agent.service";

const METRICS = [
  { key: "buyers", label: "Buyers onboarded" },
  { key: "suppliers", label: "Suppliers onboarded" },
  { key: "transporters", label: "Transporters onboarded" },
  { key: "subscriptions", label: "Paid subscriptions" },
];

export default function DpaAgentPerformancePage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    document.title = "Agent Workspace — Performance";
  }, []);

  useEffect(() => {
    let cancelled = false;
    getAgentPerformance()
      .then((d) => !cancelled && setData(d))
      .catch((err) => !cancelled && setError(apiErrorMessage(err, "Couldn't load performance.")));
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) return <p className="text-muted-foreground">{error}</p>;
  if (!data) {
    return (
      <p className="flex items-center gap-2 text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading…
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-bold">My performance</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Actual results against your approved monthly targets.
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        {METRICS.map((m) => {
          const target = data.targets[m.key];
          const actual = data.actuals[m.key];
          const pct = data.achievement[m.key];
          return (
            <Card key={m.key}>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">{m.label}</p>
                  <p className="text-sm text-muted-foreground">
                    <span className="font-semibold text-foreground">{actual}</span> /{" "}
                    {target}
                  </p>
                </div>
                <Progress value={pct} className="mt-3 h-2" />
                <p className="mt-2 text-xs text-muted-foreground">
                  {target ? `${pct}% of target` : "No target set for this month"}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardContent className="pt-6">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Commission earned
          </p>
          <p className="mt-1 font-display text-3xl font-bold text-brand">
            {data.commission_earned} GHS
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
