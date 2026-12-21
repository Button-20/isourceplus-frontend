// P10 — Login / continue application. Email or mobile + verification code
// (password auth arrives with the full application form in a later cycle).
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Loader2, Mail, Smartphone } from "lucide-react";
import { toast } from "sonner";

import DpaNav from "@/components/dpa/DpaNav";
import DpaFooter from "@/components/dpa/DpaFooter";
import Turnstile from "@/components/auth/Turnstile";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiErrorMessage } from "@/services/lib/api-error";
import {
  dpaTokenStore,
  loginApplicant,
  requestDpaLoginCode,
} from "@/services/api/dpa.service";

const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

export default function LoginPage() {
  const navigate = useNavigate();
  const [contact, setContact] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileKey, setTurnstileKey] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = "Login / Continue Application — Digital Procurement Agents";
  }, []);

  const kind = isEmail(contact) ? "email" : "mobile";

  const handleRequestCode = async (e) => {
    e.preventDefault();
    if (!turnstileToken) {
      toast.error("Please complete the security check.");
      return;
    }
    setBusy(true);
    try {
      await requestDpaLoginCode(contact.trim(), kind, turnstileToken);
      setSent(true);
      toast.info("If this contact is registered, a code has been sent.");
    } catch (err) {
      toast.error(apiErrorMessage(err, "Couldn't send a code."));
      setTurnstileToken("");
      setTurnstileKey((k) => k + 1);
    } finally {
      setBusy(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await loginApplicant(contact.trim(), code.trim(), turnstileToken);
      dpaTokenStore.set({ access: res.access, refresh: res.refresh });
      navigate("/dpa/application");
    } catch (err) {
      toast.error(apiErrorMessage(err, "Invalid or expired credentials."));
      setCode("");
      setTurnstileToken("");
      setTurnstileKey((k) => k + 1);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="font-montserrat">
      <DpaNav />
      <main className="container flex max-w-md flex-col py-16 sm:py-24">
        <header className="text-center">
          <h1 className="font-display text-2xl font-bold sm:text-3xl">
            Login / Continue Application
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Use your registered email or mobile number to access your account.
          </p>
        </header>

        <Card className="mt-8">
          <CardContent className="pt-6">
            {!sent ? (
              <form onSubmit={handleRequestCode} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="dpa-login-contact">Email or mobile number</Label>
                  <Input
                    id="dpa-login-contact"
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="you@example.com or +233…"
                    required
                  />
                </div>
                <Turnstile
                  key={turnstileKey}
                  onVerify={setTurnstileToken}
                  onExpire={() => setTurnstileToken("")}
                  onError={() => setTurnstileToken("")}
                />
                <Button
                  type="submit"
                  disabled={!contact.trim() || busy}
                  className="w-full bg-brand-gradient text-brand-foreground"
                >
                  {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Send verification code
                </Button>
              </form>
            ) : (
              <form onSubmit={handleLogin} className="space-y-4">
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  {kind === "email" ? (
                    <Mail className="h-4 w-4" />
                  ) : (
                    <Smartphone className="h-4 w-4" />
                  )}
                  Code sent to <strong className="text-foreground">{contact}</strong>
                </p>
                <div className="space-y-2">
                  <Label htmlFor="dpa-login-code">Verification code</Label>
                  <Input
                    id="dpa-login-code"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder="6-digit code"
                    className="font-mono tracking-widest"
                  />
                </div>
                <Button
                  type="submit"
                  disabled={code.length !== 6 || busy}
                  className="w-full bg-brand-gradient text-brand-foreground"
                >
                  {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Continue securely
                </Button>
                <button
                  type="button"
                  onClick={() => {
                    setSent(false);
                    setCode("");
                  }}
                  className="w-full text-center text-xs text-brand hover:underline"
                >
                  Use a different contact
                </button>
              </form>
            )}
          </CardContent>
        </Card>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          New applicant?{" "}
          <Link to="/dpa/apply" className="text-brand hover:underline">
            Start your application
          </Link>{" "}
          ·{" "}
          <Link to="/dpa/support" className="text-brand hover:underline">
            Application support
          </Link>
        </p>
      </main>
      <DpaFooter />
    </div>
  );
}
