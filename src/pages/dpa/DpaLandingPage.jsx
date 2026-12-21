// DPA public landing page — GUI spec screens P01–P08 as anchored sections.
// Admin-configurable content (programme, commercial, FAQs, cohorts) comes from
// the dpa config endpoints; static approved copy lives in src/data/dpa-content.
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  BadgeCheck,
  Calculator,
  CheckCircle2,
  ChevronDown,
  Clock,
  GraduationCap,
  MapPin,
  Search,
  X,
} from "lucide-react";

import DpaNav from "@/components/dpa/DpaNav";
import DpaFooter from "@/components/dpa/DpaFooter";
import useHashScroll from "@/components/landing/useHashScroll";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { apiErrorMessage } from "@/services/lib/api-error";
import {
  getDpaCohorts,
  getDpaConfig,
  getDpaDistricts,
  getDpaRegions,
} from "@/services/api/dpa.service";
import {
  COMMISSION_DISCLOSURE,
  CONDUCT_RULES,
  FIELD_DUTIES,
  INTAKE_STATUS_MESSAGES,
  PROCESS_STEPS,
  RESPONSIBILITIES,
  SELF_CHECK_QUESTIONS,
  TRAINING,
  TRAINING_MODULES,
} from "@/data/dpa-content";

const STATUS_BADGES = {
  not_yet_open: { label: "Not yet open", className: "bg-muted text-muted-foreground" },
  open: { label: "Open", className: "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300" },
  closing_soon: { label: "Closing soon", className: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300" },
  full: { label: "Full", className: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300" },
  closed: { label: "Closed", className: "bg-muted text-muted-foreground" },
  paused: { label: "Paused", className: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300" },
  tba: { label: "To be announced", className: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300" },
};

const dateTime = (iso) =>
  iso
    ? new Date(iso).toLocaleString("en-GH", {
        dateStyle: "long",
        timeStyle: "short",
        timeZone: "Africa/Accra",
      })
    : null;

export default function DpaLandingPage() {
  useHashScroll();
  const [config, setConfig] = useState(null);
  const [cohorts, setCohorts] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = "Become an i-SourcePlus Digital Procurement Agent";
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getDpaConfig(), getDpaCohorts()])
      .then(([cfg, coh]) => {
        if (cancelled) return;
        setConfig(cfg);
        setCohorts(coh);
      })
      .catch((err) => {
        if (!cancelled) setError(apiErrorMessage(err, "Couldn't load the programme information."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const anyOpen = cohorts.some((c) => c.status === "open" || c.status === "closing_soon");
  const programme = config?.programme;
  const commercial = config?.commercial;

  return (
    <div className="font-montserrat">
      <DpaNav />
      <main>
        <Hero programme={programme} anyOpen={anyOpen} />

        {loading && <SectionSkeleton />}
        {!loading && !error && (
          <>
            <ResponsibilitiesSection />
            <EligibilitySection cohorts={cohorts} anyOpen={anyOpen} />
            <CommissionSection commercial={commercial} />
            <ProcessSection />
            <TrainingSection />
            <FaqSection faqs={config?.faqs ?? []} />
            <DatesSection cohorts={cohorts} />
          </>
        )}

        {error && (
          <section className="container py-12">
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                {error}. Please try again later.
              </CardContent>
            </Card>
          </section>
        )}
      </main>
      <DpaFooter />
    </div>
  );
}

/* ------------------------------------------------------------------ */

function Hero({ programme, anyOpen }) {
  return (
    <section id="overview" className="scroll-mt-20 bg-brand-gradient text-brand-foreground">
      <div className="container relative py-20 sm:py-24">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-sm">
              <BadgeCheck className="h-4 w-4" /> Join the national agent programme
            </span>
            <h1 className="mt-6 max-w-3xl font-display text-3xl font-bold sm:text-5xl">
              {programme?.programme_name ?? "Become an i-SourcePlus Digital Procurement Agent"}
            </h1>
            <p className="mt-4 max-w-2xl text-base text-white/85 sm:text-lg">
              {programme?.tagline ??
                "Help businesses in your district find new opportunities"}
            </p>
            <p className="mt-2 max-w-2xl text-sm text-white/75">
              {programme?.description}
            </p>
            <p className="mt-4 max-w-2xl text-xs text-white/70">
              {programme?.status_notes}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button
                asChild={anyOpen}
                disabled={!anyOpen}
                size="lg"
                className={cn(
                  "bg-white text-brand hover:bg-white/90",
                  !anyOpen && "opacity-70",
                )}
              >
                {anyOpen ? (
                  <Link to="/dpa/apply">Apply Now</Link>
                ) : (
                  <span title={INTAKE_STATUS_MESSAGES.tba}>Apply Now</span>
                )}
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white"
              >
                <Link to="/dpa/login">Login / Continue Application</Link>
              </Button>
            </div>
            {!anyOpen && (
              <p className="mt-3 text-xs text-white/70">
                Applications open when an intake is published. See Dates &amp;
                availability below.
              </p>
            )}
          </div>
          <div>
            <img
              src="/dpa-assets/agents-hero.jpg"
              alt="Field agents showing a Ghanaian business owner how to use i-SourcePlus on a tablet"
              width={1100}
              height={809}
              className="w-full object-cover mix-blend-multiply brightness-125 saturate-110"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function ResponsibilitiesSection() {
  return (
    <section id="responsibilities" className="scroll-mt-20 py-16 sm:py-20">
      <div className="container">
        <h2 className="font-display text-2xl font-bold sm:text-3xl">
          What Digital Procurement Agents do
        </h2>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Help businesses use i-SourcePlus — show them the platform, guide them
          through registration and help them take their first steps.
        </p>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {RESPONSIBILITIES.map((r) => (
            <Card key={r.title}>
              <CardContent className="pt-6">
                <h3 className="font-semibold">{r.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{r.body}</p>
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="mt-10 grid gap-8 md:grid-cols-2">
          <div>
            <h3 className="font-semibold">What a typical day looks like</h3>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              {FIELD_DUTIES.map((d) => (
                <li key={d} className="flex gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                  {d}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-semibold">How agents work</h3>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              {CONDUCT_RULES.map((d) => (
                <li key={d} className="flex gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                  {d}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <Button variant="link" asChild className="mt-6 px-0">
          <Link to="/dpa#eligibility">Check your eligibility →</Link>
        </Button>
      </div>
    </section>
  );
}

function EligibilitySection({ cohorts, anyOpen }) {
  const [regions, setRegions] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [regionId, setRegionId] = useState("");
  const [districtId, setDistrictId] = useState("");
  const [checks, setChecks] = useState({});
  const [loadingRegions, setLoadingRegions] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoadingRegions(true);
    getDpaRegions()
      .then((d) => !cancelled && setRegions(d))
      .catch(() => !cancelled && setRegions([]))
      .finally(() => !cancelled && setLoadingRegions(false));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!regionId) {
      setDistricts([]);
      return;
    }
    let cancelled = false;
    getDpaDistricts(regionId)
      .then((d) => !cancelled && setDistricts(d))
      .catch(() => !cancelled && setDistricts([]));
    return () => {
      cancelled = true;
    };
  }, [regionId]);

  const selectedCohort = cohorts[0];
  const allChecked =
    SELF_CHECK_QUESTIONS.length > 0 &&
    SELF_CHECK_QUESTIONS.every((q) => checks[q.id] === "yes");

  const districtOpen = useMemo(() => {
    if (!selectedCohort || !districtId) return false;
    const row = selectedCohort.districts.find((d) => d.id === districtId);
    return row?.availability === "open";
  }, [selectedCohort, districtId]);

  return (
    <section id="eligibility" className="scroll-mt-20 bg-muted/40 py-16 sm:py-20">
      <div className="container">
        <h2 className="font-display text-2xl font-bold sm:text-3xl">
          Check your eligibility
        </h2>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          See whether this intake is a good fit. Start by choosing your region
          and district; the portal shows the approved requirements and
          availability for that intake.
        </p>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="dpa-region">Region</Label>
            <Select value={regionId} onValueChange={(v) => { setRegionId(v); setDistrictId(""); }}>
              <SelectTrigger id="dpa-region" disabled={loadingRegions}>
                <SelectValue placeholder={loadingRegions ? "Loading regions…" : "Select your region"} />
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
            <Label htmlFor="dpa-district">District</Label>
            <Select value={districtId} onValueChange={setDistrictId} disabled={!regionId || !districts.length}>
              <SelectTrigger id="dpa-district">
                <SelectValue placeholder={regionId ? (districts.length ? "Select your district" : "No districts available") : "Select a region first"} />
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

        <div className="mt-8">
          <h3 className="font-semibold">Quick self-check</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            For guidance only — HMS verifies eligibility during screening.
          </p>
          <div className="mt-4 space-y-3">
            {SELF_CHECK_QUESTIONS.map((q) => (
              <Card key={q.id}>
                <CardContent className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <span className="text-sm">{q.question}</span>
                  <div className="flex gap-2">
                    {["yes", "no"].map((v) => (
                      <Button
                        key={v}
                        variant={checks[q.id] === v ? "default" : "outline"}
                        size="sm"
                        onClick={() => setChecks((c) => ({ ...c, [q.id]: v }))}
                      >
                        {v === "yes" ? "Yes" : "No"}
                      </Button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-4">
            {districtId ? (
              districtOpen ? (
                <p className="flex items-center gap-2 text-sm font-medium text-green-700 dark:text-green-400">
                  <CheckCircle2 className="h-4 w-4" />
                  {allChecked
                    ? "Ready to apply? Your answers match the requirements shown. If recruitment is open in your district, select Apply Now."
                    : "Need help checking a requirement? Review the intake details or contact Application Support before submitting."}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">
                  District unavailable? View other approved intakes or check
                  back for new district announcements.
                </p>
              )
            ) : null}
            {anyOpen && (
              <Button asChild className="bg-brand-gradient text-brand-foreground">
                <Link to="/dpa/apply">Start application</Link>
              </Button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function CommissionSection({ commercial }) {
  const [count, setCount] = useState("");
  const [amount, setAmount] = useState("");

  const ratePercent = commercial?.commission_rate_percent ?? 20;
  const exampleAmount = commercial?.example_receipt_amount ?? "100.00";
  const currency = commercial?.currency ?? "GHS";
  const exampleCommission = (Number(exampleAmount) * ratePercent) / 100;

  const computed =
    count && amount && Number(count) >= 0 && Number(amount) >= 0
      ? (Number(count) * Number(amount) * ratePercent) / 100
      : null;

  return (
    <section id="commission" className="scroll-mt-20 py-16 sm:py-20">
      <div className="container">
        <h2 className="font-display text-2xl font-bold sm:text-3xl">
          How agent commission works
        </h2>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          The proposed programme rate is{" "}
          <strong>{ratePercent}%</strong> of the qualifying cleared
          subscription amount attributed to you, subject to the approved terms
          for your intake and your agent agreement.
        </p>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <Card>
            <CardContent className="pt-6">
              <h3 className="font-semibold">Illustrative example</h3>
              <div className="mt-4 flex items-center gap-3 text-sm">
                <span>
                  {currency} {exampleAmount} qualifying receipt × {ratePercent}%
                </span>
                <span>=</span>
                <span className="font-display text-xl font-bold text-brand">
                  {currency} {exampleCommission.toFixed(2)}
                </span>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Illustrative gross commission. Actual prices, qualifying
                receipts and net payouts may vary.
              </p>
              {commercial?.eligibility_notes && (
                <p className="mt-3 text-xs text-muted-foreground">
                  {commercial.eligibility_notes}
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <h3 className="flex items-center gap-2 font-semibold">
                <Calculator className="h-4 w-4" /> Illustrative calculator
              </h3>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="dpa-calc-count">Qualifying subscriptions</Label>
                  <Input
                    id="dpa-calc-count"
                    type="number"
                    min="0"
                    inputMode="numeric"
                    placeholder="e.g. 3"
                    value={count}
                    onChange={(e) => setCount(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="dpa-calc-amount">
                    Receipt amount ({currency})
                  </Label>
                  <Input
                    id="dpa-calc-amount"
                    type="number"
                    min="0"
                    inputMode="decimal"
                    placeholder={`e.g. ${exampleAmount}`}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                  />
                </div>
              </div>
              <div className="mt-4 rounded-lg bg-muted/60 p-4">
                <p className="text-xs text-muted-foreground">
                  Gross illustration ({ratePercent}% rate)
                </p>
                <p className="mt-1 font-display text-2xl font-bold text-brand">
                  {computed !== null
                    ? `${currency} ${computed.toFixed(2)}`
                    : `${currency} 0.00`}
                </p>
              </div>
              <div className="mt-3 flex items-center gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setCount("");
                    setAmount("");
                  }}
                >
                  Reset
                </Button>
                <p className="text-[11px] leading-snug text-muted-foreground">
                  No payout promise — this is an illustration only.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        <p className="mt-6 flex items-start gap-2 text-sm text-muted-foreground">
          <Clock className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            {COMMISSION_DISCLOSURE} Your agreement explains how HMS attributes
            sales, when a renewal qualifies, which adjustments apply and when
            verified commission is paid. Track qualifying activity and approved
            statements through your agent account after appointment.
          </span>
        </p>
        <Button variant="link" asChild className="mt-2 px-0">
          <Link to="/dpa/terms">Read the terms of participation →</Link>
        </Button>
      </div>
    </section>
  );
}

function ProcessSection() {
  return (
    <section id="process" className="scroll-mt-20 bg-muted/40 py-16 sm:py-20">
      <div className="container">
        <h2 className="font-display text-2xl font-bold sm:text-3xl">
          Recruitment and selection process
        </h2>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          From application to district deployment.
        </p>
        <ol className="mt-8 grid gap-4 md:grid-cols-5">
          {PROCESS_STEPS.map((s, i) => (
            <li key={s.title}>
              <Card className="h-full">
                <CardContent className="pt-6">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-gradient font-display text-sm font-bold text-brand-foreground">
                    {i + 1}
                  </span>
                  <h3 className="mt-3 text-sm font-semibold">{s.title}</h3>
                  <p className="mt-2 text-xs text-muted-foreground">{s.body}</p>
                </CardContent>
              </Card>
            </li>
          ))}
        </ol>
        <p className="mt-6 text-sm text-muted-foreground">
          Applications are reviewed against approved criteria. Final
          appointment is subject to authorised decisions and agreed terms.
          Status details are visible only after authentication.
        </p>
      </div>
    </section>
  );
}

function TrainingSection() {
  return (
    <section id="training" className="scroll-mt-20 py-16 sm:py-20">
      <div className="container">
        <h2 className="flex items-center gap-2 font-display text-2xl font-bold sm:text-3xl">
          <GraduationCap className="h-7 w-7 text-brand" /> Training and
          certification
        </h2>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Learn how to guide a business from its first conversation about
          i-SourcePlus to confident use of the platform. The proposed{" "}
          {TRAINING.durationHours}-hour programme combines demonstrations,
          guided practice and supervised fieldwork.
        </p>
        <div className="mt-8 grid gap-8 md:grid-cols-2">
          <div>
            <h3 className="font-semibold">What you&apos;ll learn</h3>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              {TRAINING_MODULES.map((m) => (
                <li key={m} className="flex gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                  {m}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-semibold">How certification works</h3>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {TRAINING.thresholds.map((t) => (
                <Card key={t.label}>
                  <CardContent className="py-4 text-center">
                    <p className="font-display text-xl font-bold text-brand">
                      {t.value}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {t.label}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
            <p className="mt-4 text-sm text-muted-foreground">{TRAINING.note}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function FaqSection({ faqs }) {
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return faqs;
    return faqs.filter(
      (f) =>
        f.question.toLowerCase().includes(q) || f.answer.toLowerCase().includes(q),
    );
  }, [faqs, query]);

  return (
    <section id="faq" className="scroll-mt-20 bg-muted/40 py-16 sm:py-20">
      <div className="container max-w-3xl">
        <h2 className="font-display text-2xl font-bold sm:text-3xl">
          Frequently asked questions
        </h2>
        <div className="relative mt-6">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search questions…"
            className="pl-9"
            aria-label="Search FAQs"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="mt-6 space-y-3">
          {filtered.map((f) => (
            <div key={f.id} className="rounded-xl border border-border/70 bg-card">
              <button
                type="button"
                onClick={() => setOpenId((v) => (v === f.id ? null : f.id))}
                aria-expanded={openId === f.id}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
              >
                <span className="text-sm font-medium">{f.question}</span>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
                    openId === f.id && "rotate-180 text-brand",
                  )}
                />
              </button>
              {openId === f.id && (
                <div className="border-t border-border/60 px-5 pb-5 pt-4">
                  <p className="text-sm text-muted-foreground">{f.answer}</p>
                </div>
              )}
            </div>
          ))}
          {!filtered.length && (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No results. Try a different search, or{" "}
              <Link to="/dpa/support" className="text-brand hover:underline">
                contact Application Support
              </Link>
              .
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

function DatesSection({ cohorts }) {
  return (
    <section id="dates" className="scroll-mt-20 py-16 sm:py-20">
      <div className="container">
        <h2 className="flex items-center gap-2 font-display text-2xl font-bold sm:text-3xl">
          <MapPin className="h-6 w-6 text-brand" /> Recruitment dates and
          availability
        </h2>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Find the next intake in your district. The national programme is
          planned to commence in January 2027. Recruitment may open at
          different times across districts. Times are shown in Ghana time (GMT).
        </p>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {cohorts.map((c) => {
            const badge = STATUS_BADGES[c.status] ?? STATUS_BADGES.tba;
            const message =
              INTAKE_STATUS_MESSAGES[c.status] ?? INTAKE_STATUS_MESSAGES.tba;
            const openDistrictCount = c.districts.filter(
              (d) => d.availability === "open",
            ).length;
            return (
              <Card key={c.id}>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="font-semibold">{c.name}</h3>
                    <span
                      className={cn(
                        "rounded-full px-3 py-1 text-xs font-medium",
                        badge.className,
                      )}
                    >
                      {badge.label}
                    </span>
                  </div>
                  <dl className="mt-4 space-y-1 text-sm text-muted-foreground">
                    <div className="flex justify-between gap-4">
                      <dt>Opening</dt>
                      <dd>{dateTime(c.opening_at) ?? "To be announced"}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt>Deadline</dt>
                      <dd>{dateTime(c.closing_at) ?? "To be announced"}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt>Districts accepting applications</dt>
                      <dd>{openDistrictCount}</dd>
                    </div>
                  </dl>
                  <p className="mt-4 text-sm text-muted-foreground">{message}</p>
                  <div className="mt-5 flex gap-3">
                    {c.status === "open" || c.status === "closing_soon" ? (
                      <Button asChild className="bg-brand-gradient text-brand-foreground">
                        <Link to="/dpa/apply">Apply Now</Link>
                      </Button>
                    ) : c.status === "closed" || c.status === "full" ? (
                      <Button variant="outline" asChild>
                        <Link to="/dpa/login">Login / Continue Application</Link>
                      </Button>
                    ) : (
                      <Button variant="outline" asChild>
                        <Link to="/dpa#eligibility">View eligibility</Link>
                      </Button>
                    )}
                    <Button variant="ghost" asChild>
                      <Link to="/dpa/support">Contact support</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
          {!cohorts.length && (
            <Card className="md:col-span-2">
              <CardContent className="py-8 text-center text-muted-foreground">
                <Clock className="mx-auto h-6 w-6" />
                <p className="mt-2 text-sm">
                  No intakes have been published yet. Check back soon.
                </p>
              </CardContent>
            </Card>
          )}
          <Card>
            <CardContent className="flex h-full flex-col justify-center pt-6">
              <p className="text-sm font-medium">In partnership with</p>
              <div className="mt-4 flex items-center gap-5">
                <img
                  src="/dpa-assets/nya-logo.png"
                  alt="National Youth Authority"
                  className="h-24 w-auto object-contain"
                  loading="lazy"
                />
                <img
                  src="/dpa-assets/yea-logo.png"
                  alt="Youth Employment Agency"
                  className="h-16 w-auto object-contain"
                  loading="lazy"
                />
              </div>
              <p className="mt-4 text-xs text-muted-foreground">
                Partner logos appear only where authorised.
              </p>
            </CardContent>
          </Card>
        </div>
        <p className="mt-4 text-xs text-muted-foreground">
          Apply Now is available only for an eligible open intake. Login /
          Continue Application stays available to existing applicants.
        </p>
      </div>
    </section>
  );
}

function SectionSkeleton() {
  return (
    <div className="container space-y-6 py-16">
      <Skeleton className="h-10 w-2/3" />
      <Skeleton className="h-4 w-1/2" />
      <div className="grid gap-4 md:grid-cols-3">
        <Skeleton className="h-40" />
        <Skeleton className="h-40" />
        <Skeleton className="h-40" />
      </div>
    </div>
  );
}
