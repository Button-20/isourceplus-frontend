# AGENT LOG — Multi-Model Session Memory

> **Purpose:** This file is the durable memory for this project across model switches and session resets.
> It is written by *agents*, read by *agents*, and owned by *the human*.
> If the chat transcript and this file ever disagree, **this file wins**.

---

## ⚠️ Rules for every agent touching this repo

1. **Read first.** Read this entire file before starting any task.
2. **Log honestly.** If you failed, guessed, or left a TODO, say so explicitly. Honesty beats polish.
3. **Append, don't rewrite.** The `## 📜 LOG` section is append-only — add a new entry at the bottom, never delete or rewrite history. The `## 🟢 STATUS` block is the one exception: it may be rewritten in place to reflect current state.
4. **Write when you START and when you FINISH.** Log intent when you begin a task, then update the entry (or append a result line) the moment you finish. A task with no closing entry is "unknown state".
5. **Entry format** (keep it tight):

   ```
   ### YYYY-MM-DD — <Model name>
   **Task:** <what the human asked>
   **Done:** <files created/modified, key decisions>
   **Status:** ✅ done | 🔄 in progress | ⛔ blocked
   **Verification:** <tests/build/lint run and results>
   **Next / handoff notes:** <what the next agent MUST know>
   ```

6. **Verification is part of the job.** After code changes, run at least one of:
   - `npm run lint` — ESLint
   - `npm test` — Vitest (unit tests)
   - `npm run build` — Vite production build (catches TS/JSX errors)
   Record the result in your entry. Do not claim "works" without evidence.

---

## How to hand off work between models (for the human)

1. Give a model a task — or a chain of tasks.
2. The model reads this file, works, and writes its progress here.
3. Switch models freely. The next one reads this file and continues seamlessly.
4. Starting a **fresh session**? Just say: **"Read AGENT_LOG.md and continue."**

---

## 🟢 STATUS (current state — editable, keep short)

- **Active task:** Vercel→Hetzner migration — commit scaffold, generate SSH keypair, prep VPS 157.180.30.81
- **Blocked?** no
- **Last verified:** npm run build ✓ + server.js smoke test ✓ (2025-12-03)
- **Next step:** commit+push scaffold → keygen → wait for human to add pubkey + take snapshot

---

## 📜 LOG

<!-- Append-only. New entries go BELOW this line. -->

### 2025-11-26 — deepseek-v4-pro (session setup)
**Task:** Set up a progress-log convention for multi-model work on `plus-frontend` (isourceplus-frontend).
**Done:** Created this `AGENT_LOG.md` at repo root containing agent rules, editable STATUS block, and append-only log.
**Status:** ✅ done
**Verification:** none needed (docs only). Repo is a Vite + React 19 app; verify code with `npm run lint`, `npm test`, `npm run build`.
**Next / handoff notes:** Tomorrow's real work starts here. First agent: read this file, update STATUS, log your task before coding.

### 2025-11-27 — deepseek-v4-pro (handoff system upgrade)
**Task:** Make the log convention auto-loading instead of prompt-dependent.
**Done:** Created `AGENTS.md` at repo root (auto-loaded by supporting tools; points to this log). Verified the harness auto-injects it into sessions. No CLAUDE.md per user request.
**Status:** ✅ done
**Verification:** n/a (docs only).
**Next / handoff notes:** Backend mirror at `../plus_backend/AGENTS.md`. Fallback phrase for any tool: "Read AGENT_LOG.md and continue."

### 2025-11-27 — deepseek-v4-pro (tender/RFX docs review)
**Task:** Thoroughly read the two uploaded architecture docs (Tender management + RFX documentation), align them with the current procurement implementation, and produce a shared understanding + clarifying questions before any implementation. Human context: buyer issues tender/RFX → supplier proforma/offer → purchase order → sales invoice → payment order. 'master procurement category' = 'spend_category'; 'All supplier response forms' = 'proforma-invoice'; proforma-invoice fields must be dynamic per Tender vs RFX; doc 'Sections' = creation wizard steps.
**Done:** Read both docs in full; ran parallel frontend/backend code surveys (2 read-only subagents); produced understanding summary + alignment/gap analysis and posed 8 clarifying questions to the human (scope slice, requisition/budget, proforma dynamism, tender items, evaluation depth, labels, wizard steps, lifecycle extras). No code changed.
**Status:** ✅ done (analysis phase) — awaiting human answers before implementation
**Verification:** n/a (analysis only; no code changes)
**Next / handoff notes:** Implementation scope pending human answers. Key existing facts to preserve: award = create-business-award PO creation (auto-accepts chosen proforma, rejects others); downstream PO → sales invoice → payment order → escrow must remain intact; rfx.type already = quotation/information/proposal; ProcurementRequirement/EvaluationCriteria generic models exist; Item model already has compliance_status/offered_description/warranty_months/delivery_days; tender offer page currently renders no items (hasItems=false). Backend log mirrored at ../plus_backend/AGENT_LOG.md.

### 2025-11-27 — deepseek-v4-pro (scope decisions — human confirmed)
**Task:** Confirm adaptation scope via clarifying questions before implementation.
**Done:** Human confirmed: (1) scope = recommended slice + evaluation deepening; (2) requisition/budget OUT of scope; (3) supplier response = FULL multi-step wizard per event type, structured per docs (tender: eligibility/per-item compliance/pricing/delivery/commercial/declarations; RFQ items; RFI question answers; RFP proposal sections); (4) tender responses include items; (5) scoring UI + per-spend_category evaluation templates with a dedicated management page; (6) adopt doc labels (Master procurement category; RFI/RFP/RFQ); (7) restructure wizards to doc sections; (8) lifecycle: auto-expiry+closed status, clarification answers, simple versioning/amendments (NO bid opening); (9) classification: add sub_category (mirrors company industry→sub_category pairing) + optional code; (10) waybill offers stay flat. Out of scope: bid opening, award letters, document generation.
**Status:** ✅ done — awaiting go-ahead to implement
**Verification:** n/a
**Next / handoff notes:** Implementation plan presented to human in chat. Begin with backend foundations (models/migrations) without touching downstream PO→SI→payment-order chain.

### 2025-11-27 — deepseek-v4-pro (classification clarification)
**Task:** Incorporate human's classification correction before starting implementation.
**Done:** Clarified enum layout: buyer company profile uses BuyerIndustryEnum (industry only); supplier company profile uses SupplierIndustryEnum (industry) + SubcategoryEnum (sub_category, depends on industry). Tender/RFx spend_category is SupplierIndustryEnum. New sub_category on tender/RFx must use SubcategoryEnum dependent on spend_category (mirror supplier profile pairing). CRITICAL: tender/rfx audiences (get_tender_audience/get_rfx_audience) match suppliers by industry==spend_category — keep audience computation unchanged; sub_category is metadata only, never audience-filtering.
**Status:** ✅ done — awaiting go-ahead
**Verification:** n/a
**Next / handoff notes:** Same note mirrored in ../plus_backend/AGENT_LOG.md.

### 2025-11-27 — deepseek-v4-pro (Phase 0 backend foundations — START)
**Task:** Begin the confirmed tender/RFx adaptation with Phase 0 backend foundations (closed status + auto-expiry, versioning/amendments, evaluation templates per spend_category, sub_category classification, proforma response extensions, clarification answers, evaluation enforcement). Frontend phases follow after.
**Done:** DONE (backend, in ../plus_backend). Summary: StatusEnum CLOSED; sub_category/classification_code/version/closed_at on Tender/Rfx + auto-close (close_if_due + list sweeps + hourly Celery beat via migration 0039); ProcurementAmendment versioning on published edits; EvaluationTemplate(+Criteria) model + /evaluation-templates/ CRUD + load/ endpoint; ProformaInvoice response fields (payment_terms, validity, freight/insurance/other_charges, declarations, proposal_sections, responded_version) + RfiAnswer; tender items now autofilled; clarification deadline enforced; mandatory/minimum_score pass-fail in evaluation. NO frontend code changes this phase.
**Status:** ✅ done
**Verification:** backend full pytest 233 passed; manage.py check OK; makemigrations --check clean (recorded in backend log)
**Next / handoff notes:** Phase 1 (frontend buyer wizards: doc sections + labels, sub-category select, evaluation template page) is next in this repo.

### 2025-12-02 — deepseek-v4-pro (Phase 1 + Phase 2 frontend)
**Task:** Phase 1 buyer wizards (doc sections + labels, classification, template management) and Phase 2 evaluation scoring UI.
**Done:** TenderCreateModal restructured to 11 doc-aligned steps (Information, Classification, Requirement, Items, Eligibility, Commercial, Delivery, Evaluation, Documents, Suppliers, Review) with "Master procurement category" label, sub_category + classification_code selects, per-item technical_specification, delivery_address, audience-info Suppliers step, and "Load category template" (evaluation-templates/load/). RFxCreateModal: RFI/RFQ/RFP doc labels (RFX_TYPE_LABELS map), Master procurement category label, sub_category + classification_code, template auto-load in RFP criteria section. New EvaluationTemplatesPage + evaluation-templates.service + route /dashboard/evaluation-templates (CRUD, 100% weight rule). Detail pages (Tender/RFx) show Version, Closed, Sub-category with renamed labels. Phase 2: EvaluationPanel rewritten with per-supplier per-criterion score entry + comments (POST …/score/), mandatory-failure "Disqualified" display, criteria breakdown; evaluation.service adds scoreRfx/scoreTender; detail pages pass criteria.
**Status:** ✅ done (Phases 1–2)
**Verification:** npm run build ✓; npm test 17 passed.
**Next / handoff notes:** Phase 3: supplier response wizard (ProformaOfferForm dynamic per event type). Phase 4: full verification + commits (only on human approval — standing rule).

### 2025-12-02 — deepseek-v4-pro (form draft wiring — remaining forms)
**Task:** Wire the existing `useFormDraft` + `DraftRestoreBanner` draft-restoration feature into the remaining major forms (waybill create, transporter form, employee add/edit, business docs, purchase order, sales invoice, payment order, edit company) and add a `serializeDraft` unit test.
**Done:** (in progress — see closing entry)
**Status:** 🔄 in progress
**Verification:** pending — `npm run build` + `npm test` at the end.
**Next / handoff notes:** Only modify the listed form files + new test file. Keys: waybillFormValues, transporterFormValues, addEmployeeFormValues, editEmployeeFormValues, businessDocsFormValues, purchaseOrderFormValues, salesInvoiceFormValues, paymentOrderFormValues, editCompanyFormValues.

### 2025-12-02 — deepseek-v4-pro (Phase 3 supplier response wizard)
**Task:** Turn ProformaOfferForm into a dynamic multi-step supplier response wizard per event type; waybill offers stay flat.
**Done:** Backend: get_autofill_data now also returns event_type + RFI questions (new test test_autofill_includes_rfi_questions_and_event_type; 84 procure/payment tests pass). Frontend: ProformaOfferForm rewritten — transporter (waybill) path unchanged (flat, driver fields); company path wizard: Details → Items (+ per-item compliance_status/offered_description/country_of_origin/warranty_months/delivery_days alongside pricing) → type-specific (RFI: Questions with response-type inputs → rfi_answers; RFP: Proposal sections → proposal_sections JSON; RFQ/tender: none) → Commercial (payment_terms, validity, freight/insurance/other) → Declarations checklist (all must be confirmed) → Review. Payload sends rfi_answers/proposal_sections/declarations/commercial/technical item fields; tender create page now hasItems=true; version display. Same create-offer POST/envelope handling preserved.
**Status:** ✅ done
**Verification:** npm run build ✓; npm test 17 passed.
**Next / handoff notes:** Phase 4: final full backend suite + checks; then await human approval for commits.

### 2025-12-02 — deepseek-v4-pro (form draft restoration)
**Task:** Add a form restoration feature so accidentally closed forms don't lose user input (all forms).
**Done:** Created src/hooks/use-form-draft.js (debounced localStorage drafts via storage.createDraft; serializeDraft drops File/Blob; restore/persist/clear) and src/components/forms/DraftRestoreBanner.jsx. Wired the 3 big wizards: TenderCreateModal ("tenderFormValues"), RFxCreateModal ("rfxFormValues"), ProformaOfferForm ("proformaOfferFormValues", restores after autofill so edits win) — restore on open/load, persist while editing (not during submit), clear on submit success, discard resets the form. Delegated wiring of the remaining forms to a background subagent (waybill create, transporter form, employee pages, business docs, PO/SI/payment-order creation, EditCompany) + a use-form-draft unit test. CompanyForm already persists natively ("companyFormValues") — left alone. Auth/2FA/password/checkout forms intentionally excluded.
**Status:** 🔄 in progress (subagent wiring remaining forms)
**Verification:** npm run build ✓; npm test 17 passed (subagent will re-verify after wiring)
**Next / handoff notes:** After subagent finishes: re-run build + tests, then report to human for commit approval. Keys used: tenderFormValues, rfxFormValues, proformaOfferFormValues (+ subagent's: waybillFormValues, transporterFormValues, addEmployeeFormValues, editEmployeeFormValues, businessDocsFormValues, purchaseOrderFormValues, salesInvoiceFormValues, paymentOrderFormValues, editCompanyFormValues).

### 2025-12-02 — deepseek-v4-pro (form draft wiring — remaining forms — CLOSING)
**Task:** (Continuation of the in-progress entry above.) Wire `useFormDraft` + `DraftRestoreBanner` into the remaining listed forms + add the `serializeDraft` unit test; verify build + tests.
**Done:** WIRED (restore-once, persist-while-editing guarded by loading/submitting, clearDraft on success, banner): WaybillCreateModal (`waybillFormValues`, banner discards via existing `reset()`), PurchaseOrderCreationPage (`purchaseOrderFormValues`, restore after auto-population fetch), CreateSalesInvoicePage (`salesInvoiceFormValues`), CreatePaymentOrderPage (`paymentOrderFormValues`), EditCompany (`editCompanyFormValues`, restore after company fetch, persists `{...values, location}`, skips persisting while idLoading). Added `src/hooks/use-form-draft.test.js` — 5 vitest/jsdom tests for `serializeDraft` (drops File/Blob top-level + nested, keeps nested objects/arrays + primitives, no input mutation). SKIPPED with reasons: TransporterForm.jsx (already has its own persistence to transporterFormValues/Location/Lists — recipe says leave alone), AddBusinessDocs.jsx (own persistence to `addBusinessDocsFormValues`), AddNewEmployeePage.jsx (collects passwords — recipe rule 7 excludes; also has own persistence), AddExistingEmployeePage.jsx (single email field — trivial), EmployeeEditPage.jsx (thin wrapper over shared ProfileForm; form lives outside the allowed-modify list).
**Status:** ✅ done
**Verification:** `npm run build` ✓ (only pre-existing chunk-size warning); `npm test` 22 passed / 7 files (5 new). Scoped eslint on changed files: only pre-existing `react/prop-types` noise (identical errors on untouched TenderCreateModal); no new issues introduced.
**Next / handoff notes:** Feature complete across the eligible forms. Report delivered to parent agent. Human approval needed before commits (standing rule). Do NOT wire drafts into password/verification forms.

### 2025-12-02 — deepseek-v4-pro (session reconciliation — earlier committed work + final commit)
**Task:** Record previously-committed session work that was not individually logged here, and log the final commit/push.
**Done (reconciliation):** Earlier in the session, committed and pushed: wallet page transporter gating; logout → hard redirect to /login with ?logged_out=1|all toast (deferred via setTimeout(0)); wallet fund/payout network labels (full names; fund omits BNK, payout omits MAS/VIS); manual-payment return handling (PurchaseOrderDetailPage reads ?status/?exttrid → toast + strip + quiet refresh; EventManagementPage ?exttrid fallback). Final state: draft restoration + full tender/RFx adaptation committed as 192db17 and pushed to staging; working tree clean.
**Status:** ✅ done
**Verification:** build ✓ + 22 tests ✓ at final commit.
**Next / handoff notes:** Going forward: log intent at start AND outcome at end; keep backend log in sync. Standing rule: no commits without explicit human approval.

### 2025-12-02 — deepseek-v4-pro (log sync commit)
**Task:** Commit and push the AGENT_LOG.md sync (explicit human approval given).
**Done:** STATUS refresh + reconciliation entries above committed and pushed to staging.
**Status:** ✅ done
**Verification:** working tree contained only AGENT_LOG.md; push confirmed after commit.
**Next / handoff notes:** none.

### 2025-12-03 — deepseek-v4-pro (Q&A: Vercel → Hetzner migration advice)
**Task:** Answer the human's question: can we migrate the frontend from Vercel to Hetzner without hassle?
**Done:** Inspected the deploy stack — `vercel.json` + serverless `api/proxy.js` (static dist, 4.5 MB upload cap, no WS proxy) vs. the already-built Node service `server.js` + `render.yaml` (serves dist/, proxies /api + /ws with first-party cookie rewriting, /healthz). Answer delivered in chat: yes — Hetzner Cloud VPS + Docker (Coolify/Dokploy or Caddy) running `server.js` unchanged; zero app-code changes needed.
**Status:** ✅ done (advisory only; no code changes)
**Verification:** n/a (no code changes; read-only inspection of deployment files)
**Next / handoff notes:** If the human approves, next step is scaffolding: Dockerfile (node:20), optional Caddyfile/docker-compose, deploy script, API_TARGET wiring, then DNS cutover — keeping `vercel.json` in place until verified.

### 2025-12-03 — deepseek-v4-pro (clarification: "Hetzner box" = VPS)
**Task:** Explain what a "Hetzner box" is (follow-up to the migration Q&A).
**Done:** Answered in chat: a Hetzner Cloud VPS — a self-managed Linux virtual server with root SSH access and a public IP, rented from Hetzner; contrasted with Vercel (managed platform) and Hetzner's other offerings (dedicated/bare metal, Storage Box, web hosting).
**Status:** ✅ done (advisory only; no code changes)
**Verification:** n/a
**Next / handoff notes:** Migration scaffold still pending human go-ahead (see previous entry).

### 2025-12-03 — deepseek-v4-pro (Coolify recommendation — Hetzner VPS confirmed)
**Task:** Give an opinion on Coolify for the Hetzner migration; human already owns a Hetzner VPS.
**Done:** Read `.env.example` + `.npmrc` (legacy-peer-deps already global; build-time `VITE_*` vars = VITE_SERVER_URL, VITE_APP_URL, VITE_TURNSTILE_SITE_KEY, VITE_WS_URL, VITE_PRELAUNCH; runtime var = API_TARGET). Recommended Coolify in chat: it fits because server.js is a long-running Node + WS proxy needing auto-TLS, health checks, and Git deploys — everything Coolify automates; caveats noted (RAM overhead ~0.5–1 GB, build-time vs runtime env split, dashboard security).
**Status:** ✅ done (advisory only; no code changes)
**Verification:** n/a
**Next / handoff notes:** On human go-ahead: add Dockerfile + Coolify config notes to the repo (the only scaffold the app needs), then provide VPS-side install + cutover checklist.

### 2025-12-03 — deepseek-v4-pro (Coolify scaffold — START)
**Task:** Human approved: scaffold the Hetzner/Coolify deployment files — Dockerfile, .dockerignore, and a step-by-step Coolify setup doc.
**Done:** (in progress — see closing entry) Inputs gathered: `.nvmrc` pins Node 22 (Vite 8 needs ≥22.12); `proxy-ws-auth.js` uses only Node builtins; runtime deps = express + http-proxy-middleware; build-time `VITE_*` vars documented in `.env.example`; `server.js` listens on `PORT` (default 10000) with `/healthz`.
**Status:** 🔄 in progress
**Verification:** pending — `npm run build` + Docker build check (if Docker is available in this environment).
**Next / handoff notes:** Files to create: `Dockerfile` (multi-stage node:22 → node:22-slim), `.dockerignore`, `DEPLOY_COOLIFY.md`. No app code changes.

### 2025-12-03 — deepseek-v4-pro (Coolify scaffold — CLOSING)
**Task:** (Continuation of the START entry above.) Write the deployment scaffold and verify it.
**Done:** Created `Dockerfile` (multi-stage: node:22 build → node:22-slim runtime with production deps only, PORT=10000, non-root `node` user, HEALTHCHECK on /healthz) and `.dockerignore` (excludes node_modules, dist, .env*, git). Created `DEPLOY_COOLIFY.md` covering: VPS prerequisites + ufw ports, Coolify install, DNS A record, app creation (Dockerfile build pack, port 10000, /healthz, domain/TLS), the full env-var table (VITE_* build-time vs API_TARGET runtime; VITE_WS_URL left unset so /ws rides the proxy), the Cloudflare Turnstile hostname-lock gotcha, a verification checklist (login cookies, WS, >4.5 MB upload, logout), cutover steps, ongoing ops (backups, unattended-upgrades, dashboard lockdown), and local docker smoke-test commands. No app code changed.
**Status:** ✅ done
**Verification:** `npm run build` ✓ (Node v22.13.1; only the pre-existing chunk-size warning). Smoke-tested the exact runtime the container runs (`PORT=10000 node server.js`): `/healthz` → `{"status":"ok"}`, SPA fallback → index.html 200. Docker CLI is not available in this environment, so `docker build` itself could not be run — the Dockerfile steps mirror the commands just verified locally (npm ci with committed .npmrc legacy-peer-deps, npm run build, node server.js). Honest gap: first real `docker build` happens in Coolify; if it fails, check the build log there.
**Next / handoff notes:** Standing rule: no commits without explicit human approval — files are written but uncommitted. After approval + push, human proceeds on the VPS per DEPLOY_COOLIFY.md. Post-cutover cleanup (later PR, never urgent): delete `vercel.json` + `api/`.

### 2025-12-03 — deepseek-v4-pro (Q&A: interactive VPS migration with SSH access)
**Task:** Answer whether I could drive the Hetzner/Coolify migration myself if given VPS access.
**Done:** Answered yes with caveats: I run SSH commands step-by-step via the harness (non-interactive shell, background jobs for long steps), so it's an interactive turn-by-turn loop rather than a live TTY; UI-only Coolify steps (dashboard login, API token) would be handled by a short handoff or via Coolify's API; security hygiene (snapshot first, SSH key not password, least privilege, revoke after) recommended; sandbox approval policy means anything sensitive prompts the human anyway.
**Status:** ✅ done (advisory only; no code changes)
**Verification:** n/a
**Next / handoff notes:** If human opts in: they provide VPS IP + add a generated SSH public key (or drop credentials), I verify connectivity, snapshot, then run the DEPLOY_COOLIFY.md playbook over SSH. Also needs the scaffold committed/pushed (standing approval rule) for Coolify's git source.

### 2025-12-03 — deepseek-v4-pro (Hetzner migration kickoff — START)
**Task:** Human approved the full migration start: commit the Coolify scaffold, generate an SSH keypair for VPS access (IP 157.180.30.81), human will add the pubkey to the server and take a Hetzner snapshot.
**Done:** (in progress — see closing entry) Committing Dockerfile + .dockerignore + DEPLOY_COOLIFY.md + this log on `staging`; then ssh-keygen (ed25519) + port-22 reachability check.
**Status:** 🔄 in progress
**Verification:** pending — commit/push result, keypair creation, TCP/22 check. (Build/smoke already verified 2025-12-03.)
**Next / handoff notes:** After human confirms key added + snapshot taken: connect, take stock (RAM/disk/OS/CPU), then install Coolify per DEPLOY_COOLIFY.md. Honest constraint: a Hetzner snapshot is a platform action (console/API) — NOT possible over SSH; flagged to human this turn.
