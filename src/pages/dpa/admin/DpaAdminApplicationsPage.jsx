// DPA admin — applications register: search/filter, table, and a detail panel
// with status transitions, officer assignment, documents and history.
import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { apiErrorMessage } from "@/services/lib/api-error";
import {
  assignDpaApplication,
  getDpaAdminApplication,
  getDpaAdminStaff,
  listDpaAdminApplications,
  transitionDpaApplication,
} from "@/services/api/dpa-admin.service";

const STATUS_LABELS = {
  draft: "Draft",
  submitted: "Submitted",
  under_review: "Under review",
  more_info_required: "More info required",
  shortlisted: "Shortlisted",
  identity_verification: "Identity verification",
  approved: "Approved",
  rejected: "Rejected",
  withdrawn: "Withdrawn",
};

const TRANSITIONS = {
  submitted: ["under_review", "more_info_required", "shortlisted", "identity_verification", "approved", "rejected"],
  under_review: ["more_info_required", "shortlisted", "identity_verification", "approved", "rejected"],
  more_info_required: ["under_review", "rejected", "withdrawn"],
  shortlisted: ["identity_verification", "approved", "rejected", "under_review"],
  identity_verification: ["approved", "rejected", "shortlisted", "under_review"],
};

export default function DpaAdminApplicationsPage() {
  const [params] = useSearchParams();
  const [rows, setRows] = useState({ results: [], count: 0 });
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status: "", search: "", unassigned: false });
  const [openId, setOpenId] = useState(params.get("open") || null);
  const [detail, setDetail] = useState(null);
  const [staff, setStaff] = useState([]);
  const [transitionTo, setTransitionTo] = useState("");
  const [transitionNote, setTransitionNote] = useState("");
  const [officerId, setOfficerId] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = "DPA Admin — Applications";
  }, []);

  // Deep links from the dashboard (?open=<id>) — also update when the param
  // changes while already on this page.
  useEffect(() => {
    const open = params.get("open");
    if (open) setOpenId(open);
  }, [params]);

  const load = useCallback(() => {
    setLoading(true);
    const query = {};
    if (filters.status) query.status = filters.status;
    if (filters.search.trim()) query.search = filters.search.trim();
    if (filters.unassigned) query.unassigned = "1";
    listDpaAdminApplications(query)
      .then((d) => setRows(d))
      .catch((err) => toast.error(apiErrorMessage(err, "Couldn't load applications.")))
      .finally(() => setLoading(false));
  }, [filters]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    getDpaAdminStaff()
      .then(setStaff)
      .catch(() => setStaff([]));
  }, []);

  useEffect(() => {
    if (!openId) {
      setDetail(null);
      return;
    }
    let cancelled = false;
    setDetail(null);
    getDpaAdminApplication(openId)
      .then((d) => {
        if (!cancelled) {
          setDetail(d);
          setTransitionTo("");
          setTransitionNote("");
        }
      })
      .catch((err) => {
        if (!cancelled) toast.error(apiErrorMessage(err, "Couldn't load the application."));
      });
    return () => {
      cancelled = true;
    };
  }, [openId]);

  const close = () => {
    setOpenId(null);
    setDetail(null);
    load();
  };

  const handleTransition = async () => {
    if (!transitionTo) {
      toast.error("Choose a status first.");
      return;
    }
    setBusy(true);
    try {
      await transitionDpaApplication(openId, {
        to_status: transitionTo,
        note: transitionNote,
      });
      toast.success("Status updated.");
      setTransitionTo("");
      setTransitionNote("");
      const d = await getDpaAdminApplication(openId);
      setDetail(d);
    } catch (err) {
      toast.error(apiErrorMessage(err, "Couldn't update the status."));
    } finally {
      setBusy(false);
    }
  };

  const handleAssign = async () => {
    setBusy(true);
    try {
      await assignDpaApplication(openId, officerId);
      toast.success("Officer assigned.");
      const d = await getDpaAdminApplication(openId);
      setDetail(d);
    } catch (err) {
      toast.error(apiErrorMessage(err, "Couldn't assign the officer."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-bold">Applications</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {rows.count} application{rows.count === 1 ? "" : "s"} in the register.
        </p>
      </header>

      <Card>
        <CardContent className="flex flex-wrap items-end gap-3 pt-6">
          <div className="min-w-52 flex-1 space-y-2">
            <Label htmlFor="admin-search">Search</Label>
            <Input
              id="admin-search"
              placeholder="Name, email, mobile or reference"
              value={filters.search}
              onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
            />
          </div>
          <div className="w-52 space-y-2">
            <Label>Status</Label>
            <Select
              value={filters.status}
              onValueChange={(v) => setFilters((f) => ({ ...f, status: v === "all" ? "" : v }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {Object.entries(STATUS_LABELS).map(([v, label]) => (
                  <SelectItem key={v} value={v}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <label className="flex h-9 items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={filters.unassigned}
              onChange={(e) => setFilters((f) => ({ ...f, unassigned: e.target.checked }))}
              className="h-4 w-4 accent-brand"
            />
            Unassigned only
          </label>
        </CardContent>
      </Card>

      {loading ? (
        <p className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading…
        </p>
      ) : (
        <div className="space-y-2">
          {rows.results.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => setOpenId(a.id)}
              className="flex w-full flex-wrap items-center justify-between gap-3 rounded-lg border border-border/60 bg-card px-4 py-3 text-left text-sm hover:border-brand"
            >
              <div>
                <p className="font-medium">{a.applicant_name}</p>
                <p className="text-xs text-muted-foreground">
                  {a.application_reference} · {a.district_name} · {a.applicant_email}
                </p>
              </div>
              <div className="flex items-center gap-3">
                {a.pending_documents > 0 && (
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                    {a.pending_documents} doc{a.pending_documents > 1 ? "s" : ""}
                  </span>
                )}
                <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs">
                  {STATUS_LABELS[a.status] ?? a.status}
                </span>
                {a.has_agent && (
                  <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs text-green-800 dark:bg-green-900/40 dark:text-green-300">
                    agent
                  </span>
                )}
              </div>
            </button>
          ))}
          {!rows.results.length && (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No applications match these filters.
            </p>
          )}
        </div>
      )}

      <Dialog open={Boolean(openId)} onOpenChange={(v) => !v && close()}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Application{" "}
              {detail?.application?.application_reference ?? ""}
            </DialogTitle>
          </DialogHeader>
          {!detail ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading…
            </p>
          ) : (
            <div className="space-y-5">
              <div className="rounded-lg bg-muted/50 p-4 text-sm">
                <p>
                  <strong>
                    {detail.applicant.first_name} {detail.applicant.last_name}
                  </strong>{" "}
                  · {detail.applicant.email} · {detail.applicant.mobile}
                </p>
                <p className="mt-1 text-muted-foreground">
                  Status:{" "}
                  <span className="font-medium text-foreground">
                    {STATUS_LABELS[detail.application.status] ?? detail.application.status}
                  </span>{" "}
                  · District: {detail.application.district?.name ?? "—"} · Cohort:{" "}
                  {detail.application.cohort?.name ?? "—"}
                </p>
              </div>

              {(TRANSITIONS[detail.application.status] || []).length > 0 && (
                <div className="space-y-3 rounded-lg border border-border/70 p-4">
                  <p className="text-sm font-medium">Update status</p>
                  <div className="flex flex-wrap items-center gap-3">
                    <Select value={transitionTo} onValueChange={setTransitionTo}>
                      <SelectTrigger className="w-64">
                        <SelectValue placeholder="Move to…" />
                      </SelectTrigger>
                      <SelectContent>
                        {TRANSITIONS[detail.application.status].map((t) => (
                          <SelectItem key={t} value={t}>
                            {STATUS_LABELS[t]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Input
                      className="min-w-52 flex-1"
                      placeholder="Note (required for approve/reject)"
                      value={transitionNote}
                      onChange={(e) => setTransitionNote(e.target.value)}
                    />
                    <Button onClick={handleTransition} disabled={busy || !transitionTo}>
                      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Apply"}
                    </Button>
                  </div>
                </div>
              )}

              <div className="space-y-3 rounded-lg border border-border/70 p-4">
                <p className="text-sm font-medium">
                  Assign recruitment officer (current:{" "}
                  {detail.application.assigned_officer_email ?? "unassigned"})
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <Select
                    value={officerId || "__none__"}
                    onValueChange={(v) => setOfficerId(v === "__none__" ? "" : v)}
                  >
                    <SelectTrigger className="w-72">
                      <SelectValue placeholder="Choose a staff member" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">Unassign</SelectItem>
                      {staff.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.email}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button onClick={handleAssign} disabled={busy} variant="outline">
                    Save
                  </Button>
                </div>
              </div>

              <div>
                <p className="mb-2 text-sm font-medium">Documents</p>
                <div className="space-y-2">
                  {detail.documents.map((d) => (
                    <div
                      key={d.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-border/60 px-4 py-2 text-sm"
                    >
                      <span>
                        {d.original_name || d.id} · {d.doc_type}
                      </span>
                      <div className="flex items-center gap-3">
                        {d.file && (
                          <a
                            href={d.file}
                            target="_blank"
                            rel="noreferrer"
                            className="text-brand hover:underline"
                          >
                            Open
                          </a>
                        )}
                        <span className="text-xs text-muted-foreground">
                          {d.verification_status}
                        </span>
                      </div>
                    </div>
                  ))}
                  {!detail.documents.length && (
                    <p className="text-sm text-muted-foreground">No documents.</p>
                  )}
                </div>
              </div>

              <div>
                <p className="mb-2 text-sm font-medium">Status history</p>
                <div className="space-y-1 text-sm">
                  {detail.history.map((h) => (
                    <div
                      key={h.id}
                      className="flex items-center justify-between gap-3 rounded-md bg-muted/40 px-3 py-1.5"
                    >
                      <span>
                        {h.from_status || "—"} → {h.to_status}
                        {h.note && <span className="text-muted-foreground"> · {h.note}</span>}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {h.actor_email ?? "system"} ·{" "}
                        {new Date(h.created_at).toLocaleString()}
                      </span>
                    </div>
                  ))}
                  {!detail.history.length && (
                    <p className="text-sm text-muted-foreground">No transitions yet.</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
