// Agent workspace — commission statements (per period from the ledger).
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { apiErrorMessage } from "@/services/lib/api-error";
import { getAgentStatements } from "@/services/api/dpa-agent.service";

function Row({ label, value }) {
  return (
    <div className="flex justify-between gap-4 border-b border-border/50 py-1.5 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value} GHS</span>
    </div>
  );
}

export default function DpaAgentStatementsPage() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    document.title = "Agent Workspace — Statements";
  }, []);

  useEffect(() => {
    let cancelled = false;
    getAgentStatements()
      .then((d) => !cancelled && setRows(d))
      .catch((err) => !cancelled && setError(apiErrorMessage(err, "Couldn't load statements.")));
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) return <p className="text-muted-foreground">{error}</p>;
  if (!rows) {
    return (
      <p className="flex items-center gap-2 text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading…
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-bold">Commission statements</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Period summaries of your commission activity for reconciliation.
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        {rows.map((s) => (
          <Card key={s.period}>
            <CardContent className="pt-6">
              <p className="font-display text-lg font-semibold">{s.period}</p>
              <div className="mt-3">
                <Row label="Commission earned" value={s.earned} />
                <Row label="Commission paid" value={s.paid} />
                <Row label="Reversals" value={s.reversals} />
                <Row label="Adjustments" value={s.adjustments} />
                <div className="flex justify-between gap-4 py-2 text-sm font-semibold">
                  <span>Closing balance</span>
                  <span className="text-brand">{s.closing} GHS</span>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
        {!rows.length && (
          <p className="py-10 text-center text-sm text-muted-foreground md:col-span-2">
            No statements yet — they appear once commission activity starts.
          </p>
        )}
      </div>
    </div>
  );
}
