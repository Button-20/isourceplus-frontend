// Minimal "My Application" view for cycle 1 — shows the saved draft
// (reference, cohort, district, status). The detailed multi-step application
// form lands in the next cycle.
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";

import DpaNav from "@/components/dpa/DpaNav";
import DpaFooter from "@/components/dpa/DpaFooter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  dpaTokenStore,
  getDpaAccessToken,
  getMyDpaApplication,
  refreshDpaAccess,
} from "@/services/api/dpa.service";

export default function MyApplicationPage() {
  const navigate = useNavigate();
  const [application, setApplication] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = "My Application — Digital Procurement Agents";
  }, []);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      let access = getDpaAccessToken();
      if (!access) {
        navigate("/dpa/login");
        return;
      }
      try {
        let data = await getMyDpaApplication(access);
        setApplication(data);
      } catch {
        // Token may have expired — try a single refresh.
        const tokens = dpaTokenStore.get();
        if (tokens?.refresh) {
          try {
            const res = await refreshDpaAccess(tokens.refresh);
            dpaTokenStore.set({ ...tokens, access: res.access });
            const data = await getMyDpaApplication(res.access);
            if (!cancelled) {
              setApplication(data);
              setLoading(false);
            }
            return;
          } catch {
            /* fall through to login */
          }
        }
        dpaTokenStore.clear();
        navigate("/dpa/login");
        return;
      }
      if (!cancelled) setLoading(false);
    };
    load().catch(() => {
      if (!cancelled) {
        setError("Couldn't load your application.");
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  const logout = () => {
    dpaTokenStore.clear();
    navigate("/dpa");
  };

  return (
    <div className="font-montserrat">
      <DpaNav />
      <main className="container flex max-w-xl flex-col py-12">
        <header className="flex items-center justify-between gap-4">
          <h1 className="font-display text-2xl font-bold sm:text-3xl">
            My Application
          </h1>
          <Button variant="outline" size="sm" onClick={logout}>
            Sign out
          </Button>
        </header>

        {loading && (
          <p className="mt-8 flex items-center gap-2 text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading…
          </p>
        )}
        {error && <p className="mt-8 text-muted-foreground">{error}</p>}

        {application && (
          <Card className="mt-6">
            <CardContent className="space-y-4 pt-6">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Reference</span>
                <span className="font-semibold">
                  {application.application_reference}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Status</span>
                <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium capitalize">
                  {application.status}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Cohort</span>
                <span className="font-medium">{application.cohort?.name}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">District</span>
                <span className="font-medium">
                  {application.district?.name} · {application.region?.name}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">
                  Contact verification
                </span>
                <span className="text-sm">
                  {application.applicant?.email_verified ? "✓" : "—"} Email ·{" "}
                  {application.applicant?.mobile_verified ? "✓" : "—"} Mobile
                </span>
              </div>
              <p className="rounded-lg bg-muted/60 p-4 text-xs text-muted-foreground">
                The detailed application form opens in the next phase of the
                programme rollout. Your draft is saved — check back here for
                updates.
              </p>
              <Button variant="outline" asChild className="w-full">
                <Link to="/dpa/support">Contact Application Support</Link>
              </Button>
            </CardContent>
          </Card>
        )}
      </main>
      <DpaFooter />
    </div>
  );
}
