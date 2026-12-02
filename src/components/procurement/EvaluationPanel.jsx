// Supplier bid evaluation & ranking panel (buyer side). Fetches GET …/evaluate/
// on demand and shows ranked, compliant-first results. Manual criteria can be
// scored per supplier (POST …/score/); automatic (price) criteria are computed.
import { useState } from "react";
import { Loader2, RefreshCw, Trophy, ChevronDown, Save } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  evaluateRfx,
  evaluateTender,
  scoreRfx,
  scoreTender,
} from "@/services/api/evaluation.service";
import { apiErrorMessage } from "@/services/lib/api-error";

const labelClass = "mb-1 block text-xs font-medium text-muted-foreground";

export default function EvaluationPanel({ kind, refNum, criteria = [] }) {
  const [rows, setRows] = useState(null); // null = not run yet
  const [loading, setLoading] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [savingId, setSavingId] = useState(null);
  // responseId -> { [criteriaId]: { score, comment } }
  const [drafts, setDrafts] = useState({});

  const run = async () => {
    setLoading(true);
    try {
      const data =
        kind === "tender" ? await evaluateTender(refNum) : await evaluateRfx(refNum);
      setRows(Array.isArray(data) ? data : []);
    } catch (err) {
      toast.error(apiErrorMessage(err, "Couldn't evaluate responses."));
    } finally {
      setLoading(false);
    }
  };

  const openRow = (r) => {
    if (openId === r.id) {
      setOpenId(null);
      return;
    }
    const seeded = {};
    (criteria || []).forEach((c) => {
      seeded[String(c.id)] = {
        score: r.scores?.[String(c.id)] != null ? String(r.scores[String(c.id)]) : "",
        comment: "",
      };
    });
    setDrafts((d) => ({ ...d, [r.id]: seeded }));
    setOpenId(r.id);
  };

  const setDraft = (responseId, criteriaId, patch) =>
    setDrafts((d) => ({
      ...d,
      [responseId]: {
        ...(d[responseId] || {}),
        [String(criteriaId)]: {
          ...(d[responseId]?.[String(criteriaId)] || { score: "", comment: "" }),
          ...patch,
        },
      },
    }));

  const saveScores = async (r) => {
    const scores = (criteria || [])
      .filter((c) => c.scoring_method !== "automatic")
      .map((c) => {
        const draft = drafts[r.id]?.[String(c.id)];
        const score = draft?.score;
        if (score === "" || score == null || Number.isNaN(Number(score))) {
          return null;
        }
        return {
          criteria: String(c.id),
          score: String(score),
          comment: draft?.comment || "",
        };
      })
      .filter(Boolean);
    if (!scores.length) {
      toast.error("Enter at least one score to save.");
      return;
    }
    setSavingId(r.id);
    try {
      const fn = kind === "tender" ? scoreTender : scoreRfx;
      await fn(refNum, { response_id: r.id, scores });
      toast.success("Scores saved.");
      await run();
    } catch (err) {
      toast.error(apiErrorMessage(err, "Couldn't save scores."));
    } finally {
      setSavingId(null);
    }
  };

  const disqualified = (r) =>
    Array.isArray(r.mandatory_failures) && r.mandatory_failures.length > 0;

  return (
    <div className="rounded-xl border border-border/70 bg-muted/20 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-sm font-semibold">Bid evaluation</h3>
        <Button size="sm" variant="outline" onClick={run} disabled={loading}>
          {loading ? (
            <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="mr-1.5 h-4 w-4" />
          )}
          {rows ? "Refresh" : "Evaluate"}
        </Button>
      </div>

      {rows === null && !loading && (
        <p className="mt-3 text-sm text-muted-foreground">
          Run the evaluation to rank supplier responses against the published
          criteria and weights. Mandatory criteria act as pass/fail gates.
        </p>
      )}
      {rows !== null && rows.length === 0 && (
        <p className="mt-3 text-sm text-muted-foreground">
          No supplier responses yet.
        </p>
      )}
      {rows !== null && rows.length > 0 && (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-2 py-2 font-medium">Rank</th>
                <th className="px-2 py-2 font-medium">Supplier</th>
                <th className="px-2 py-2 font-medium">Compliance</th>
                <th className="px-2 py-2 text-right font-medium">Price</th>
                <th className="px-2 py-2 text-right font-medium">Score</th>
                <th className="px-2 py-2 font-medium">Score entry</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {rows.map((r) => (
                <>
                  <tr key={r.id} className="align-top">
                    <td className="px-2 py-2">
                      {r.rank === 1 ? (
                        <Trophy className="h-4 w-4 text-amber-500" />
                      ) : (
                        r.rank
                      )}
                    </td>
                    <td className="px-2 py-2 font-medium">{r.supplier}</td>
                    <td className="px-2 py-2">
                      <span
                        className={cn(
                          "inline-flex rounded-full px-2 py-0.5 text-xs font-medium",
                          r.compliant
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                            : "bg-destructive/10 text-destructive",
                        )}
                      >
                        {disqualified(r)
                          ? "Disqualified"
                          : r.compliant
                            ? "Compliant"
                            : "Non-compliant"}
                      </span>
                    </td>
                    <td className="px-2 py-2 text-right tabular-nums">
                      {r.price}
                    </td>
                    <td className="px-2 py-2 text-right font-semibold tabular-nums">
                      {r.total_score}
                    </td>
                    <td className="px-2 py-2 text-right">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => openRow(r)}
                        className="h-auto p-1"
                        aria-label="Score this response"
                      >
                        <ChevronDown
                          className={cn(
                            "h-4 w-4 transition-transform",
                            openId === r.id && "rotate-180",
                          )}
                        />
                      </Button>
                    </td>
                  </tr>
                  {openId === r.id && (
                    <tr key={`${r.id}-scores`}>
                      <td colSpan={6} className="px-2 pb-3">
                        <div className="rounded-lg border border-border/60 bg-card p-3">
                          {disqualified(r) && (
                            <p className="mb-2 rounded-md bg-destructive/10 px-3 py-2 text-xs text-destructive">
                              Disqualified — failed mandatory criterion/criteria
                              (pass/fail gate).
                            </p>
                          )}
                          {!criteria?.length && (
                            <p className="text-xs text-muted-foreground">
                              No evaluation criteria were published for this
                              event.
                            </p>
                          )}
                          {criteria?.map((c) => {
                            const isAuto = c.scoring_method === "automatic";
                            const draft = drafts[r.id]?.[String(c.id)] || {
                              score: "",
                              comment: "",
                            };
                            const failed = (r.mandatory_failures || []).includes(
                              String(c.id),
                            );
                            return (
                              <div
                                key={c.id}
                                className="grid grid-cols-1 gap-2 border-b border-border/50 py-2 last:border-0 sm:grid-cols-[1fr_6rem_1fr]"
                              >
                                <div>
                                  <p className="text-sm font-medium">
                                    {c.name}
                                    <span className="ml-2 text-xs font-normal text-muted-foreground">
                                      {Number(c.weight).toFixed(0)}%
                                    </span>
                                  </p>
                                  <p className="text-xs text-muted-foreground">
                                    {c.mandatory && "Mandatory · "}
                                    {isAuto
                                      ? "Scored automatically"
                                      : c.minimum_score != null
                                        ? `Minimum score ${c.minimum_score}`
                                        : "Manual scoring"}
                                    {failed && (
                                      <span className="ml-2 font-medium text-destructive">
                                        failed
                                      </span>
                                    )}
                                  </p>
                                </div>
                                {isAuto ? (
                                  <p className="self-center text-xs text-muted-foreground">
                                    Auto
                                  </p>
                                ) : (
                                  <Input
                                    type="number"
                                    min={0}
                                    max={100}
                                    value={draft.score}
                                    onChange={(e) =>
                                      setDraft(r.id, c.id, {
                                        score: e.target.value,
                                      })
                                    }
                                    placeholder="0–100"
                                    className="h-8"
                                  />
                                )}
                                <Input
                                  value={draft.comment}
                                  onChange={(e) =>
                                    setDraft(r.id, c.id, {
                                      comment: e.target.value,
                                    })
                                  }
                                  placeholder="Evaluator comment"
                                  className="h-8"
                                />
                              </div>
                            );
                          })}
                          <div className="mt-2 flex justify-end">
                            <Button
                              size="sm"
                              onClick={() => saveScores(r)}
                              disabled={savingId === r.id || !criteria?.length}
                              className="gap-1.5 bg-brand-gradient text-brand-foreground hover:opacity-90"
                            >
                              {savingId === r.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Save className="h-3.5 w-3.5" />
                              )}
                              Save scores
                            </Button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
