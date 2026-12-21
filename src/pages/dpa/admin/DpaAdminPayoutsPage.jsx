// DPA admin — payout batches: create from approved commissions, approve,
// complete with the confirmed payment reference.
import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiErrorMessage } from "@/services/lib/api-error";
import {
  approveDpaPayoutBatch,
  completeDpaPayoutBatch,
  createDpaPayoutBatch,
  listDpaAdminCommissions,
  listDpaPayoutBatches,
} from "@/services/api/dpa-admin.service";

const STATUS_LABELS = {
  draft: "Draft",
  approved: "Approved",
  processing: "Processing",
  completed: "Completed",
  failed: "Failed",
};

export default function DpaAdminPayoutsPage() {
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [approvedCommissions, setApprovedCommissions] = useState([]);
  const [selected, setSelected] = useState([]);
  const [busyId, setBusyId] = useState(null);
  const [completeFor, setCompleteFor] = useState(null);
  const [reference, setReference] = useState("");

  useEffect(() => {
    document.title = "DPA Admin — Payouts";
  }, []);

  const load = useCallback(() => {
    setLoading(true);
    listDpaPayoutBatches()
      .then(setBatches)
      .catch((err) => toast.error(apiErrorMessage(err, "Couldn't load batches.")))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = async () => {
    try {
      const res = await listDpaAdminCommissions({ status: "approved" });
      setApprovedCommissions(res.results || []);
      setSelected([]);
      setCreateOpen(true);
    } catch (err) {
      toast.error(apiErrorMessage(err, "Couldn't load approved commissions."));
    }
  };

  const toggle = (id) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const create = async () => {
    if (!selected.length) return;
    setBusyId("create");
    try {
      await createDpaPayoutBatch(selected);
      toast.success("Batch created (draft).");
      setCreateOpen(false);
      load();
    } catch (err) {
      toast.error(apiErrorMessage(err, "Couldn't create the batch."));
    } finally {
      setBusyId(null);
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

  const complete = async (e) => {
    e.preventDefault();
    if (!reference.trim()) return;
    setBusyId(completeFor.id);
    try {
      await completeDpaPayoutBatch(completeFor.id, reference.trim());
      toast.success("Batch completed — commissions marked paid.");
      setCompleteFor(null);
      setReference("");
      load();
    } catch (err) {
      toast.error(apiErrorMessage(err, "Couldn't complete the batch."));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">Payouts</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Settlement batches of approved commissions.
          </p>
        </div>
        <Button onClick={openCreate} className="bg-brand-gradient text-brand-foreground">
          Create batch
        </Button>
      </header>

      {loading ? (
        <p className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading…
        </p>
      ) : (
        <div className="space-y-3">
          {batches.map((b) => (
            <Card key={b.id}>
              <CardContent className="space-y-3 pt-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium">{b.batch_number}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {b.item_count} item{b.item_count === 1 ? "" : "s"} ·{" "}
                      {new Date(b.created_at).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-display text-lg font-bold text-brand">
                      {b.total_amount} GHS
                    </span>
                    <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs">
                      {STATUS_LABELS[b.status] ?? b.status}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {b.status === "draft" && (
                    <Button
                      size="sm"
                      disabled={busyId === b.id}
                      onClick={() => act(b.id, () => approveDpaPayoutBatch(b.id), "Batch approved.")}
                    >
                      Approve
                    </Button>
                  )}
                  {b.status === "approved" && (
                    <Button
                      size="sm"
                      disabled={busyId === b.id}
                      onClick={() => setCompleteFor(b)}
                    >
                      Complete with payment reference
                    </Button>
                  )}
                </div>
                {b.items?.length > 0 && (
                  <ul className="space-y-1 text-xs text-muted-foreground">
                    {b.items.map((i) => (
                      <li key={i.id}>
                        {i.agent_code} · {i.net_amount} GHS · {i.status}
                        {i.payment_reference ? ` · ${i.payment_reference}` : ""}
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          ))}
          {!batches.length && (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No payout batches yet — approve commissions first, then create a
              batch.
            </p>
          )}
        </div>
      )}

      <Dialog open={createOpen} onOpenChange={(v) => !v && setCreateOpen(false)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create payout batch</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Select approved commissions to include:
          </p>
          <div className="max-h-64 space-y-2 overflow-y-auto">
            {approvedCommissions.map((c) => (
              <label
                key={c.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-border/60 px-4 py-2 text-sm"
              >
                <span>
                  {c.business_name} · {c.agent_code}
                </span>
                <span className="flex items-center gap-3">
                  <span className="font-medium">{c.amount} GHS</span>
                  <input
                    type="checkbox"
                    checked={selected.includes(c.id)}
                    onChange={() => toggle(c.id)}
                    className="h-4 w-4 accent-brand"
                  />
                </span>
              </label>
            ))}
            {!approvedCommissions.length && (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No approved commissions available.
              </p>
            )}
          </div>
          <Button
            onClick={create}
            disabled={!selected.length || busyId === "create"}
            className="w-full bg-brand-gradient text-brand-foreground"
          >
            {busyId === "create" ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create draft batch"}
          </Button>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(completeFor)} onOpenChange={(v) => !v && setCompleteFor(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Complete {completeFor?.batch_number}</DialogTitle>
          </DialogHeader>
          <form onSubmit={complete} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="pay-ref">Confirmed payment reference *</Label>
              <Input
                id="pay-ref"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="Bank / mobile money reference"
              />
            </div>
            <p className="text-xs text-muted-foreground">
              This marks every item in the batch as paid and settles the
              commissions. Only do this after the payment provider confirms
              settlement.
            </p>
            <Button
              type="submit"
              disabled={!reference.trim() || busyId === completeFor?.id}
              className="w-full bg-brand-gradient text-brand-foreground"
            >
              {busyId === completeFor?.id ? <Loader2 className="h-4 w-4 animate-spin" /> : "Confirm settlement"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
