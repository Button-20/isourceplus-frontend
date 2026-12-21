// DPA admin — district deployment coverage table.
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { apiErrorMessage } from "@/services/lib/api-error";
import { getDpaDeployment } from "@/services/api/dpa-admin.service";

export default function DpaAdminDeploymentPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [region, setRegion] = useState("");

  useEffect(() => {
    document.title = "DPA Admin — Deployment";
  }, []);

  useEffect(() => {
    let cancelled = false;
    getDpaDeployment()
      .then((d) => !cancelled && setRows(d))
      .catch((err) => !cancelled && setError(apiErrorMessage(err, "Couldn't load deployment data.")))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  const regionNames = [...new Set(rows.map((r) => r.region_name))];
  const filtered = region ? rows.filter((r) => r.region_name === region) : rows;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-bold">District deployment</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Agent coverage across districts.
        </p>
      </header>

      {regionNames.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setRegion("")}
            className={
              "rounded-full border px-3 py-1 text-xs font-medium " +
              (!region
                ? "border-brand bg-brand text-brand-foreground"
                : "border-border text-muted-foreground hover:border-brand")
            }
          >
            All regions
          </button>
          {regionNames.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => setRegion(name)}
              className={
                "rounded-full border px-3 py-1 text-xs font-medium " +
                (region === name
                  ? "border-brand bg-brand text-brand-foreground"
                  : "border-border text-muted-foreground hover:border-brand")
              }
            >
              {name}
            </button>
          ))}
        </div>
      )}

      {error && <p className="text-muted-foreground">{error}</p>}
      {loading ? (
        <p className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading…
        </p>
      ) : (
        <Card>
          <CardContent className="pt-6">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="py-2 pr-4">District</th>
                    <th className="py-2 pr-4">Region</th>
                    <th className="py-2 pr-4">Intake</th>
                    <th className="py-2 pr-4">Applications</th>
                    <th className="py-2 pr-4">Approved</th>
                    <th className="py-2 pr-4">Active agents</th>
                    <th className="py-2">Inactive</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r) => (
                    <tr key={r.district_id} className="border-b border-border/40">
                      <td className="py-2 pr-4 font-medium">{r.district_name}</td>
                      <td className="py-2 pr-4 text-muted-foreground">{r.region_name}</td>
                      <td className="py-2 pr-4 text-muted-foreground">
                        {r.cohort_availability ?? "—"}
                      </td>
                      <td className="py-2 pr-4">{r.applications}</td>
                      <td className="py-2 pr-4">{r.approved}</td>
                      <td className="py-2 pr-4 font-semibold text-brand">
                        {r.active_agents}
                      </td>
                      <td className="py-2">{r.inactive_agents}</td>
                    </tr>
                  ))}
                  {!filtered.length && (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-muted-foreground">
                        No districts found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
