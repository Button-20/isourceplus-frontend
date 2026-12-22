// Section form components for the 12-step DPA application wizard.
// Each section receives the local draft (`app`) plus `set(patch)` that
// merges into it; JSON sub-objects are updated via small helpers.
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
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
import { cn } from "@/lib/utils";
import { getDpaDistricts, getDpaRegions } from "@/services/api/dpa.service";
import {
  AVAILABILITY,
  COMMITMENT_QUESTIONS,
  COMMUNICATION_CHANNELS,
  COMPETENCIES,
  DECLARATION_ITEMS,
  DEPLOYMENT_TYPES,
  DIGITAL_LITERACY,
  DIGITAL_SKILL_QUESTIONS,
  EMPLOYMENT_STATUSES,
  EXPERIENCE_QUESTIONS,
  EXPERIENCE_YEARS,
  GENDERS,
  INTERNET_ACCESS,
  LANGUAGES,
  LOCAL_KNOWLEDGE_QUESTIONS,
  MOTIVATION_QUESTIONS,
  PROFICIENCIES,
  QUALIFICATIONS,
  SMARTPHONE_OS,
} from "@/data/dpa-form-options";

/* ------------------------------ shared bits ------------------------------ */

export function F({ label, required, hint, children }) {
  return (
    <div className="space-y-2">
      {label && (
        <Label>
          {label}
          {required && <span className="text-red-500"> *</span>}
        </Label>
      )}
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function YesNo({ value, onChange }) {
  return (
    <div className="flex gap-2">
      {["yes", "no"].map((v) => {
        const active = value === (v === "yes");
        return (
          <Button
            key={v}
            type="button"
            variant={active ? "default" : "outline"}
            size="sm"
            onClick={() => onChange(v === "yes")}
          >
            {v === "yes" ? "Yes" : "No"}
          </Button>
        );
      })}
    </div>
  );
}

export function Opt({ value, onChange, options, placeholder = "Select…" }) {
  return (
    <Select value={value || undefined} onValueChange={onChange}>
      <SelectTrigger>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function Rating({ value, onChange }) {
  return (
    <div className="flex gap-1.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          className={cn(
            "flex h-8 w-8 items-center justify-center rounded-md border text-sm font-medium transition-colors",
            value === n
              ? "border-brand bg-brand text-brand-foreground"
              : "border-border hover:border-brand",
          )}
        >
          {n}
        </button>
      ))}
    </div>
  );
}

export function CheckboxList({ items, selected, onToggle }) {
  return (
    <div className="space-y-2">
      {items.map((item) => (
        <label key={item.key ?? item} className="flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            checked={selected.includes(item.key ?? item)}
            onChange={() => onToggle(item.key ?? item)}
            className="mt-0.5 h-4 w-4 accent-brand"
          />
          <span>{item.label ?? item}</span>
        </label>
      ))}
    </div>
  );
}

export function LocationPicker({ region, district, onChange }) {
  const [regions, setRegions] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [regionsLoading, setRegionsLoading] = useState(false);
  const [districtsLoading, setDistrictsLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setRegionsLoading(true);
    getDpaRegions()
      .then((d) => {
        if (!cancelled) setRegions(d);
      })
      .catch(() => {
        if (!cancelled) setRegions([]);
      })
      .finally(() => {
        if (!cancelled) setRegionsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!region) {
      setDistricts([]);
      return;
    }
    let cancelled = false;
    setDistrictsLoading(true);
    getDpaDistricts(region)
      .then((d) => {
        if (!cancelled) setDistricts(d);
      })
      .catch(() => {
        if (!cancelled) setDistricts([]);
      })
      .finally(() => {
        if (!cancelled) setDistrictsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [region]);

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <F label="Region" required>
        <Select
          value={region || undefined}
          onValueChange={(v) => onChange({ region: v, district: "" })}
          disabled={regionsLoading}
        >
          <SelectTrigger>
            <SelectValue
              placeholder={regionsLoading ? "Loading regions…" : "Select region"}
            />
          </SelectTrigger>
          <SelectContent>
            {regions.map((r) => (
              <SelectItem key={r.id} value={r.id}>
                {r.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </F>
      <F label="District" required>
        <Select
          value={district || undefined}
          onValueChange={(v) => onChange({ region, district: v })}
          disabled={!region || districtsLoading}
        >
          <SelectTrigger>
            <SelectValue
              placeholder={
                districtsLoading
                  ? "Loading districts…"
                  : region
                    ? districts.length
                      ? "Select district"
                      : "No districts available"
                    : "Region first"
              }
            />
          </SelectTrigger>
          <SelectContent>
            {districts.map((d) => (
              <SelectItem key={d.id} value={d.id}>
                {d.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </F>
    </div>
  );
}

/* ------------------------------- sections -------------------------------- */

export function SectionAccount({ applicant, access, onPasswordChanged }) {
  const [channel, setChannel] = useState(
    applicant.preferred_communication_channel || "email",
  );
  const [channelSaving, setChannelSaving] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    setChannel(applicant.preferred_communication_channel || "email");
  }, [applicant.preferred_communication_channel]);

  const saveChannel = async (v) => {
    setChannel(v);
    setChannelSaving(true);
    try {
      const { patchDpaMe } = await import("@/services/api/dpa.service");
      await patchDpaMe(access, { preferred_communication_channel: v });
    } catch {
      /* revert on failure */
      setChannel(applicant.preferred_communication_channel || "email");
    } finally {
      setChannelSaving(false);
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    setError("");
    if (!newPassword || newPassword.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const { setDpaPassword } = await import("@/services/api/dpa.service");
      await setDpaPassword(access, {
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setDone(true);
      onPasswordChanged?.();
    } catch (err) {
      const detail = err?.response?.data?.current_password?.[0]
        ?? err?.response?.data?.new_password?.[0]
        ?? "Couldn't save the password.";
      setError(detail);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-lg bg-muted/50 p-4 text-sm">
        <p>
          <span className="text-muted-foreground">Email:</span>{" "}
          <span className="font-medium">{applicant.email}</span>{" "}
          {applicant.email_verified ? "✓" : "— unverified"}
        </p>
        <p className="mt-1">
          <span className="text-muted-foreground">Mobile:</span>{" "}
          <span className="font-medium">{applicant.mobile}</span>{" "}
          {applicant.mobile_verified ? "✓" : "— unverified"}
        </p>
      </div>

      <F label="Preferred communication channel" required>
        <div className="flex items-center gap-2">
          <Opt value={channel} onChange={saveChannel} options={COMMUNICATION_CHANNELS} />
          {channelSaving && <span className="text-xs text-muted-foreground">Saving…</span>}
        </div>
      </F>

      <form onSubmit={savePassword} className="space-y-4 rounded-lg border border-border/70 p-4">
        <p className="font-medium">
          {applicant.has_password ? "Change password" : "Set a password"}
        </p>
        {applicant.has_password && (
          <F label="Current password" required>
            <Input
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </F>
        )}
        <F label="New password" required hint="At least 8 characters.">
          <Input
            type="password"
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
        </F>
        <F label="Confirm new password" required>
          <Input
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        </F>
        {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
        {done && (
          <p className="text-sm font-medium text-green-700 dark:text-green-400">
            ✓ Password saved. You can now sign in with it.
          </p>
        )}
        <Button type="submit" disabled={busy} variant="outline">
          {busy ? "Saving…" : applicant.has_password ? "Change password" : "Set password"}
        </Button>
      </form>
    </div>
  );
}

export function SectionPersonal({ app, set }) {
  return (
    <div className="space-y-4">
      <F label="Middle name">
        <Input value={app.middle_name ?? ""} onChange={(e) => set({ middle_name: e.target.value })} maxLength={80} />
      </F>
      <div className="grid gap-4 sm:grid-cols-2">
        <F label="Date of birth" required>
          <Input
            type="date"
            value={app.date_of_birth ?? ""}
            onChange={(e) => set({ date_of_birth: e.target.value || null })}
          />
        </F>
        <F label="Gender">
          <Opt value={app.gender} onChange={(v) => set({ gender: v })} options={GENDERS} placeholder="Prefer not to say" />
        </F>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <F label="Nationality" required>
          <Input value={app.nationality ?? ""} onChange={(e) => set({ nationality: e.target.value })} maxLength={80} placeholder="e.g. Ghanaian" />
        </F>
        <F label="Ghana Card number" required hint="Kept restricted — only verification staff see it in full.">
          <Input value={app.ghana_card_number ?? ""} onChange={(e) => set({ ghana_card_number: e.target.value })} maxLength={50} placeholder="GHA-XXXXXXXX-X" />
        </F>
      </div>
      <F label="Alternative mobile number">
        <Input value={app.alternative_mobile ?? ""} onChange={(e) => set({ alternative_mobile: e.target.value })} maxLength={20} />
      </F>
      <LocationPicker
        region={app.residential_region ?? ""}
        district={app.residential_district ?? ""}
        onChange={({ region, district }) =>
          set({ residential_region: region || null, residential_district: district || null })
        }
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <F label="Community / town">
          <Input value={app.community ?? ""} onChange={(e) => set({ community: e.target.value })} maxLength={150} />
        </F>
        <F label="Digital / GPS address">
          <Input value={app.gps_address ?? ""} onChange={(e) => set({ gps_address: e.target.value })} maxLength={50} />
        </F>
      </div>
      <F label="Residential address" required>
        <Textarea rows={2} value={app.residential_address ?? ""} onChange={(e) => set({ residential_address: e.target.value })} />
      </F>
      <F label="Nearest landmark">
        <Input value={app.landmark ?? ""} onChange={(e) => set({ landmark: e.target.value })} maxLength={200} />
      </F>
    </div>
  );
}

export function SectionEducation({ app, set }) {
  return (
    <div className="space-y-4">
      <F label="Highest educational qualification" required>
        <Opt value={app.highest_qualification} onChange={(v) => set({ highest_qualification: v })} options={QUALIFICATIONS} />
      </F>
      <div className="grid gap-4 sm:grid-cols-2">
        <F label="Name of institution">
          <Input value={app.institution_name ?? ""} onChange={(e) => set({ institution_name: e.target.value })} maxLength={200} />
        </F>
        <F label="Course / programme of study">
          <Input value={app.course_of_study ?? ""} onChange={(e) => set({ course_of_study: e.target.value })} maxLength={200} />
        </F>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <F label="Year of completion">
          <Input
            type="number"
            min="1950"
            max="2100"
            value={app.completion_year ?? ""}
            onChange={(e) => set({ completion_year: e.target.value ? Number(e.target.value) : null })}
          />
        </F>
        <div className="flex items-end pb-1">
          <F label="Currently studying?">
            <YesNo value={app.currently_studying} onChange={(v) => set({ currently_studying: v })} />
          </F>
        </div>
      </div>
      {app.currently_studying === true && (
        <div className="grid gap-4 sm:grid-cols-2">
          <F label="Institution currently attending">
            <Input value={app.current_institution ?? ""} onChange={(e) => set({ current_institution: e.target.value })} maxLength={200} />
          </F>
          <F label="Expected completion year">
            <Input
              type="number"
              min="2026"
              max="2100"
              value={app.expected_completion_year ?? ""}
              onChange={(e) => set({ expected_completion_year: e.target.value ? Number(e.target.value) : null })}
            />
          </F>
        </div>
      )}
    </div>
  );
}

export function SectionDigital({ app, set }) {
  const skills = app.digital_skills ?? {};
  const equipment = app.equipment ?? {};
  const setSkills = (patch) => set({ digital_skills: { ...skills, ...patch } });
  const setEquipment = (patch) => set({ equipment: { ...equipment, ...patch } });

  return (
    <div className="space-y-6">
      <F label="How would you rate your general digital literacy?" required>
        <Opt value={app.digital_literacy_level} onChange={(v) => set({ digital_literacy_level: v })} options={DIGITAL_LITERACY} />
      </F>
      <div>
        <p className="mb-2 text-sm font-medium">Digital skills</p>
        <div className="space-y-2">
          {DIGITAL_SKILL_QUESTIONS.map((q) => (
            <div key={q.key} className="flex items-center justify-between gap-4 rounded-lg border border-border/60 px-4 py-2">
              <span className="text-sm">{q.label}</span>
              <YesNo value={skills[q.key] ?? null} onChange={(v) => setSkills({ [q.key]: v })} />
            </div>
          ))}
        </div>
      </div>
      <div className="space-y-4">
        <p className="text-sm font-medium">Equipment and connectivity</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <F label="Do you own a smartphone?" required>
            <YesNo value={equipment.owns_smartphone ?? null} onChange={(v) => setEquipment({ owns_smartphone: v })} />
          </F>
          {equipment.owns_smartphone === true && (
            <F label="Smartphone operating system">
              <Opt value={equipment.smartphone_os} onChange={(v) => setEquipment({ smartphone_os: v })} options={SMARTPHONE_OS} />
            </F>
          )}
          <F label="Access to a laptop or tablet?" required>
            <YesNo value={equipment.laptop_tablet ?? null} onChange={(v) => setEquipment({ laptop_tablet: v })} />
          </F>
          <F label="Regular internet access?" required>
            <YesNo value={equipment.regular_internet ?? null} onChange={(v) => setEquipment({ regular_internet: v })} />
          </F>
          <F label="Primary internet access" required>
            <Opt value={equipment.primary_internet_access} onChange={(v) => setEquipment({ primary_internet_access: v })} options={INTERNET_ACCESS} />
          </F>
          <F label="Reliable power source?" required>
            <YesNo value={equipment.reliable_power ?? null} onChange={(v) => setEquipment({ reliable_power: v })} />
          </F>
          <F label="Able to use mobile apps during field activities?" required>
            <YesNo value={equipment.field_mobile_apps ?? null} onChange={(v) => setEquipment({ field_mobile_apps: v })} />
          </F>
        </div>
      </div>
    </div>
  );
}

export function SectionExperience({ app, set }) {
  const flags = app.experience_flags ?? {};
  const competencies = app.competencies ?? {};
  const setFlags = (patch) => set({ experience_flags: { ...flags, ...patch } });

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <F label="Current employment status" required>
          <Opt value={app.employment_status} onChange={(v) => set({ employment_status: v })} options={EMPLOYMENT_STATUSES} />
        </F>
        <F label="Total years of relevant experience">
          <Opt value={app.years_relevant_experience} onChange={(v) => set({ years_relevant_experience: v })} options={EXPERIENCE_YEARS} />
        </F>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <F label="Current employer / business">
          <Input value={app.current_employer ?? ""} onChange={(e) => set({ current_employer: e.target.value })} maxLength={200} />
        </F>
        <F label="Current job title / business role">
          <Input value={app.current_job_title ?? ""} onChange={(e) => set({ current_job_title: e.target.value })} maxLength={200} />
        </F>
      </div>
      <div>
        <p className="mb-2 text-sm font-medium">Work experience</p>
        <div className="space-y-2">
          {EXPERIENCE_QUESTIONS.map((q) => (
            <div key={q.key} className="flex items-center justify-between gap-4 rounded-lg border border-border/60 px-4 py-2">
              <span className="text-sm">{q.label}</span>
              <YesNo value={flags[q.key] ?? null} onChange={(v) => setFlags({ [q.key]: v })} />
            </div>
          ))}
        </div>
      </div>
      <F label="Relevant experience description">
        <Textarea rows={3} value={app.experience_description ?? ""} onChange={(e) => set({ experience_description: e.target.value })} />
      </F>
      <div>
        <p className="mb-2 text-sm font-medium">
          Rate your confidence in each activity (1 = Beginner → 5 = Advanced)
        </p>
        <div className="space-y-2">
          {COMPETENCIES.map((c) => (
            <div key={c.key} className="flex items-center justify-between gap-4 rounded-lg border border-border/60 px-4 py-2">
              <span className="text-sm">{c.label}</span>
              <Rating value={competencies[c.key] ?? null} onChange={(v) => set({ competencies: { ...competencies, [c.key]: v } })} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function SectionLanguages({ app, set }) {
  const additional = app.additional_languages ?? [];
  const toggle = (lang) =>
    set({
      additional_languages: additional.includes(lang)
        ? additional.filter((l) => l !== lang)
        : [...additional, lang],
    });

  return (
    <div className="space-y-4">
      <F label="Primary language" required>
        <Opt value={app.primary_language} onChange={(v) => set({ primary_language: v })} options={LANGUAGES.map((l) => ({ value: l, label: l }))} />
      </F>
      <div>
        <p className="mb-2 text-sm font-medium">
          Additional languages <span className="text-red-500">*</span>
        </p>
        <CheckboxList items={LANGUAGES.filter((l) => l !== app.primary_language).map((l) => ({ key: l, label: l }))} selected={additional} onToggle={toggle} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <F label="English proficiency" required>
          <Opt value={app.english_proficiency} onChange={(v) => set({ english_proficiency: v })} options={PROFICIENCIES} />
        </F>
        <F label="Local language proficiency" required>
          <Opt value={app.local_language_proficiency} onChange={(v) => set({ local_language_proficiency: v })} options={PROFICIENCIES} />
        </F>
      </div>
    </div>
  );
}

export function SectionDeployment({ app, set }) {
  const local = app.local_knowledge ?? {};
  const setLocal = (patch) => set({ local_knowledge: { ...local, ...patch } });

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <F label="Preferred community / town" required>
          <Input value={app.preferred_community ?? ""} onChange={(e) => set({ preferred_community: e.target.value })} maxLength={150} />
        </F>
        <F label="Deployment type" required>
          <Opt value={app.deployment_type} onChange={(v) => set({ deployment_type: v })} options={DEPLOYMENT_TYPES} />
        </F>
      </div>
      <p className="text-xs text-muted-foreground">
        Preferred region and district were chosen when you started your
        application. Alternative location (optional):
      </p>
      <LocationPicker
        region={app.alternative_region ?? ""}
        district={app.alternative_district ?? ""}
        onChange={({ region, district }) =>
          set({ alternative_region: region || null, alternative_district: district || null })
        }
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <F label="Willing to travel within district?" required>
          <YesNo value={app.willing_travel_within} onChange={(v) => set({ willing_travel_within: v })} />
        </F>
        <F label="Willing to work in nearby districts?">
          <YesNo value={app.willing_nearby} onChange={(v) => set({ willing_nearby: v })} />
        </F>
        <F label="Willing to relocate?">
          <YesNo value={app.willing_relocate} onChange={(v) => set({ willing_relocate: v })} />
        </F>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <F label="Preferred start date" required>
          <Input
            type="date"
            value={app.preferred_start_date ?? ""}
            onChange={(e) => set({ preferred_start_date: e.target.value || null })}
          />
        </F>
        <F label="Availability" required>
          <Opt value={app.availability} onChange={(v) => set({ availability: v })} options={AVAILABILITY} />
        </F>
      </div>
      <div className="space-y-2 rounded-lg border border-border/70 p-4">
        <p className="text-sm font-medium">Local business knowledge</p>
        {LOCAL_KNOWLEDGE_QUESTIONS.map((q) => (
          <div key={q.key} className="flex items-center justify-between gap-4">
            <span className="text-sm">{q.label}</span>
            <YesNo value={local[q.key] ?? null} onChange={(v) => setLocal({ [q.key]: v })} />
          </div>
        ))}
        <F label="Business communities you can access">
          <Textarea rows={2} value={local.accessible_communities ?? ""} onChange={(e) => setLocal({ accessible_communities: e.target.value })} />
        </F>
        <F label="Estimated businesses you can approach in the first month">
          <Input
            type="number"
            min="0"
            value={local.estimated_businesses ?? ""}
            onChange={(e) => setLocal({ estimated_businesses: e.target.value === "" ? "" : Number(e.target.value) })}
          />
        </F>
        <F label="Explain your access to local businesses">
          <Textarea rows={2} value={local.access_explanation ?? ""} onChange={(e) => setLocal({ access_explanation: e.target.value })} />
        </F>
      </div>
    </div>
  );
}

export function SectionMotivation({ app, set }) {
  const motivation = app.motivation_answers ?? {};
  const commitment = app.commitment ?? {};
  const setMotivation = (patch) => set({ motivation_answers: { ...motivation, ...patch } });

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        {MOTIVATION_QUESTIONS.map((q) => (
          <F key={q.key} label={q.label} required={q.key !== "expectations"}>
            <Textarea
              rows={3}
              value={motivation[q.key] ?? ""}
              onChange={(e) => setMotivation({ [q.key]: e.target.value })}
            />
          </F>
        ))}
      </div>
      <div className="space-y-2 rounded-lg border border-border/70 p-4">
        <p className="text-sm font-medium">Availability and commitment</p>
        {COMMITMENT_QUESTIONS.map((q) => (
          <div key={q.key} className="flex items-center justify-between gap-4">
            <span className="text-sm">{q.label}</span>
            <YesNo value={commitment[q.key] ?? null} onChange={(v) => set({ commitment: { ...commitment, [q.key]: v } })} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function SectionReferees({ app, set }) {
  const referees = app.referees ?? [];
  const update = (index, patch) => {
    const next = [...referees];
    next[index] = { ...(next[index] ?? {}), ...patch };
    set({ referees: next });
  };

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        Optional. Referees may be contacted at the recruitment or verification
        stage. Include a permission checkbox if we may contact them.
      </p>
      {[0, 1].map((i) => {
        const ref = referees[i] ?? {};
        return (
          <div key={i} className="space-y-3 rounded-lg border border-border/70 p-4">
            <p className="font-medium">Referee {i + 1}</p>
            <F label="Full name">
              <Input value={ref.full_name ?? ""} onChange={(e) => update(i, { full_name: e.target.value })} maxLength={150} />
            </F>
            <div className="grid gap-4 sm:grid-cols-2">
              <F label="Relationship to you">
                <Input value={ref.relationship ?? ""} onChange={(e) => update(i, { relationship: e.target.value })} maxLength={100} />
              </F>
              <F label="Organisation / institution">
                <Input value={ref.organisation ?? ""} onChange={(e) => update(i, { organisation: e.target.value })} maxLength={200} />
              </F>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <F label="Telephone">
                <Input value={ref.telephone ?? ""} onChange={(e) => update(i, { telephone: e.target.value })} maxLength={20} />
              </F>
              <F label="Email">
                <Input type="email" value={ref.email ?? ""} onChange={(e) => update(i, { email: e.target.value })} />
              </F>
            </div>
            <label className="flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                checked={ref.permission_to_contact === true}
                onChange={(e) => update(i, { permission_to_contact: e.target.checked })}
                className="mt-0.5 h-4 w-4 accent-brand"
              />
              <span>I give permission for the programme to contact this referee.</span>
            </label>
          </div>
        );
      })}
    </div>
  );
}

export function SectionDeclarations({ app, set }) {
  const declarations = app.declarations ?? [];
  const toggle = (key) =>
    set({
      declarations: declarations.includes(key)
        ? declarations.filter((k) => k !== key)
        : [...declarations, key],
    });

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Please confirm each statement before submitting your application.
      </p>
      <CheckboxList items={DECLARATION_ITEMS} selected={declarations} onToggle={toggle} />
    </div>
  );
}
