// Dedicated DPA admin sign-in: email + password only (admins are provisioned
// via the CRM as platform staff). On success the standard platform session is
// persisted and the page hard-navigates so the auth context re-initialises.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import Logo from "@/components/common/Logo";
import ThemeToggle from "@/components/common/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiErrorMessage } from "@/services/lib/api-error";
import { authStorage } from "@/services/lib/auth";
import { loginDpaAdmin } from "@/services/api/dpa-admin.service";

export default function DpaAdminLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = "DPA Admin — Sign in";
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setBusy(true);
    try {
      const data = await loginDpaAdmin(email, password);
      if (data?.two_fa_required) {
        toast.info("This account uses two-factor authentication — use the standard sign-in page.");
        return;
      }
      authStorage.setSession({
        access: data.access,
        refresh: data.refresh,
        userEmail: data.user_email,
        profileId: data.profile_id,
        userId: data.id,
      });
      // Hard navigation re-initialises the auth context with the new session.
      window.location.assign("/dpa-admin");
    } catch (err) {
      toast.error(apiErrorMessage(err, "Incorrect or invalid email and or password."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-muted/30 px-4">
      <div className="flex items-center gap-3">
        <Logo imgClassName="h-12" />
        <div>
          <p className="font-display text-lg font-bold">DPA Admin Console</p>
          <p className="text-xs text-muted-foreground">
            Digital Procurement Agent programme
          </p>
        </div>
      </div>

      <Card className="w-full max-w-sm">
        <CardContent className="pt-6">
          <div className="mb-5 text-center">
            <ShieldCheck className="mx-auto h-8 w-8 text-brand" />
            <h1 className="mt-2 font-display text-xl font-bold">
              Staff sign in
            </h1>
            <p className="mt-1 text-xs text-muted-foreground">
              For Hyve Management Systems staff only.
            </p>
          </div>
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="admin-email">Email address</Label>
              <Input
                id="admin-email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="admin-password">Password</Label>
              <Input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <Button
              type="submit"
              disabled={busy || !email.trim() || !password}
              className="w-full bg-brand-gradient text-brand-foreground"
            >
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Sign in
            </Button>
          </form>
          <p className="mt-4 text-center text-xs text-muted-foreground">
            Applicants and agents:{" "}
            <Link to="/dpa/login" className="text-brand hover:underline">
              use the applicant portal
            </Link>
          </p>
        </CardContent>
      </Card>

      <ThemeToggle />
    </div>
  );
}
