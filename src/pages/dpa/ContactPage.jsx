// P11 — Contact and application support. Verified contact block (config) +
// a public enquiry form with a reference number.
import { useEffect, useState } from "react";
import { Loader2, Mail, Phone, Clock } from "lucide-react";
import { toast } from "sonner";

import DpaNav from "@/components/dpa/DpaNav";
import DpaFooter from "@/components/dpa/DpaFooter";
import Turnstile from "@/components/auth/Turnstile";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { apiErrorMessage } from "@/services/lib/api-error";
import { getDpaConfig, submitDpaEnquiry } from "@/services/api/dpa.service";

const CATEGORIES = [
  { value: "general_enquiry", label: "General enquiry" },
  { value: "eligibility", label: "Eligibility" },
  { value: "application", label: "Application help" },
  { value: "technical", label: "Technical issues" },
  { value: "commission", label: "Commission" },
  { value: "other", label: "Other" },
];

export default function ContactPage() {
  const [support, setSupport] = useState(null);
  const [form, setForm] = useState({
    name: "",
    contact: "",
    category: "",
    message: "",
    application_reference: "",
  });
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileKey, setTurnstileKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [reference, setReference] = useState(null);

  useEffect(() => {
    document.title = "Contact Application Support — Digital Procurement Agents";
  }, []);

  useEffect(() => {
    getDpaConfig()
      .then((c) => setSupport(c.support))
      .catch(() => setSupport(null));
  }, []);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const valid =
    form.contact.trim() &&
    form.category &&
    form.message.trim() &&
    turnstileToken;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!valid) {
      toast.error("Complete the required fields and the security check.");
      return;
    }
    setBusy(true);
    try {
      const res = await submitDpaEnquiry({
        ...form,
        name: form.name.trim(),
        contact: form.contact.trim(),
        message: form.message.trim(),
        application_reference: form.application_reference.trim(),
        turnstile_token: turnstileToken,
      });
      setReference(res.reference);
      toast.success("Your enquiry has been received.");
    } catch (err) {
      toast.error(apiErrorMessage(err, "Couldn't submit your enquiry."));
      setTurnstileToken("");
      setTurnstileKey((k) => k + 1);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="font-montserrat">
      <DpaNav />
      <main className="container max-w-xl py-12 sm:py-16">
        <header>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">
            Contact Application Support
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            For help with your application, use the verified contact details
            below or submit an enquiry. Include your application reference
            where available. Keep passwords, verification codes and identity
            documents out of support messages.
          </p>
        </header>

        <Card className="mt-8">
          <CardContent className="space-y-3 pt-6 text-sm">
            {support ? (
              <>
                {support.email && (
                  <p className="flex items-center gap-3">
                    <Mail className="h-4 w-4 text-brand" />
                    <a href={`mailto:${support.email}`} className="hover:underline">
                      {support.email}
                    </a>
                  </p>
                )}
                {support.telephone && (
                  <p className="flex items-center gap-3">
                    <Phone className="h-4 w-4 text-brand" />
                    {support.telephone}
                  </p>
                )}
                {support.support_hours && (
                  <p className="flex items-center gap-3">
                    <Clock className="h-4 w-4 text-brand" />
                    {support.support_hours}
                  </p>
                )}
                {!support.email && !support.telephone && (
                  <p className="text-muted-foreground">
                    {support.support_hours ||
                      "Support contact details will be published soon."}
                  </p>
                )}
              </>
            ) : (
              <p className="text-muted-foreground">
                Support contact details will be published before applications
                open.
              </p>
            )}
          </CardContent>
        </Card>

        {reference ? (
          <Card className="mt-8">
            <CardContent className="pt-6 text-center">
              <p className="font-display text-lg font-semibold">
                Enquiry received
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                Your reference is{" "}
                <span className="font-semibold text-foreground">
                  {reference}
                </span>
                . We&apos;ll respond through the contact detail you provided.
              </p>
            </CardContent>
          </Card>
        ) : (
          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="dpa-enq-name">Name (optional)</Label>
              <Input
                id="dpa-enq-name"
                value={form.name}
                onChange={(e) => set({ name: e.target.value })}
                maxLength={150}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="dpa-enq-contact">Email or phone *</Label>
              <Input
                id="dpa-enq-contact"
                value={form.contact}
                onChange={(e) => set({ contact: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Category *</Label>
              <Select
                value={form.category}
                onValueChange={(v) => set({ category: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose a category" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="dpa-enq-ref">
                Application reference (optional)
              </Label>
              <Input
                id="dpa-enq-ref"
                value={form.application_reference}
                onChange={(e) => set({ application_reference: e.target.value })}
                placeholder="DPA-…"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="dpa-enq-msg">Message *</Label>
              <Textarea
                id="dpa-enq-msg"
                rows={5}
                value={form.message}
                onChange={(e) => set({ message: e.target.value })}
                required
              />
            </div>
            <Turnstile
              key={turnstileKey}
              onVerify={setTurnstileToken}
              onExpire={() => setTurnstileToken("")}
              onError={() => setTurnstileToken("")}
            />
            <Button
              type="submit"
              disabled={!valid || busy}
              className="w-full bg-brand-gradient text-brand-foreground"
            >
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Submit enquiry
            </Button>
          </form>
        )}
      </main>
      <DpaFooter />
    </div>
  );
}
