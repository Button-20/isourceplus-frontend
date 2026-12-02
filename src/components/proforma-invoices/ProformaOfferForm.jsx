import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/contexts/app.context";
import { toast } from "sonner";
import {
  Loader2,
  Save,
  ArrowLeft,
  ArrowRight,
  ReceiptText,
  Sparkles,
  Check,
  ClipboardCheck,
} from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  getCurrencyChoices,
  getExtraValueChoices,
  getPriorityChoices,
} from "@/services/api/choices.service";
import { normalizeChoices } from "@/utils/choices";
import {
  DELIVERY_OPTIONS,
  NO_DELIVERY,
  deliveryPayload,
} from "@/utils/delivery";
import { apiErrorMessage } from "@/services/lib/api-error";
import { cn } from "@/lib/utils";
import { useFormDraft } from "@/hooks/use-form-draft";
import DraftRestoreBanner from "@/components/forms/DraftRestoreBanner";

const labelClass = "mb-1 block text-sm font-medium text-foreground";

// Fallbacks used when the backend choices endpoints are unreachable.
const CURRENCY_FALLBACK = [{ value: "GHS", label: "GHS (Ghana Cedi)" }];
const PRIORITY_FALLBACK = [
  { value: "urgent", label: "Urgent" },
  { value: "non urgent", label: "Non-Urgent" },
];
// Radix Select cannot represent "" as an item value, so the optional
// extra_value Select uses this sentinel for "no extra value".
const NONE = "__none__";

// Per-item technical compliance choices (supplier response to the buyer's
// required specification).
const COMPLIANCE_OPTIONS = [
  { value: "compliant", label: "Compliant" },
  { value: "partially_compliant", label: "Partially compliant" },
  { value: "non_compliant", label: "Non-compliant" },
  { value: "not_applicable", label: "Not applicable" },
];

// Submission declarations (checklist the supplier must confirm).
const DECLARATIONS = [
  { key: "accurate", label: "Information submitted is accurate." },
  { key: "authority", label: "I have authority to submit this offer." },
  { key: "conflict", label: "No undisclosed conflict of interest." },
  { key: "conduct", label: "I have not engaged in prohibited conduct." },
  { key: "terms", label: "I accept the buyer's requirements and submission rules." },
];

// RFP proposal structure (the docs' "Required supplier proposal structure").
const PROPOSAL_SECTIONS = [
  ["executive_summary", "Executive summary"],
  ["understanding", "Understanding of requirements"],
  ["technical_proposal", "Technical proposal"],
  ["methodology", "Methodology"],
  ["work_plan", "Work plan"],
  ["team_structure", "Team structure"],
  ["relevant_experience", "Relevant experience"],
  ["risk_management", "Risk management"],
  ["quality_assurance", "Quality assurance"],
  ["implementation", "Implementation & change management"],
  ["training_support", "Training & support"],
  ["sustainability", "Sustainability"],
  ["assumptions", "Assumptions & exceptions"],
];

const emptyItem = (item = {}) => ({
  name: item.name || "N/A",
  description: item.description || "N/A",
  unit_of_measure: item.unit_of_measure || "",
  quantity: item.quantity || 0,
  unit_price: "0.00",
  special_handles: Array.isArray(item.special_handles)
    ? item.special_handles
    : [],
  is_tax_exempt: false,
  discount: "",
  extra_value: "",
  extra_value_TnCs: "",
  attachment: null,
  // Supplier technical response per item
  compliance_status: "",
  offered_description: "",
  country_of_origin: "",
  warranty_months: "",
  delivery_days: "",
});

// Flatten a payload object into multipart FormData using the backend bracket
// notation (items[0][name], items[0][special_handles][1][handling_description]).
function appendToFormData(form, value, key) {
  if (value === undefined || value === null) return;
  if (value instanceof File) {
    form.append(key, value);
  } else if (Array.isArray(value)) {
    value.forEach((v, i) => appendToFormData(form, v, `${key}[${i}]`));
  } else if (typeof value === "object") {
    Object.entries(value).forEach(([k, v]) =>
      appendToFormData(form, v, key ? `${key}[${k}]` : k),
    );
  } else {
    form.append(key, String(value));
  }
}

/**
 * Shared branded form for creating a proforma invoice as an offer in response
 * to an RFx, tender, or waybill event.
 *
 * - Transporter (waybill) offers keep the single flat form with driver data.
 * - Company offers (tender / RFx) are a multi-step supplier response wizard
 *   whose steps are dynamic per event type:
 *     Tender + RFQ: Details → Items → Commercial → Declarations → Review
 *     RFI:          Details → Items → Questions → Declarations → Review
 *     RFP:          Details → Items → Proposal → Commercial → Declarations → Review
 */
export default function ProformaOfferForm({
  mode,
  allowedRole,
  heading,
  hasItems = false,
  defaultDescription = "",
  backTo = "/dashboard/proforma-invoices",
}) {
  const { authAxios, jobTitle } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const effectiveBackTo = location.state?.backTo || backTo;
  const isTransporter =
    mode === "waybill" || allowedRole === "logistics manager";

  const [step, setStep] = useState(0);
  const [eventType, setEventType] = useState("");
  const [questions, setQuestions] = useState([]);
  const [eventVersion, setEventVersion] = useState("");
  const [formValues, setFormValues] = useState({
    name: "",
    title: "New proforma invoice",
    description: defaultDescription,
    notes: "",
    spend_category: "",
    priority: "urgent",
    currency: "GHS",
    do_delivery: NO_DELIVERY,
    // Commercial terms (supplier response)
    payment_terms: "",
    offer_validity_days: "",
    freight_amount: "",
    insurance_amount: "",
    other_charges: "",
    // Declarations + RFP proposal + RFI answers
    declarations: {},
    proposal_sections: {},
    answers: {}, // questionId -> answer
    // Transporter-only
    vehicle_number: "",
    driver_name: "",
    driver_phone: "",
    eta: "",
    items: [],
  });
  const [currencyChoices, setCurrencyChoices] = useState(CURRENCY_FALLBACK);
  const [priorityChoices, setPriorityChoices] = useState(PRIORITY_FALLBACK);
  const [extraValueChoices, setExtraValueChoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const { restored, restore, persist, clear: clearDraft } = useFormDraft(
    "proformaOfferFormValues",
  );
  const restoredRef = useRef(false);

  // After the event autofill loads, merge any saved draft on top (user edits
  // win over the fresh autofill) and keep saving while editing.
  useEffect(() => {
    if (loading || isTransporter || restoredRef.current) return;
    restoredRef.current = true;
    const saved = restore();
    if (saved) {
      setFormValues((v) => ({ ...v, ...saved }));
      toast.success("Restored your previous offer draft.");
    }
  }, [loading, isTransporter, restore]);

  useEffect(() => {
    if (!isTransporter && !loading && !submitting) persist(formValues);
  }, [formValues, isTransporter, loading, submitting, persist]);

  // Dynamic wizard steps for company offers; the waybill form stays flat.
  const STEPS = useMemo(() => {
    if (isTransporter) return [];
    if (eventType === "information")
      return ["Details", "Items", "Questions", "Declarations", "Review"];
    if (eventType === "proposal")
      return [
        "Details",
        "Items",
        "Proposal",
        "Commercial",
        "Declarations",
        "Review",
      ];
    return ["Details", "Items", "Commercial", "Declarations", "Review"];
  }, [isTransporter, eventType]);
  const reviewIndex = STEPS.length - 1;

  // Backend-owned enums; each falls back to the hardcoded list on failure.
  useEffect(() => {
    let cancelled = false;
    getCurrencyChoices()
      .then((d) => {
        const list = normalizeChoices(d);
        if (cancelled || list.length === 0) return;
        setCurrencyChoices(list);
        setFormValues((prev) =>
          list.some((c) => c.value === prev.currency)
            ? prev
            : { ...prev, currency: list[0].value },
        );
      })
      .catch((error) => console.error("Fetch currency choices error:", error));
    getPriorityChoices()
      .then((d) => {
        const list = normalizeChoices(d);
        if (cancelled || list.length === 0) return;
        setPriorityChoices(list);
        setFormValues((prev) =>
          list.some((c) => c.value === prev.priority)
            ? prev
            : { ...prev, priority: list[0].value },
        );
      })
      .catch((error) => console.error("Fetch priority choices error:", error));
    if (!isTransporter) {
      getExtraValueChoices()
        .then((d) => {
          if (cancelled) return;
          const list = normalizeChoices(d);
          setExtraValueChoices(list.length > 0 ? list : null);
        })
        .catch((error) => {
          console.error("Fetch extra value choices error:", error);
          if (!cancelled) setExtraValueChoices(null);
        });
    }
    return () => {
      cancelled = true;
    };
  }, [isTransporter]);

  useEffect(() => {
    const fetchAutoPopulationData = async () => {
      try {
        const params = new URLSearchParams(location.search);
        const eventRefNum = params.get("event_ref_num");
        const response = await authAxios.get(
          `proforma-invoices/create-offer/?event_ref_num=${eventRefNum}&mn=${mode}`,
        );
        const data = response.data.auto_population_data;
        setEventType(data.event_type || "");
        setEventVersion(data.version || "");
        setQuestions(Array.isArray(data.questions) ? data.questions : []);
        setFormValues((prev) => ({
          ...prev,
          spend_category: data.spend_category || "",
          currency: data.currency || prev.currency,
          offer_validity_days: data.offer_validity_period
            ? String(data.offer_validity_period)
            : "",
          items:
            hasItems && Array.isArray(data.items)
              ? data.items.map(emptyItem)
              : [],
        }));
      } catch (error) {
        toast.error(
          apiErrorMessage(error, "Failed to load auto-population data."),
        );
        console.error("Fetch auto-population error:", error);
      } finally {
        setLoading(false);
      }
    };
    if (jobTitle === allowedRole) {
      fetchAutoPopulationData();
    } else {
      setLoading(false);
    }
  }, [authAxios, location, jobTitle, mode, hasItems, allowedRole]);

  const setField = (key, value) =>
    setFormValues((prev) => ({ ...prev, [key]: value }));

  const setItem = (index, patch) =>
    setFormValues((prev) => {
      const items = [...prev.items];
      items[index] = { ...items[index], ...patch };
      return { ...prev, items };
    });

  const setAnswer = (questionId, answer) =>
    setFormValues((prev) => ({
      ...prev,
      answers: { ...prev.answers, [questionId]: answer },
    }));

  const setDeclaration = (key, checked) =>
    setFormValues((prev) => ({
      ...prev,
      declarations: { ...prev.declarations, [key]: checked },
    }));

  const setProposalSection = (key, value) =>
    setFormValues((prev) => ({
      ...prev,
      proposal_sections: { ...prev.proposal_sections, [key]: value },
    }));

  const validateStep = () => {
    if (step === 0) {
      if (!formValues.name.trim()) {
        toast.error("Name is required");
        return false;
      }
    }
    if (step === 1 && hasItems) {
      for (const it of formValues.items) {
        if (it.unit_price === "" || Number(it.unit_price) < 0) {
          toast.error("Each item needs a valid unit price.");
          return false;
        }
      }
    }
    if (STEPS[step] === "Questions") {
      for (const q of questions) {
        if (q.required && !String(formValues.answers[q.id] || "").trim()) {
          toast.error(`Answer the required question: "${q.question}"`);
          return false;
        }
      }
    }
    if (STEPS[step] === "Declarations") {
      for (const d of DECLARATIONS) {
        if (!formValues.declarations[d.key]) {
          toast.error("Confirm all declarations before submitting.");
          return false;
        }
      }
    }
    return true;
  };

  const next = () => {
    if (validateStep()) setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };
  const back = () => setStep((s) => Math.max(s - 1, 0));

  // Build the role-specific payload.
  const buildPayload = () => {
    const now = new Date().toISOString();
    const payload = {
      name: formValues.name,
      title: formValues.title,
      description: formValues.description,
      notes: formValues.notes,
      priority: formValues.priority,
      currency: formValues.currency,
      start_datetime: now,
      submission_datetime: now,
      items: formValues.items.map((item) => {
        const base = {
          name: item.name,
          description: item.description,
          unit_of_measure: item.unit_of_measure,
          quantity: item.quantity,
          unit_price: item.unit_price,
          special_handles: item.special_handles.map((h) => ({
            handling_description: h.handling_description,
          })),
        };
        if (isTransporter) return base;
        const companyItem = {
          ...base,
          is_tax_exempt: Boolean(item.is_tax_exempt),
        };
        if (item.discount !== "") companyItem.discount = item.discount;
        if (item.extra_value) companyItem.extra_value = item.extra_value;
        if (item.extra_value_TnCs)
          companyItem.extra_value_TnCs = item.extra_value_TnCs;
        if (item.attachment instanceof File)
          companyItem.attachment = item.attachment;
        // Technical response fields (sent when provided)
        if (item.compliance_status)
          companyItem.compliance_status = item.compliance_status;
        if (item.offered_description)
          companyItem.offered_description = item.offered_description;
        if (item.country_of_origin)
          companyItem.country_of_origin = item.country_of_origin;
        if (item.warranty_months !== "")
          companyItem.warranty_months = item.warranty_months;
        if (item.delivery_days !== "")
          companyItem.delivery_days = item.delivery_days;
        return companyItem;
      }),
    };
    if (isTransporter) {
      payload.vehicle_number = formValues.vehicle_number;
      payload.driver_name = formValues.driver_name;
      payload.driver_phone = formValues.driver_phone;
      if (formValues.eta) payload.eta = formValues.eta;
    } else {
      payload.spend_category = formValues.spend_category;
      payload.do_delivery = deliveryPayload(formValues.do_delivery);
      // Commercial terms
      if (formValues.payment_terms)
        payload.payment_terms = formValues.payment_terms;
      if (formValues.offer_validity_days !== "")
        payload.offer_validity_days = formValues.offer_validity_days;
      payload.freight_amount = formValues.freight_amount || "0.00";
      payload.insurance_amount = formValues.insurance_amount || "0.00";
      payload.other_charges = formValues.other_charges || "0.00";
      // Declarations
      payload.declarations = formValues.declarations;
      // RFP proposal sections
      if (eventType === "proposal") {
        payload.proposal_sections = formValues.proposal_sections;
      }
      // RFI answers
      if (eventType === "information") {
        payload.rfi_answers = questions.map((q) => ({
          question: q.id,
          answer: formValues.answers[q.id] || "",
        }));
      }
    }
    return payload;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isTransporter && !validateStep()) return;
    setSubmitting(true);
    try {
      const params = new URLSearchParams(location.search);
      const eventRefNum = params.get("event_ref_num");
      const payload = buildPayload();
      const hasFile =
        !isTransporter &&
        payload.items.some((item) => item.attachment instanceof File);
      let body = payload;
      if (hasFile) {
        body = new FormData();
        appendToFormData(body, payload, "");
        if (payload.do_delivery === null) body.append("do_delivery", "");
      }
      const response = await authAxios.post(
        `proforma-invoices/create-offer/?event_ref_num=${eventRefNum}&mn=${mode}`,
        body,
      );
      const data = response.data ?? {};
      const eventData =
        data.event_data && typeof data.event_data === "object"
          ? data.event_data
          : {};
      const url = String(eventData.url ?? data.url ?? "");
      const refNum =
        eventData.ref_num ??
        data.ref_num ??
        url.match(/proforma-invoices\/([^/?#]+)/)?.[1] ??
        "";
      toast.success(
        data.message
          ? `Proforma invoice created. ${data.message}`
          : "Proforma invoice created successfully!",
      );
      clearDraft();
      navigate(refNum ? `/dashboard/proforma-invoices/${refNum}` : effectiveBackTo);
    } catch (error) {
      toast.error(apiErrorMessage(error, "Failed to create proforma invoice."));
      console.error("Create proforma invoice error:", error);
    } finally {
      setSubmitting(false);
    }
  };

  if (jobTitle !== allowedRole) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center justify-center py-24 text-center font-montserrat">
        <div className="rounded-2xl border border-border/70 bg-card p-8">
          <p className="font-display text-lg font-semibold">Access denied</p>
          <p className="mt-2 text-sm text-muted-foreground">
            You do not have permission to create this offer.
          </p>
          <Button
            variant="outline"
            className="mt-5"
            onClick={() => navigate(effectiveBackTo)}
          >
            <ArrowLeft className="mr-2 h-4 w-4" /> Back
          </Button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-brand" />
      </div>
    );
  }

  const renderStepBody = () => {
    if (isTransporter) {
      // ---- Waybill (transporter) flat form -------------------------------
      return (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Name</label>
              <Input
                required
                placeholder="Offer name"
                value={formValues.name}
                onChange={(e) => setField("name", e.target.value)}
              />
            </div>
            <div>
              <label className={labelClass}>Title</label>
              <Input
                value={formValues.title}
                onChange={(e) => setField("title", e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className={labelClass}>Description</label>
            <Textarea
              rows={3}
              value={formValues.description}
              onChange={(e) => setField("description", e.target.value)}
            />
          </div>
          <div>
            <label className={labelClass}>
              Notes{" "}
              <span className="font-normal text-muted-foreground">
                (optional)
              </span>
            </label>
            <Textarea
              rows={3}
              placeholder="Any additional notes for this offer"
              value={formValues.notes}
              onChange={(e) => setField("notes", e.target.value)}
            />
          </div>
          <div>
            <label className={labelClass}>Priority</label>
            <Select
              value={formValues.priority}
              onValueChange={(v) => setField("priority", v)}
            >
              <SelectTrigger className="h-10 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {priorityChoices.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className={labelClass}>Currency</label>
            <Select
              value={formValues.currency}
              onValueChange={(v) => setField("currency", v)}
            >
              <SelectTrigger className="h-10 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {currencyChoices.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <h2 className="mb-3 font-display text-base font-semibold">
              Transport details
            </h2>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Vehicle number</label>
                <Input
                  required
                  placeholder="e.g. GT-VF-3357"
                  value={formValues.vehicle_number}
                  onChange={(e) => setField("vehicle_number", e.target.value)}
                />
              </div>
              <div>
                <label className={labelClass}>Driver name</label>
                <Input
                  required
                  placeholder="Driver full name"
                  value={formValues.driver_name}
                  onChange={(e) => setField("driver_name", e.target.value)}
                />
              </div>
              <div>
                <label className={labelClass}>Driver phone</label>
                <Input
                  required
                  type="tel"
                  placeholder="e.g. 0241234567"
                  value={formValues.driver_phone}
                  onChange={(e) => setField("driver_phone", e.target.value)}
                />
              </div>
              <div>
                <label className={labelClass}>
                  ETA{" "}
                  <span className="font-normal text-muted-foreground">
                    (optional)
                  </span>
                </label>
                <Input
                  type="date"
                  value={formValues.eta}
                  onChange={(e) => setField("eta", e.target.value)}
                />
              </div>
            </div>
          </div>
          {hasItems && (
            <div>
              <h2 className="mb-3 flex items-center gap-2 font-display text-base font-semibold">
                Items
                <span className="inline-flex items-center gap-1 rounded-full bg-brand/10 px-2 py-0.5 text-[11px] font-medium text-brand">
                  <Sparkles className="h-3 w-3" /> Auto-generated
                </span>
              </h2>
              {formValues.items.length > 0 ? (
                <div className="space-y-4">
                  {formValues.items.map((item, index) => (
                    <div
                      key={index}
                      className="rounded-xl border border-border/70 p-4 text-sm"
                    >
                      <p>
                        <span className="font-medium text-muted-foreground">
                          Name:
                        </span>{" "}
                        {item.name}
                      </p>
                      <p>
                        <span className="font-medium text-muted-foreground">
                          Description:
                        </span>{" "}
                        {item.description}
                      </p>
                      <p>
                        <span className="font-medium text-muted-foreground">
                          Quantity:
                        </span>{" "}
                        {item.quantity} {item.unit_of_measure}
                      </p>
                      <div className="mt-3">
                        <label className={labelClass}>Unit price</label>
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.unit_price}
                          onChange={(e) =>
                            setItem(index, { unit_price: e.target.value })
                          }
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No items available.
                </p>
              )}
            </div>
          )}
        </>
      );
    }

    // ---- Company (tender / RFx) wizard steps -----------------------------
    if (STEPS[step] === "Details") {
      return (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className={labelClass}>
                Name <span className="text-destructive">*</span>
              </label>
              <Input
                required
                placeholder="Offer name"
                value={formValues.name}
                onChange={(e) => setField("name", e.target.value)}
              />
            </div>
            <div>
              <label className={labelClass}>Title</label>
              <Input
                value={formValues.title}
                onChange={(e) => setField("title", e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className={labelClass}>Description</label>
            <Textarea
              rows={3}
              value={formValues.description}
              onChange={(e) => setField("description", e.target.value)}
            />
          </div>
          <div>
            <label className={labelClass}>
              Notes{" "}
              <span className="font-normal text-muted-foreground">
                (optional)
              </span>
            </label>
            <Textarea
              rows={2}
              placeholder="Any additional notes for this offer"
              value={formValues.notes}
              onChange={(e) => setField("notes", e.target.value)}
            />
          </div>
          <div className="grid gap-5 sm:grid-cols-3">
            <div>
              <label className={labelClass}>
                Spend category{" "}
                <span className="inline-flex items-center gap-1 rounded-full bg-brand/10 px-2 py-0.5 text-[11px] font-medium text-brand">
                  <Sparkles className="h-3 w-3" /> Auto
                </span>
              </label>
              <Input
                value={formValues.spend_category}
                readOnly
                className="bg-muted/40"
              />
            </div>
            <div>
              <label className={labelClass}>Priority</label>
              <Select
                value={formValues.priority}
                onValueChange={(v) => setField("priority", v)}
              >
                <SelectTrigger className="h-10 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {priorityChoices.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className={labelClass}>Currency</label>
              <Select
                value={formValues.currency}
                onValueChange={(v) => setField("currency", v)}
              >
                <SelectTrigger className="h-10 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {currencyChoices.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className={labelClass}>Delivery</label>
              <Select
                value={formValues.do_delivery}
                onValueChange={(v) => setField("do_delivery", v)}
              >
                <SelectTrigger className="h-10 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DELIVERY_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          {eventVersion && (
            <p className="text-xs text-muted-foreground">
              Responding to event version {eventVersion}.
            </p>
          )}
        </>
      );
    }

    if (STEPS[step] === "Items") {
      return (
        <div>
          <h2 className="mb-3 flex items-center gap-2 font-display text-base font-semibold">
            Items &amp; technical compliance
            <span className="inline-flex items-center gap-1 rounded-full bg-brand/10 px-2 py-0.5 text-[11px] font-medium text-brand">
              <Sparkles className="h-3 w-3" /> Auto-generated
            </span>
          </h2>
          {formValues.items.length > 0 ? (
            <div className="space-y-4">
              {formValues.items.map((item, index) => (
                <div
                  key={index}
                  className="rounded-xl border border-border/70 p-4 text-sm"
                >
                  <p>
                    <span className="font-medium text-muted-foreground">
                      Name:
                    </span>{" "}
                    {item.name}
                  </p>
                  <p>
                    <span className="font-medium text-muted-foreground">
                      Description:
                    </span>{" "}
                    {item.description}
                  </p>
                  <p>
                    <span className="font-medium text-muted-foreground">
                      Quantity:
                    </span>{" "}
                    {item.quantity} {item.unit_of_measure}
                  </p>
                  <div className="mt-3 grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className={labelClass}>Unit price</label>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.unit_price}
                        onChange={(e) =>
                          setItem(index, { unit_price: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Compliance</label>
                      <Select
                        value={item.compliance_status || undefined}
                        onValueChange={(v) =>
                          setItem(index, { compliance_status: v })
                        }
                      >
                        <SelectTrigger className="h-10 w-full">
                          <SelectValue placeholder="Select compliance" />
                        </SelectTrigger>
                        <SelectContent>
                          {COMPLIANCE_OPTIONS.map((o) => (
                            <SelectItem key={o.value} value={o.value}>
                              {o.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className={labelClass}>
                        Offered specification
                      </label>
                      <Textarea
                        rows={2}
                        value={item.offered_description}
                        onChange={(e) =>
                          setItem(index, {
                            offered_description: e.target.value,
                          })
                        }
                        placeholder="What you offer against the required specification"
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Country of origin</label>
                      <Input
                        value={item.country_of_origin}
                        onChange={(e) =>
                          setItem(index, {
                            country_of_origin: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Discount</label>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="0.00"
                        value={item.discount}
                        onChange={(e) =>
                          setItem(index, { discount: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <label className={labelClass}>
                        Warranty (months)
                      </label>
                      <Input
                        type="number"
                        min="0"
                        value={item.warranty_months}
                        onChange={(e) =>
                          setItem(index, { warranty_months: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Delivery (days)</label>
                      <Input
                        type="number"
                        min="0"
                        value={item.delivery_days}
                        onChange={(e) =>
                          setItem(index, { delivery_days: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Extra value</label>
                      {extraValueChoices === null ? (
                        <Input
                          placeholder="e.g. extended warranty"
                          maxLength={255}
                          value={item.extra_value}
                          onChange={(e) =>
                            setItem(index, { extra_value: e.target.value })
                          }
                        />
                      ) : (
                        <Select
                          value={item.extra_value || NONE}
                          onValueChange={(v) =>
                            setItem(index, {
                              extra_value: v === NONE ? "" : v,
                            })
                          }
                        >
                          <SelectTrigger className="h-10 w-full">
                            <SelectValue placeholder="None" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value={NONE}>None</SelectItem>
                            {extraValueChoices.map((o) => (
                              <SelectItem key={o.value} value={o.value}>
                                {o.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </div>
                    <div>
                      <label className={labelClass}>Extra value terms</label>
                      <Input
                        placeholder="Terms and conditions"
                        maxLength={500}
                        value={item.extra_value_TnCs}
                        onChange={(e) =>
                          setItem(index, {
                            extra_value_TnCs: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Attachment</label>
                      <Input
                        type="file"
                        onChange={(e) =>
                          setItem(index, {
                            attachment: e.target.files?.[0] ?? null,
                          })
                        }
                      />
                    </div>
                    <label className="flex items-center gap-2 self-end pb-2 text-sm font-medium text-foreground">
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-border accent-brand"
                        checked={item.is_tax_exempt}
                        onChange={(e) =>
                          setItem(index, {
                            is_tax_exempt: e.target.checked,
                          })
                        }
                      />
                      Tax exempt
                    </label>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No items available.</p>
          )}
        </div>
      );
    }

    if (STEPS[step] === "Questions") {
      return (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Answer the buyer&apos;s questions. Required questions are marked
            with <span className="text-destructive">*</span>.
          </p>
          {questions.length === 0 && (
            <p className="text-sm text-muted-foreground">
              This request has no questions.
            </p>
          )}
          {questions.map((q) => (
            <div
              key={q.id}
              className="space-y-2 rounded-xl border border-border/70 p-3"
            >
              <p className="text-sm font-medium">
                {q.question}
                {q.required && <span className="text-destructive"> *</span>}
              </p>
              {q.guidance && (
                <p className="text-xs text-muted-foreground">{q.guidance}</p>
              )}
              {q.response_type === "yes_no" ? (
                <Select
                  value={formValues.answers[q.id] || undefined}
                  onValueChange={(v) => setAnswer(q.id, v)}
                >
                  <SelectTrigger className="h-9 w-full sm:max-w-xs">
                    <SelectValue placeholder="Select…" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Yes">Yes</SelectItem>
                    <SelectItem value="No">No</SelectItem>
                  </SelectContent>
                </Select>
              ) : q.response_type === "number" ? (
                <Input
                  type="number"
                  value={formValues.answers[q.id] || ""}
                  onChange={(e) => setAnswer(q.id, e.target.value)}
                  placeholder="Number"
                />
              ) : q.response_type === "file" ? (
                <Input
                  value={formValues.answers[q.id] || ""}
                  onChange={(e) => setAnswer(q.id, e.target.value)}
                  placeholder="Reference / link to uploaded file"
                />
              ) : (
                <Textarea
                  rows={2}
                  value={formValues.answers[q.id] || ""}
                  onChange={(e) => setAnswer(q.id, e.target.value)}
                  placeholder={
                    q.response_type === "dropdown" ||
                    q.response_type === "multi_select"
                      ? "Your selection"
                      : "Your answer"
                  }
                />
              )}
            </div>
          ))}
        </div>
      );
    }

    if (STEPS[step] === "Proposal") {
      return (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Structure your proposal against the buyer&apos;s required proposal
            sections.
          </p>
          {PROPOSAL_SECTIONS.map(([key, label]) => (
            <div key={key}>
              <label className={labelClass}>{label}</label>
              <Textarea
                rows={3}
                value={formValues.proposal_sections[key] || ""}
                onChange={(e) => setProposalSection(key, e.target.value)}
                placeholder={`Describe ${label.toLowerCase()}…`}
              />
            </div>
          ))}
        </div>
      );
    }

    if (STEPS[step] === "Commercial") {
      return (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className={labelClass}>Payment terms</label>
            <Textarea
              rows={2}
              value={formValues.payment_terms}
              onChange={(e) => setField("payment_terms", e.target.value)}
              placeholder="Payment terms you offer"
            />
          </div>
          <div>
            <label className={labelClass}>Offer validity (days)</label>
            <Input
              type="number"
              min={1}
              value={formValues.offer_validity_days}
              onChange={(e) => setField("offer_validity_days", e.target.value)}
            />
          </div>
          <div>
            <label className={labelClass}>Freight amount</label>
            <Input
              type="number"
              min="0"
              step="0.01"
              value={formValues.freight_amount}
              onChange={(e) => setField("freight_amount", e.target.value)}
            />
          </div>
          <div>
            <label className={labelClass}>Insurance amount</label>
            <Input
              type="number"
              min="0"
              step="0.01"
              value={formValues.insurance_amount}
              onChange={(e) => setField("insurance_amount", e.target.value)}
            />
          </div>
          <div>
            <label className={labelClass}>Other charges</label>
            <Input
              type="number"
              min="0"
              step="0.01"
              value={formValues.other_charges}
              onChange={(e) => setField("other_charges", e.target.value)}
            />
          </div>
        </div>
      );
    }

    if (STEPS[step] === "Declarations") {
      return (
        <div className="space-y-3">
          <p className="flex items-center gap-2 text-sm font-medium">
            <ClipboardCheck className="h-4 w-4 text-brand" /> Confirm the
            following before submitting
          </p>
          {DECLARATIONS.map((d) => (
            <label
              key={d.key}
              className="flex items-start gap-2 rounded-xl border border-border/70 p-3 text-sm"
            >
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 accent-[hsl(var(--brand))]"
                checked={Boolean(formValues.declarations[d.key])}
                onChange={(e) => setDeclaration(d.key, e.target.checked)}
              />
              {d.label}
            </label>
          ))}
        </div>
      );
    }

    // Review step
    return (
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Review your offer before submitting. Once submitted, it can&apos;t be
          changed unless the buyer reopens the event.
        </p>
        <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
          <div>
            <dt className="text-xs text-muted-foreground">Name</dt>
            <dd className="text-sm font-medium">{formValues.name || "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Currency</dt>
            <dd className="text-sm font-medium">{formValues.currency}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Spend category</dt>
            <dd className="text-sm font-medium">
              {formValues.spend_category || "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Items</dt>
            <dd className="text-sm font-medium">{formValues.items.length}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Declarations</dt>
            <dd className="text-sm font-medium">
              {Object.values(formValues.declarations).filter(Boolean).length}/
              {DECLARATIONS.length} confirmed
            </dd>
          </div>
          {eventType === "information" && (
            <div>
              <dt className="text-xs text-muted-foreground">Answers</dt>
              <dd className="text-sm font-medium">
                {Object.keys(formValues.answers).filter((k) =>
                  String(formValues.answers[k]).trim(),
                ).length}{" "}
                / {questions.length}
              </dd>
            </div>
          )}
        </dl>
        {eventVersion && (
          <p className="text-xs text-muted-foreground">
            Responding to event version {eventVersion}.
          </p>
        )}
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 font-montserrat">
      {/* Header */}
      <div className="relative overflow-hidden rounded-2xl bg-brand-gradient p-6 text-brand-foreground sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15">
              <ReceiptText className="h-6 w-6" />
            </span>
            <h1 className="font-display text-2xl font-bold">{heading}</h1>
          </div>
          <Button
            variant="outline"
            onClick={() => navigate(effectiveBackTo)}
            className="border-white/40 bg-white/10 text-brand-foreground hover:bg-white/20"
          >
            <ArrowLeft className="mr-1.5 h-4 w-4" /> Back
          </Button>
        </div>
      </div>

      {/* Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-2xl border border-border/70 bg-card p-6"
      >
        {!isTransporter && restored && (
          <DraftRestoreBanner onDiscard={clearDraft} />
        )}

        {!isTransporter && (
          <>
            <div className="flex items-center gap-2 overflow-x-auto">
              {STEPS.map((s, i) => (
                <div key={s} className="flex flex-1 items-center gap-2">
                  <div
                    className={cn(
                      "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                      i === step
                        ? "bg-brand-gradient text-brand-foreground"
                        : i < step
                          ? "bg-brand text-brand-foreground"
                          : "bg-muted text-muted-foreground",
                    )}
                  >
                    {i < step ? <Check className="h-4 w-4" /> : i + 1}
                  </div>
                  <span
                    className={cn(
                      "hidden whitespace-nowrap text-xs font-medium sm:inline",
                      i === step ? "text-foreground" : "text-muted-foreground",
                    )}
                  >
                    {s}
                  </span>
                  {i < STEPS.length - 1 && (
                    <div className="h-px flex-1 bg-border" />
                  )}
                </div>
              ))}
            </div>
          </>
        )}

        <div className="space-y-4">{renderStepBody()}</div>

        <div className="flex justify-end gap-3 border-t border-border pt-5">
          {!isTransporter && (
            <Button
              type="button"
              variant="ghost"
              onClick={step === 0 ? () => navigate(effectiveBackTo) : back}
              disabled={submitting}
            >
              {step === 0 ? (
                "Cancel"
              ) : (
                <>
                  <ArrowLeft className="mr-1 h-4 w-4" /> Back
                </>
              )}
            </Button>
          )}
          {!isTransporter && step < reviewIndex && (
            <Button
              type="button"
              onClick={next}
              className="gap-1 bg-brand-gradient text-brand-foreground hover:opacity-90"
            >
              Next <ArrowRight className="h-4 w-4" />
            </Button>
          )}
          {(!isTransporter && step === reviewIndex) || isTransporter ? (
            <Button
              type="submit"
              disabled={submitting}
              className="bg-brand-gradient text-brand-foreground hover:opacity-90"
            >
              {submitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving…
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" /> Submit offer
                </>
              )}
            </Button>
          ) : null}
          {isTransporter && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => navigate(effectiveBackTo)}
              disabled={submitting}
            >
              Cancel
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
