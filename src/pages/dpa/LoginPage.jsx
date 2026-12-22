// P10 — Login / continue application. Email or mobile with EITHER a
// verification code OR a password (set from the application's Account step).
// Includes the password-reset flow.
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
  confirmDpaPasswordReset,
  dpaTokenStore,
  loginApplicant,
  requestDpaLoginCode,
  requestDpaPasswordReset,
} from "@/services/api/dpa.service";

const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

export default function LoginPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState("code"); // code | password | reset
  const [contact, setContact] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [sent, setSent] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileKey, setTurnstileKey] = useState(0);
  const [busy, setBusy] = useState(false);

  // Reset state
  const [resetSent, setResetSent] = useState(false);
  const [resetCode, setResetCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    document.title = "Login / Continue Application — Digital Procurement Agents";
  }, []);

  const kind = isEmail(contact) ? "email" : "mobile";

  const resetTurnstile = () => {
    setTurnstileToken("");
    setTurnstileKey((k) => k + 1);
  };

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
      // The first token was consumed by the request-code verification and
      // Turnstile tokens are single-use — force a fresh widget + token for
      // the login step.
      resetTurnstile();
      toast.info("If this contact is registered, a code has been sent.");
    } catch (err) {
      toast.error(apiErrorMessage(err, "Couldn't send a code."));
      resetTurnstile();
    } finally {
      setBusy(false);
    }
  };

  const handleCodeLogin = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await loginApplicant(contact.trim(), code.trim(), turnstileToken);
      dpaTokenStore.set({ access: res.access, refresh: res.refresh });
      navigate("/dpa/application");
    } catch (err) {
      toast.error(apiErrorMessage(err, "Invalid or expired credentials."));
      setCode("");
      resetTurnstile();
    } finally {
      setBusy(false);
    }
  };

  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    if (!turnstileToken) {
      toast.error("Please complete the security check.");
      return;
    }
    setBusy(true);
    try {
      const res = await loginApplicant(contact.trim(), "", turnstileToken, password);
      dpaTokenStore.set({ access: res.access, refresh: res.refresh });
      navigate("/dpa/application");
    } catch (err) {
      toast.error(apiErrorMessage(err, "Invalid or expired credentials."));
      setPassword("");
      resetTurnstile();
    } finally {
      setBusy(false);
    }
  };

  const handleResetRequest = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await requestDpaPasswordReset(contact.trim());
      setResetSent(true);
      toast.info("If this contact is registered, a reset code has been sent.");
    } catch (err) {
      toast.error(apiErrorMessage(err, "Couldn't send a reset code."));
    } finally {
      setBusy(false);
    }
  };

  const handleResetConfirm = async (e) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error("Password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const res = await confirmDpaPasswordReset(contact.trim(), resetCode.trim(), newPassword);
      dpaTokenStore.set({ access: res.access, refresh: res.refresh });
      toast.success("Password reset. You are signed in.");
      navigate("/dpa/application");
    } catch (err) {
      toast.error(apiErrorMessage(err, "The code is invalid or has expired."));
      resetTurnstile();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col font-montserrat">
      <DpaNav />
      <main className="container flex flex-1 max-w-md flex-col py-16 sm:py-24">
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
            {mode === "reset" ? (
              !resetSent ? (
                <form onSubmit={handleResetRequest} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="dpa-reset-contact">Email or mobile number</Label>
                    <Input
                      id="dpa-reset-contact"
                      value={contact}
                      onChange={(e) => setContact(e.target.value)}
                      required
                    />
                  </div>
                  <Button type="submit" disabled={!contact.trim() || busy} className="w-full bg-brand-gradient text-brand-foreground">
                    {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Send reset code
                  </Button>
                </form>
              ) : (
                <form onSubmit={handleResetConfirm} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="dpa-reset-code">Reset code</Label>
                    <Input
                      id="dpa-reset-code"
                      value={resetCode}
                      onChange={(e) => setResetCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      placeholder="6-digit code"
                      className="font-mono tracking-widest"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="dpa-reset-new">New password</Label>
                    <Input
                      id="dpa-reset-new"
                      type="password"
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="dpa-reset-confirm">Confirm new password</Label>
                    <Input
                      id="dpa-reset-confirm"
                      type="password"
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                    />
                  </div>
                  <Button type="submit" disabled={resetCode.length !== 6 || busy} className="w-full bg-brand-gradient text-brand-foreground">
                    {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Reset password &amp; sign in
                  </Button>
                </form>
              )
            ) : mode === "password" ? (
              <form onSubmit={handlePasswordLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="dpa-pass-contact">Email or mobile number</Label>
                  <Input
                    id="dpa-pass-contact"
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="dpa-pass-password">Password</Label>
                  <Input
                    id="dpa-pass-password"
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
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
                  disabled={!contact.trim() || !password || busy}
                  className="w-full bg-brand-gradient text-brand-foreground"
                >
                  {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Continue securely
                </Button>
              </form>
            ) : !sent ? (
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
              <form onSubmit={handleCodeLogin} className="space-y-4">
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  {kind === "email" ? <Mail className="h-4 w-4" /> : <Smartphone className="h-4 w-4" />}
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
                <Turnstile
                  key={turnstileKey}
                  onVerify={setTurnstileToken}
                  onExpire={() => setTurnstileToken("")}
                  onError={() => setTurnstileToken("")}
                />
                <Button
                  type="submit"
                  disabled={code.length !== 6 || busy || !turnstileToken}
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
                    resetTurnstile();
                  }}
                  className="w-full text-center text-xs text-brand hover:underline"
                >
                  Use a different contact
                </button>
              </form>
            )}

            {mode !== "reset" && (
              <div className="mt-4 flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setMode((m) => (m === "code" ? "password" : "code"));
                    setSent(false);
                    setCode("");
                  }}
                  className="text-brand hover:underline"
                >
                  {mode === "code" ? "Use password instead" : "Use a verification code instead"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("reset");
                    setResetSent(false);
                  }}
                  className="text-brand hover:underline"
                >
                  Forgot password?
                </button>
              </div>
            )}
            {mode === "reset" && (
              <button
                type="button"
                onClick={() => {
                  setMode("code");
                  setResetSent(false);
                }}
                className="mt-4 w-full text-center text-xs text-brand hover:underline"
              >
                Back to login
              </button>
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
