// P09 — Start your application. Minimal identity + cohort/district + privacy/
// terms acknowledgement → verified draft account (draft saved at creation).
// After contact verification (both codes), tokens are issued and we land on
// the P14 "application started" page.
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import DpaNav from "@/components/dpa/DpaNav";
import DpaFooter from "@/components/dpa/DpaFooter";
import Turnstile from "@/components/auth/Turnstile";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import { useFormDraft } from "@/hooks/use-form-draft";
import { createDraft } from "@/services/lib/storage";
import {
  dpaTokenStore,
  getDpaCohorts,
  getDpaDistricts,
  getDpaRegions,
  registerApplicant,
  resendDpaCode,
  verifyDpaEmail,
  verifyDpaMobile,
} from "@/services/api/dpa.service";

const DRAFT_KEY = "dpaApplyFormValues";

const emptyForm = {
  firstName: "",
  lastName: "",
  email: "",
  mobile: "",
  cohort: "",
  region: "",
  district: "",
  privacy: false,
  terms: false,
  comms: false,
};

export default function ApplyPage() {
  const navigate = useNavigate();
  const draft = useFormDraft(DRAFT_KEY);

  const [form, setForm] = useState(() => {
    // Read the draft directly (not via draft.restore(), which sets state
    // during render).
    const saved = createDraft(DRAFT_KEY).load();
    return { ...emptyForm, ...(saved || {}) };
  });
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileKey, setTurnstileKey] = useState(0);

  const [cohorts, setCohorts] = useState([]);
  const [cohortsLoaded, setCohortsLoaded] = useState(false);
  const [regions, setRegions] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [busy, setBusy] = useState(false);

  // Verification stage
  const [stage, setStage] = useState("form"); // form | verify | done
  const [applicationRef, setApplicationRef] = useState(null);
  const [emailCode, setEmailCode] = useState("");
  const [mobileCode, setMobileCode] = useState("");
  const [verified, setVerified] = useState({ email: false, mobile: false });
  const [verifyBusy, setVerifyBusy] = useState(false);

  useEffect(() => {
    document.title = "Start your application — Digital Procurement Agents";
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getDpaCohorts(), getDpaRegions()])
      .then(([c, r]) => {
        if (cancelled) return;
        setCohorts(c.filter((x) => x.status === "open" || x.status === "closing_soon"));
        setRegions(r);
      })
      .catch((err) => {
        if (!cancelled) toast.error(apiErrorMessage(err, "Couldn't load intake options."));
      })
      .finally(() => {
        if (!cancelled) setCohortsLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!form.region) {
      setDistricts([]);
      return;
    }
    let cancelled = false;
    getDpaDistricts(form.region)
      .then((d) => !cancelled && setDistricts(d))
      .catch(() => !cancelled && setDistricts([]));
    return () => {
      cancelled = true;
    };
  }, [form.region]);

  const set = (patch) => {
    setForm((f) => {
      const next = { ...f, ...patch };
      draft.persist(next);
      return next;
    });
  };

  const selectedCohort = cohorts.find((c) => c.id === form.cohort);
  const districtOpen =
    selectedCohort?.districts.find((d) => d.id === form.district)?.availability ===
    "open";

  const formValid =
    form.firstName.trim().length >= 2 &&
    form.lastName.trim().length >= 2 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email) &&
    /^\+?\d{9,15}$/.test(form.mobile.trim()) &&
    form.cohort &&
    form.region &&
    form.district &&
    districtOpen &&
    form.privacy &&
    form.terms;

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!formValid) return;
    if (!turnstileToken) {
      toast.error("Please complete the security check.");
      return;
    }
    setBusy(true);
    try {
      const res = await registerApplicant({
        first_name: form.firstName.trim(),
        last_name: form.lastName.trim(),
        email: form.email.trim(),
        mobile: form.mobile.trim(),
        cohort: form.cohort,
        region: form.region,
        district: form.district,
        privacy_notice_acknowledged: form.privacy,
        terms_acknowledged: form.terms,
        comms_consent: form.comms,
        turnstile_token: turnstileToken,
      });
      setApplicationRef(res.application_reference);
      setStage("verify");
      toast.success(res.message || "Account created. Verify your contacts to continue.");
    } catch (err) {
      toast.error(apiErrorMessage(err, "Couldn't start your application."));
      setTurnstileToken("");
      setTurnstileKey((k) => k + 1);
    } finally {
      setBusy(false);
    }
  };

  const handleVerify = async (kind) => {
    setVerifyBusy(true);
    try {
      const contact = kind === "email" ? form.email.trim() : form.mobile.trim();
      const code = kind === "email" ? emailCode : mobileCode;
      const fn = kind === "email" ? verifyDpaEmail : verifyDpaMobile;
      const res = await fn(contact, code.trim());
      setVerified((v) => ({ ...v, [kind]: res[`${kind}_verified`] ?? true }));
      if (res.access && res.refresh) {
        dpaTokenStore.set({ access: res.access, refresh: res.refresh });
        draft.clear();
        navigate("/dpa/application-started", {
          state: { reference: res.application_reference ?? applicationRef },
        });
        return;
      }
      toast.success(`${kind === "email" ? "Email" : "Mobile"} verified.`);
    } catch (err) {
      toast.error(apiErrorMessage(err, "The code is invalid or has expired."));
    } finally {
      setVerifyBusy(false);
    }
  };

  const handleResend = async (kind) => {
    const contact = kind === "email" ? form.email.trim() : form.mobile.trim();
    try {
      await resendDpaCode(contact, kind);
      toast.success("A new code has been sent.");
    } catch (err) {
      toast.error(apiErrorMessage(err, "Couldn't resend the code. Try again shortly."));
    }
  };

  return (
    <div className="font-montserrat">
      <DpaNav />
      <main className="container max-w-xl py-12 sm:py-16">
        {stage === "form" && (
          <form onSubmit={handleRegister} className="space-y-8">
            <header>
              <h1 className="font-display text-2xl font-bold sm:text-3xl">
                Start your application
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Create an account for the selected recruitment cohort. You can
                save your application and continue later, subject to the
                application deadline.
              </p>
            </header>

            {cohortsLoaded && !cohorts.length && (
              <Card className="border-amber-300 dark:border-amber-800">
                <CardContent className="pt-6 text-sm text-muted-foreground">
                  <p className="font-medium text-foreground">
                    Recruitment is not open yet.
                  </p>
                  <p className="mt-1">
                    No intake is currently accepting applications. Check the{" "}
                    <Link to="/dpa#dates" className="text-brand hover:underline">
                      recruitment dates and availability
                    </Link>{" "}
                    for announcements, or{" "}
                    <Link to="/dpa/support" className="text-brand hover:underline">
                      contact Application Support
                    </Link>
                    .
                  </p>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardContent className="space-y-4 pt-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="dpa-first">First name *</Label>
                    <Input
                      id="dpa-first"
                      value={form.firstName}
                      onChange={(e) => set({ firstName: e.target.value })}
                      maxLength={80}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="dpa-last">Last name *</Label>
                    <Input
                      id="dpa-last"
                      value={form.lastName}
                      onChange={(e) => set({ lastName: e.target.value })}
                      maxLength={80}
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="dpa-mobile">Mobile number *</Label>
                  <Input
                    id="dpa-mobile"
                    type="tel"
                    placeholder="+233…"
                    value={form.mobile}
                    onChange={(e) => set({ mobile: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="dpa-email">Email address *</Label>
                  <Input
                    id="dpa-email"
                    type="email"
                    value={form.email}
                    onChange={(e) => set({ email: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Cohort *</Label>
                  <Select
                    value={form.cohort}
                    onValueChange={(v) => set({ cohort: v, district: "" })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select an open intake" />
                    </SelectTrigger>
                    <SelectContent>
                      {cohorts.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Region *</Label>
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
                    <Label>District *</Label>
                    <Select
                      value={form.district}
                      onValueChange={(v) => set({ district: v })}
                      disabled={!form.region}
                    >
                      <SelectTrigger>
                        <SelectValue
                          placeholder={form.region ? "Select district" : "Region first"}
                        />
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
                {districtOpen === false && form.district && (
                  <p className="text-sm text-red-600 dark:text-red-400">
                    This district is not open for the selected intake. Choose
                    another district.
                  </p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardContent className="space-y-4 pt-6">
                <label className="flex items-start gap-3 text-sm">
                  <input
                    type="checkbox"
                    checked={form.privacy}
                    onChange={(e) => set({ privacy: e.target.checked })}
                    className="mt-0.5 h-4 w-4 accent-brand"
                  />
                  <span>
                    I acknowledge that I have read the{" "}
                    <Link to="/dpa/privacy-notice" className="text-brand hover:underline">
                      Applicant Privacy Notice
                    </Link>
                    . *
                  </span>
                </label>
                <label className="flex items-start gap-3 text-sm">
                  <input
                    type="checkbox"
                    checked={form.terms}
                    onChange={(e) => set({ terms: e.target.checked })}
                    className="mt-0.5 h-4 w-4 accent-brand"
                  />
                  <span>
                    I have read and accept the{" "}
                    <Link to="/dpa/terms" className="text-brand hover:underline">
                      Terms of Participation
                    </Link>
                    . *
                  </span>
                </label>
                <label className="flex items-start gap-3 text-sm text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={form.comms}
                    onChange={(e) => set({ comms: e.target.checked })}
                    className="mt-0.5 h-4 w-4 accent-brand"
                  />
                  <span>
                    I agree to receive programme updates and announcements by
                    SMS, email or other selected channels (optional).
                  </span>
                </label>
                <Turnstile
                  key={turnstileKey}
                  onVerify={setTurnstileToken}
                  onExpire={() => setTurnstileToken("")}
                  onError={() => setTurnstileToken("")}
                />
              </CardContent>
            </Card>

            <Button
              type="submit"
              disabled={!formValid || busy}
              className="w-full bg-brand-gradient text-brand-foreground"
            >
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Continue to verification
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              Already started?{" "}
              <Link to="/dpa/login" className="text-brand hover:underline">
                Login / Continue Application
              </Link>
            </p>
          </form>
        )}

        {stage === "verify" && (
          <div className="space-y-6">
            <header>
              <h1 className="flex items-center gap-2 font-display text-2xl font-bold sm:text-3xl">
                <ShieldCheck className="h-7 w-7 text-brand" /> Verify your
                contacts
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                We sent 6-digit codes to your email and mobile. Enter both to
                finish creating your draft application.
              </p>
            </header>

            <Card>
              <CardContent className="space-y-4 pt-6">
                <VerificationField
                  label={`Email code (${form.email})`}
                  value={emailCode}
                  onChange={setEmailCode}
                  verified={verified.email}
                  busy={verifyBusy}
                  onVerify={() => handleVerify("email")}
                  onResend={() => handleResend("email")}
                />
                <VerificationField
                  label={`Mobile code (${form.mobile})`}
                  value={mobileCode}
                  onChange={setMobileCode}
                  verified={verified.mobile}
                  busy={verifyBusy}
                  onVerify={() => handleVerify("mobile")}
                  onResend={() => handleResend("mobile")}
                />
              </CardContent>
            </Card>

            <p className="text-center text-sm text-muted-foreground">
              Application reference:{" "}
              <span className="font-semibold text-foreground">
                {applicationRef}
              </span>
            </p>
          </div>
        )}
      </main>
      <DpaFooter />
    </div>
  );
}

function VerificationField({
  label,
  value,
  onChange,
  verified,
  busy,
  onVerify,
  onResend,
}) {
  return (
    <div className="rounded-lg border border-border/70 p-4">
      <p className="text-sm font-medium">{label}</p>
      {verified ? (
        <p className="mt-2 text-sm font-medium text-green-700 dark:text-green-400">
          ✓ Verified
        </p>
      ) : (
        <div className="mt-2 flex gap-2">
          <Input
            value={value}
            onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 6))}
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="6-digit code"
            className="font-mono tracking-widest"
          />
          <Button onClick={onVerify} disabled={busy || value.length !== 6}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Verify"}
          </Button>
        </div>
      )}
      {!verified && (
        <button
          type="button"
          onClick={onResend}
          className="mt-2 text-xs text-brand hover:underline"
        >
          Resend code
        </button>
      )}
    </div>
  );
}
