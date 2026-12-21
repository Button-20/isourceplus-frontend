// Agent workspace — commissions list + totals.
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { apiErrorMessage } from "@/services/lib/api-error";
import { listAgentCommissions } from "@/services/api/dpa-agent.service";

const STATUS_LABELS = {
  pending: "Pending",
  accrued: "Accrued",
  under_review: "Under review",
  approved: "Approved",
  processing: "Processing",
  paid: "Paid",
  failed: "Failed",
  reversed: "Reversed",
  disputed: "Disputed",
  on_hold: "On hold",
};

export default function DpaAgentCommissionsPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    document.title = "Agent Workspace — Commissions";
  }, []);

  useEffect(() => {
    let cancelled = false;
    listAgentCommissions()
      .then((d) => !cancelled && setData(d))
      .catch((err) => !cancelled && setError(apiErrorMessage(err, "Couldn't load commissions.")));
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
        <h1 className="font-display text-2xl font-bold">My commissions</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Total earned: <span className="font-semibold text-brand">{data.total_earned} GHS</span>
        </p>
      </header>

      <div className="space-y-2">
        {data.commissions.map((c) => (
          <Card key={c.id}>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-6">
              <div>
                <p className="text-sm font-medium">{c.business_name}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {c.subscription_reference || "—"} · base {c.eligible_base} GHS ×{" "}
                  {Math.round(c.rate * 100)}% · {new Date(c.created_at).toLocaleDateString()}
                </p>
                {c.payment_reference && (
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Payment ref: {c.payment_reference}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-3">
                <span className="font-display text-lg font-bold text-brand">
                  {c.amount} {c.currency}
                </span>
                <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs">
                  {STATUS_LABELS[c.status] ?? c.status}
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
        {!data.commissions.length && (
          <p className="py-10 text-center text-sm text-muted-foreground">
            No commissions yet. Commission accrues when a business you onboarded
            makes a qualifying paid subscription.
          </p>
        )}
      </div>
    </div>
  );
}
