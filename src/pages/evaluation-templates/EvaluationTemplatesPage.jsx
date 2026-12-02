import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2, Plus, Trash2, Pencil, X, Gauge } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  listEvaluationTemplates,
  createEvaluationTemplate,
  updateEvaluationTemplate,
  deleteEvaluationTemplate,
  TEMPLATE_EVENT_TYPES,
} from "@/services/api/evaluation-templates.service";
import { getSpendCategoryChoices } from "@/services/api/choices.service";
import { normalizeChoices } from "@/utils/choices";
import { apiErrorMessage } from "@/services/lib/api-error";

const labelClass = "mb-1 block text-sm font-medium text-foreground";

const SCORING_METHODS = [
  { value: "manual", label: "Manual" },
  { value: "automatic", label: "Automatic" },
  { value: "band", label: "Band/Rule" },
  { value: "historical", label: "Historical" },
];

const emptyCriterion = () => ({
  name: "",
  weight: "",
  mandatory: false,
  scoring_method: "manual",
  minimum_score: "",
});

const emptyForm = () => ({
  id: null,
  name: "",
  spend_category: "",
  event_type: "any",
  criteria: [emptyCriterion()],
});

export default function EvaluationTemplatesPage() {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm());
  const [editing, setEditing] = useState(false);
  const [spendCategories, setSpendCategories] = useState([]);

  const load = useCallback(async () => {
    try {
      setTemplates(await listEvaluationTemplates());
    } catch (err) {
      toast.error(apiErrorMessage(err, "Failed to load templates."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    getSpendCategoryChoices()
      .then((d) => setSpendCategories(normalizeChoices(d)))
      .catch(() => {});
  }, [load]);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const setCriterion = (i, patch) =>
    setForm((f) => {
      const criteria = [...f.criteria];
      criteria[i] = { ...criteria[i], ...patch };
      return { ...f, criteria };
    });

  const startEdit = (t) => {
    setForm({
      id: t.id,
      name: t.name,
      spend_category: t.spend_category,
      event_type: t.event_type || "any",
      criteria: (t.criteria || []).map((c) => ({
        name: c.name,
        weight: c.weight != null ? String(c.weight) : "",
        mandatory: Boolean(c.mandatory),
        scoring_method: c.scoring_method || "manual",
        minimum_score: c.minimum_score != null ? String(c.minimum_score) : "",
      })),
    });
    setEditing(true);
  };

  const cancelEdit = () => {
    setForm(emptyForm());
    setEditing(false);
  };

  const save = async () => {
    if (!form.name.trim()) return toast.error("Template name is required.");
    if (!form.spend_category)
      return toast.error("Choose a master procurement category.");
    const criteria = form.criteria.filter((c) => c.name.trim());
    if (!criteria.length)
      return toast.error("Add at least one criterion.");
    const weights = criteria.reduce((s, c) => s + (Number(c.weight) || 0), 0);
    if (Math.round(weights) !== 100)
      return toast.error("Weights must total exactly 100%.");

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        spend_category: form.spend_category,
        event_type: form.event_type,
        criteria: criteria.map((c) => ({
          name: c.name.trim(),
          weight: String(c.weight),
          mandatory: Boolean(c.mandatory),
          scoring_method: c.scoring_method,
          minimum_score: c.minimum_score === "" ? null : String(c.minimum_score),
        })),
      };
      if (editing && form.id) {
        await updateEvaluationTemplate(form.id, payload);
        toast.success("Template updated.");
      } else {
        await createEvaluationTemplate(payload);
        toast.success("Template created.");
      }
      cancelEdit();
      load();
    } catch (err) {
      toast.error(apiErrorMessage(err, "Failed to save template."));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (t) => {
    try {
      await deleteEvaluationTemplate(t.id);
      toast.success("Template deleted.");
      load();
    } catch (err) {
      toast.error(apiErrorMessage(err, "Failed to delete template."));
    }
  };

  const categoryLabel = (v) =>
    spendCategories.find((o) => o.value === v)?.label || v;
  const eventTypeLabel = (v) =>
    TEMPLATE_EVENT_TYPES.find((o) => o.value === v)?.label || v;

  return (
    <div className="mx-auto max-w-4xl space-y-6 font-montserrat">
      <div className="relative overflow-hidden rounded-2xl bg-brand-gradient p-6 text-brand-foreground">
        <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
        <span className="relative inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium">
          <Gauge className="h-3.5 w-3.5" /> Evaluation
        </span>
        <h1 className="relative mt-4 font-display text-2xl font-bold">
          Evaluation templates
        </h1>
        <p className="relative mt-2 text-sm text-white/85">
          Weighted criteria per master procurement category. New tenders and
          RFxs auto-load the matching template.
        </p>
      </div>

      {!editing && (
        <div className="flex justify-end">
          <Button
            onClick={() => setEditing(true)}
            className="gap-1.5 bg-brand-gradient text-brand-foreground hover:opacity-90"
          >
            <Plus className="h-4 w-4" /> New template
          </Button>
        </div>
      )}

      {editing && (
        <div className="rounded-2xl border border-border/70 bg-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold">
              {form.id ? "Edit template" : "New template"}
            </h2>
            <Button variant="ghost" size="sm" onClick={cancelEdit}>
              <X className="mr-1 h-4 w-4" /> Cancel
            </Button>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className={labelClass}>Template name</label>
              <Input
                value={form.name}
                onChange={(e) => set({ name: e.target.value })}
                placeholder="e.g. ICT default"
                maxLength={128}
              />
            </div>
            <div>
              <label className={labelClass}>Master procurement category</label>
              <Select
                value={form.spend_category || undefined}
                onValueChange={(v) => set({ spend_category: v })}
              >
                <SelectTrigger className="h-10 w-full">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {spendCategories.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className={labelClass}>Applies to</label>
              <Select
                value={form.event_type}
                onValueChange={(v) => set({ event_type: v })}
              >
                <SelectTrigger className="h-10 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TEMPLATE_EVENT_TYPES.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            <p className="text-sm font-medium">
              Criteria (weights must total 100%)
            </p>
            {form.criteria.map((c, i) => (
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
                    onClick={() =>
                      setForm((f) => ({
                        ...f,
                        criteria: f.criteria.filter((_, idx) => idx !== i),
                      }))
                    }
                    className="text-muted-foreground hover:text-destructive"
                    aria-label="Remove criterion"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <Input
                  value={c.name}
                  onChange={(e) => setCriterion(i, { name: e.target.value })}
                  placeholder="Criterion name"
                />
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    value={c.weight}
                    onChange={(e) => setCriterion(i, { weight: e.target.value })}
                    placeholder="Weight %"
                  />
                  <Select
                    value={c.scoring_method}
                    onValueChange={(v) => setCriterion(i, { scoring_method: v })}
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
                    setCriterion(i, { minimum_score: e.target.value })
                  }
                  placeholder="Minimum score (optional, for mandatory criteria)"
                />
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={c.mandatory}
                    onChange={(e) =>
                      setCriterion(i, { mandatory: e.target.checked })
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
                setForm((f) => ({
                  ...f,
                  criteria: [...f.criteria, emptyCriterion()],
                }))
              }
              className="w-full gap-1.5"
            >
              <Plus className="h-4 w-4" /> Add criterion
            </Button>
          </div>

          <div className="mt-4 flex justify-end">
            <Button
              onClick={save}
              disabled={saving}
              className="bg-brand-gradient text-brand-foreground hover:opacity-90"
            >
              {saving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving…
                </>
              ) : (
                "Save template"
              )}
            </Button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-brand" />
        </div>
      ) : templates.length === 0 ? (
        <p className="rounded-2xl border border-border/70 bg-card px-5 py-8 text-center text-sm text-muted-foreground">
          No templates yet. Create one per master procurement category.
        </p>
      ) : (
        <div className="space-y-3">
          {templates.map((t) => (
            <div
              key={t.id}
              className="rounded-2xl border border-border/70 bg-card p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-display text-sm font-semibold">{t.name}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {categoryLabel(t.spend_category)} ·{" "}
                    {eventTypeLabel(t.event_type)}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() => startEdit(t)}
                    className="text-muted-foreground hover:text-brand"
                    aria-label="Edit template"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(t)}
                    className="text-muted-foreground hover:text-destructive"
                    aria-label="Delete template"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <ul className="mt-3 space-y-1 text-sm">
                {(t.criteria || []).map((c, i) => (
                  <li
                    key={i}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <span>
                      {c.name}
                      {c.mandatory ? " · mandatory" : ""}
                    </span>
                    <span className="font-medium tabular-nums">
                      {Number(c.weight).toFixed(0)}%
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
