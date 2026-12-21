// DPA admin — referrals register: list, verify, attribute subscription.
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
  attributeDpaReferralSubscription,
  listDpaAdminReferrals,
  verifyDpaReferral,
} from "@/services/api/dpa-admin.service";

const STATUS_LABELS = {
  submitted: "Submitted",
  verified: "Verified",
  duplicate: "Duplicate",
  rejected: "Rejected",
};

export default function DpaAdminReferralsPage() {
  const [rows, setRows] = useState({ results: [], count: 0 });
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [active, setActive] = useState(null);
  const [attr, setAttr] = useState({
    subscription_id: "",
    subscription_package: "",
    gross_amount: "",
    payment_reference: "",
  });

  useEffect(() => {
    document.title = "DPA Admin — Referrals";
  }, []);

  const load = useCallback(() => {
    setLoading(true);
    const params = status ? { status } : {};
    listDpaAdminReferrals(params)
      .then(setRows)
      .catch((err) => toast.error(apiErrorMessage(err, "Couldn't load referrals.")))
      .finally(() => setLoading(false));
  }, [status]);

  useEffect(() => {
    load();
  }, [load]);

  const verify = async (id, verdict) => {
    setBusyId(id);
    try {
      await verifyDpaReferral(id, { registration_status: verdict });
      toast.success("Referral updated.");
      load();
    } catch (err) {
      toast.error(apiErrorMessage(err, "Couldn't update the referral."));
    } finally {
      setBusyId(null);
    }
  };

  const attribute = async (e) => {
    e.preventDefault();
    if (!attr.gross_amount) return;
    setBusyId(active.id);
    try {
      await attributeDpaReferralSubscription(active.id, attr);
      toast.success("Subscription attributed.");
      setActive(null);
      load();
    } catch (err) {
      toast.error(apiErrorMessage(err, "Couldn't attribute the subscription."));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-bold">Referrals</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {rows.count} referral{rows.count === 1 ? "" : "s"} in the register.
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        {["", "submitted", "verified", "duplicate", "rejected"].map((s) => (
          <button
            key={s || "all"}
            type="button"
            onClick={() => setStatus(s)}
            className={
              "rounded-full border px-3 py-1 text-xs font-medium " +
              (status === s
                ? "border-brand bg-brand text-brand-foreground"
                : "border-border text-muted-foreground hover:border-brand")
            }
          >
            {s ? STATUS_LABELS[s] : "All"}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading…
        </p>
      ) : (
        <div className="space-y-2">
          {rows.results.map((r) => (
            <Card key={r.id}>
              <CardContent className="space-y-2 pt-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium">
                      {r.business_name} ·{" "}
                      <span className="text-muted-foreground">
                        {r.business_type.replace(/_/g, " ")}
                      </span>
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Agent: {r.agent_name} ({r.agent_code}) · {r.business_phone || r.business_email}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {r.duplicate_flag && (
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                        duplicate
                      </span>
                    )}
                    <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs">
                      {STATUS_LABELS[r.registration_status] ?? r.registration_status}
                    </span>
                  </div>
                </div>
                {r.payment_confirmed_at && (
                  <p className="text-xs text-green-700 dark:text-green-400">
                    ✓ Attributed: {r.subscription_package} · {r.gross_amount} {r.currency} ·{" "}
                    {r.payment_reference}
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  {r.registration_status !== "verified" && (
                    <Button
                      size="sm"
                      disabled={busyId === r.id}
                      onClick={() => verify(r.id, "verified")}
                    >
                      Verify
                    </Button>
                  )}
                  {r.registration_status !== "duplicate" && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busyId === r.id}
                      onClick={() => verify(r.id, "duplicate")}
                    >
                      Mark duplicate
                    </Button>
                  )}
                  {r.registration_status !== "rejected" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-red-600 hover:text-red-700 dark:text-red-400"
                      disabled={busyId === r.id}
                      onClick={() => verify(r.id, "rejected")}
                    >
                      Reject
                    </Button>
                  )}
                  {!r.payment_confirmed_at && r.registration_status === "verified" && (
                    <Button size="sm" variant="outline" onClick={() => setActive(r)}>
                      Attribute subscription
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
          {!rows.results.length && (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No referrals match this filter.
            </p>
          )}
        </div>
      )}

      <Dialog open={Boolean(active)} onOpenChange={(v) => !v && setActive(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Attribute subscription — {active?.business_name}</DialogTitle>
          </DialogHeader>
          <form onSubmit={attribute} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="attr-sub">Subscription ID *</Label>
              <Input
                id="attr-sub"
                value={attr.subscription_id}
                onChange={(e) => setAttr((a) => ({ ...a, subscription_id: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="attr-pkg">Package</Label>
              <Input
                id="attr-pkg"
                value={attr.subscription_package}
                onChange={(e) => setAttr((a) => ({ ...a, subscription_package: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="attr-amount">Qualifying receipt amount (GHS) *</Label>
              <Input
                id="attr-amount"
                type="number"
                min="0"
                step="0.01"
                value={attr.gross_amount}
                onChange={(e) => setAttr((a) => ({ ...a, gross_amount: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="attr-ref">Payment reference</Label>
              <Input
                id="attr-ref"
                value={attr.payment_reference}
                onChange={(e) => setAttr((a) => ({ ...a, payment_reference: e.target.value }))}
              />
            </div>
            <Button
              type="submit"
              disabled={busyId === active?.id || !attr.gross_amount}
              className="w-full bg-brand-gradient text-brand-foreground"
            >
              {busyId === active?.id ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Attribute subscription"
              )}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
