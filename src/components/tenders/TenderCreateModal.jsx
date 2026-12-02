import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Loader2,
  Plus,
  Trash2,
  ArrowLeft,
  ArrowRight,
  Check,
  Paperclip,
  Users,
  DownloadCloud,
} from "lucide-react";

import { useAuth } from "@/services/context/app.context";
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
import { getRegionChoices } from "@/services/api/waitlist.service";
import { getDistrictChoices } from "@/services/api/transporters.service";
import { getSubCategoryChoices } from "@/services/api/companies.service";
import {
  getMethodChoices,
  getPriorityChoices,
  getProcedureChoices,
  getProcurementTypeChoices,
  getSpendCategoryChoices,
  getTenderTypeChoices,
  getUnitOfMeasureChoices,
} from "@/services/api/choices.service";
import { normalizeChoices } from "@/utils/choices";
import {
  DELIVERY_OPTIONS,
  NO_DELIVERY,
  deliveryFormValue,
} from "@/utils/delivery";
import { apiErrorMessage } from "@/services/lib/api-error";
import { useFormDraft } from "@/hooks/use-form-draft";
import DraftRestoreBanner from "@/components/forms/DraftRestoreBanner";

// Fallback only — the live list comes from GET spend-category-choices/.
const SPEND_CATEGORIES = [
  { value: "construction", label: "Construction" },
  { value: "technology", label: "Technology" },
  { value: "healthcare", label: "Healthcare" },
  { value: "professional_services", label: "Professional Services" },
];
// Fallback only — the live list comes from GET tender/type-choices/.
const TYPES = [
  { value: "nct", label: "National competitive tendering" },
  { value: "ict", label: "International competitive tendering" },
];
// Fallback only — the live list comes from GET procedure-choices/.
const PROCEDURES = [
  { value: "open", label: "Open" },
  { value: "sealed", label: "Sealed" },
];
// Fallback only — the live list comes from GET method-choices/.
const METHODS = [
  { value: "general sourcing", label: "General Sourcing" },
  { value: "client sourcing", label: "Client Sourcing" },
];
// Fallback only — the live list comes from GET priority-choices/.
const PRIORITIES = [
  { value: "non urgent", label: "Non-Urgent" },
  { value: "urgent", label: "Urgent" },
];
// Fallback only — the live list comes from GET procurement/type-choices/.
const PROCUREMENT_TYPES = [
  { value: "product", label: "Product" },
  { value: "project", label: "Project" },
  { value: "service", label: "Service" },
];
// Fallback only — the live list comes from GET item/unit-of-measure-choices/.
const UNITS = [
  { value: "pc", label: "Piece (pc)" },
  { value: "kg", label: "Kilogram (kg)" },
  { value: "g", label: "Gram (g)" },
  { value: "t", label: "Ton (t)" },
  { value: "lb", label: "Pound (lb)" },
  { value: "L", label: "Liter (L)" },
  { value: "mL", label: "Milliliter (mL)" },
  { value: "m³", label: "Cubic meter (m³)" },
  { value: "gal", label: "Gallon (gal)" },
];

// Doc-aligned wizard sections (the design doc's "Sections" = these steps).
const STEPS = [
  "Information",
  "Classification",
  "Requirement",
  "Items",
  "Eligibility",
  "Commercial",
  "Delivery",
  "Evaluation",
  "Documents",
  "Suppliers",
  "Review",
];
const REVIEW_STEP = STEPS.length - 1;
const labelClass = "mb-1 block text-sm font-medium text-foreground";

// Fallback only — live list comes from GET tender/type-choices/ (now Goods/…).
const TENDER_TYPES = [
  { value: "goods", label: "Goods" },
  { value: "works", label: "Works" },
  { value: "services", label: "Services" },
  { value: "consultancy", label: "Consultancy" },
  { value: "construction", label: "Construction" },
  { value: "framework_agreement", label: "Framework Agreement" },
  { value: "supply_installation", label: "Supply & Installation" },
  { value: "lease", label: "Lease" },
  { value: "transport_logistics", label: "Transport/Logistics" },
  { value: "other", label: "Other" },
];
const PRICE_BASES = [
  { value: "unit_price", label: "Unit price" },
  { value: "total_price", label: "Total price" },
  { value: "lump_sum", label: "Lump sum" },
  { value: "rate_based", label: "Rate-based" },
  { value: "milestone_based", label: "Milestone-based" },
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
const CONFIDENTIALITY_LEVELS = [
  { value: "internal", label: "Internal" },
  { value: "confidential", label: "Confidential" },
  { value: "restricted", label: "Restricted" },
];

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

// Default unit for a new item: "pc" when the loaded list has it, else the
// first loaded option.
const defaultUnit = (opts) =>
  opts.some((o) => o.value === "pc") ? "pc" : (opts[0]?.value ?? "pc");

const emptyItem = (unit = "pc") => ({
  name: "",
  description: "",
  technical_specification: "",
  unit_of_measure: unit,
  quantity: 1,
  discount: "",
  attachment: null,
  image: null,
  special_handling: [],
});

const initialValues = (unit) => ({
  title: "",
  description: "",
  note: "",
  spend_category: "construction",
  sub_category: "",
  classification_code: "",
  type: "nct",
  procedure: "open",
  method: "general sourcing",
  priority: "non urgent",
  procurement_type: "product",
  do_delivery: NO_DELIVERY, // null or "self" (see utils/delivery)
  tender_type: "",
  price_basis: "",
  payment_terms: "",
  bid_security: "",
  performance_security: "",
  retention: "",
  advance_payment: "",
  maximum_delivery_days: "",
  partial_delivery: false,
  installation_required: false,
  commissioning_required: false,
  training_required: false,
  currency: "GHS",
  confidentiality_level: "",
  offer_validity_period: "",
  expected_award_date: "",
  expected_delivery_date: "",
  clarification_deadline: "",
  start_datetime: new Date().toISOString().slice(0, 16),
  submission_datetime: new Date().toISOString().slice(0, 16),
  delivery_deadline: new Date().toISOString().slice(0, 16),
  delivery_address: "",
  is_approved: true,
  region: "",
  district: "",
  items: [emptyItem(unit)],
  requirements: [],
  evaluation_criteria: [],
  attachments: [],
});

// Backend expects full ISO strings; datetime-local inputs give "YYYY-MM-DDTHH:mm".
const toIso = (v) => new Date(v).toISOString();
const isValidDate = (v) => v && !Number.isNaN(new Date(v).getTime());

export default function TenderCreateModal({ open, onOpenChange, onCreated }) {
  const { authAxios } = useAuth();
  const [step, setStep] = useState(0);
  const [values, setValues] = useState(initialValues);
  const [loading, setLoading] = useState(false);
  const [regionChoices, setRegionChoices] = useState([]);
  const [regionLoading, setRegionLoading] = useState(false);
  const [districtChoices, setDistrictChoices] = useState([]);
  const [districtLoading, setDistrictLoading] = useState(false);
  const [subCategoryChoices, setSubCategoryChoices] = useState([]);
  const [subCategoryLoading, setSubCategoryLoading] = useState(false);
  const [unitChoices, setUnitChoices] = useState(UNITS);
  const [spendCategoryChoices, setSpendCategoryChoices] =
    useState(SPEND_CATEGORIES);
  const [procurementTypeChoices, setProcurementTypeChoices] =
    useState(PROCUREMENT_TYPES);
  const [priorityChoices, setPriorityChoices] = useState(PRIORITIES);
  const [typeChoices, setTypeChoices] = useState(TENDER_TYPES);
  const [methodChoices, setMethodChoices] = useState(METHODS);
  const [procedureChoices, setProcedureChoices] = useState(PROCEDURES);
  const [templateLoading, setTemplateLoading] = useState(false);
  const { restored, restore, persist, clear: clearDraft } = useFormDraft(
    "tenderFormValues",
  );

  // Restore the last draft when the dialog opens, and keep saving while it is
  // open so an accidental close never loses the work.
  useEffect(() => {
    if (!open) return;
    const saved = restore();
    if (saved) {
      setValues((v) => ({ ...v, ...saved }));
      toast.success("Restored your previous tender draft.");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (open && !loading) persist(values);
  }, [values, open, loading, persist]);

  // Backend enums (type, method, procedure, spend category, procurement type,
  // priority, unit) load when the dialog opens; each falls back to its
  // hardcoded list so the form still works if a request fails.
  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    getTenderTypeChoices()
      .then((data) => {
        if (cancelled) return;
        const opts = normalizeChoices(data);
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
    return () => {
      cancelled = true;
    };
  }, [open]);

  // Regions come from the shared /region-choices/ endpoint (backend slugs).
  useEffect(() => {
    if (!open || regionChoices.length) return;
    let cancelled = false;
    setRegionLoading(true);
    getRegionChoices()
      .then((d) => {
        if (!cancelled) setRegionChoices(normalizeChoices(d));
      })
      .catch((err) => {
        if (!cancelled)
          toast.error(apiErrorMessage(err, "Couldn't load regions."));
      })
      .finally(() => {
        if (!cancelled) setRegionLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, regionChoices.length]);

  // Districts depend on the selected region (/district-choices/?region=…).
  useEffect(() => {
    if (!values.region) {
      setDistrictChoices([]);
      return;
    }
    let cancelled = false;
    setDistrictLoading(true);
    getDistrictChoices(values.region)
      .then((d) => {
        if (!cancelled) setDistrictChoices(normalizeChoices(d));
      })
      .catch((err) => {
        if (!cancelled) {
          setDistrictChoices([]);
          toast.error(apiErrorMessage(err, "Couldn't load districts."));
        }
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

  const reset = () => {
    setValues(initialValues(defaultUnit(unitChoices)));
    setStep(0);
  };

  const close = (o) => {
    onOpenChange(o);
    if (!o) reset();
  };

  const validateStep = () => {
    const runAll = step === REVIEW_STEP;
    if (step === 0 || runAll) {
      if (!values.title.trim()) {
        toast.error("Title is required");
        return false;
      }
      if (!values.description.trim()) {
        toast.error("Description is required");
        return false;
      }
      if (
        !isValidDate(values.start_datetime) ||
        !isValidDate(values.submission_datetime) ||
        !isValidDate(values.delivery_deadline)
      ) {
        toast.error("Start, submission and delivery dates are required");
        return false;
      }
      const start = new Date(values.start_datetime);
      const submission = new Date(values.submission_datetime);
      const delivery = new Date(values.delivery_deadline);
      if (submission < start) {
        toast.error("Submission date must be after the start date");
        return false;
      }
      if (delivery < submission) {
        toast.error("Delivery deadline must not be before the submission date");
        return false;
      }
    }
    if (step === 1 || runAll) {
      if (!values.spend_category) {
        toast.error("Master procurement category is required");
        return false;
      }
    }
    if (step === 3 || runAll) {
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
    if ((step === 7 || runAll) && values.evaluation_criteria.length) {
      const weights = values.evaluation_criteria.reduce(
        (s, c) => s + (Number(c.weight) || 0),
        0,
      );
      if (Math.round(weights) !== 100) {
        toast.error("Evaluation weights must total exactly 100%.");
        return false;
      }
    }
    if (step === 8 || runAll) {
      for (const a of values.attachments) {
        if (a.name && !a.file) {
          toast.error("Each named attachment needs a file");
          return false;
        }
        if (a.file && !a.name.trim()) {
          toast.error("Each attachment file needs a name");
          return false;
        }
      }
    }
    if (step === 9 || runAll) {
      if (!values.region) {
        toast.error("Region is required");
        return false;
      }
      if (!values.district) {
        toast.error("District is required");
        return false;
      }
    }
    return true;
  };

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
        params: { spend_category: values.spend_category, event_type: "tender" },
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
        "spend_category",
        "sub_category",
        "classification_code",
        "type",
        "procedure",
        "method",
        "priority",
        "procurement_type",
        "note",
        "tender_type",
        "currency",
        "confidentiality_level",
        "offer_validity_period",
        "price_basis",
        "payment_terms",
        "bid_security",
        "performance_security",
        "retention",
        "advance_payment",
        "maximum_delivery_days",
        "delivery_address",
      ].forEach((k) => data.append(k, values[k]));
      data.append("do_delivery", deliveryFormValue(values.do_delivery));
      data.append("start_datetime", toIso(values.start_datetime));
      data.append("submission_datetime", toIso(values.submission_datetime));
      data.append("delivery_deadline", toIso(values.delivery_deadline));
      data.append("is_approved", values.is_approved);
      ["partial_delivery", "installation_required", "commissioning_required", "training_required"].forEach((k) =>
        data.append(k, values[k]),
      );
      ["expected_award_date", "expected_delivery_date"].forEach((k) => {
        if (values[k]) data.append(k, values[k]);
      });
      if (values.clarification_deadline)
        data.append("clarification_deadline", toIso(values.clarification_deadline));

      if (values.region) data.append("reach[region]", values.region);
      if (values.district) data.append("reach[district]", values.district);

      values.items.forEach((item, index) => {
        data.append(`items[${index}][name]`, item.name);
        if (item.description)
          data.append(`items[${index}][description]`, item.description);
        if (item.technical_specification)
          data.append(
            `items[${index}][technical_specification]`,
            item.technical_specification,
          );
        data.append(`items[${index}][quantity]`, item.quantity);
        data.append(`items[${index}][unit_of_measure]`, item.unit_of_measure);
        if (item.discount !== "" && item.discount != null)
          data.append(`items[${index}][discount]`, item.discount);
        if (item.attachment instanceof File)
          data.append(`items[${index}][attachment]`, item.attachment);
        if (item.image instanceof File)
          data.append(`items[${index}][image]`, item.image);
        item.special_handling.forEach((h, hi) => {
          data.append(
            `items[${index}][special_handling][${hi}][handling_description]`,
            h.handling_description,
          );
        });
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

      values.attachments.forEach((a, index) => {
        if (a.name && a.file) {
          data.append(`attachments[${index}][name]`, a.name);
          data.append(`attachments[${index}][orientation]`, "document");
          data.append(`attachments[${index}][file]`, a.file);
        }
      });

      const response = await authAxios.post("/tenders/", data);
      toast.success("Tender created successfully!");
      clearDraft();
      onCreated?.(response.data);
      close(false);
    } catch (error) {
      toast.error(apiErrorMessage(error, "Failed to create tender."));
    } finally {
      setLoading(false);
    }
  };

  const spendCategoryLabel = (value) =>
    spendCategoryChoices.find((o) => o.value === value)?.label || value;

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-h-[90vh] overflow-y-auto font-montserrat sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Create tender</DialogTitle>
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
                  "hidden whitespace-nowrap text-xs font-medium lg:inline",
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
                  placeholder="Enter tender title"
                  maxLength={128}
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
                  placeholder="Describe what this tender is for"
                  maxLength={2000}
                />
              </div>
              <div>
                <label className={labelClass}>Tender Type</label>
                <Select
                  value={values.tender_type}
                  onValueChange={(v) => set({ tender_type: v })}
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
                <label className={labelClass}>Currency</label>
                <Input
                  value={values.currency}
                  onChange={(e) => set({ currency: e.target.value })}
                  maxLength={8}
                />
              </div>
              <div>
                <label className={labelClass}>Confidentiality level</label>
                <Select
                  value={values.confidentiality_level || undefined}
                  onValueChange={(v) => set({ confidentiality_level: v })}
                >
                  <SelectTrigger className="h-10 w-full">
                    <SelectValue placeholder="Select confidentiality" />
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
                <label className={labelClass}>Start date</label>
                <Input
                  type="datetime-local"
                  value={values.start_datetime}
                  onChange={(e) => set({ start_datetime: e.target.value })}
                />
              </div>
              <div>
                <label className={labelClass}>Submission due date</label>
                <Input
                  type="datetime-local"
                  value={values.submission_datetime}
                  onChange={(e) => set({ submission_datetime: e.target.value })}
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
              <div>
                <label className={labelClass}>Offer validity (days)</label>
                <Input
                  type="number"
                  min={1}
                  value={values.offer_validity_period}
                  onChange={(e) => set({ offer_validity_period: e.target.value })}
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
                Classify this procurement. The master procurement category
                determines which suppliers can see the tender.
              </p>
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
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Define the business need and justification for this tender.
              </p>
              <div>
                <label className={labelClass}>Business need &amp; justification</label>
                <Textarea
                  rows={5}
                  value={values.note}
                  onChange={(e) => set({ note: e.target.value })}
                  placeholder="Describe the business need, objectives, expected outcomes and justification"
                  maxLength={500}
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              {values.items.map((item, i) => (
                <div key={i} className="rounded-xl border border-border/70 p-4">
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
                        maxLength={255}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className={labelClass}>Description</label>
                      <Input
                        value={item.description}
                        onChange={(e) =>
                          setItem(i, { description: e.target.value })
                        }
                        maxLength={500}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className={labelClass}>Technical specification</label>
                      <Textarea
                        rows={2}
                        value={item.technical_specification}
                        onChange={(e) =>
                          setItem(i, { technical_specification: e.target.value })
                        }
                        placeholder="Dimensions, model, grade, performance requirements…"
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
                        onValueChange={(v) => setItem(i, { unit_of_measure: v })}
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
                            attachment: e.target.files?.[0] || null,
                          })
                        }
                      />
                      {item.attachment && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          {item.attachment.name}
                        </p>
                      )}
                    </div>
                    <div>
                      <label className={labelClass}>Image</label>
                      <Input
                        type="file"
                        accept="image/*"
                        onChange={(e) =>
                          setItem(i, {
                            image: e.target.files?.[0] || null,
                          })
                        }
                      />
                      {item.image && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          {item.image.name}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Special handling */}
                  <div className="mt-3 space-y-2">
                    {item.special_handling.map((h, hi) => (
                      <div key={hi} className="flex items-center gap-2">
                        <Input
                          value={h.handling_description}
                          onChange={(e) =>
                            setItem(i, {
                              special_handling: item.special_handling.map(
                                (x, idx) =>
                                  idx === hi
                                    ? { handling_description: e.target.value }
                                    : x,
                              ),
                            })
                          }
                          placeholder="Special handling instruction"
                          maxLength={500}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setItem(i, {
                              special_handling: item.special_handling.filter(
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
                          special_handling: [
                            ...item.special_handling,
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

          {step === 4 && (
            <div className="space-y-3">
              <p className="text-sm font-medium">
                Eligibility requirements (optional)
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
                      setList("requirements", i, { description: e.target.value })
                    }
                    placeholder="Requirement description"
                  />
                  <div className="flex flex-wrap gap-4 text-xs">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={r.mandatory}
                        onChange={(e) =>
                          setList("requirements", i, { mandatory: e.target.checked })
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
          )}

          {step === 5 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Price basis</label>
                  <Select
                    value={values.price_basis}
                    onValueChange={(v) => set({ price_basis: v })}
                  >
                    <SelectTrigger className="h-10 w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PRICE_BASES.map((o) => (
                        <SelectItem key={o.value} value={o.value}>
                          {o.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Payment terms</label>
                  <Textarea
                    rows={2}
                    value={values.payment_terms}
                    onChange={(e) => set({ payment_terms: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>Bid security</label>
                  <Input
                    value={values.bid_security}
                    onChange={(e) => set({ bid_security: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>Performance security</label>
                  <Input
                    value={values.performance_security}
                    onChange={(e) => set({ performance_security: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>Retention</label>
                  <Input
                    value={values.retention}
                    onChange={(e) => set({ retention: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>Advance payment</label>
                  <Input
                    value={values.advance_payment}
                    onChange={(e) => set({ advance_payment: e.target.value })}
                  />
                </div>
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                  <label className={labelClass}>Delivery location</label>
                  <Input
                    value={values.delivery_address}
                    onChange={(e) => set({ delivery_address: e.target.value })}
                    placeholder="Delivery address"
                    maxLength={255}
                  />
                </div>
                <div>
                  <label className={labelClass}>Maximum delivery days</label>
                  <Input
                    type="number"
                    min={0}
                    value={values.maximum_delivery_days}
                    onChange={(e) =>
                      set({ maximum_delivery_days: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                {[
                  "partial_delivery",
                  "installation_required",
                  "commissioning_required",
                  "training_required",
                ].map((k) => (
                  <label key={k} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={values[k]}
                      onChange={(e) => set({ [k]: e.target.checked })}
                      className="h-4 w-4"
                    />
                    {k.replace(/_/g, " ")}
                  </label>
                ))}
              </div>
            </div>
          )}

          {step === 7 && (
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
                      setList("evaluation_criteria", i, { name: e.target.value })
                    }
                    placeholder="Criterion name"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      value={c.weight}
                      onChange={(e) =>
                        setList("evaluation_criteria", i, { weight: e.target.value })
                      }
                      placeholder="Weight %"
                    />
                    <Select
                      value={c.scoring_method}
                      onValueChange={(v) =>
                        setList("evaluation_criteria", i, { scoring_method: v })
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
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    value={c.minimum_score}
                    onChange={(e) =>
                      setList("evaluation_criteria", i, {
                        minimum_score: e.target.value,
                      })
                    }
                    placeholder="Minimum score (optional, for mandatory criteria)"
                  />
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
                onClick={() => addList("evaluation_criteria", emptyCriterion())}
                className="w-full gap-1.5"
              >
                <Plus className="h-4 w-4" /> Add criterion
              </Button>
            </div>
          )}

          {step === 8 && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Optional — attach supporting documents (keep files under 1MB).
              </p>
              {values.attachments.map((a, i) => (
                <div key={i} className="rounded-xl border border-border/70 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-sm font-semibold">
                      Attachment {i + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setValues((v) => ({
                          ...v,
                          attachments: v.attachments.filter(
                            (_, idx) => idx !== i,
                          ),
                        }))
                      }
                      className="text-muted-foreground hover:text-destructive"
                      aria-label="Remove attachment"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className={labelClass}>Name</label>
                      <Input
                        value={a.name}
                        onChange={(e) =>
                          setValues((v) => {
                            const attachments = [...v.attachments];
                            attachments[i] = {
                              ...attachments[i],
                              name: e.target.value,
                            };
                            return { ...v, attachments };
                          })
                        }
                        placeholder="Attachment name"
                        maxLength={255}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>File</label>
                      <Input
                        type="file"
                        onChange={(e) =>
                          setValues((v) => {
                            const attachments = [...v.attachments];
                            attachments[i] = {
                              ...attachments[i],
                              file: e.target.files?.[0] || null,
                            };
                            return { ...v, attachments };
                          })
                        }
                      />
                      {a.file && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          {a.file.name}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  setValues((v) => ({
                    ...v,
                    attachments: [...v.attachments, { name: "", file: null }],
                  }))
                }
                className="w-full gap-1.5"
              >
                <Paperclip className="h-4 w-4" /> Add attachment
              </Button>
            </div>
          )}

          {step === 9 && (
            <div className="space-y-4">
              <div className="rounded-xl border border-border/70 bg-muted/30 p-4 text-sm">
                <p className="flex items-center gap-2 font-medium">
                  <Users className="h-4 w-4 text-brand" /> Who sees this tender
                </p>
                <p className="mt-1 text-muted-foreground">
                  {values.procedure === "sealed"
                    ? `Only your connected clients in ${spendCategoryLabel(
                        values.spend_category,
                      )} will be invited.`
                    : `All suppliers in ${spendCategoryLabel(
                        values.spend_category,
                      )} can discover and respond to this tender.`}
                </p>
              </div>
              <p className="text-sm text-muted-foreground">
                Define the location this tender reaches.
              </p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>
                    Region <span className="text-destructive">*</span>
                  </label>
                  <Select
                    value={values.region || undefined}
                    onValueChange={(v) => set({ region: v, district: "" })}
                  >
                    <SelectTrigger className="h-10 w-full">
                      <SelectValue
                        placeholder={
                          regionLoading ? "Loading regions…" : "Select a region"
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {regionLoading ? (
                        <div className="flex items-center justify-center py-2 text-sm">
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />{" "}
                          Loading…
                        </div>
                      ) : regionChoices.length ? (
                        regionChoices.map((r) => (
                          <SelectItem key={r.value} value={r.value}>
                            {r.label}
                          </SelectItem>
                        ))
                      ) : (
                        <div className="py-2 text-center text-sm text-muted-foreground">
                          No regions available
                        </div>
                      )}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className={labelClass}>
                    District <span className="text-destructive">*</span>
                  </label>
                  <Select
                    value={values.district || undefined}
                    onValueChange={(v) => set({ district: v })}
                    disabled={!values.region}
                  >
                    <SelectTrigger className="h-10 w-full">
                      <SelectValue
                        placeholder={
                          !values.region
                            ? "Select a region first"
                            : districtLoading
                              ? "Loading districts…"
                              : "Select a district"
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {districtLoading && !districtChoices.length ? (
                        <div className="flex items-center justify-center py-2 text-sm">
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />{" "}
                          Loading…
                        </div>
                      ) : districtChoices.length ? (
                        districtChoices.map((d) => (
                          <SelectItem key={d.value} value={d.value}>
                            {d.label}
                          </SelectItem>
                        ))
                      ) : (
                        <div className="py-2 text-center text-sm text-muted-foreground">
                          No districts available
                        </div>
                      )}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          )}

          {step === REVIEW_STEP && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Review your tender before creating it.
              </p>
              <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-muted-foreground">Title</dt>
                  <dd className="text-sm font-medium">{values.title || "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Tender type</dt>
                  <dd className="text-sm font-medium">
                    {typeChoices.find((o) => o.value === values.tender_type)
                      ?.label || values.tender_type || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">
                    Master procurement category
                  </dt>
                  <dd className="text-sm font-medium">
                    {spendCategoryLabel(values.spend_category) || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Sub-category</dt>
                  <dd className="text-sm font-medium">
                    {subCategoryChoices.find(
                      (o) => o.value === values.sub_category,
                    )?.label || values.sub_category || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Procedure</dt>
                  <dd className="text-sm font-medium">{values.procedure}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Method</dt>
                  <dd className="text-sm font-medium">{values.method}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs text-muted-foreground">Description</dt>
                  <dd className="text-sm font-medium">
                    {values.description || "—"}
                  </dd>
                </div>
              </dl>
              <div>
                <p className="mb-1 text-xs font-medium text-muted-foreground">
                  Items ({values.items.length})
                </p>
                <ul className="space-y-1 text-sm">
                  {values.items.map((it, i) => (
                    <li key={i} className="flex justify-between gap-2">
                      <span>{it.name || "—"}</span>
                      <span className="text-muted-foreground">
                        {it.quantity} × {it.unit_of_measure}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted-foreground">
                <span>Requirements: {values.requirements.length}</span>
                <span>Evaluation criteria: {values.evaluation_criteria.length}</span>
                <span>Attachments: {values.attachments.length}</span>
              </div>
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
                "Create tender"
              )}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
