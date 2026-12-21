// DPA admin — verification queue: review pending documents.
import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiErrorMessage } from "@/services/lib/api-error";
import {
  getDpaVerificationQueue,
  reviewDpaDocument,
} from "@/services/api/dpa-admin.service";

export default function DpaAdminVerificationsPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [remarks, setRemarks] = useState({});
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    document.title = "DPA Admin — Verification";
  }, []);

  const load = useCallback(() => {
    setLoading(true);
    getDpaVerificationQueue()
      .then(setRows)
      .catch((err) => toast.error(apiErrorMessage(err, "Couldn't load the queue.")))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const review = async (docId, verdict) => {
    setBusyId(docId);
    try {
      await reviewDpaDocument(docId, {
        verification_status: verdict,
        remarks: remarks[docId] || "",
      });
      toast.success(verdict === "verified" ? "Document verified." : "Document rejected.");
      load();
    } catch (err) {
      toast.error(apiErrorMessage(err, "Couldn't record the review."));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-bold">Verification queue</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {loading ? "Loading…" : `${rows.length} document${rows.length === 1 ? "" : "s"} awaiting review`}
        </p>
      </header>

      {loading ? (
        <p className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading…
        </p>
      ) : (
        <div className="space-y-3">
          {rows.map((r) => (
            <Card key={r.document_id}>
              <CardContent className="space-y-3 pt-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium">
                      {r.original_name} ·{" "}
                      <span className="text-muted-foreground">{r.doc_type}</span>
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {r.applicant_name} · {r.application_reference} · uploaded{" "}
                      {new Date(r.created_at).toLocaleString()}
                    </p>
                  </div>
                  {r.file && (
                    <a
                      href={r.file}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sm text-brand hover:underline"
                    >
                      Open document
                    </a>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <Input
                    className="min-w-64 flex-1"
                    placeholder="Remarks (optional)"
                    value={remarks[r.document_id] || ""}
                    onChange={(e) =>
                      setRemarks((m) => ({ ...m, [r.document_id]: e.target.value }))
                    }
                  />
                  <Button
                    variant="outline"
                    disabled={busyId === r.document_id}
                    onClick={() => review(r.document_id, "rejected")}
                    className="text-red-600 hover:text-red-700 dark:text-red-400"
                  >
                    Reject
                  </Button>
                  <Button
                    disabled={busyId === r.document_id}
                    onClick={() => review(r.document_id, "verified")}
                    className="bg-brand-gradient text-brand-foreground"
                  >
                    {busyId === r.document_id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      "Verify"
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
          {!rows.length && (
            <p className="py-10 text-center text-sm text-muted-foreground">
              Queue is clear — no documents awaiting review. 🎉
            </p>
          )}
        </div>
      )}
    </div>
  );
}
