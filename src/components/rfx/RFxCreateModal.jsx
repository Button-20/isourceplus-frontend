import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Loader2,
  Plus,
  Trash2,
  ArrowLeft,
  ArrowRight,
  Check,
  Pencil,
  Paperclip,
  DownloadCloud,
} from "lucide-react";

import { useAuth } from "@/services/context/app.context";
import { getRfxTypeChoices } from "@/services/api/rfx.service";
import {
  getMethodChoices,
  getPriorityChoices,
  getProcedureChoices,
  getProcurementTypeChoices,
  getSpendCategoryChoices,
  getUnitOfMeasureChoices,
} from "@/services/api/choices.service";
import { getSubCategoryChoices } from "@/services/api/companies.service";
import { getRegionChoices } from "@/services/api/waitlist.service";
import { getDistrictChoices } from "@/services/api/transporters.service";
import { normalizeChoices } from "@/utils/choices";
import {
  DELIVERY_OPTIONS,
  NO_DELIVERY,
  deliveryFormValue,
} from "@/utils/delivery";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { apiErrorMessage } from "@/services/lib/api-error";
import { useFormDraft } from "@/hooks/use-form-draft";
import DraftRestoreBanner from "@/components/forms/DraftRestoreBanner";

// Fallback only — the live list comes from GET spend-category-choices/.
const SPEND_CATEGORIES = [
  { value: "construction", label: "Construction" },
  { value: "technology", label: "Technology" },
  { value: "logistics", label: "Logistics" },
  { value: "professional_services", label: "Professional Services" },
];
// Doc labels for the three RFx types (backend values: information/quotation/
// proposal — displayed as RFI/RFQ/RFP per the design docs).
const RFX_TYPE_LABELS = {
  information: "RFI — Request for Information",
  quotation: "RFQ — Request for Quotation",
  proposal: "RFP — Request for Proposal",
};
const relabelRfxTypes = (opts) =>
  opts.map((o) => ({ ...o, label: RFX_TYPE_LABELS[o.value] || o.label }));

// Fallback only — the live list comes from GET rfx/type-choices/.
const TYPES = [
  { value: "information", label: RFX_TYPE_LABELS.information },
  { value: "quotation", label: RFX_TYPE_LABELS.quotation },
  { value: "proposal", label: RFX_TYPE_LABELS.proposal },
];
// Fallback only — the live list comes from GET method-choices/.
const METHODS = [
  { value: "general sourcing", label: "General Sourcing" },
  { value: "client sourcing", label: "Client Sourcing" },
];
// Fallback only — the live list comes from GET procurement/type-choices/.
const PROCUREMENT_TYPES = [
  { value: "product", label: "Product" },
  { value: "project", label: "Project" },
  { value: "service", label: "Service" },
];
// Fallback only — the live list comes from GET procedure-choices/.
const PROCEDURES = [
  { value: "open", label: "Open" },
  { value: "sealed", label: "Sealed" },
];
// Fallback only — the live list comes from GET priority-choices/.
const PRIORITIES = [
  { value: "non urgent", label: "Non-Urgent" },
  { value: "urgent", label: "Urgent" },
];
// Fallback only — the live list comes from GET item/unit-of-measure-choices/.
const UNITS = [
  { value: "pc", label: "Piece" },
  { value: "kg", label: "Kilogram" },
  { value: "m", label: "Meter" },
  { value: "l", label: "Liter" },
];

const CONFIDENTIALITY_LEVELS = [
  { value: "internal", label: "Internal" },
  { value: "confidential", label: "Confidential" },
  { value: "restricted", label: "Restricted" },
];

const SUBMISSION_METHODS = [
  { value: "online", label: "Online" },
  { value: "alternative", label: "Approved alternative" },
];

const QUESTION_CATEGORIES = [
  { value: "capability", label: "Capability" },
  { value: "technology", label: "Technology" },
  { value: "product", label: "Product" },
  { value: "delivery", label: "Delivery" },
  { value: "market", label: "Market" },
  { value: "cost", label: "Cost" },
  { value: "risk", label: "Risk" },
];
const RESPONSE_TYPES = [
  { value: "text", label: "Text" },
  { value: "number", label: "Number" },
  { value: "yes_no", label: "Yes/No" },
  { value: "dropdown", label: "Dropdown" },
  { value: "multi_select", label: "Multi-select" },
  { value: "file", label: "File upload" },
];
const REQUIREMENT_TYPES = [
  { value: "legal", label: "Legal" },
  { value: "technical", label: "Technical" },
  { value: "eligibility", label: "Eligibility" },
  { value: "commercial", label: "Commercial" },
  { value: "delivery", label: "Delivery" },
  { value: "compliance", label: "Compliance" },
  { value: "other", label: "Other" },
];
const SCORING_METHODS = [
  { value: "manual", label: "Manual" },
  { value: "automatic", label: "Automatic" },
  { value: "band", label: "Band/Rule" },
  { value: "historical", label: "Historical" },
];

const emptyQuestion = () => ({
  question: "",
  category: "capability",
  response_type: "text",
  required: false,
  confidential: false,
  priority: "medium",
  guidance: "",
});
const emptyDeliverable = () => ({
  description: "",
  due_date: "",
  acceptance_criteria: "",
  payment_milestone: false,
});
const emptyRequirement = () => ({
  requirement_type: "eligibility",
  description: "",
  mandatory: false,
  evidence_required: false,
  validation_method: "",
});
const emptyCriterion = () => ({
  name: "",
  weight: "",
  mandatory: false,
  scoring_method: "manual",
  minimum_score: "",
});

const STEPS = ["Details", "Reach", "Items", "Requirements", "Review"];
const REVIEW_STEP = STEPS.length - 1;
const labelClass = "mb-1 block text-sm font-medium text-foreground";

// Review-step helpers: show the option label (not the raw enum value) and
// readable dates.
const labelFor = (options, value) =>
  options.find((o) => o.value === value)?.label ?? (value || "—");
const fmtDateTime = (v) => {
  if (!v) return "—";
  const d = new Date(v);
  return Number.isNaN(d.getTime())
    ? String(v)
    : d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
};

function ReviewSection({ title, onEdit, children }) {
  return (
    <section className="rounded-xl border border-border/70 p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-display text-sm font-semibold">{title}</h3>
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline"
        >
          <Pencil className="h-3.5 w-3.5" /> Edit
        </button>
      </div>
      {children}
    </section>
  );
}

function ReviewRow({ label, children, wide = false }) {
  return (
    <div className={wide ? "sm:col-span-2" : undefined}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 break-words text-sm font-medium">{children}</dd>
    </div>
  );
}

// Backend expects full ISO strings; datetime-local gives "YYYY-MM-DDTHH:mm".
const toISO = (v) => (v ? new Date(v).toISOString() : "");

// Default unit for a new item: "pc" when the loaded list has it, else the
// first loaded option.
const defaultUnit = (opts) =>
  opts.some((o) => o.value === "pc") ? "pc" : (opts[0]?.value ?? "pc");

const emptyItem = (unit = "pc") => ({
  name: "",
  description: "",
  unit_of_measure: unit,
  quantity: 1,
  discount: "",
  attachment: null,
  special_handles: [],
});

const initialValues = (unit) => ({
  title: "",
  description: "",
  note: "",
  type: "quotation",
  method: "general sourcing",
  procedure: "open",
  spend_category: "construction",
  sub_category: "",
  classification_code: "",
  procurement_type: "product",
  priority: "non urgent",
  do_delivery: NO_DELIVERY, // null or "self" (see utils/delivery)
  delivery_address: "",
  delivery_deadline: "",
  currency: "GHS",
  confidentiality_level: "",
  submission_method: "online",
  submission_instructions: "",
  offer_validity_period: "",
  expected_award_date: "",
  expected_delivery_date: "",
  clarification_deadline: "",
  start_datetime: new Date().toISOString().slice(0, 16),
  submission_datetime: new Date().toISOString().slice(0, 16),
  is_approved: true,
  region: "",
  district: "",
  items: [emptyItem(unit)],
  questions: [],
  deliverables: [],
  requirements: [],
  evaluation_criteria: [],
});

export default function RFxCreateModal({ open, onOpenChange, onCreated }) {
  const { authAxios } = useAuth();
  const [step, setStep] = useState(0);
  const [values, setValues] = useState(initialValues);
  const [loading, setLoading] = useState(false);
  const [typeChoices, setTypeChoices] = useState(TYPES);
  const [unitChoices, setUnitChoices] = useState(UNITS);
  const [spendCategoryChoices, setSpendCategoryChoices] =
    useState(SPEND_CATEGORIES);
  const [procurementTypeChoices, setProcurementTypeChoices] =
    useState(PROCUREMENT_TYPES);
  const [priorityChoices, setPriorityChoices] = useState(PRIORITIES);
  const [methodChoices, setMethodChoices] = useState(METHODS);
  const [procedureChoices, setProcedureChoices] = useState(PROCEDURES);
  const [regionChoices, setRegionChoices] = useState([]);
  const [districtChoices, setDistrictChoices] = useState([]);
  const [districtLoading, setDistrictLoading] = useState(false);
  const [subCategoryChoices, setSubCategoryChoices] = useState([]);
  const [subCategoryLoading, setSubCategoryLoading] = useState(false);
  const [templateLoading, setTemplateLoading] = useState(false);
  const { restored, restore, persist, clear: clearDraft } = useFormDraft(
    "rfxFormValues",
  );

  // Restore the last draft when the dialog opens, and keep saving while it is
  // open so an accidental close never loses the work.
  useEffect(() => {
    if (!open) return;
    const saved = restore();
    if (saved) {
      setValues((v) => ({ ...v, ...saved }));
      toast.success("Restored your previous RFx draft.");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (open && !loading) persist(values);
  }, [values, open, loading, persist]);

  const set = (patch) => setValues((v) => ({ ...v, ...patch }));
  const setItem = (i, patch) =>
    setValues((v) => {
      const items = [...v.items];
      items[i] = { ...items[i], ...patch };
      return { ...v, items };
    });
  const setList = (key, i, patch) =>
    setValues((v) => {
      const list = [...v[key]];
      list[i] = { ...list[i], ...patch };
      return { ...v, [key]: list };
    });
  const addList = (key, item) =>
    setValues((v) => ({ ...v, [key]: [...v[key], item] }));
  const removeList = (key, i) =>
    setValues((v) => ({ ...v, [key]: v[key].filter((_, idx) => idx !== i) }));

  // Load the backend enums (type, method, procedure, spend category,
  // procurement type, priority, delivery, unit) + regions once when the dialog
  // opens. Each falls back to its hardcoded list so the form still works if a
  // request fails.
  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    getMethodChoices()
      .then((data) => {
        if (cancelled) return;
        const opts = normalizeChoices(data);
        if (opts.length) {
          setMethodChoices(opts);
          setValues((v) =>
            opts.some((o) => o.value === v.method)
              ? v
              : { ...v, method: opts[0].value },
          );
        }
      })
      .catch(() => {
        if (!cancelled) setMethodChoices(METHODS);
      });

    getProcedureChoices()
      .then((data) => {
        if (cancelled) return;
        const opts = normalizeChoices(data);
        if (opts.length) {
          setProcedureChoices(opts);
          setValues((v) =>
            opts.some((o) => o.value === v.procedure)
              ? v
              : { ...v, procedure: opts[0].value },
          );
        }
      })
      .catch(() => {
        if (!cancelled) setProcedureChoices(PROCEDURES);
      });

    getProcurementTypeChoices()
      .then((data) => {
        if (cancelled) return;
        const opts = normalizeChoices(data);
        if (opts.length) {
          setProcurementTypeChoices(opts);
          setValues((v) =>
            opts.some((o) => o.value === v.procurement_type)
              ? v
              : { ...v, procurement_type: opts[0].value },
          );
        }
      })
      .catch(() => {
        if (!cancelled) setProcurementTypeChoices(PROCUREMENT_TYPES);
      });

    getPriorityChoices()
      .then((data) => {
        if (cancelled) return;
        const opts = normalizeChoices(data);
        if (opts.length) {
          setPriorityChoices(opts);
          setValues((v) =>
            opts.some((o) => o.value === v.priority)
              ? v
              : { ...v, priority: opts[0].value },
          );
        }
      })
      .catch(() => {
        if (!cancelled) setPriorityChoices(PRIORITIES);
      });

    getSpendCategoryChoices()
      .then((data) => {
        if (cancelled) return;
        const opts = normalizeChoices(data);
        if (opts.length) {
          setSpendCategoryChoices(opts);
          setValues((v) =>
            opts.some((o) => o.value === v.spend_category)
              ? v
              : { ...v, spend_category: opts[0].value },
          );
        }
      })
      .catch(() => {
        if (!cancelled) setSpendCategoryChoices(SPEND_CATEGORIES);
      });

    getRfxTypeChoices()
      .then((data) => {
        if (cancelled) return;
        const opts = relabelRfxTypes(normalizeChoices(data));
        if (opts.length) {
          setTypeChoices(opts);
          setValues((v) =>
            opts.some((o) => o.value === v.type)
              ? v
              : { ...v, type: opts[0].value },
          );
        }
      })
      .catch(() => {
        if (!cancelled) setTypeChoices(TYPES);
      });

    getUnitOfMeasureChoices()
      .then((data) => {
        if (cancelled) return;
        const opts = normalizeChoices(data);
        if (opts.length) {
          setUnitChoices(opts);
          const fallback = defaultUnit(opts);
          setValues((v) => ({
            ...v,
            items: v.items.map((it) =>
              opts.some((o) => o.value === it.unit_of_measure)
                ? it
                : { ...it, unit_of_measure: fallback },
            ),
          }));
        }
      })
      .catch(() => {
        if (!cancelled) setUnitChoices(UNITS);
      });

    getRegionChoices()
      .then((data) => {
        if (!cancelled) setRegionChoices(normalizeChoices(data));
      })
      .catch(() => {
        if (!cancelled) setRegionChoices([]);
      });

    return () => {
      cancelled = true;
    };
  }, [open]);

  // Districts depend on the selected region.
  useEffect(() => {
    if (!values.region) {
      setDistrictChoices([]);
      return;
    }
    let cancelled = false;
    setDistrictLoading(true);
    getDistrictChoices(values.region)
      .then((data) => {
        if (!cancelled) setDistrictChoices(normalizeChoices(data));
      })
      .catch(() => {
        if (!cancelled) setDistrictChoices([]);
      })
      .finally(() => {
        if (!cancelled) setDistrictLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [values.region]);

  // Sub-categories depend on the master procurement category (spend_category),
  // mirroring the supplier profile's industry → sub-category pairing.
  useEffect(() => {
    if (!open || !values.spend_category) {
      setSubCategoryChoices([]);
      return;
    }
    let cancelled = false;
    setSubCategoryLoading(true);
    getSubCategoryChoices("supplier", values.spend_category)
      .then((d) => {
        if (cancelled) return;
        const opts = normalizeChoices(d);
        setSubCategoryChoices(opts);
        setValues((v) =>
          !v.sub_category || opts.some((o) => o.value === v.sub_category)
            ? v
            : { ...v, sub_category: "" },
        );
      })
      .catch(() => {
        if (!cancelled) setSubCategoryChoices([]);
      })
      .finally(() => {
        if (!cancelled) setSubCategoryLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, values.spend_category]);

  const reset = () => {
    setValues(initialValues(defaultUnit(unitChoices)));
    setStep(0);
  };

  const close = (o) => {
    onOpenChange(o);
    if (!o) reset();
  };

  const validateDetails = () => {
    {
      if (!values.title.trim()) {
        toast.error("Title is required");
        return false;
      }
      if (!values.description.trim()) {
        toast.error("Description is required");
        return false;
      }
      if (
        new Date(values.start_datetime) > new Date(values.submission_datetime)
      ) {
        toast.error("Submission date must be after the start date");
        return false;
      }
      if (
        values.delivery_deadline &&
        new Date(values.delivery_deadline) <
          new Date(values.submission_datetime)
      ) {
        toast.error("Delivery deadline must not be before the submission date");
        return false;
      }
    }
    return true;
  };

  const validateReach = () => {
    {
      const reachFields = ["region", "district"];
      if (reachFields.some((f) => values[f]) && !values.region) {
        toast.error("Region is required when providing reach details");
        return false;
      }
    }
    return true;
  };

  const validateItems = () => {
    {
      if (!values.items.length) {
        toast.error("Add at least one item");
        return false;
      }
      for (const it of values.items) {
        if (!it.name.trim()) {
          toast.error("Each item needs a name");
          return false;
        }
        if (!it.quantity || Number(it.quantity) <= 0) {
          toast.error("Item quantity must be greater than 0");
          return false;
        }
      }
    }
    return true;
  };

  const validateRequirements = () => {
    if (values.type === "proposal" && values.evaluation_criteria.length) {
      const weights = values.evaluation_criteria.reduce(
        (sum, c) => sum + (Number(c.weight) || 0),
        0,
      );
      if (Math.round(weights) !== 100) {
        toast.error("Evaluation weights must total exactly 100%.");
        return false;
      }
    }
    return true;
  };

  // The review step re-runs every earlier step's checks (stopping at the first
  // failure so only one toast shows) before the RFx is created.
  const validators = [
    validateDetails,
    validateReach,
    validateItems,
    validateRequirements,
  ];
  const validateStep = () =>
    step === REVIEW_STEP ? validators.every((v) => v()) : validators[step]();

  const next = () => {
    if (validateStep()) setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };
  const back = () => setStep((s) => Math.max(s - 1, 0));

  // Auto-load the evaluation template for the selected master procurement
  // category (from the Evaluation Templates management page).
  const loadCategoryTemplate = async () => {
    setTemplateLoading(true);
    try {
      const { data } = await authAxios.get("evaluation-templates/load/", {
        params: { spend_category: values.spend_category, event_type: "rfx" },
      });
      const criteria = (data?.criteria || []).map((c) => ({
        name: c.name,
        weight: c.weight != null ? String(c.weight) : "",
        mandatory: Boolean(c.mandatory),
        scoring_method: c.scoring_method || "manual",
        minimum_score: c.minimum_score != null ? String(c.minimum_score) : "",
      }));
      if (criteria.length) {
        setValues((v) => ({ ...v, evaluation_criteria: criteria }));
        toast.success(`Loaded evaluation template "${data.name}".`);
      } else {
        toast.error("The template has no criteria.");
      }
    } catch {
      toast.error("No evaluation template found for this category.");
    } finally {
      setTemplateLoading(false);
    }
  };

  const submit = async () => {
    if (!validateStep()) return;
    setLoading(true);
    try {
      const data = new FormData();
      [
        "title",
        "description",
        "note",
        "type",
        "method",
        "procedure",
        "spend_category",
        "sub_category",
        "classification_code",
        "procurement_type",
        "priority",
        "delivery_address",
        "currency",
        "confidentiality_level",
        "submission_method",
        "submission_instructions",
        "offer_validity_period",
      ].forEach((k) => data.append(k, values[k]));
      data.append("do_delivery", deliveryFormValue(values.do_delivery));
      ["expected_award_date", "expected_delivery_date"].forEach((k) => {
        if (values[k]) data.append(k, values[k]);
      });
      if (values.clarification_deadline) {
        data.append("clarification_deadline", toISO(values.clarification_deadline));
      }
      ["start_datetime", "submission_datetime", "delivery_deadline"].forEach(
        (k) => {
          const iso = toISO(values[k]);
          if (iso) data.append(k, iso);
        },
      );
      data.append("is_approved", values.is_approved);

      const reachFields = ["region", "district"];
      if (reachFields.some((f) => values[f])) {
        reachFields.forEach((f) => {
          if (values[f]) data.append(`reach[${f}]`, values[f]);
        });
      }

      values.items.forEach((item, index) => {
        data.append(`items[${index}][name]`, item.name);
        data.append(`items[${index}][description]`, item.description || "");
        data.append(`items[${index}][quantity]`, item.quantity);
        data.append(`items[${index}][unit_of_measure]`, item.unit_of_measure);
        if (item.discount !== "" && item.discount != null) {
          data.append(`items[${index}][discount]`, item.discount);
        }
        if (item.attachment instanceof File) {
          data.append(`items[${index}][attachment]`, item.attachment);
        }
        item.special_handles.forEach((h, hi) => {
          data.append(
            `items[${index}][special_handles][${hi}][handling_description]`,
            h.handling_description,
          );
        });
      });

      values.questions.forEach((q, i) => {
        data.append(`questions[${i}][question]`, q.question);
        data.append(`questions[${i}][category]`, q.category);
        data.append(`questions[${i}][response_type]`, q.response_type);
        data.append(`questions[${i}][required]`, q.required);
        data.append(`questions[${i}][confidential]`, q.confidential);
        data.append(`questions[${i}][priority]`, q.priority);
        if (q.guidance) data.append(`questions[${i}][guidance]`, q.guidance);
      });
      values.deliverables.forEach((d, i) => {
        data.append(`deliverables[${i}][description]`, d.description);
        if (d.due_date) data.append(`deliverables[${i}][due_date]`, d.due_date);
        if (d.acceptance_criteria)
          data.append(`deliverables[${i}][acceptance_criteria]`, d.acceptance_criteria);
        data.append(`deliverables[${i}][payment_milestone]`, d.payment_milestone);
      });
      values.requirements.forEach((r, i) => {
        data.append(`requirements[${i}][requirement_type]`, r.requirement_type);
        data.append(`requirements[${i}][description]`, r.description);
        data.append(`requirements[${i}][mandatory]`, r.mandatory);
        data.append(`requirements[${i}][evidence_required]`, r.evidence_required);
        if (r.validation_method)
          data.append(`requirements[${i}][validation_method]`, r.validation_method);
      });
      values.evaluation_criteria.forEach((c, i) => {
        data.append(`evaluation_criteria[${i}][name]`, c.name);
        data.append(`evaluation_criteria[${i}][weight]`, c.weight);
        data.append(`evaluation_criteria[${i}][mandatory]`, c.mandatory);
        data.append(`evaluation_criteria[${i}][scoring_method]`, c.scoring_method);
        if (c.minimum_score !== "")
          data.append(`evaluation_criteria[${i}][minimum_score]`, c.minimum_score);
      });

      await authAxios.post("/rfxs/", data);
      toast.success("RFx created successfully!");
      clearDraft();
      onCreated?.();
      close(false);
    } catch (error) {
      toast.error(apiErrorMessage(error, "Failed to create RFx."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-h-[90vh] overflow-y-auto font-montserrat sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Create RFx</DialogTitle>
          <DialogDescription>
            Step {step + 1} of {STEPS.length} — {STEPS[step]}
          </DialogDescription>
        </DialogHeader>

        {restored && (
          <DraftRestoreBanner
            onDiscard={() => {
              clearDraft();
              reset();
            }}
          />
        )}

        {/* Stepper */}
        <div className="flex items-center gap-2">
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
                  "hidden text-xs font-medium sm:inline",
                  i === step ? "text-foreground" : "text-muted-foreground",
                )}
              >
                {s}
              </span>
              {i < STEPS.length - 1 && <div className="h-px flex-1 bg-border" />}
            </div>
          ))}
        </div>

        {/* Step body */}
        <div className="space-y-4 py-2">
          {step === 0 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className={labelClass}>
                  Title <span className="text-destructive">*</span>
                </label>
                <Input
                  value={values.title}
                  onChange={(e) => set({ title: e.target.value })}
                  placeholder="Enter RFx title"
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>
                  Description <span className="text-destructive">*</span>
                </label>
                <Textarea
                  rows={3}
                  value={values.description}
                  onChange={(e) => set({ description: e.target.value })}
                  placeholder="Describe what you are sourcing"
                />
              </div>
              <div>
                <label className={labelClass}>
                  Master procurement category{" "}
                  <span className="text-destructive">*</span>
                </label>
                <Select
                  value={values.spend_category}
                  onValueChange={(v) => set({ spend_category: v, sub_category: "" })}
                >
                  <SelectTrigger className="h-10 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {spendCategoryChoices.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className={labelClass}>Sub-category</label>
                <Select
                  value={values.sub_category || undefined}
                  onValueChange={(v) => set({ sub_category: v })}
                  disabled={!values.spend_category}
                >
                  <SelectTrigger className="h-10 w-full">
                    <SelectValue
                      placeholder={
                        !values.spend_category
                          ? "Select a category first"
                          : subCategoryLoading
                            ? "Loading sub-categories…"
                            : "Select a sub-category"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {subCategoryLoading && !subCategoryChoices.length ? (
                      <div className="flex items-center justify-center py-2 text-sm">
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading…
                      </div>
                    ) : subCategoryChoices.length ? (
                      subCategoryChoices.map((o) => (
                        <SelectItem key={o.value} value={o.value}>
                          {o.label}
                        </SelectItem>
                      ))
                    ) : (
                      <div className="py-2 text-center text-sm text-muted-foreground">
                        No sub-categories available
                      </div>
                    )}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className={labelClass}>Classification code</label>
                <Input
                  value={values.classification_code}
                  onChange={(e) => set({ classification_code: e.target.value })}
                  placeholder="UNSPSC or internal code"
                  maxLength={64}
                />
              </div>
              <div>
                <label className={labelClass}>Type</label>
                <Select
                  value={values.type}
                  onValueChange={(v) => set({ type: v })}
                >
                  <SelectTrigger className="h-10 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {typeChoices.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className={labelClass}>Method</label>
                <Select
                  value={values.method}
                  onValueChange={(v) => set({ method: v })}
                >
                  <SelectTrigger className="h-10 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {methodChoices.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className={labelClass}>Procurement type</label>
                <Select
                  value={values.procurement_type}
                  onValueChange={(v) => set({ procurement_type: v })}
                >
                  <SelectTrigger className="h-10 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {procurementTypeChoices.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className={labelClass}>Procedure</label>
                <Select
                  value={values.procedure}
                  onValueChange={(v) => set({ procedure: v })}
                >
                  <SelectTrigger className="h-10 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {procedureChoices.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className={labelClass}>Priority</label>
                <Select
                  value={values.priority}
                  onValueChange={(v) => set({ priority: v })}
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
                <label className={labelClass}>Start date</label>
                <Input
                  type="datetime-local"
                  value={values.start_datetime}
                  onChange={(e) => set({ start_datetime: e.target.value })}
                />
              </div>
              <div>
                <label className={labelClass}>Submission date</label>
                <Input
                  type="datetime-local"
                  value={values.submission_datetime}
                  onChange={(e) => set({ submission_datetime: e.target.value })}
                />
              </div>
              <div>
                <label className={labelClass}>Delivery</label>
                <Select
                  value={values.do_delivery}
                  onValueChange={(v) => set({ do_delivery: v })}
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
              <div>
                <label className={labelClass}>Delivery deadline</label>
                <Input
                  type="datetime-local"
                  value={values.delivery_deadline}
                  onChange={(e) => set({ delivery_deadline: e.target.value })}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Delivery address</label>
                <Input
                  value={values.delivery_address}
                  onChange={(e) => set({ delivery_address: e.target.value })}
                  placeholder="Where should items be delivered?"
                />
              </div>
              <div>
                <label className={labelClass}>Currency</label>
                <Input
                  value={values.currency}
                  onChange={(e) => set({ currency: e.target.value })}
                  placeholder="GHS"
                />
              </div>
              <div>
                <label className={labelClass}>Confidentiality</label>
                <Select
                  value={values.confidentiality_level}
                  onValueChange={(v) => set({ confidentiality_level: v })}
                >
                  <SelectTrigger className="h-10 w-full">
                    <SelectValue placeholder="Select level" />
                  </SelectTrigger>
                  <SelectContent>
                    {CONFIDENTIALITY_LEVELS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className={labelClass}>Submission method</label>
                <Select
                  value={values.submission_method}
                  onValueChange={(v) => set({ submission_method: v })}
                >
                  <SelectTrigger className="h-10 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SUBMISSION_METHODS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className={labelClass}>Offer validity (days)</label>
                <Input
                  type="number"
                  min={0}
                  value={values.offer_validity_period}
                  onChange={(e) =>
                    set({ offer_validity_period: e.target.value })
                  }
                  placeholder="e.g. 30"
                />
              </div>
              <div>
                <label className={labelClass}>Expected award date</label>
                <Input
                  type="date"
                  value={values.expected_award_date}
                  onChange={(e) => set({ expected_award_date: e.target.value })}
                />
              </div>
              <div>
                <label className={labelClass}>Expected delivery date</label>
                <Input
                  type="date"
                  value={values.expected_delivery_date}
                  onChange={(e) => set({ expected_delivery_date: e.target.value })}
                />
              </div>
              <div>
                <label className={labelClass}>Clarification deadline</label>
                <Input
                  type="datetime-local"
                  value={values.clarification_deadline}
                  onChange={(e) => set({ clarification_deadline: e.target.value })}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Submission instructions</label>
                <Textarea
                  rows={2}
                  value={values.submission_instructions}
                  onChange={(e) =>
                    set({ submission_instructions: e.target.value })
                  }
                  placeholder="How suppliers should submit their responses"
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Note</label>
                <Textarea
                  rows={2}
                  value={values.note}
                  onChange={(e) => set({ note: e.target.value })}
                  placeholder="Any additional notes"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={values.is_approved}
                    onChange={(e) => set({ is_approved: e.target.checked })}
                    className="h-4 w-4 accent-[hsl(var(--brand))]"
                  />
                  Mark as approved
                </label>
                <p className="mt-1 pl-6 text-xs text-muted-foreground">
                  Only admins can approve — this may still require admin
                  confirmation.
                </p>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <p className="text-sm text-muted-foreground sm:col-span-2">
                Optional — narrow who can see this RFx by location.
              </p>
              <div>
                <label className={labelClass}>Region</label>
                <Select
                  value={values.region}
                  onValueChange={(v) => set({ region: v, district: "" })}
                >
                  <SelectTrigger className="h-10 w-full">
                    <SelectValue placeholder="Select region" />
                  </SelectTrigger>
                  <SelectContent>
                    {regionChoices.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className={labelClass}>District</label>
                <Select
                  value={values.district}
                  onValueChange={(v) => set({ district: v })}
                  disabled={!values.region || districtLoading}
                >
                  <SelectTrigger className="h-10 w-full">
                    <SelectValue
                      placeholder={
                        !values.region
                          ? "Select a region first"
                          : districtLoading
                            ? "Loading districts…"
                            : "Select district"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {districtChoices.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              {values.items.map((item, i) => (
                <div
                  key={i}
                  className="rounded-xl border border-border/70 p-4"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-sm font-semibold">Item {i + 1}</span>
                    {values.items.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setValues((v) => ({
                            ...v,
                            items: v.items.filter((_, idx) => idx !== i),
                          }))
                        }
                        className="text-muted-foreground hover:text-destructive"
                        aria-label="Remove item"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label className={labelClass}>
                        Name <span className="text-destructive">*</span>
                      </label>
                      <Input
                        value={item.name}
                        onChange={(e) => setItem(i, { name: e.target.value })}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className={labelClass}>Description</label>
                      <Input
                        value={item.description}
                        onChange={(e) =>
                          setItem(i, { description: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Quantity</label>
                      <Input
                        type="number"
                        min={1}
                        value={item.quantity}
                        onChange={(e) =>
                          setItem(i, { quantity: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Unit</label>
                      <Select
                        value={item.unit_of_measure}
                        onValueChange={(v) =>
                          setItem(i, { unit_of_measure: v })
                        }
                      >
                        <SelectTrigger className="h-10 w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {unitChoices.map((o) => (
                            <SelectItem key={o.value} value={o.value}>
                              {o.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className={labelClass}>Discount</label>
                      <Input
                        type="number"
                        min={0}
                        step="any"
                        value={item.discount}
                        onChange={(e) =>
                          setItem(i, { discount: e.target.value })
                        }
                        placeholder="Optional"
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Attachment</label>
                      <Input
                        type="file"
                        onChange={(e) =>
                          setItem(i, {
                            attachment: e.target.files?.[0] ?? null,
                          })
                        }
                      />
                      {item.attachment && (
                        <p className="mt-1 truncate text-xs text-muted-foreground">
                          {item.attachment.name}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Special handling */}
                  <div className="mt-3 space-y-2">
                    {item.special_handles.map((h, hi) => (
                      <div key={hi} className="flex items-center gap-2">
                        <Input
                          value={h.handling_description}
                          onChange={(e) =>
                            setItem(i, {
                              special_handles: item.special_handles.map(
                                (x, idx) =>
                                  idx === hi
                                    ? { handling_description: e.target.value }
                                    : x,
                              ),
                            })
                          }
                          placeholder="Special handling instruction"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setItem(i, {
                              special_handles: item.special_handles.filter(
                                (_, idx) => idx !== hi,
                              ),
                            })
                          }
                          className="text-muted-foreground hover:text-destructive"
                          aria-label="Remove handling"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        setItem(i, {
                          special_handles: [
                            ...item.special_handles,
                            { handling_description: "" },
                          ],
                        })
                      }
                      className="h-auto p-0 text-xs text-brand"
                    >
                      <Plus className="mr-1 h-3.5 w-3.5" /> Add special handling
                    </Button>
                  </div>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  setValues((v) => ({
                    ...v,
                    items: [...v.items, emptyItem(defaultUnit(unitChoices))],
                  }))
                }
                className="w-full gap-1.5"
              >
                <Plus className="h-4 w-4" /> Add item
              </Button>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              {values.type === "quotation" && (
                <p className="text-sm text-muted-foreground">
                  Quotations don&apos;t need additional requirements — continue
                  to review.
                </p>
              )}

              {values.type === "information" && (
                <div className="space-y-3">
                  <p className="text-sm font-medium">RFI questions (optional)</p>
                  {values.questions.map((q, i) => (
                    <div
                      key={i}
                      className="space-y-2 rounded-xl border border-border/70 p-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold">
                          Question {i + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeList("questions", i)}
                          className="text-muted-foreground hover:text-destructive"
                          aria-label="Remove question"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <Input
                        value={q.question}
                        onChange={(e) =>
                          setList("questions", i, { question: e.target.value })
                        }
                        placeholder="What do you need to know?"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <Select
                          value={q.category}
                          onValueChange={(v) =>
                            setList("questions", i, { category: v })
                          }
                        >
                          <SelectTrigger className="h-9 w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {QUESTION_CATEGORIES.map((o) => (
                              <SelectItem key={o.value} value={o.value}>
                                {o.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Select
                          value={q.response_type}
                          onValueChange={(v) =>
                            setList("questions", i, { response_type: v })
                          }
                        >
                          <SelectTrigger className="h-9 w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {RESPONSE_TYPES.map((o) => (
                              <SelectItem key={o.value} value={o.value}>
                                {o.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <Input
                        value={q.guidance}
                        onChange={(e) =>
                          setList("questions", i, { guidance: e.target.value })
                        }
                        placeholder="Response guidance (optional)"
                      />
                      <label className="flex items-center gap-2 text-xs">
                        <input
                          type="checkbox"
                          checked={q.required}
                          onChange={(e) =>
                            setList("questions", i, {
                              required: e.target.checked,
                            })
                          }
                          className="h-4 w-4"
                        />
                        Required response
                      </label>
                    </div>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => addList("questions", emptyQuestion())}
                    className="w-full gap-1.5"
                  >
                    <Plus className="h-4 w-4" /> Add question
                  </Button>
                </div>
              )}

              {values.type === "proposal" && (
                <div className="space-y-6">
                  <div className="space-y-3">
                    <p className="text-sm font-medium">
                      Deliverables (optional)
                    </p>
                    {values.deliverables.map((d, i) => (
                      <div
                        key={i}
                        className="space-y-2 rounded-xl border border-border/70 p-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold">
                            Deliverable {i + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeList("deliverables", i)}
                            className="text-muted-foreground hover:text-destructive"
                            aria-label="Remove deliverable"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <Input
                          value={d.description}
                          onChange={(e) =>
                            setList("deliverables", i, {
                              description: e.target.value,
                            })
                          }
                          placeholder="Deliverable description"
                        />
                        <Input
                          type="date"
                          value={d.due_date}
                          onChange={(e) =>
                            setList("deliverables", i, { due_date: e.target.value })
                          }
                        />
                        <Input
                          value={d.acceptance_criteria}
                          onChange={(e) =>
                            setList("deliverables", i, {
                              acceptance_criteria: e.target.value,
                            })
                          }
                          placeholder="Acceptance criteria"
                        />
                      </div>
                    ))}
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => addList("deliverables", emptyDeliverable())}
                      className="w-full gap-1.5"
                    >
                      <Plus className="h-4 w-4" /> Add deliverable
                    </Button>
                  </div>

                  <div className="space-y-3">
                    <p className="text-sm font-medium">
                      Eligibility / technical requirements (optional)
                    </p>
                    {values.requirements.map((r, i) => (
                      <div
                        key={i}
                        className="space-y-2 rounded-xl border border-border/70 p-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold">
                            Requirement {i + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeList("requirements", i)}
                            className="text-muted-foreground hover:text-destructive"
                            aria-label="Remove requirement"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <Select
                          value={r.requirement_type}
                          onValueChange={(v) =>
                            setList("requirements", i, { requirement_type: v })
                          }
                        >
                          <SelectTrigger className="h-9 w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {REQUIREMENT_TYPES.map((o) => (
                              <SelectItem key={o.value} value={o.value}>
                                {o.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Input
                          value={r.description}
                          onChange={(e) =>
                            setList("requirements", i, {
                              description: e.target.value,
                            })
                          }
                          placeholder="Requirement description"
                        />
                        <div className="flex flex-wrap gap-4 text-xs">
                          <label className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={r.mandatory}
                              onChange={(e) =>
                                setList("requirements", i, {
                                  mandatory: e.target.checked,
                                })
                              }
                              className="h-4 w-4"
                            />
                            Mandatory
                          </label>
                          <label className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={r.evidence_required}
                              onChange={(e) =>
                                setList("requirements", i, {
                                  evidence_required: e.target.checked,
                                })
                              }
                              className="h-4 w-4"
                            />
                            Evidence required
                          </label>
                        </div>
                      </div>
                    ))}
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => addList("requirements", emptyRequirement())}
                      className="w-full gap-1.5"
                    >
                      <Plus className="h-4 w-4" /> Add requirement
                    </Button>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium">
                        Evaluation criteria (weights must total 100%)
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={loadCategoryTemplate}
                        disabled={templateLoading || !values.spend_category}
                        className="gap-1.5"
                      >
                        {templateLoading ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <DownloadCloud className="h-3.5 w-3.5" />
                        )}
                        Load category template
                      </Button>
                    </div>
                    {values.evaluation_criteria.map((c, i) => (
                      <div
                        key={i}
                        className="space-y-2 rounded-xl border border-border/70 p-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold">
                            Criterion {i + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeList("evaluation_criteria", i)}
                            className="text-muted-foreground hover:text-destructive"
                            aria-label="Remove criterion"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <Input
                          value={c.name}
                          onChange={(e) =>
                            setList("evaluation_criteria", i, {
                              name: e.target.value,
                            })
                          }
                          placeholder="Criterion name (e.g. Technical)"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <Input
                            type="number"
                            min={0}
                            max={100}
                            value={c.weight}
                            onChange={(e) =>
                              setList("evaluation_criteria", i, {
                                weight: e.target.value,
                              })
                            }
                            placeholder="Weight %"
                          />
                          <Select
                            value={c.scoring_method}
                            onValueChange={(v) =>
                              setList("evaluation_criteria", i, {
                                scoring_method: v,
                              })
                            }
                          >
                            <SelectTrigger className="h-9 w-full">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {SCORING_METHODS.map((o) => (
                                <SelectItem key={o.value} value={o.value}>
                                  {o.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <label className="flex items-center gap-2 text-xs">
                          <input
                            type="checkbox"
                            checked={c.mandatory}
                            onChange={(e) =>
                              setList("evaluation_criteria", i, {
                                mandatory: e.target.checked,
                              })
                            }
                            className="h-4 w-4"
                          />
                          Mandatory (pass/fail)
                        </label>
                      </div>
                    ))}
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() =>
                        addList("evaluation_criteria", emptyCriterion())
                      }
                      className="w-full gap-1.5"
                    >
                      <Plus className="h-4 w-4" /> Add criterion
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}

          {step === REVIEW_STEP && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Check everything below before creating the RFx. Use Edit to jump
                back to a step.
              </p>

              <ReviewSection title="Details" onEdit={() => setStep(0)}>
                <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
                  <ReviewRow label="Title" wide>
                    {values.title || "—"}
                  </ReviewRow>
                  <ReviewRow label="Description" wide>
                    <span className="whitespace-pre-wrap font-normal">
                      {values.description || "—"}
                    </span>
                  </ReviewRow>
                  <ReviewRow label="Master procurement category">
                    {labelFor(spendCategoryChoices, values.spend_category)}
                  </ReviewRow>
                  {values.sub_category && (
                    <ReviewRow label="Sub-category">
                      {labelFor(subCategoryChoices, values.sub_category)}
                    </ReviewRow>
                  )}
                  <ReviewRow label="Type">
                    {labelFor(typeChoices, values.type)}
                  </ReviewRow>
                  <ReviewRow label="Method">
                    {labelFor(methodChoices, values.method)}
                  </ReviewRow>
                  <ReviewRow label="Procurement type">
                    {labelFor(procurementTypeChoices, values.procurement_type)}
                  </ReviewRow>
                  <ReviewRow label="Procedure">
                    {labelFor(procedureChoices, values.procedure)}
                  </ReviewRow>
                  <ReviewRow label="Priority">
                    {labelFor(priorityChoices, values.priority)}
                  </ReviewRow>
                  <ReviewRow label="Start date">
                    {fmtDateTime(values.start_datetime)}
                  </ReviewRow>
                  <ReviewRow label="Submission date">
                    {fmtDateTime(values.submission_datetime)}
                  </ReviewRow>
                  <ReviewRow label="Delivery">
                    {labelFor(DELIVERY_OPTIONS, values.do_delivery)}
                  </ReviewRow>
                  <ReviewRow label="Delivery deadline">
                    {fmtDateTime(values.delivery_deadline)}
                  </ReviewRow>
                  <ReviewRow label="Delivery address" wide>
                    {values.delivery_address || "—"}
                  </ReviewRow>
                  {values.note && (
                    <ReviewRow label="Note" wide>
                      <span className="whitespace-pre-wrap font-normal">
                        {values.note}
                      </span>
                    </ReviewRow>
                  )}
                  <ReviewRow label="Approval">
                    {values.is_approved ? "Marked as approved" : "Not approved"}
                  </ReviewRow>
                </dl>
              </ReviewSection>

              <ReviewSection title="Reach" onEdit={() => setStep(1)}>
                {values.region ? (
                  <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
                    <ReviewRow label="Region">
                      {labelFor(regionChoices, values.region)}
                    </ReviewRow>
                    <ReviewRow label="District">
                      {values.district
                        ? labelFor(districtChoices, values.district)
                        : "All districts"}
                    </ReviewRow>
                  </dl>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No reach restriction — open to the whole market.
                  </p>
                )}
              </ReviewSection>

              <ReviewSection
                title={`Items (${values.items.length})`}
                onEdit={() => setStep(2)}
              >
                <div className="overflow-x-auto rounded-lg border border-border/60">
                  <table className="min-w-full text-sm">
                    <thead>
                      <tr className="border-b border-border/70 bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                        <th className="px-3 py-2 font-medium">#</th>
                        <th className="px-3 py-2 font-medium">Item</th>
                        <th className="px-3 py-2 text-right font-medium">Qty</th>
                        <th className="px-3 py-2 font-medium">Unit</th>
                        <th className="px-3 py-2 text-right font-medium">
                          Discount
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {values.items.map((it, i) => (
                        <tr key={i} className="align-top">
                          <td className="px-3 py-2 text-muted-foreground">
                            {i + 1}
                          </td>
                          <td className="px-3 py-2">
                            <p className="font-medium">{it.name || "—"}</p>
                            {it.description && (
                              <p className="text-xs text-muted-foreground">
                                {it.description}
                              </p>
                            )}
                            {it.special_handles?.length > 0 && (
                              <ul className="mt-1 list-disc pl-4 text-xs text-muted-foreground">
                                {it.special_handles.map((h, j) => (
                                  <li key={j}>
                                    {typeof h === "string"
                                      ? h
                                      : h?.handling_description || ""}
                                  </li>
                                ))}
                              </ul>
                            )}
                            {it.attachment && (
                              <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
                                <Paperclip className="h-3 w-3" />
                                {it.attachment.name || "Attachment"}
                              </p>
                            )}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums">
                            {it.quantity}
                          </td>
                          <td className="px-3 py-2">
                            {labelFor(unitChoices, it.unit_of_measure)}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums">
                            {it.discount !== "" && it.discount != null
                              ? it.discount
                              : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </ReviewSection>
            </div>
          )}
        </div>

        {/* Footer navigation */}
        <div className="flex items-center justify-between border-t border-border pt-4">
          <Button
            variant="ghost"
            onClick={step === 0 ? () => close(false) : back}
            disabled={loading}
          >
            {step === 0 ? (
              "Cancel"
            ) : (
              <>
                <ArrowLeft className="mr-1 h-4 w-4" /> Back
              </>
            )}
          </Button>
          {step < STEPS.length - 1 ? (
            <Button
              onClick={next}
              className="gap-1 bg-brand-gradient text-brand-foreground hover:opacity-90"
            >
              Next <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              onClick={submit}
              disabled={loading}
              className="bg-brand-gradient text-brand-foreground hover:opacity-90"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Creating…
                </>
              ) : (
                "Create RFx"
              )}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
