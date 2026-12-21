// DPA admin — dashboard: programme KPIs + recent applications.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { apiErrorMessage } from "@/services/lib/api-error";
import { getDpaAdminDashboard } from "@/services/api/dpa-admin.service";

const KPI_FIELDS = [
  ["total_applications", "Total applications"],
  ["awaiting_review", "Awaiting review"],
  ["more_info_required", "More info required"],
  ["verification_pending", "Verification pending"],
  ["pending_documents", "Pending documents"],
  ["approved", "Approved"],
  ["rejected", "Rejected"],
  ["total_agents", "Agents"],
  ["active_agents", "Active agents"],
  ["suspended_agents", "Suspended"],
  ["districts_with_active_agents", "Districts covered"],
];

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

export default function DpaAdminDashboardPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    document.title = "DPA Admin — Dashboard";
  }, []);

  useEffect(() => {
    let cancelled = false;
    getDpaAdminDashboard()
      .then((d) => !cancelled && setData(d))
      .catch((err) => !cancelled && setError(apiErrorMessage(err, "Couldn't load the dashboard.")));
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

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-display text-2xl font-bold">Programme overview</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Digital Procurement Agent recruitment at a glance.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {KPI_FIELDS.map(([key, label]) => (
          <Card key={key}>
            <CardContent className="pt-6">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">
                {label}
              </p>
              <p className="mt-1 font-display text-3xl font-bold text-brand">
                {data[key] ?? 0}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Recent applications</h2>
              <Link to="/dpa-admin/applications" className="text-sm text-brand hover:underline">
                View all →
              </Link>
            </div>
            <div className="mt-4 space-y-2">
              {data.recent_applications?.length ? (
                data.recent_applications.map((a) => (
                  <Link
                    key={a.id}
                    to={`/dpa-admin/applications?open=${a.id}`}
                    className="flex items-center justify-between gap-4 rounded-lg border border-border/60 px-4 py-2.5 text-sm hover:border-brand"
                  >
                    <span className="font-medium">{a.applicant_name}</span>
                    <span className="text-muted-foreground">{a.application_reference}</span>
                    <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs">
                      {STATUS_LABELS[a.status] ?? a.status}
                    </span>
                  </Link>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">
                  No applications yet.
                </p>
              )}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <h2 className="font-semibold">Agents by region</h2>
            <div className="mt-4 space-y-2">
              {data.agents_by_region?.length ? (
                data.agents_by_region.map((r) => (
                  <div
                    key={r.region__name}
                    className="flex items-center justify-between rounded-lg border border-border/60 px-4 py-2 text-sm"
                  >
                    <span>{r.region__name}</span>
                    <span className="font-semibold text-brand">{r.count}</span>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">No agents yet.</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
