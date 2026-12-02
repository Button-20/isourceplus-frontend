// Small banner shown when a form was restored from a saved draft. The discard
// button clears the saved copy only — the current fields stay as they are.
import { History, X } from "lucide-react";

export default function DraftRestoreBanner({ onDiscard }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-brand/30 bg-brand/10 px-4 py-2.5 text-sm text-foreground">
      <span className="flex items-center gap-2">
        <History className="h-4 w-4 shrink-0 text-brand" />
        Your previous draft was restored.
      </span>
      <button
        type="button"
        onClick={onDiscard}
        className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-muted-foreground hover:text-destructive"
      >
        <X className="h-3.5 w-3.5" /> Discard draft
      </button>
    </div>
  );
}
