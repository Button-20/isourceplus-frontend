// DPA "My Application" — cycle 2: the full 12-step application wizard
// (Sections A–O). Server is the source of truth: every Next/Save PATCHes the
// current section to /dpa/me/application/; Submit runs the server-side
// validation and issues the receipt.
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CheckCircle2, ChevronLeft, ChevronRight, Loader2, ShieldX, Upload, X } from "lucide-react";
import { toast } from "sonner";

import DpaNav from "@/components/dpa/DpaNav";
import DpaFooter from "@/components/dpa/DpaFooter";
import {
  SectionAccount,
  SectionDeclarations,
  SectionDeployment,
  SectionDigital,
  SectionEducation,
  SectionExperience,
  SectionLanguages,
  SectionMotivation,
  SectionPersonal,
  SectionReferees,
} from "@/components/dpa/DpaApplicationSections";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { apiErrorMessage } from "@/services/lib/api-error";
import {
  deleteDpaDocument,
  dpaTokenStore,
  getDpaAccessToken,
  getMyDpaApplication,
  patchMyDpaApplication,
  refreshDpaAccess,
  submitMyDpaApplication,
  uploadDpaDocument,
} from "@/services/api/dpa.service";
import {
  COMMITMENT_QUESTIONS,
  DECLARATION_ITEMS,
  DIGITAL_SKILL_QUESTIONS,
  DOCUMENT_TYPES,
  EXPERIENCE_QUESTIONS,
  LOCAL_KNOWLEDGE_QUESTIONS,
  MOTIVATION_QUESTIONS,
} from "@/data/dpa-form-options";

const STEPS = [
  { key: "account", label: "Account" },
  { key: "personal", label: "Personal" },
  { key: "education", label: "Education" },
  { key: "digital", label: "Digital skills" },
  { key: "experience", label: "Experience" },
  { key: "languages", label: "Languages" },
  { key: "deployment", label: "Deployment" },
  { key: "motivation", label: "Motivation" },
  { key: "referees", label: "Referees" },
  { key: "documents", label: "Documents" },
  { key: "declarations", label: "Declarations" },
  { key: "review", label: "Review & Submit" },
];

const SECTION_FIELDS = {
  account: [],
  personal: [
    "middle_name", "date_of_birth", "gender", "nationality", "ghana_card_number",
    "alternative_mobile", "residential_region", "residential_district",
    "community", "residential_address", "gps_address", "landmark",
  ],
  education: [
    "highest_qualification", "institution_name", "course_of_study",
    "completion_year", "currently_studying", "current_institution",
    "expected_completion_year",
  ],
  digital: ["digital_literacy_level", "digital_skills", "equipment"],
  experience: [
    "employment_status", "current_employer", "current_job_title",
    "experience_flags", "years_relevant_experience", "experience_description",
    "competencies",
  ],
  languages: [
    "primary_language", "additional_languages", "english_proficiency",
    "local_language_proficiency",
  ],
  deployment: [
    "preferred_community", "alternative_region", "alternative_district",
    "deployment_type", "willing_travel_within", "willing_nearby",
    "willing_relocate", "preferred_start_date", "availability", "local_knowledge",
  ],
  motivation: ["motivation_answers", "commitment"],
  referees: ["referees"],
  documents: ["documents_declaration"],
  declarations: ["declarations"],
};

const hasAll = (obj, keys) => keys.every((k) => k in (obj || {}));

const STATUS_LABELS = {
  draft: "Draft",
  submitted: "Submitted",
  under_review: "Under review",
  more_info_required: "More information required",
  shortlisted: "Shortlisted",
  identity_verification: "Identity verification",
  approved: "Approved",
  rejected: "Rejected",
  withdrawn: "Withdrawn",
};

const STATUS_VIEW_TITLES = {
  submitted: "Application Submitted Successfully",
  under_review: "Application under review",
  more_info_required: "More information required",
  shortlisted: "You have been shortlisted",
  identity_verification: "Identity verification in progress",
  approved: "Application approved",
  rejected: "Application not approved",
  withdrawn: "Application withdrawn",
};

const STATUS_VIEW_BODY = {
  under_review: "Our recruitment team is reviewing your application. We will contact you through your registered email or mobile number.",
  more_info_required: "The recruitment team needs additional information from you. Check your email for instructions, or contact Application Support with your reference.",
  shortlisted: "You have met the initial criteria. The team may invite you to an interview, assessment or verification.",
  identity_verification: "We are verifying your identity and documents. This can take a few days.",
  approved: "Your application has been approved. Complete any outstanding steps (training, deployment) and follow the instructions you receive.",
  rejected: "Unfortunately your application was not approved. The decision reason is shown below; contact Application Support if you have questions.",
  withdrawn: "Your application has been withdrawn. Contact Application Support if you would like to reapply in a future intake.",
};

const STATUS_VIEW_NEXT = {
  submitted: "Application review and verification",
  under_review: "Await the review outcome",
  more_info_required: "Provide the requested information",
  shortlisted: "Await an interview or assessment invitation",
  identity_verification: "Await the verification outcome",
  approved: "Complete any outstanding steps and follow instructions",
  rejected: "Contact support for next steps",
  withdrawn: "Check future intakes",
};


function validateStep(key, app) {
  const missing = [];
  switch (key) {
    case "personal":
      if (!app.date_of_birth) missing.push("date of birth");
      if (!app.nationality) missing.push("nationality");
      if (!app.ghana_card_number) missing.push("Ghana Card number");
      if (!app.residential_region || !app.residential_district) missing.push("residential region and district");
      if (!app.residential_address) missing.push("residential address");
      break;
    case "education":
      if (!app.highest_qualification) missing.push("highest qualification");
      break;
    case "digital":
      if (!app.digital_literacy_level) missing.push("digital literacy rating");
      if (!hasAll(app.digital_skills, DIGITAL_SKILL_QUESTIONS.map((q) => q.key)))
        missing.push("all digital skills answers");
      if (!hasAll(app.equipment, ["owns_smartphone", "laptop_tablet", "regular_internet", "primary_internet_access", "reliable_power", "field_mobile_apps"]))
        missing.push("all equipment answers");
      break;
    case "experience":
      if (!app.employment_status) missing.push("employment status");
      if (!hasAll(app.experience_flags, EXPERIENCE_QUESTIONS.map((q) => q.key)))
        missing.push("all experience answers");
      break;
    case "languages":
      if (!app.primary_language) missing.push("primary language");
      if (!(app.additional_languages || []).length) missing.push("an additional language");
      if (!app.english_proficiency || !app.local_language_proficiency)
        missing.push("language proficiencies");
      break;
    case "deployment":
      if (!app.preferred_community) missing.push("preferred community");
      if (!app.deployment_type) missing.push("deployment type");
      if (app.willing_travel_within === null || app.willing_travel_within === undefined)
        missing.push("travel answer");
      if (!app.availability) missing.push("availability");
      if (!app.preferred_start_date) missing.push("preferred start date");
      if (!hasAll(app.local_knowledge, LOCAL_KNOWLEDGE_QUESTIONS.map((q) => q.key)))
        missing.push("local knowledge answers");
      break;
    case "motivation":
      if (!hasAll(app.motivation_answers, MOTIVATION_QUESTIONS.filter((q) => q.key !== "expectations").map((q) => q.key)))
        missing.push("all motivation answers");
      if (!hasAll(app.commitment, COMMITMENT_QUESTIONS.map((q) => q.key)))
        missing.push("all commitment answers");
      if (app.commitment?.commission_based !== true)
        missing.push("commission-based confirmation");
      break;
    case "documents":
      if (!(app.documents || []).some((d) => d.doc_type === "ghana_card"))
        missing.push("your Ghana Card / identity document");
      if (app.documents_declaration !== true) missing.push("the documents declaration");
      break;
    case "declarations":
      if ((app.declarations || []).length < DECLARATION_ITEMS.length)
        missing.push("all declarations");
      break;
    default:
      break;
  }
  return missing;
}

export default function MyApplicationPage() {
  const navigate = useNavigate();
  const [app, setApp] = useState(null);
  const [access, setAccess] = useState(null);
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = "My Application — Digital Procurement Agents";
  }, []);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      let token = getDpaAccessToken();
      if (!token) {
        navigate("/dpa/login");
        return;
      }
      try {
        const data = await getMyDpaApplication(token);
        if (cancelled) return;
        setAccess(token);
        setApp(data);
        
      } catch {
        const tokens = dpaTokenStore.get();
        if (tokens?.refresh) {
          try {
            const res = await refreshDpaAccess(tokens.refresh);
            dpaTokenStore.set({ ...tokens, access: res.access });
            const data = await getMyDpaApplication(res.access);
            if (cancelled) return;
            setAccess(res.access);
            setApp(data);
            
          } catch {
            dpaTokenStore.clear();
            navigate("/dpa/login");
            return;
          }
        } else {
          dpaTokenStore.clear();
          navigate("/dpa/login");
          return;
        }
      }
      if (!cancelled) setLoading(false);
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  const set = useCallback((patch) => setApp((a) => ({ ...a, ...patch })), []);

  const sectionPayload = useCallback(
    (key) => {
      const payload = {};
      for (const field of SECTION_FIELDS[key]) {
        if (app[field] !== undefined) payload[field] = app[field];
      }
      return payload;
    },
    [app],
  );

  const saveSection = async (key) => {
    const payload = sectionPayload(key);
    if (!Object.keys(payload).length) return true;
    try {
      const updated = await patchMyDpaApplication(access, payload);
      setApp((a) => ({ ...a, ...updated }));
      return true;
    } catch (err) {
      toast.error(apiErrorMessage(err, "Couldn't save this section."));
      return false;
    }
  };

  const goNext = async () => {
    const missing = validateStep(STEPS[step].key, app);
    if (missing.length) {
      toast.error(`Please complete: ${missing.join(", ")}.`);
      return;
    }
    setSaving(true);
    const ok = await saveSection(STEPS[step].key);
    setSaving(false);
    if (ok) {
      setStep((s) => Math.min(s + 1, STEPS.length - 1));
      window.scrollTo({ top: 0 });
    }
  };

  const goBack = () => {
    setStep((s) => Math.max(s - 1, 0));
    window.scrollTo({ top: 0 });
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const res = await submitMyDpaApplication(access);
      setApp((a) => ({ ...a, status: res.status, submitted_at: res.submitted_at }));
      toast.success(res.message || "Application submitted.");
      window.scrollTo({ top: 0 });
    } catch (err) {
      const errors = err?.response?.data?.errors;
      if (errors) {
        const lines = Object.entries(errors)
          .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(" ") : v}`)
          .join("\n");
        toast.error(lines);
      } else {
        toast.error(apiErrorMessage(err, "Couldn't submit your application."));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpload = async (docType, file) => {
    try {
      const doc = await uploadDpaDocument(access, docType, file);
      setApp((a) => ({ ...a, documents: [...(a.documents || []), doc] }));
      toast.success("Document uploaded.");
    } catch (err) {
      toast.error(apiErrorMessage(err, "Couldn't upload the document."));
    }
  };

  const handleDelete = async (docId) => {
    try {
      await deleteDpaDocument(access, docId);
      setApp((a) => ({
        ...a,
        documents: (a.documents || []).filter((d) => d.id !== docId),
      }));
    } catch (err) {
      toast.error(apiErrorMessage(err, "Couldn't delete the document."));
    }
  };

  const logout = () => {
    dpaTokenStore.clear();
    navigate("/dpa");
  };

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col font-montserrat">
        <DpaNav />
        <main className="container flex flex-1 items-center gap-2 py-16 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading your application…
        </main>
        <DpaFooter />
      </div>
    );
  }

  if (app && app.status !== "draft") {
    return (
      <div className="flex min-h-screen flex-col font-montserrat">
        <DpaNav />
        <main className="container flex flex-1 max-w-xl flex-col py-12">
          <header className="flex items-center justify-between gap-4">
            <h1 className="font-display text-2xl font-bold sm:text-3xl">My Application</h1>
            <Button variant="outline" size="sm" onClick={logout}>Sign out</Button>
          </header>
          <Card className="mt-6">
            <CardContent className="flex flex-col items-center pt-10 text-center">
              {app.status === "rejected" ? (
                <ShieldX className="h-14 w-14 text-red-500 dark:text-red-400" />
              ) : (
                <CheckCircle2 className="h-14 w-14 text-green-600 dark:text-green-400" />
              )}
              <h2 className="mt-4 font-display text-xl font-bold">
                {STATUS_VIEW_TITLES[app.status] ?? "Application Status"}
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                {STATUS_VIEW_BODY[app.status] ??
                  "Your application for the i-SourcePlus Digital Procurement Agent Programme has been received."}
              </p>
              <dl className="mt-6 w-full space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Application reference</dt>
                  <dd className="font-semibold">{app.application_reference}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Status</dt>
                  <dd className="font-medium">{STATUS_LABELS[app.status] ?? app.status}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Submitted</dt>
                  <dd className="font-medium">
                    {app.submitted_at ? new Date(app.submitted_at).toLocaleString() : "—"}
                  </dd>
                </div>
                {app.decision_reason && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-left text-muted-foreground">Decision</dt>
                    <dd className="text-right font-medium">{app.decision_reason}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Next step</dt>
                  <dd className="font-medium">
                    {STATUS_VIEW_NEXT[app.status] ?? "Application review and verification"}
                  </dd>
                </div>
              </dl>
              <p className="mt-4 text-xs text-muted-foreground">
                You will receive updates through your registered email address
                or mobile number.
              </p>
              {app.agent && (
                <Button
                  asChild
                  className="mt-6 w-full bg-brand-gradient text-brand-foreground"
                >
                  <Link to="/dpa-agent">
                    Go to my agent workspace ({app.agent.agent_code})
                  </Link>
                </Button>
              )}
              <Button variant="outline" asChild className="mt-6 w-full">
                <Link to="/dpa/support">Contact Application Support</Link>
              </Button>
            </CardContent>
          </Card>
        </main>
        <DpaFooter />
      </div>
    );
  }

  const key = STEPS[step].key;
  const applicant = app?.applicant ?? {};

  return (
    <div className="flex min-h-screen flex-col font-montserrat">
      <DpaNav />
      <main className="container flex-1 max-w-3xl py-10">
        <header className="flex items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold sm:text-3xl">My Application</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Reference{" "}
              <span className="font-medium text-foreground">{app.application_reference}</span>{" "}
              · {app.completion_percent ?? 0}% complete
            </p>
          </div>
          <div className="flex items-center gap-2">
            {app.agent && (
              <Button
                asChild
                className="bg-brand-gradient text-brand-foreground"
              >
                <Link to="/dpa-agent">Go to my agent workspace</Link>
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={logout}>Sign out</Button>
          </div>
        </header>

        {/* Step indicator */}
        <ol className="mt-6 flex flex-wrap gap-2">
          {STEPS.map((s, i) => {
            const complete = validateStep(s.key, app).length === 0;
            return (
              <li key={s.key}>
                <button
                  type="button"
                  onClick={() => setStep(i)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                    i === step
                      ? "border-brand bg-brand text-brand-foreground"
                      : complete
                        ? "border-green-300 bg-green-50 text-green-700 dark:border-green-800 dark:bg-green-950/40 dark:text-green-400"
                        : "border-border text-muted-foreground hover:border-brand",
                  )}
                >
                  {complete && i !== step ? "✓ " : ""}
                  {s.label}
                </button>
              </li>
            );
          })}
        </ol>

        <Card className="mt-6">
          <CardContent className="pt-6">
            <h2 className="mb-5 font-display text-lg font-semibold">
              {STEPS[step].label}
            </h2>

            {key === "account" && (
              <SectionAccount applicant={applicant} access={access} onPasswordChanged={() => setApp((a) => ({ ...a, applicant: { ...a.applicant, has_password: true } }))} />
            )}
            {key === "personal" && <SectionPersonal app={app} set={set} />}
            {key === "education" && <SectionEducation app={app} set={set} />}
            {key === "digital" && <SectionDigital app={app} set={set} />}
            {key === "experience" && <SectionExperience app={app} set={set} />}
            {key === "languages" && <SectionLanguages app={app} set={set} />}
            {key === "deployment" && <SectionDeployment app={app} set={set} />}
            {key === "motivation" && <SectionMotivation app={app} set={set} />}
            {key === "referees" && <SectionReferees app={app} set={set} />}
            {key === "documents" && (
              <DocumentsSection app={app} set={set} onUpload={handleUpload} onDelete={handleDelete} />
            )}
            {key === "declarations" && <SectionDeclarations app={app} set={set} />}
            {key === "review" && <ReviewSection app={app} />}
          </CardContent>
        </Card>

        <div className="mt-6 flex items-center justify-between">
          <Button variant="outline" onClick={goBack} disabled={step === 0 || saving}>
            <ChevronLeft className="mr-1 h-4 w-4" /> Previous
          </Button>
          {step < STEPS.length - 1 ? (
            <Button
              onClick={goNext}
              disabled={saving}
              className="bg-brand-gradient text-brand-foreground"
            >
              {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Save &amp; continue <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          ) : (
            <Button
              onClick={handleSubmit}
              disabled={submitting || saving}
              className="bg-brand-gradient text-brand-foreground"
            >
              {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Submit Application
            </Button>
          )}
        </div>
        {step === STEPS.length - 1 && (
          <p className="mt-3 text-center text-xs text-muted-foreground">
            Submitting creates one receipt. Review everything above before you
            submit — submitted applications cannot be edited.
          </p>
        )}
      </main>
      <DpaFooter />
    </div>
  );
}

/* ---------------------------- documents step ------------------------------ */

function DocumentsSection({ app, set, onUpload, onDelete }) {
  const [busyType, setBusyType] = useState(null);
  const documents = app.documents ?? [];

  const handleFile = async (docType, e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusyType(docType);
    await onUpload(docType, file);
    setBusyType(null);
  };

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        Supported formats: PDF, JPG, PNG (CV also accepts DOC/DOCX). Max 5 MB
        per file. Documents are reviewed during verification.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        {DOCUMENT_TYPES.map((t) => {
          const existing = documents.filter((d) => d.doc_type === t.value);
          return (
            <div key={t.value} className="rounded-lg border border-border/70 p-4">
              <p className="text-sm font-medium">
                {t.label}
                {t.required && <span className="text-red-500"> *</span>}
              </p>
              <ul className="mt-2 space-y-1">
                {existing.map((d) => (
                  <li key={d.id} className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate text-muted-foreground">
                      ✓ {d.original_name || d.file?.split("/").pop()}
                      {d.verification_status === "verified" && " · verified"}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDelete(d.id)}
                      className="text-muted-foreground hover:text-red-500"
                      aria-label={`Remove ${d.original_name}`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
              <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-md border border-dashed border-border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:border-brand hover:text-brand">
                {busyType === t.value ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                {existing.length ? "Replace" : "Upload"}
                <input
                  type="file"
                  className="hidden"
                  accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                  onChange={(e) => handleFile(t.value, e)}
                  disabled={busyType !== null}
                />
              </label>
            </div>
          );
        })}
      </div>
      <label className="flex items-start gap-3 text-sm">
        <input
          type="checkbox"
          checked={app.documents_declaration === true}
          onChange={(e) => set({ documents_declaration: e.target.checked })}
          className="mt-0.5 h-4 w-4 accent-brand"
        />
        <span>
          I confirm that the documents submitted with this application are
          genuine and relate to me. I understand that false or misleading
          information may result in rejection, suspension, or termination of my
          participation. *
        </span>
      </label>
    </div>
  );
}

/* ------------------------------ review step ------------------------------- */

function Row({ label, value }) {
  return (
    <div className="flex justify-between gap-4 border-b border-border/50 py-1.5 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium">{value || "—"}</span>
    </div>
  );
}

function ReviewSection({ app }) {
  const docs = app.documents ?? [];
  const summary = useMemo(
    () => [
      ["Name", `${app.applicant?.first_name ?? ""} ${app.middle_name ?? ""} ${app.applicant?.last_name ?? ""}`.trim()],
      ["Date of birth", app.date_of_birth ?? "—"],
      ["Nationality", app.nationality],
      ["Ghana Card", app.ghana_card_number ? "provided" : "—"],
      ["Residential", app.residential_address],
      ["Highest qualification", app.highest_qualification],
      ["Digital literacy", app.digital_literacy_level],
      ["Employment status", app.employment_status],
      ["Primary language", app.primary_language],
      ["Deployment type", app.deployment_type],
      ["Availability", app.availability],
      ["Referees", (app.referees ?? []).filter((r) => r.full_name).length || "0"],
      ["Documents", `${docs.length} uploaded`],
      ["Declarations", `${(app.declarations ?? []).length}/${DECLARATION_ITEMS.length}`],
      ["Cohort", app.cohort?.name],
      ["District", `${app.district?.name ?? ""} · ${app.region?.name ?? ""}`],
    ],
    [app, docs.length],
  );

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Review your application before submitting. Use the step buttons above
        to edit any section.
      </p>
      <div>
        {summary.map(([label, value]) => (
          <Row key={label} label={label} value={value} />
        ))}
      </div>
      <p className="rounded-lg bg-muted/60 p-4 text-xs text-muted-foreground">
        By submitting, you confirm the information is accurate, the documents
        are genuine, and you understand the commission-based nature of the
        opportunity. Selection and deployment are subject to approval.
      </p>
    </div>
  );
}
