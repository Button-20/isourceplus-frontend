// P12 / P13 — Applicant privacy notice and terms of participation, rendered
// from the versioned legal content in the dpa config (Django-admin managed).
import { useEffect, useMemo, useState } from "react";
import { ScrollText, ShieldCheck } from "lucide-react";

import DpaNav from "@/components/dpa/DpaNav";
import DpaFooter from "@/components/dpa/DpaFooter";
import useHashScroll from "@/components/landing/useHashScroll";
import { Skeleton } from "@/components/ui/skeleton";
import { apiErrorMessage } from "@/services/lib/api-error";
import { getDpaConfig } from "@/services/api/dpa.service";

const sectionId = (heading) =>
  String(heading)
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

function LegalShell({ icon: Icon, title, meta, sections, error, loading }) {
  useHashScroll();
  return (
    <div className="font-montserrat">
      <DpaNav />
      <main>
        <section className="relative overflow-hidden bg-brand-gradient text-brand-foreground">
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
          <div className="container relative py-16 sm:py-20">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-white/15">
              <Icon className="h-6 w-6" />
            </span>
            <h1 className="mt-5 font-display text-3xl font-bold sm:text-4xl">
              {title}
            </h1>
            {meta && <p className="mt-2 text-sm text-white/80">{meta}</p>}
          </div>
        </section>
        <section className="py-16 sm:py-20">
          <div className="container max-w-3xl">
            {error ? (
              <p className="text-muted-foreground">{error}</p>
            ) : loading ? (
              <div className="space-y-4">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-4 w-3/4" />
              </div>
            ) : !sections ? (
              <p className="text-muted-foreground">
                This document has not been published yet.
              </p>
            ) : (
              <div className="space-y-8">
                {sections.map((s, i) => (
                  <div
                    key={`${s.heading}-${i}`}
                    id={sectionId(s.heading)}
                    className="scroll-mt-24"
                  >
                    <h2 className="font-display text-lg font-semibold">
                      {s.heading}
                    </h2>
                    {s.paragraphs.map((p, j) => (
                      <p
                        key={j}
                        className="mt-2 text-sm leading-relaxed text-muted-foreground"
                      >
                        {p}
                      </p>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
      <DpaFooter />
    </div>
  );
}

function useLegal(type, title) {
  const [config, setConfig] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    document.title = `${title} — Digital Procurement Agents`;
  }, [title]);

  useEffect(() => {
    let cancelled = false;
    getDpaConfig()
      .then((c) => {
        if (cancelled) return;
        setConfig(c);
      })
      .catch((err) => {
        if (!cancelled) setError(apiErrorMessage(err, "Couldn't load this document."));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const legal = useMemo(() => {
    if (!config) return null;
    return config.legal?.find((l) => l.type === type) ?? null;
  }, [config, type]);

  return { legal, error, loading: !config && !error };
}

export function DpaPrivacyNoticePage() {
  const { legal, error, loading } = useLegal("privacy_notice", "Applicant Privacy Notice");
  const meta = legal
    ? `Version ${legal.version}${legal.effective_date ? ` · Effective ${legal.effective_date}` : ""}`
    : null;
  return (
    <LegalShell
      icon={ShieldCheck}
      title={legal?.title ?? "Applicant Privacy Notice"}
      meta={meta}
      sections={legal?.body ?? null}
      error={error}
      loading={loading}
    />
  );
}

export function DpaTermsPage() {
  const { legal, error, loading } = useLegal("terms_of_participation", "Terms of Participation");
  const meta = legal
    ? `Version ${legal.version}${legal.effective_date ? ` · Effective ${legal.effective_date}` : ""}`
    : null;
  return (
    <LegalShell
      icon={ScrollText}
      title={legal?.title ?? "Terms of Participation"}
      meta={meta}
      sections={legal?.body ?? null}
      error={error}
      loading={loading}
    />
  );
}
