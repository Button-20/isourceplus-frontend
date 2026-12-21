// Agent workspace — referrals: create (with consent + duplicate warning) & list.
import { useCallback, useEffect, useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { apiErrorMessage } from "@/services/lib/api-error";
import {
  createAgentReferral,
  listAgentReferrals,
} from "@/services/api/dpa-agent.service";
import { getDpaDistricts, getDpaRegions } from "@/services/api/dpa.service";

const BUSINESS_TYPES = [
  { value: "buyer", label: "Buyer" },
  { value: "supplier", label: "Supplier" },
  { value: "cargo_transporter", label: "Cargo Transporter" },
];

const STATUS_LABELS = {
  submitted: "Submitted",
  verified: "Verified",
  duplicate: "Duplicate",
  rejected: "Rejected",
};

const emptyForm = {
  business_name: "",
  business_type: "",
  contact_person: "",
  business_phone: "",
  business_email: "",
  region: "",
  district: "",
  business_address: "",
  consent_confirmed: false,
};

export default function DpaAgentReferralsPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [regions, setRegions] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = "Agent Workspace — Referrals";
  }, []);

  const load = useCallback(() => {
    setLoading(true);
    listAgentReferrals()
      .then(setRows)
      .catch((err) => toast.error(apiErrorMessage(err, "Couldn't load referrals.")))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    getDpaRegions()
      .then(setRegions)
      .catch(() => setRegions([]));
  }, []);

  useEffect(() => {
    if (!form.region) {
      setDistricts([]);
      return;
    }
    getDpaDistricts(form.region)
      .then(setDistricts)
      .catch(() => setDistricts([]));
  }, [form.region]);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const valid =
    form.business_name.trim().length >= 2 &&
    form.business_type &&
    form.consent_confirmed;

  const submit = async (e) => {
    e.preventDefault();
    if (!valid) return;
    setBusy(true);
    try {
      const res = await createAgentReferral({
        ...form,
        business_name: form.business_name.trim(),
        business_phone: form.business_phone.trim(),
        business_email: form.business_email.trim(),
      });
      if (res.duplicate_warning) {
        toast.warning(res.message);
      } else {
        toast.success(res.message);
      }
      setOpen(false);
      setForm(emptyForm);
      load();
    } catch (err) {
      toast.error(apiErrorMessage(err, "Couldn't submit the referral."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">My referrals</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Businesses you have onboarded or referred.
          </p>
        </div>
        <Button
          onClick={() => setOpen(true)}
          className="bg-brand-gradient text-brand-foreground"
        >
          <Plus className="mr-1 h-4 w-4" /> Onboard a business
        </Button>
      </header>

      {loading ? (
        <p className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading…
        </p>
      ) : (
        <div className="space-y-2">
          {rows.map((r) => (
            <Card key={r.id}>
              <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-6">
                <div>
                  <p className="text-sm font-medium">{r.business_name}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {r.business_type.replace(/_/g, " ")} · {r.district_name ?? "—"} ·{" "}
                    {r.business_phone || r.business_email}
                  </p>
                  {r.payment_confirmed_at && (
                    <p className="mt-0.5 text-xs text-green-700 dark:text-green-400">
                      ✓ Paid subscription: {r.gross_amount} {r.currency} ·{" "}
                      {r.subscription_package}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {r.duplicate_flag && (
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                      possible duplicate
                    </span>
                  )}
                  <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs">
                    {STATUS_LABELS[r.registration_status] ?? r.registration_status}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
          {!rows.length && (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No referrals yet — onboard your first business to start earning.
            </p>
          )}
        </div>
      )}

      <Dialog open={open} onOpenChange={(v) => !v && setOpen(false)}>
        <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Onboard a business</DialogTitle>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="ref-name">Business name *</Label>
              <Input
                id="ref-name"
                value={form.business_name}
                onChange={(e) => set({ business_name: e.target.value })}
                maxLength={255}
              />
            </div>
            <div className="space-y-2">
              <Label>Business type *</Label>
              <Select
                value={form.business_type}
                onValueChange={(v) => set({ business_type: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {BUSINESS_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="ref-contact">Contact person</Label>
                <Input
                  id="ref-contact"
                  value={form.contact_person}
                  onChange={(e) => set({ contact_person: e.target.value })}
                  maxLength={150}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ref-phone">Business phone</Label>
                <Input
                  id="ref-phone"
                  value={form.business_phone}
                  onChange={(e) => set({ business_phone: e.target.value })}
                  maxLength={20}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="ref-email">Business email</Label>
              <Input
                id="ref-email"
                type="email"
                value={form.business_email}
                onChange={(e) => set({ business_email: e.target.value })}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Region</Label>
                <Select
                  value={form.region}
                  onValueChange={(v) => set({ region: v, district: "" })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select region" />
                  </SelectTrigger>
                  <SelectContent>
                    {regions.map((r) => (
                      <SelectItem key={r.id} value={r.id}>
                        {r.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>District</Label>
                <Select
                  value={form.district}
                  onValueChange={(v) => set({ district: v })}
                  disabled={!form.region}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={form.region ? "Select district" : "Region first"} />
                  </SelectTrigger>
                  <SelectContent>
                    {districts.map((d) => (
                      <SelectItem key={d.id} value={d.id}>
                        {d.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="ref-address">Business address</Label>
              <Textarea
                id="ref-address"
                rows={2}
                value={form.business_address}
                onChange={(e) => set({ business_address: e.target.value })}
              />
            </div>
            <label className="flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                checked={form.consent_confirmed}
                onChange={(e) => set({ consent_confirmed: e.target.checked })}
                className="mt-0.5 h-4 w-4 accent-brand"
              />
              <span>
                The business owner has consented to registration and understands
                the platform terms. *
              </span>
            </label>
            <Button
              type="submit"
              disabled={!valid || busy}
              className="w-full bg-brand-gradient text-brand-foreground"
            >
              {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Submit referral
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
