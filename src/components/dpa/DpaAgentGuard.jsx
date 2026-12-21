// Guard for the agent workspace: applicant session + an approved Agent record.
import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { Loader2, ShieldAlert } from "lucide-react";

import { getAgentMe } from "@/services/api/dpa-agent.service";
import { getDpaAccessToken } from "@/services/api/dpa.service";

export default function DpaAgentGuard() {
  const [state, setState] = useState({ loading: true, agent: false });

  useEffect(() => {
    if (!getDpaAccessToken()) {
      setState({ loading: false, agent: false });
      return;
    }
    let cancelled = false;
    getAgentMe()
      .then(() => {
        if (!cancelled) setState({ loading: false, agent: true });
      })
      .catch(() => {
        if (!cancelled) setState({ loading: false, agent: false });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!getDpaAccessToken()) return <Navigate to="/dpa/login" replace />;

  if (state.loading) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-2 text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading your workspace…
      </div>
    );
  }

  if (!state.agent) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 text-center">
        <ShieldAlert className="h-12 w-12 text-muted-foreground" />
        <p className="max-w-sm text-sm text-muted-foreground">
          This workspace opens once your application is approved and you are
          activated as an agent. You can track your application status in your
          portal account.
        </p>
      </div>
    );
  }

  return <Outlet />;
}
