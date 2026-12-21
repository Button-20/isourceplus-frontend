// DPA admin — commissions: calculate all unprocessed, list, approve/reject.
import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { apiErrorMessage } from "@/services/lib/api-error";
import {
  approveDpaCommission,
  calculateDpaCommissions,
  listDpaAdminCommissions,
  rejectDpaCommission,
} from "@/services/api/dpa-admin.service";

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

export default function DpaAdminCommissionsPage() {
  const [rows, setRows] = useState({ results: [], count: 0 });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [calculating, setCalculating] = useState(false);

  useEffect(() => {
    document.title = "DPA Admin — Commissions";
  }, []);

  const load = useCallback(() => {
    setLoading(true);
    listDpaAdminCommissions()
      .then(setRows)
      .catch((err) => toast.error(apiErrorMessage(err, "Couldn't load commissions.")))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const calculate = async () => {
    setCalculating(true);
    try {
      const res = await calculateDpaCommissions({ all_unprocessed: true });
      toast.success(`Calculated ${res.created.length} commission(s) at ${Math.round(res.rate * 100)}%.`);
      load();
    } catch (err) {
      toast.error(apiErrorMessage(err, "Calculation failed."));
    } finally {
      setCalculating(false);
    }
  };

  const act = async (id, fn, ok) => {
    setBusyId(id);
    try {
      await fn();
      toast.success(ok);
      load();
    } catch (err) {
      toast.error(apiErrorMessage(err, "Action failed."));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">Commissions</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {rows.count} commission{rows.count === 1 ? "" : "s"} on record.
          </p>
        </div>
        <Button
          onClick={calculate}
          disabled={calculating}
          className="bg-brand-gradient text-brand-foreground"
        >
          {calculating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Calculate all unprocessed
        </Button>
      </header>

      {loading ? (
        <p className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading…
        </p>
      ) : (
        <div className="space-y-2">
          {rows.results.map((c) => (
            <Card key={c.id}>
              <CardContent className="space-y-2 pt-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium">
                      {c.business_name} ·{" "}
                      <span className="text-muted-foreground">{c.agent_code}</span>
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {c.subscription_reference || "—"} · base {c.eligible_base} GHS ×{" "}
                      {Math.round(c.rate * 100)}% (policy {c.policy_version ?? "—"})
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-display text-lg font-bold text-brand">
                      {c.amount} {c.currency}
                    </span>
                    <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs">
                      {STATUS_LABELS[c.status] ?? c.status}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(c.status === "accrued" || c.status === "under_review") && (
                    <>
                      <Button
                        size="sm"
                        disabled={busyId === c.id}
                        onClick={() =>
                          act(c.id, () => approveDpaCommission(c.id), "Commission approved.")
                        }
                      >
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-red-600 hover:text-red-700 dark:text-red-400"
                        disabled={busyId === c.id}
                        onClick={() =>
                          act(c.id, () => rejectDpaCommission(c.id, "Rejected in review"), "Commission rejected.")
                        }
                      >
                        Reject
                      </Button>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
          {!rows.results.length && (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No commissions yet — attribute a subscription to a referral, then
              calculate.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
