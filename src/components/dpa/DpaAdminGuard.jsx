// Staff guard for the DPA admin section: checks the platform session, then
// asks the backend whether this user holds a DPA staff role.
import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { Loader2, ShieldAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { getDpaAdminMe } from "@/services/api/dpa-admin.service";
import { useAuth } from "@/services/context/app.context";

export default function DpaAdminGuard() {
  const { token } = useAuth();
  const [state, setState] = useState({ loading: true, staff: false });

  useEffect(() => {
    if (!token) {
      setState({ loading: false, staff: false });
      return;
    }
    let cancelled = false;
    getDpaAdminMe()
      .then((me) => {
        if (!cancelled) setState({ loading: false, staff: me.is_dpa_staff === true });
      })
      .catch(() => {
        if (!cancelled) setState({ loading: false, staff: false });
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  if (!token) return <Navigate to="/dpa-admin/login" replace />;

  if (state.loading) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-2 text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Checking staff access…
      </div>
    );
  }

  if (!state.staff) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 text-center">
        <ShieldAlert className="h-12 w-12 text-muted-foreground" />
        <p className="max-w-sm text-sm text-muted-foreground">
          This area is for Hyve Management Systems staff with a Digital
          Procurement Agent role. If you believe this is a mistake, ask a system
          administrator to assign your role.
        </p>
        <Button variant="outline" asChild>
          <a href="/">Back to iSourcePlus</a>
        </Button>
      </div>
    );
  }

  return <Outlet />;
}
