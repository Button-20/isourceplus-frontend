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

- **Active task:** DPA portal shipped — frontend LIVE on isourceplus.com; backend redeploy = human's part
- **Blocked?** portal content APIs 404 at the proxy until the backend deploy lands (expected sequencing)
- **Last verified:** backend 251 tests; frontend build/tests ✓; prod /healthz + /dpa 200 with fresh bundle (2026-12-17)
- **Next step:** human: backend `git pull` + `migrate dpa` + restart web/celery/beat on 157.180.30.81; then admin housekeeping (support contact, cohort dates)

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

### 2026-12-09 — deepseek-v4-pro (Q&A: Vercel → Hetzner migration advice)
**Task:** Answer the human's question: can we migrate the frontend from Vercel to Hetzner without hassle?
**Done:** Inspected the deploy stack — `vercel.json` + serverless `api/proxy.js` (static dist, 4.5 MB upload cap, no WS proxy) vs. the already-built Node service `server.js` + `render.yaml` (serves dist/, proxies /api + /ws with first-party cookie rewriting, /healthz). Answer delivered in chat: yes — Hetzner Cloud VPS + Docker (Coolify/Dokploy or Caddy) running `server.js` unchanged; zero app-code changes needed.
**Status:** ✅ done (advisory only; no code changes)
**Verification:** n/a (no code changes; read-only inspection of deployment files)
**Next / handoff notes:** If the human approves, next step is scaffolding: Dockerfile (node:20), optional Caddyfile/docker-compose, deploy script, API_TARGET wiring, then DNS cutover — keeping `vercel.json` in place until verified.

### 2026-12-09 — deepseek-v4-pro (clarification: "Hetzner box" = VPS)
**Task:** Explain what a "Hetzner box" is (follow-up to the migration Q&A).
**Done:** Answered in chat: a Hetzner Cloud VPS — a self-managed Linux virtual server with root SSH access and a public IP, rented from Hetzner; contrasted with Vercel (managed platform) and Hetzner's other offerings (dedicated/bare metal, Storage Box, web hosting).
**Status:** ✅ done (advisory only; no code changes)
**Verification:** n/a
**Next / handoff notes:** Migration scaffold still pending human go-ahead (see previous entry).

### 2026-12-09 — deepseek-v4-pro (Coolify recommendation — Hetzner VPS confirmed)
**Task:** Give an opinion on Coolify for the Hetzner migration; human already owns a Hetzner VPS.
**Done:** Read `.env.example` + `.npmrc` (legacy-peer-deps already global; build-time `VITE_*` vars = VITE_SERVER_URL, VITE_APP_URL, VITE_TURNSTILE_SITE_KEY, VITE_WS_URL, VITE_PRELAUNCH; runtime var = API_TARGET). Recommended Coolify in chat: it fits because server.js is a long-running Node + WS proxy needing auto-TLS, health checks, and Git deploys — everything Coolify automates; caveats noted (RAM overhead ~0.5–1 GB, build-time vs runtime env split, dashboard security).
**Status:** ✅ done (advisory only; no code changes)
**Verification:** n/a
**Next / handoff notes:** On human go-ahead: add Dockerfile + Coolify config notes to the repo (the only scaffold the app needs), then provide VPS-side install + cutover checklist.

### 2026-12-09 — deepseek-v4-pro (Coolify scaffold — START)
**Task:** Human approved: scaffold the Hetzner/Coolify deployment files — Dockerfile, .dockerignore, and a step-by-step Coolify setup doc.
**Done:** (in progress — see closing entry) Inputs gathered: `.nvmrc` pins Node 22 (Vite 8 needs ≥22.12); `proxy-ws-auth.js` uses only Node builtins; runtime deps = express + http-proxy-middleware; build-time `VITE_*` vars documented in `.env.example`; `server.js` listens on `PORT` (default 10000) with `/healthz`.
**Status:** 🔄 in progress
**Verification:** pending — `npm run build` + Docker build check (if Docker is available in this environment).
**Next / handoff notes:** Files to create: `Dockerfile` (multi-stage node:22 → node:22-slim), `.dockerignore`, `DEPLOY_COOLIFY.md`. No app code changes.

### 2026-12-09 — deepseek-v4-pro (Coolify scaffold — CLOSING)
**Task:** (Continuation of the START entry above.) Write the deployment scaffold and verify it.
**Done:** Created `Dockerfile` (multi-stage: node:22 build → node:22-slim runtime with production deps only, PORT=10000, non-root `node` user, HEALTHCHECK on /healthz) and `.dockerignore` (excludes node_modules, dist, .env*, git). Created `DEPLOY_COOLIFY.md` covering: VPS prerequisites + ufw ports, Coolify install, DNS A record, app creation (Dockerfile build pack, port 10000, /healthz, domain/TLS), the full env-var table (VITE_* build-time vs API_TARGET runtime; VITE_WS_URL left unset so /ws rides the proxy), the Cloudflare Turnstile hostname-lock gotcha, a verification checklist (login cookies, WS, >4.5 MB upload, logout), cutover steps, ongoing ops (backups, unattended-upgrades, dashboard lockdown), and local docker smoke-test commands. No app code changed.
**Status:** ✅ done
**Verification:** `npm run build` ✓ (Node v22.13.1; only the pre-existing chunk-size warning). Smoke-tested the exact runtime the container runs (`PORT=10000 node server.js`): `/healthz` → `{"status":"ok"}`, SPA fallback → index.html 200. Docker CLI is not available in this environment, so `docker build` itself could not be run — the Dockerfile steps mirror the commands just verified locally (npm ci with committed .npmrc legacy-peer-deps, npm run build, node server.js). Honest gap: first real `docker build` happens in Coolify; if it fails, check the build log there.
**Next / handoff notes:** Standing rule: no commits without explicit human approval — files are written but uncommitted. After approval + push, human proceeds on the VPS per DEPLOY_COOLIFY.md. Post-cutover cleanup (later PR, never urgent): delete `vercel.json` + `api/`.

### 2026-12-09 — deepseek-v4-pro (Q&A: interactive VPS migration with SSH access)
**Task:** Answer whether I could drive the Hetzner/Coolify migration myself if given VPS access.
**Done:** Answered yes with caveats: I run SSH commands step-by-step via the harness (non-interactive shell, background jobs for long steps), so it's an interactive turn-by-turn loop rather than a live TTY; UI-only Coolify steps (dashboard login, API token) would be handled by a short handoff or via Coolify's API; security hygiene (snapshot first, SSH key not password, least privilege, revoke after) recommended; sandbox approval policy means anything sensitive prompts the human anyway.
**Status:** ✅ done (advisory only; no code changes)
**Verification:** n/a
**Next / handoff notes:** If human opts in: they provide VPS IP + add a generated SSH public key (or drop credentials), I verify connectivity, snapshot, then run the DEPLOY_COOLIFY.md playbook over SSH. Also needs the scaffold committed/pushed (standing approval rule) for Coolify's git source.

### 2026-12-09 — deepseek-v4-pro (Hetzner migration kickoff — START)
**Task:** Human approved the full migration start: commit the Coolify scaffold, generate an SSH keypair for VPS access (IP 157.180.30.81), human will add the pubkey to the server and take a Hetzner snapshot.
**Done:** (in progress — see closing entry) Committing Dockerfile + .dockerignore + DEPLOY_COOLIFY.md + this log on `staging`; then ssh-keygen (ed25519) + port-22 reachability check.
**Status:** 🔄 in progress
**Verification:** pending — commit/push result, keypair creation, TCP/22 check. (Build/smoke already verified 2025-12-03.)
**Next / handoff notes:** After human confirms key added + snapshot taken: connect, take stock (RAM/disk/OS/CPU), then install Coolify per DEPLOY_COOLIFY.md. Honest constraint: a Hetzner snapshot is a platform action (console/API) — NOT possible over SSH; flagged to human this turn.

### 2026-12-09 — deepseek-v4-pro (Hetzner migration kickoff — CLOSING)
**Task:** (Continuation of the START entry above.) Commit scaffold, generate SSH keypair, verify server reachability.
**Done:** Committed + pushed to `staging` as `7de3b94` ("Add Coolify/Hetzner deployment scaffold"): Dockerfile, .dockerignore, DEPLOY_COOLIFY.md, AGENT_LOG.md. Generated ed25519 keypair at `~/.ssh/isourceplus_hetzner_ed25519` (+.pub, 0600 perms, comment `isourceplus-hetzner-deploy`; fingerprint SHA256:BxFI63mu0KIfAgV3CZmQNwgchUfeKNPW9Dmnri6yJtQ). Public key delivered to human in chat. TCP/22 to 157.180.30.81: OPEN (ICMP blocked — normal). Note: keygen required danger-full-access escalation (write outside workspace) — human approved.
**Status:** 🔄 in progress — waiting on human to add the pubkey to the server + take the Hetzner snapshot
**Verification:** push confirmed (`7de3b94 staging -> staging`); keypair file perms 600/644 ✓; port 22 open ✓. This closing entry itself is uncommitted (log sync commit needs human approval per standing rule — bundle with next approval).
**Next / handoff notes:** On human's "key added + snapshot done": SSH connect as root@157.180.30.81 (`-i ~/.ssh/isourceplus_hetzner_ed25519 -o StrictHostKeyChecking=accept-new`), take stock (uname/free/df/nproc/os-release), then Coolify install per DEPLOY_COOLIFY.md step 1.

### 2026-12-09 — deepseek-v4-pro (VPS stock-take — CONFLICT FOUND, paused before install)
**Task:** Connect to 157.180.30.81, take stock, then install Coolify (human approved).
**Done:** Stock-take completed (read-only; nothing changed on the box). **The VPS is NOT empty — it hosts the production backend (`plus_backend`).** Facts: Ubuntu 24.04.4, 2 vCPU, 3.7 GiB RAM (2.1 GiB available), 38G disk (20G free — exactly Coolify's threshold), Docker 29.1.3. Host 80/443 = `plus_backend-nginx-1` (nginx:alpine, serves app.isourceplus.net), host 8000 = `plus_backend-web` (daphne), host 5432 = native Postgres, plus 2 celery containers (both `unhealthy`). UFW active — **5432/tcp open to Anywhere (security flag for the human)**. Coolify conflicts: its dashboard binds 8000 (taken by daphne) and its proxy binds 80/443 (taken by backend nginx); installing now risks breaking the live backend proxy. Also read Coolify's install.sh (cdn.coollabs.io): supports pre-seeded /data/coolify/source/.env + ROOT_USER_* env vars; root account must be created within 10 min of first start otherwise.
**Status:** ⛔ waiting on human decision (install NOT started)
**Verification:** SSH auth ✓; all stock-take read-only; no server changes made.
**Next / handoff notes:** Options presented to human in chat: (A, recommended) separate small Hetzner VPS for Coolify — clean ports/RAM, zero risk to live backend; (B) same box with remapped ports (dashboard 8010, apps via existing nginx) — no new cost, fiddlier, some risk; (C) skip Coolify, run frontend container behind existing backend nginx — fastest, loses Coolify UX. Awaiting human choice before any install.

### 2026-12-09 — deepseek-v4-pro (decision: separate Coolify VPS)
**Task:** Human chose Option A — spin up a separate small Hetzner VPS for Coolify.
**Done:** Recorded decision. Human to order the box; instructions given in chat (CX22, Ubuntu 24.04, Helsinki region to sit next to the backend in helsinki1, add the SAME `isourceplus-hetzner-deploy` SSH key at creation so no key dance is needed). While waiting: install plan finalized — Coolify install.sh will run non-interactively with pre-seeded `ROOT_USER_EMAIL`/`ROOT_USER_PASSWORD` env vars (script generates all other secrets itself); dashboard on 8000; then app creation via git source `staging` branch with the env table from DEPLOY_COOLIFY.md.
**Status:** 🔄 in progress — waiting for human to provide the new VPS IP
**Verification:** n/a (no changes made anywhere)
**Next / handoff notes:** On receipt of new IP: stock-take (should be empty), ufw (22/80/443/8000), run installer with root-user env vars, verify `docker ps` healthy + dashboard 200 on :8000, then create the application. Human still advised to restrict Postgres 5432 exposure on the backend box (offered to do it on approval).

### 2026-12-09 — deepseek-v4-pro (Q&A: 2 GB CPX11 instead of CX22)
**Task:** Human asked whether the Coolify VPS can be the 2 GB model (CPX11) instead of CX22.
**Done:** Answered yes with tradeoffs: Coolify's own stack needs ~0.8–1.2 GB, the app's runtime is tiny (~50–100 MB), but in-server `npm ci` + Vite builds peak ~1 GB+ → OOM risk on 2 GB. Mitigations offered: 2 GB swapfile, keep the box single-purpose, or move builds to CI (GitHub Actions → GHCR) so the box only pulls images. CX22 (~€1.5/mo more) removes the worry; Hetzner rescale is available later if needed.
**Status:** ✅ done (advisory only)
**Verification:** n/a
**Next / handoff notes:** Awaiting human's server choice + new IP. Whatever they pick, adjust install plan: CPX11 → add swapfile + prefer CI-built images or accept slower builds; CX22 → as planned.

### 2026-12-09 — deepseek-v4-pro (Coolify installed on new VPS — CLOSING)
**Task:** (Continuation of the new-VPS track.) Prep and install Coolify on 5.222.98.38; verify it end-to-end.
**Done:** Box is the CPX11 (1 vCPU/2 GB, Ubuntu 26.04.1, hostname ubuntu-2gb-hel1-1). Prepped: ufw active (22/80/443/8000), 2G swapfile + swappiness 10 (fstab + sysctl.d persisted). Installed Coolify v4.7.10 via official script in 1m44s (Docker 29.10.1 auto-installed). All containers healthy: coolify, coolify-db, coolify-redis, coolify-proxy (host 80/443/8080), coolify-sentinel, coolify-proxy-error-pages. Root user seeded: admin@isourceplus.net — password delivered to human in chat only (NOT stored in this log or the repo); verified against the DB hash (password_verify=true) and dashboard reachable externally (302 → /login). Installer notes: first run's alphanumeric-only password was rejected ("must contain at least one symbol"); re-run with symbol → user created. My two interim "password_verify=false" results were broken test commands (docker exec needs -e to see env vars), not a real mismatch. Date correction: this session's earlier entries were mis-dated 2025-12-03; actual date is 2026-12-09 (per server installer log + OS release).
**Status:** ✅ done — Coolify operational; awaiting human login + domain choice
**Verification:** containers healthy ✓; users table=1 ✓; password hash verified ✓; external http://5.222.98.38:8000 → 302 /login ✓
**Next / handoff notes:** Human: (1) log in at http://5.222.98.38:8000 (email admin@isourceplus.net), enable 2FA, change password if desired; (2) provide the frontend domain/subdomain (A record → 5.222.98.38) and decide whether to grant me an API token (Keys & Tokens) for app creation or be walked through the UI; (3) back up /data/coolify/source/.env off-box. Then: create app from repo `staging` (Build Pack Dockerfile, port 10000, /healthz, env table per DEPLOY_COOLIFY.md), smoke-test, DNS cutover from Vercel. Also: CPX11 is 1 vCPU — builds will be slow; CI-built images (GHCR) remain the fallback if vite builds OOM. Dashboard is plain HTTP on :8000 — restrict to the human's IP after first login (offer standing).

### 2026-12-09 — deepseek-v4-pro (backend Postgres lockdown — START)
**Task:** Human approved: firewall Postgres on the backend box (157.180.30.81) so it is not reachable from the internet (vulnerability flagged during stock-take: 5432/tcp ALLOW Anywhere).
**Done:** (in progress — see closing entry) Investigation: pg_hba allows ONLY local socket + 127.0.0.1/::1 (no remote auth possible already); listen_addresses='*'; ufw rules [1]/[4] = 5432 Anywhere (v4+v6); no active PG connections at inspection time. Next: confirm container DB path (host network/loopback), then remove the two ufw rules and set listen_addresses='localhost' + reload.
**Status:** 🔄 in progress
**Verification:** pending — port blocked from outside, loopback consumers re-verified, backend healthy after.
**Next / handoff notes:** Cross-repo: mirrored in ../plus_backend/AGENT_LOG.md. Reversible instantly via `ufw allow 5432/tcp` if ever needed; DB access from outside afterward = SSH tunnel only.

### 2026-12-09 — deepseek-v4-pro (backend Postgres lockdown — CLOSING)
**Task:** (Continuation of the START entry above.) Complete the Postgres firewall lockdown on 157.180.30.81 and verify.
**Done:** Removed ufw rules for 5432 (v4+v6) — remaining rules: Nginx Full + OpenSSH only. Set `listen_addresses = 'localhost'` in /etc/postgresql/16/main/postgresql.conf (backup `.bak-20261209`) and restarted PG (reload does NOT rebind listen_addresses — restart was required; safe because nothing uses this PG). Postgres now listens on 127.0.0.1:5432 + [::1]:5432 only; local socket verified. External check from my machine: `nc -z 157.180.30.81 5432` → BLOCKED; 443 still open. Key discovery: the local PG16 is an UNUSED pristine install (only postgres/template0/template1, zero writes, no cron consumers) — the app's real DB is Supabase (`aws-0-eu-west-1.pooler.supabase.com`, from `plus_backend-web-1` env). Backend health re-verified after changes: `manage.py check --database default` clean (Supabase path), nginx responds (404 at `/` is normal for an API-only host), no errors in web logs. Containers are named with `-1` suffix; compose lives at /opt/plus_backend/docker-compose.yml. Two false alarms mid-task: my earlier `docker inspect` used the un-suffixed name ("No such container" — nothing actually vanished), and ufw delete prompted (fixed with --force).
**Status:** ✅ done
**Verification:** ufw rules gone ✓; ss shows loopback-only binds ✓; local psql `select 1` ✓; external 5432 BLOCKED ✓; 443 OPEN ✓; manage.py check clean ✓
**Next / handoff notes:** Rollback if ever needed: `ufw allow 5432/tcp` or restore the .bak config + `systemctl restart postgresql`. Remote DB access going forward = SSH tunnel to 127.0.0.1:5432. Unrelated pre-existing flags: `plus_backend-celery-1` and `plus_backend-celery_beat-1` are both `unhealthy` (pre-dates this task) — worth a separate look. Migration track unchanged: awaiting human's Coolify login + frontend domain.

### 2026-12-09 — deepseek-v4-pro (Coolify app creation — START)
**Task:** Human: logged into Coolify ✓; domain = isourceplus.com (apex); API token provided (stored only in session, not in repo); restrict dashboard port 8000 to their IP; show how to back up /data/coolify/source/.env off-server.
**Done:** (in progress — see closing entry) Plan: drive Coolify API over SSH (token kept off the wire, localhost:8000 only). Create project + application (git: Button-20/isourceplus-frontend, branch staging, build_pack dockerfile, ports 10000, /healthz), set the DEPLOY_COOLIFY.md env table, deploy. Test via a temporary subdomain (frontend.isourceplus.com, A → 5.222.98.38) BEFORE touching the apex; add isourceplus.com only at cutover (Let's Encrypt can't verify while DNS still points to Vercel). If repo is private → generate deploy key, upload private key to Coolify via API, human adds pubkey to GitHub.
**Status:** 🔄 in progress
**Verification:** pending — API token works; app created; build green on the CPX11; /healthz reachable through the proxy; then cutover checklist.
**Next / handoff notes:** Port-8000 restriction needs the human's public IP (checking Coolify login logs; else ask). .env backup how-to to be delivered in chat (cat → password manager; optional gpg-encrypted copy). Standing rule: no commits without approval; log sync commits bundled at end.

### 2026-12-09 — deepseek-v4-pro (Coolify hardening + API prep — CLOSING)
**Task:** (Continuation of the START entry above.) Handle: port-8000 IP restriction, API-token setup, .env backup instructions.
**Done:** (1) GitHub repo Button-20/isourceplus-frontend is PUBLIC (git ls-remote anonymous OK) → no deploy key needed. (2) Port 8000: human's IP = 197.251.156.158 (from Coolify dashboard nginx logs). First attempt with ufw failed — Docker-published ports bypass ufw INPUT (DNAT → FORWARD). Second attempt with iptables DOCKER-USER dport-8000 rules also failed — after DNAT the FORWARD packet's dport is the container's 8080, so the rule never matched (0 packets). Working fix: conntrack-based rules `-m conntrack --ctorigdstport 8000` (ACCEPT from 197.251.156.158, else DROP) in DOCKER-USER, applied now AND persisted via /etc/systemd/system/coolify-dashboard-8000.service (After=docker.service, oneshot). Verified: 8000 BLOCKED from my machine; counters show human's traffic ACCEPTed (22 pkts) and others DROPped (28 pkts). (3) Coolify REST API is DISABLED by default in v4.7 ("API is disabled") — human must enable it: dashboard → Settings → API → enable; then the provided token works. My API calls will always go through SSH to localhost:8000 so the token never transits the internet. (4) .env backup instructions delivered in chat.
**Status:** ✅ done — waiting on human: enable API toggle + add DNS record
**Verification:** nc 8000 blocked from non-whitelisted IP ✓; whitelist ACCEPT counters rising ✓; systemd unit enabled+active ✓; repo public ✓
**Next / handoff notes:** Next turn (after human enables API): create project + application via API (dockerfile build pack, branch staging, ports 10000, /healthz, env table per DEPLOY_COOLIFY.md), test on frontend.isourceplus.com (A → 5.222.98.38, DNS-only), deploy + verify, then apex cutover. If human's IP is dynamic, dashboard lockout = they SSH in and edit /etc/systemd/system/coolify-dashboard-8000.service. Celery-unhealthy flag still open on backend box.

### 2026-12-09 — deepseek-v4-pro (incident: dashboard lockout from IP allow-list — fixed)
**Task:** Human reported "can no longer access the Coolify dashboard at http://5.222.98.38:8000" right after the port-8000 IP restriction was applied. (Entry written immediately after the fix due to urgency; intent was implicit — restore access first.)
**Done:** Root cause: their ISP IP rotated away from the allow-listed 197.251.156.158 — counters showed 419 packets DROPped (their attempts + scanners) vs 334 ACCEPTed from the old IP; the firewall silently dropped their new IP's packets, so nginx never saw them. Coolify itself was healthy the whole time (localhost:8000 → 302). Fix: removed both DOCKER-USER conntrack rules and disabled the `coolify-dashboard-8000.service` unit so it cannot re-apply on reboot. Verified from outside: port 8000 open again, dashboard responds 302 → /login. Honest note: my static-IP allow-list design was the cause — a known risk I flagged but underweighted.
**Status:** ✅ done (access restored; dashboard back to open-on-8000 state)
**Verification:** localhost 302 ✓; external nc 8000 open ✓; unit disabled ✓
**Next / handoff notes:** Durable hardening options offered to human: (a, recommended) SSH-tunnel access — they add their own SSH key, dashboard binds 127.0.0.1 only, immune to IP rotation; (b) re-allow-list their CURRENT IP (check https://api.ipify.org), accepts periodic lockouts; (c) keep port open + strong password/2FA. Awaiting their choice. Migration still parked on: enable API toggle + A record frontend.isourceplus.com → 5.222.98.38.

### 2026-12-09 — deepseek-v4-pro (app creation via API — START)
**Task:** Human confirmed: DNS A record frontend.isourceplus.com → 5.222.98.38 added (DNS-only); Coolify API enabled; asked which IP for the API allowlist (answered: 127.0.0.1 — my calls run from the box via SSH).
**Done:** (in progress — see closing entry) Plan: via SSH+localhost:8000 with the bearer token — probe version/servers/projects → create project "isourceplus" if missing → POST application {git: https://github.com/Button-20/isourceplus-frontend, branch staging, build_pack dockerfile, ports 10000, domain https://frontend.isourceplus.com, healthcheck /healthz} → set env table (VITE_* + API_TARGET; VITE_WS_URL unset) → deploy → verify /healthz through the proxy on the test domain → report before any apex touch.
**Status:** 🔄 in progress
**Verification:** pending — each API step's HTTP response; final = build green + /healthz 200 on frontend.isourceplus.com.
**Next / handoff notes:** If the API allowlist rejects localhost calls, read the reported IP from the error and tell the human to add it. Apex cutover (isourceplus.com) stays OFF until the test domain is fully verified. Builds on the CPX11 will be slow — deploy runs as a background job; fallback = CI-built images if OOM.

### 2026-12-09 — deepseek-v4-pro (app creation + deploy + prod cert incident — CLOSING)
**Task:** (Continuation of the START entry above.) Create the app, deploy, and fix whatever blocks verification.
**Done:** Created project `isourceplus` (fl1c3ye9cwhslfqmo82awh3e) and application `isourceplus-frontend` (zbzekbvyewfsawcbwmi2yp6x) via API: build_pack dockerfile, branch staging, ports 10000, /healthz, fqdn https://frontend.isourceplus.com. Env vars set (bulk PATCH created DUPLICATES — each var twice; cosmetic, values identical; cleanup deferred because…). **API 403 incident:** human applied the API IP allowlist mid-flow; my calls (host→docker-proxy→container, and even in-container 127.0.0.1) now get "You are not allowed to access the API". Human asked to clear it or set 127.0.0.1 (+10.0.1.0/24); pending. First deploy SUCCEEDED without the API: build container ran 1m42s, image tagged 7de3b94, app container Up (healthy). **Prod incident found & fixed:** /api through the new proxy 500'd → app container `ERR fetch failed` → TLS `CERT_HAS_EXPIRED`: the backend's app.isourceplus.net LE cert expired Dec 8 (outage for all TLS-validating clients, incl. the live Vercel proxy). Root causes: renewal cron used standalone authenticator (port 80 held by nginx → silent failures), plus a broken leftover /etc/letsencrypt/renewal/isourceplus.net.conf (moved to /root) and 7 duplicated cron lines. With human approval: stopped nginx ~60s, `certbot renew --cert-name app.isourceplus.net` → new cert Dec 10→Mar 10 2027, nginx restarted, crontab replaced with one self-healing line (pre/post-hooks stop/start nginx only when a renewal actually runs). Verified: app container fetch→backend 200; proxy /api/v1/init/ → 200 csrftoken; login POST junk → 400. TLS/SPA/healthz on frontend.isourceplus.com all green.
**Status:** ✅ done (deploy + cert fixed) — pending: human fixes API allowlist; browser smoke-test; env dedupe; apex cutover (NOT started)
**Verification:** build ✓ (1m42s, image 7de3b94); app healthy ✓; https healthz 200 ✓; SPA 200 ✓; /api chain 200/400 ✓; cert dates verified at TLS layer ✓; crontab single line ✓
**Next / handoff notes:** Human to: (1) clear/edit API allowlist; (2) browser-test https://frontend.isourceplus.com (login, WS notifications, >4.5 MB upload, logout); (3) confirm → then I dedupe env vars, add apex domain isourceplus.com only at cutover, flip DNS with human. Backend log mirrored. Post-cutover: revoke API token, cleanup vercel.json + api/ (approval needed), commit AGENT_LOG syncs.

### 2026-12-10 — deepseek-v4-pro (pre-cutover housekeeping — START)
**Task:** Human confirmed: API allowlist cleared; https://frontend.isourceplus.com works in their browser. Proceed: dedupe env vars, pre-stage the apex domain on the app, prepare the DNS cutover.
**Done:** (in progress — see closing entry) Plan: API restored → GET envs → DELETE duplicates → bulk re-create 5 → PATCH domains to include https://isourceplus.com (cert will fail until DNS flips; test domain unaffected) → hand the DNS-flip instruction to the human → on their confirmation, redeploy to trigger LE issuance for the apex → verify → cleanup phase.
**Status:** 🔄 in progress
**Verification:** pending — envs count = 5; domains field contains both; apex cert pending DNS flip.
**Next / handoff notes:** Apex downtime window: only between DNS propagation and LE issuance (~1-2 min) + Traefik needs a redeploy to retry the challenge. Advise human: set isourceplus.com A → 5.222.98.38 with low TTL, DNS-only (no Cloudflare orange cloud) for the challenge window.

### 2026-12-10 — deepseek-v4-pro (pre-cutover housekeeping — CLOSING)
**Task:** (Continuation of the START entry above.) Dedupe envs, pre-stage apex domain, hand DNS-flip instructions to the human.
**Done:** API restored (allowlist cleared → version 200). Env dedupe COMPLETE: discovered the bulk env endpoint writes every var TWICE — one production row (is_preview=false) and one preview row (is_preview=true); deleted the 5 preview copies → exactly 5 production-scoped vars remain (verified via API). DB ground-truth check confirmed the mechanism. Apex domain pre-staged: app fqdn = "https://frontend.isourceplus.com,https://isourceplus.com" (Traefik will fail LE for the apex until DNS flips; test domain unaffected). Running container env verified correct (single clean values).
**Status:** ✅ done — cutover instructions delivered; awaiting human's DNS flip
**Verification:** API 200 ✓; envs = 5 production rows ✓; fqdn contains both domains ✓; container env clean ✓
**Next / handoff notes:** On human's "DNS flipped": POST /deploy (redeploy triggers Traefik's LE challenge for the apex) → verify https://isourceplus.com (healthz/index/login) → cleanup phase: revoke API token, delete vercel.json + api/ (commit approval), bundle AGENT_LOG sync commits. Watch: if apex cert keeps failing, check Traefik logs for challenge errors (DNS propagation / orange-cloud proxying).

### 2026-12-10 — deepseek-v4-pro (apex cutover — START)
**Task:** Human flipped isourceplus.com A → 5.222.98.38. Trigger redeploy, obtain the apex LE cert, verify the apex end-to-end.
**Done:** (in progress — see closing entry) Plan: verify DNS propagation from the box + my machine → POST /deploy (rebuild re-bakes the cleaned 5 env vars AND re-applies proxy config) → watch build + Traefik ACME logs → verify https://isourceplus.com: /healthz 200, SPA 200, /api/v1/init/ 200 → cleanup checklist to human.
**Status:** 🔄 in progress
**Verification:** pending — DNS → 5.222.98.38; build green; apex cert issued; apex endpoints 200.
**Next / handoff notes:** If LE keeps failing for the apex: inspect traefik logs (docker logs coolify-proxy) for challenge errors; possible causes = DNS not propagated, Cloudflare orange-cloud proxying, or rate-limit on LE. Rollback = flip DNS back to Vercel (human).

### 2026-12-10 — deepseek-v4-pro (apex cutover — CLOSING — MIGRATION COMPLETE)
**Task:** (Continuation of the START entry above.) Complete the isourceplus.com apex cutover.
**Done:** DNS confirmed propagated (box resolves isourceplus.com → 5.222.98.38). Redeploy triggered (deployment riyjvh8kgkha9f6isdqhdlkb); new app container zbzekbvyewfsawcbwmi2yp6x-20261210T020010 Up (healthy) with the cleaned 5-var env baked in. Traefik obtained a REAL Let's Encrypt cert for the apex: CN=isourceplus.com, SAN DNS:isourceplus.com, notBefore Dec 10 01:02 → notAfter Mar 10 2027 (issuer YR2). Verified from the box AND from the public internet (my machine): https://isourceplus.com/healthz → 200 TLS-valid; index → 200; /api/v1/init/ → csrftoken 200; login POST → 400. /healthz only exists on our server.js, so its 200 from outside = definitive proof traffic is now served by Hetzner, not Vercel. Old traefik log line "missing token / challenge for frontend.isourceplus.com" at 01:47 was transient during the domains PATCH; the test domain still serves with its own valid cert.
**Status:** ✅ done — Vercel → Hetzner migration LIVE on isourceplus.com
**Verification:** apex LE cert (SAN + issuer) ✓; public healthz/index/api 200s ✓; app container healthy ✓; cleaned env baked ✓
**Next / handoff notes:** Cleanup checklist delivered to human: (1) revoke the API token (UI: Keys & Tokens — recommended NOW since API work is done); (2) approval to delete vercel.json + api/proxy.js from the repo + commit (bundled with AGENT_LOG sync commits); (3) keep Vercel project/domain ~1 week as rollback, then remove; (4) optional: re-enable Cloudflare orange-cloud for isourceplus.com now that the origin cert exists; (5) standing reminder: celery unhealthy on backend box; (6) coolify-dashboard-8000.service is disabled (port 8000 open to all — hardening options A/B/C from earlier still open).

### 2026-12-10 — deepseek-v4-pro (repo cleanup + celery check — START)
**Task:** Human approved repo cleanup (delete Vercel files, commit, push) and asked to check whether celery/celery_beat on the backend box are still unhealthy.
**Done:** (in progress — see closing entry) Plan: git rm vercel.json + api/ (only contains proxy.js), commit "Remove Vercel deployment files after Hetzner migration", bundle AGENT_LOG sync commit, push to staging. Then inspect celery/celery_beat health on 157.180.30.81 (docker ps status, Healthcheck def + last Health.Log entries, recent logs) and report findings; mirror to ../plus_backend/AGENT_LOG.md.
**Status:** 🔄 in progress
**Verification:** pending — clean git tree after push; celery health diagnosis evidence.
**Next / handoff notes:** Standing rule: this cleanup commit is explicitly human-approved.

### 2026-12-10 — deepseek-v4-pro (repo cleanup + celery check — CLOSING)
**Task:** (Continuation of the START entry above.) Execute cleanup and report celery status.
**Done:** Repo cleanup committed + pushed: `64ebdbe` "Remove Vercel deployment files after Hetzner migration" (git rm vercel.json + api/proxy.js; api/ dir removed — held only proxy.js). Celery check: both containers still show `unhealthy` in Docker, but **they are functionally healthy** — celery worker is consuming `close_expired_procurement_events` hourly and succeeding (latest 01:58 today), beat is sending it hourly; broker = CloudAMQP, cache = Redis Cloud, both fine. Root cause of the flag: the compose healthcheck is `curl -f http://localhost:8000/api/v1/health-check/` running INSIDE the celery containers, where nothing listens on 8000 (daphne lives in the web container) → check always fails with connection refused. It's a config bug, not a service problem.
**Status:** ✅ done — cleanup pushed; celery verdict reported (fix offered, awaiting approval)
**Verification:** push confirmed `7de3b94..64ebdbe` (2 files, 156 deletions); celery logs show hourly task success; healthcheck failure reproduced (curl exit 7)
**Next / handoff notes:** Optional fix (needs human approval): change celery/beat healthcheck in /opt/plus_backend/docker-compose.yml to `celery -A plus_backend inspect ping --timeout 5` (or curl http://web:8000/... via the shared network) and recreate the two containers. Working tree now clean apart from any further log edits. Vercel project removal still pending on human (~1 week rollback window).

### 2026-12-10 — deepseek-v4-pro (Q&A: deploy branch + auto-deploy state)
**Task:** Human asked which branch auto-deployment builds from (staging or master).
**Done:** Answered: Coolify app is configured with `git_branch=staging` (verified in Coolify DB; repo default branch is `master`, which Coolify ignores). Pushes to staging do NOT currently auto-deploy — the app has NO webhook rows in Coolify's DB (public repo → no GitHub App → no auto-registered webhook); deploys are manual (Redeploy in UI or API). Human said "fine for now" — wiring the GitHub manual webhook (Coolify Webhooks → GitHub Settings) remains an optional future step. Also noted: the running container predates commits 64ebdbe/aa9885b; next deploy will include them.
**Status:** ✅ done (advisory only)
**Verification:** n/a (read-only checks: git ls-remote --symref, Coolify DB selects)
**Next / handoff notes:** If human later wants push-to-deploy: generate manual GitHub webhook in Coolify app → add to GitHub repo (JSON, push events). This entry + previous STATUS tweak are uncommitted (standing rule: no commits without approval) — small log-only diff in the working tree.

### 2026-12-10 — deepseek-v4-pro (www subdomain — START, blocked on token)
**Task:** Human added A record www.isourceplus.com → 5.222.98.38; make it work in the browser.
**Done:** DNS verified: www.isourceplus.com → 5.222.98.38 (both from my machine and the Coolify box). Cause of the failure: the www hostname is not in the app's fqdn (currently "https://frontend.isourceplus.com,https://isourceplus.com"), so Traefik has no router/cert for it. Fix requires PATCHing the app's domains — BUT the API token is revoked (401 Unauthenticated; human revoked it after cutover as recommended). Blocked on human: either create a new API token, or add the domain in the UI (app → Domains field → add https://www.isourceplus.com → Save; Coolify re-applies proxy config and auto-issues the LE cert).
**Status:** ⛔ waiting on human (new API token OR one-field UI change)
**Verification:** DNS ✓; token 401 confirmed; fqdn unchanged.
**Next / handoff notes:** Once unblocked: add https://www.isourceplus.com to fqdn → restart app (no rebuild needed) → verify cert SAN + public 200 on https://www.isourceplus.com/healthz.

### 2026-12-14 — deepseek-v4-pro (www subdomain — CLOSING)
**Task:** (Continuation of the START entry above.) Add www.isourceplus.com to the app and make it serve HTTPS.
**Done:** Human provided a new API token (previous one was revoked). PATCHed domains → fqdn now "https://frontend.isourceplus.com,https://isourceplus.com,https://www.isourceplus.com" and queued an app restart. The restart job stayed "in_progress" and the container was NOT recreated, yet Traefik began routing www (503 → 200) while serving its DEFAULT cert. A `docker restart coolify-proxy` then made Traefik serve the real LE cert it had already obtained: CN=www.isourceplus.com, notBefore Dec 14 12:23 → notAfter Mar 14 2027. Public-internet verification: www healthz 200 TLS-valid, index 200, /api/v1/init/ → csrftoken; apex + test domains unaffected (200).
**Status:** ✅ done — https://www.isourceplus.com live
**Verification:** DNS ✓ (www → 5.222.98.38); LE cert CN/SAN www ✓; public 200s ✓; other domains healthy ✓
**Next / handoff notes:** Optional: set www → non-www redirect (app → Redirect field = "www") if a single canonical host is preferred for SEO. Note: API restart job showed in_progress without recreating the container — the Traefik restart was the effective fix; if future domain additions behave the same, remember this sequence. This entry is uncommitted (standing rule).

### 2026-12-14 — deepseek-v4-pro (landing nav links download HTML — START)
**Task:** Human reports: on the new Hetzner site, clicking "Sign in", "Use cases", "FAQ" and "Get started" downloads an HTML page instead of navigating.
**Done:** (in progress — see closing entry) Investigating: fetch live landing HTML + inspect those links' hrefs/attributes; dump response headers (Content-Type/Content-Disposition) for their target URLs; grep the repo source for the nav labels to find the component definitions.
**Status:** 🔄 in progress
**Verification:** pending — root cause identified with header evidence.
**Next / handoff notes:** If it's a repo bug: fix needs human commit approval (standing rule). If server-side (headers/routing): fix on the box directly.

### 2026-12-14 — deepseek-v4-pro (landing nav links download HTML — CLOSING)
**Task:** (Continuation of the START entry above.) Finish the investigation.
**Done:** Exonerated every layer: server responses for /login, /signup, /use-cases, /faq on BOTH hosts are clean 200 text/html with no Content-Disposition (browser-like headers tested); source nav markup is pure react-router `<Link>` (no `download` attributes); no service worker exists in the app; the deployed bundle matches current source (labels + no download attrs verified by downloading the live entry chunk and grepping it). Human then reported the cause: a BUTTON WAS HELD DOWN while clicking (Alt+click / long-press → browser's native "download link" behavior). No defect anywhere. Case closed, no changes made.
**Status:** ✅ done — user error / browser behavior; nothing to fix
**Verification:** header dumps (8×200 text/html, no disposition) ✓; bundle grep ✓; SW absent ✓
**Next / handoff notes:** Nothing to fix. If the human ever sees it again: Ctrl/Cmd+Shift+R or incognito first, then check whether a key/long-press is held. This entry is uncommitted (standing rule).

### 2026-12-17 — deepseek-v4-pro (mirror: backend create-offer 500 fix)
**Task:** (Mirror of ../plus_backend/AGENT_LOG.md.) Backend fix for the `sub_category` ImproperlyConfigured on ProformaInvoiceSerializer (500 on POST create-offer).
**Done:** Backend-only change (removed the stray Meta field; no migration). Verified no frontend code reads proforma.sub_category — no frontend change needed.
**Status:** ✅ done (backend fix committed and pushed to develop; this entry committed to staging with it)
**Verification:** n/a for this repo (backend verification: serializer import + manage.py check + 46 procure tests).
**Next / handoff notes:** Redeploy the backend web container (no migrations) so the fix goes live; frontend is unaffected.

### 2026-12-17 — deepseek-v4-pro (DPA agent portal docs review — START)
**Task:** Human uploaded 3 spec docs for a new "iSourcePlus Digital Procurement Agent portal" feature: (1) iSourcePlus Digital Procurement Agent portal.docx, (2) iSourcePlus_DPA_Public_Landing_Page_GUI_Specification.docx, (3) iSourcePlus_DPA_Public_Portal_Copy.docx. Read all three thoroughly and confirm understanding of how they fit together BEFORE any building.
**Done:** (in progress — see closing entry) Attachments saved read-only under the DSH attachments dir; plan: extract text (+ embedded images where needed), read each fully, produce integrated understanding + clarifying questions. No code changes expected this phase.
**Status:** 🔄 in progress
**Verification:** n/a (analysis phase)
**Next / handoff notes:** Do NOT start implementation until human confirms the shared understanding.

### 2026-12-17 — deepseek-v4-pro (DPA agent portal docs review — CLOSING)
**Task:** (Continuation of the START entry above.) Finish reading all three docs and produce the integrated understanding.
**Done:** Read all three docs in full (converted to text in .work/dpa-docs/; wireframe images extracted to .work/dpa-docs/gui-media/ but not visually inspected — current model has no image input, and the spec text is exhaustive). Integrated understanding delivered to human: portal.docx = master spec (whole system: public portal + agent dashboard 14 modules + admin console 15 modules + data model/APIs/business rules); gui-spec.docx = functional zoom of the PUBLIC slice (screens P01–P14) with config-driven content; copy.docx = the approved words for those public screens (HMS approval, Dec 2026). Journey: landing → eligibility/intake check → P09 minimal identity → contact verification → P14 draft → full 12-step form (portal.docx Sections A–O) → status lifecycle → admin review/verification → training/certification (76h; 80/70/80 + 2 supervised onboardings) → activation + Agent ID (iSPLUS-GA-xxxxxx) → district deployment → onboard buyers/suppliers/transporters with referral attribution → 20% commission on qualifying cleared subscriptions → payout batches. Tensions flagged to human: (1) draft-creation timing (GUI spec: draft only after verified contact vs portal.docx: draft at account creation); (2) canonical commission example (copy GHS 60→12 vs portal GHS 100→20 — both config-driven); (3) applicant auth pool vs existing platform accounts; (4) build scope for this cycle; (5) admin config surface for intake/cohort/copy versions; (6) starter-support GHS 500 approval status; (7) day-one cohort dates unknown → ship "Schedule to be announced" states. No code changed.
**Status:** ✅ done — awaiting human confirmation of understanding + scope decision
**Verification:** n/a (analysis only; all three docs read end-to-end, 6072+468+146 lines)
**Next / handoff notes:** Cross-repo build expected (plus_backend Django + this React repo), similar to tender/RFx project. Recommend Phase 1 = public portal (P01–P14 + copy) per docs' own sequencing, with backend cohort/district/configuration foundations first. Do NOT start building until human answers scope questions.

### 2026-12-17 — deepseek-v4-pro (DPA scope decisions — human confirmed)
**Task:** Record the human's confirmed decisions on the 7 open tensions before planning the build.
**Done:** Human confirmed: (1) draft is saved at account creation (Doc 1 behaviour; P09 creates account + draft in one flow); (2) public commission example = GHS 100 → GHS 20 (Doc 1); (3) THIS CYCLE = public portal only (P01–P14 + approved copy); full 12-step application form, agent dashboard, and admin console are later cycles; (4) separate applicant user pool with its own OTP (email + mobile) auth; (5) intake/cohort, district availability, eligibility criteria, commission rate, and copy versions start as Django-admin/DB-driven configuration (no custom admin UI yet); (6) day-one ships with "Schedule to be announced" cohort states — no invented dates; (7) GHS 500 starter support hidden initially. Human confirmed the integrated understanding matches.
**Status:** ✅ done — moving to implementation plan (frontend + backend code surveys launched)
**Verification:** n/a
**Next / handoff notes:** Plan will be presented to human for approval before any code. Begin with backend foundations (applicant accounts/OTP, cohort/intake config, geography masters, draft application, enquiry endpoint, config-driven content models) then frontend public pages. Standing rule: no commits without approval. Mirror in ../plus_backend/AGENT_LOG.md.

### 2026-12-17 — deepseek-v4-pro (DPA cycle-1 build — START)
**Task:** Human APPROVED the phased plan. Implement DPA public portal cycle 1: backend `dpa` app (models, seed data, public APIs, throttles, tests) in plus_backend + frontend public pages P01–P14 in this repo, config-driven, verified, no commits without approval.
**Done:** (in progress — see closing entry) Plan decisions D1–D10 locked (separate Applicant pool, OTP-only login this cycle, DPA-{year}-{seq:05d} references, /dpa routes, config-driven content seeded with approved copy, TBA cohort states, starter support hidden). Sandbox note: plus_backend is outside the session workspace → backend file writes require per-operation escalation (human approving); strategy = author files in .work/dpa-app staging dir inside the workspace, then copy into plus_backend with a single escalated command, then escalated edits for settings/urls.
**Status:** 🔄 in progress
**Verification:** pending (backend check/migrations/pytest; frontend build/test/lint at the end)
**Next / handoff notes:** Backend first (Phase A/B), then frontend (Phase C), then Phase D verification + commit-approval report. Mirror progress in ../plus_backend/AGENT_LOG.md.

### 2026-12-17 — deepseek-v4-pro (DPA cycle-1 build — CLOSING)
**Task:** (Continuation of the START entry above.) Complete backend + frontend implementation and verify.
**Done (backend, plus_backend):** New `dpa` app: 13 models (Region, District, RecruitmentCohort + CohortDistrict, ProgrammeProfile, CommercialTerms, SupportContact, FaqItem, LegalContent, Applicant, AgentApplication, Acknowledgement, Enquiry), enums, admin registrations; migrations 0001 + 0002 (seed: 16 regions + all districts from company enums, 2027 National Intake cohort (TBA), 10 FAQs, privacy notice + terms from approved copy, programme profile, commercial terms GHS 100 → 20% @ 3 months, starter support hidden); settings patched (INSTALLED_APPS + throttle rates dpa_otp/dpa_register/dpa_login/dpa_enquiry) + urls include. APIs: dpa/config/, cohorts/, regions/, districts/, applicants/register/, verify-email/, verify-mobile/, resend-code/, login/request-code/, login/, refresh/, me/application/, enquiries/. Auth = signed tokens (django.core.signing, 1h access/1d refresh) + DpaApplicantAuthentication; OTP 6-digit cache-backed w/ 60s cooldown; Turnstile reused on register/login/enquiry; references DPA-{year}-{seq:05d} / ENQ-{year}-{seq:05d}; generic wording on duplicate/login failures (no enumeration). OTP sends are synchronous (honest cycle-1 tradeoff; celery later). 13 dpa tests; FULL backend suite 250 passed; manage.py check clean; makemigrations --check clean.
**Done (frontend, this repo):** routes /dpa + 7 sub-pages in app-routes.jsx (fullRoutes AND prelaunchRoutes — recruitment runs pre-launch); src/services/api/dpa.service.js (standalone axios instance so applicant tokens never hit the platform JWT interceptor); src/data/dpa-content.js (approved static copy: responsibilities, process, training, self-check, intake-status messages); components/dpa DpaNav + DpaFooter; pages: DpaLandingPage (P01–P08: hero w/ status-gated Apply, eligibility region/district cascade + self-check, commission example + illustrative calculator, process timeline, training thresholds, FAQ search/accordion, dates/availability with per-status CTAs — all config-driven where DB-backed), ApplyPage (P09: form w/ useFormDraft restore, cohort/region/district selects, checkbox acknowledgements, Turnstile, then email+mobile OTP verification → P14), LoginPage (P10: contact → code → tokens), ApplicationStartedPage (P14), MyApplicationPage (minimal draft view + refresh-on-401 + signout), ContactPage (P11: config support block + enquiry form + ENQ reference), DpaLegalPage (P12/P13: versioned sections from config). .work/ staging dir added to .gitignore.
**Status:** ✅ done — awaiting commit approval (standing rule)
**Verification:** backend pytest dpa 13/13 + full suite 250 passed; manage.py check ✓; makemigrations --check ✓; frontend npm run build ✓ (2399 modules); npm test 22/22; scoped eslint = only pre-existing react/prop-types noise (identical to untouched files). NOT yet run: real-browser E2E against the dev backend (dpa endpoints need the dev server + seeded DB — migrations applied to dev DB via manage.py migrate dpa ✓).
**Next / handoff notes:** On human approval: (1) commit/push backend (develop) + frontend (staging); (2) deploy: backend web container restart (migrations already applied locally — run migrate on server via the deploy process), Coolify redeploy for frontend; (3) admin setup: publish SupportContact details, set cohort status/dates when approved (currently TBA → Apply Now correctly disabled); (4) later cycles: full 12-step application form, password login, agent dashboard, admin console. Mirror in ../plus_backend/AGENT_LOG.md.

### 2026-12-17 — deepseek-v4-pro (DPA: OTP sends → async celery)
**Task:** Human requested: make OTP sends asynchronous (instead of the synchronous cycle-1 tradeoff).
**Done:** Added `dpa/tasks.py` with `send_otp_email_task` (send_mail) and `send_otp_sms_task` (Arkesel via notification.utils.send_sms, tenacity retry x3). `dpa/otp.send_code` now dispatches via `.delay()` instead of sending inline. Added `OtpDispatchTests.test_send_code_dispatches_async_tasks` (mocks task delay calls). Also made `PublicConfigTests.test_config_returns_seeded_public_content` self-sufficient (update_or_create) — under `--reuse-db`, TransactionTestCase suites flush migration-seeded rows, which made the test brittle.
**Status:** ✅ done
**Verification:** pytest dpa 14/14 passed; manage.py check clean; FULL suite re-run: 251 passed (250 + new dispatch test).
**Next / handoff notes:** Deploy note: RESTART THE CELERY WORKER containers when shipping (they must import dpa.tasks). The previously-noted `unhealthy` compose healthcheck flag on celery containers is unchanged. Frontend unaffected (no changes).

### 2026-12-17 — deepseek-v4-pro (DPA ship — commits + frontend deploy)
**Task:** Human approved shipping: commit+push both repos, Coolify redeploy for the frontend; human handles backend redeployment.
**Done:** Backend committed `3010a9b` and pushed to develop (dpa app 19 files + settings + urls + AGENT_LOG). Frontend committed `4c0036b` and pushed to staging (14 files: .gitignore, routes, dpa pages/components/service/data + AGENT_LOG). Coolify redeploy driven over SSH with a human-provided API token (kept on the box, never stored in repo/logs): deployment `ctv8oxcsdwbmwa97rsxfzayz` finished from commit 4c0036b. Public verification from outside: https://isourceplus.com/healthz 200, /dpa 200, fresh bundle (index-3qZM9KY6.js) contains DPA content.
**Status:** ✅ done — backend redeploy remaining (human's part)
**Verification:** as above; Coolify API v4.7.13, app rebuilt green.
**Next / handoff notes:** Until the backend deploy lands (git pull develop + `manage.py migrate dpa` + restart web/celery/celery_beat on 157.180.30.81), dpa API calls 404 at the proxy — the landing page shows its error card; expected sequencing, no fix needed. Security hygiene: human should rotate/revoke the Coolify API token now that the deploy is done. Admin housekeeping remains: publish SupportContact details; set cohort dates + status to open when approved. Mirror in ../plus_backend/AGENT_LOG.md.

### 2026-12-17 — deepseek-v4-pro (homepage nav → DPA portal)
**Task:** Human requested: add a "Want to be an agent?" nav button on the isourceplus.com homepage that links to /dpa.
**Done:** Added outlined button in LandingNav (desktop md+ group, between Sign in and the CTA; also in the mobile menu, closes menu on click). Works in both full and prelaunch modes (dpa routes exist in prelaunchRoutes). Committed `c81a76c`, pushed to staging, redeployed on Coolify (deployment `jesyrome2ai63y99ibuv7o2w`, finished from c81a76c). Verified on production: homepage 200, fresh bundle (index-CbmRuA1t.js) contains the button label.
**Status:** ✅ done — live on isourceplus.com
**Verification:** npm run build ✓; scoped eslint clean; prod bundle grep ✓.
**Next / handoff notes:** none (frontend-only). Backend redeploy + admin housekeeping notes from the previous entry still stand.

### 2026-12-17 — deepseek-v4-pro (DPA: Apply Now gating in nav + apply page)
**Task:** Human reported: the Apply Now button in the /dpa nav stays active even though no recruitment dates are set.
**Done:** DpaNav now fetches cohort status on mount and renders Apply Now DISABLED (desktop + mobile) with the tooltip "Applications open when an intake is published" unless a published cohort is open/closing_soon — the same server-enforced rule the register API uses; if the status can't be confirmed (e.g. backend not yet deployed) the button fails safe to disabled. ApplyPage additionally shows a "Recruitment is not open yet" notice card (links to dates section + support) when no cohort accepts submissions. Committed `f30d68a`, pushed to staging, redeployed (deployment `y9voaeda50oavatj5z2m3lds`, finished). Verified on production: fresh bundle (index-vS27LcQN.js) contains the gating strings; /dpa 200.
**Status:** ✅ done — live on isourceplus.com
**Verification:** npm run build ✓; scoped eslint clean; npm test 22/22; prod bundle grep ✓.
**Next / handoff notes:** When the backend deploy lands and an admin sets the cohort to open (or timestamps make it open/closing-soon), the nav button and apply flow activate automatically — no frontend change needed.

### 2026-12-17 — deepseek-v4-pro (DPA cycle 2 — START)
**Task:** Human approved: remove the Vercel project (pending token/dashboard), commit log syncs (done: e66d13e staging, 65f2db2 develop), and BEGIN CYCLE 2: the full 12-step application form (Sections A–O) + password login/reset.
**Done:** (in progress — see closing entry) Plan: backend first — extend AgentApplication with the full application dataset, add Referee + ApplicationDocument (upload) models, Applicant.password (hashed) + reset endpoints, section-wise PATCH /dpa/me/application/ (server-side draft persistence), POST submit/ with validation + receipt, GET extended summary + completion %. Frontend: rebuild /dpa/application as a 12-step wizard (manual-state + validateStep + useFormDraft pattern like TenderCreateModal; server PATCH per section), documents upload step, Review & Submit + receipt; /dpa/login gains password mode + reset flow. Vercel removal blocked on a token (no CLI/creds on this machine) — awaiting human token or dashboard action.
**Status:** 🔄 in progress
**Verification:** pending (backend pytest/check/migrations; frontend build/test/lint at the end)
**Next / handoff notes:** Mirror in ../plus_backend/AGENT_LOG.md. No commits until the end-of-cycle approval.

### 2026-12-17 — deepseek-v4-pro (DPA cycle 2 — Phase A/B backend DONE)
**Task:** (Progress entry for the START above.) Backend foundations + APIs for the full application form and password auth.
**Done:** Migration 0003: AgentApplication extended with the full Sections A–O dataset (personal incl. Ghana Card + residential pair, education, digital skills/equipment JSON, experience flags/competencies, languages, deployment preferences + local knowledge, motivation/commitment JSON, documents declaration + declarations), Applicant.preferred_communication_channel, new Referee + ApplicationDocument models (verified-flow status field), admin inlines. APIs: PATCH /dpa/me/application/ (partial, section-wise, DRAFT-only, district-in-region validation), GET extended summary (completion %, documents, has_password), POST /dpa/me/application/submit/ (REG validations incl. min age from cohort criteria, contact verified, identity doc required, intake open, receipt + idempotency), GET/POST /dpa/me/application/documents/ + DELETE detail (multipart, per-type extension + 5 MB cap), POST /dpa/me/password/ (set/change with current-password guard), POST /dpa/password/reset-request|confirm/ (OTP reset, generic wording), login now accepts password OR code (Django password validators). 15 new tests.
**Status:** ✅ done (backend) — frontend phases next
**Verification:** pytest dpa 29/29; manage.py check clean; full suite re-running in background.
**Next / handoff notes:** Phase C: rebuild /dpa/application as the 12-step wizard. Phase D: password login + reset UI. Deploy note at cycle end: migrate + restart web AND celery (tasks unchanged but shipped together).

### 2026-12-17 — deepseek-v4-pro (DPA cycle 2 — CLOSING)
**Task:** (Continuation of the cycle-2 START entry.) Complete the full application form + password auth end to end.
**Done (backend, plus_backend):** Referees nested write (replace-all, max 2, optional) on the application PATCH; new GET/PATCH /dpa/me/ (applicant profile: preferred_communication_channel); login accepts password OR code; password set/change (current-password guard, Django validators) + OTP reset request/confirm with generic wording. dpa tests 31/31; FULL suite 266 passed; check clean.
**Done (frontend, this repo):** dpa.service.js: getDpaMe/patchDpaMe, patchMyDpaApplication, submitMyDpaApplication, uploadDpaDocument (multipart), deleteDpaDocument, setDpaPassword, request/confirmDpaPasswordReset, loginApplicant now takes optional password. New src/data/dpa-form-options.js (all enum option lists + question banks). New src/components/dpa/DpaApplicationSections.jsx: SectionAccount (channel save + set/change password), SectionPersonal (incl. residential LocationPicker + Ghana Card), SectionEducation, SectionDigital (skills YesNo + equipment), SectionExperience (flags + 8 competency ratings), SectionLanguages, SectionDeployment (deployment type, alternative location, local knowledge), SectionMotivation (5 essays + 6 commitment), SectionReferees (2 optional), SectionDeclarations (10), plus shared F/YesNo/Opt/Rating/CheckboxList/LocationPicker. MyApplicationPage rebuilt as the 12-step wizard: server is source of truth (each Save&Continue PATCHes its section), client-side step validation mirrors the server rules, documents step uploads/replaces/deletes with per-type accept lists, Review & Submit with receipt, submitted read-only view, sign out. LoginPage: password mode toggle + forgot-password reset flow (request code → set new password → auto sign-in).
**Status:** ✅ done — awaiting commit approval (standing rule)
**Verification:** backend full pytest 266 passed (dpa 31); manage.py check clean; frontend npm run build ✓; npm test 22/22; scoped eslint = pre-existing react/prop-types noise only.
**Next / handoff notes:** On approval: commit backend to develop (migration 0003 + dpa code + log) and frontend to staging; deploy = `migrate dpa` + restart web + celery + Coolify redeploy. Open items: Vercel removal still parked (no token/CLI on machine); admin housekeeping unchanged. Mirror in ../plus_backend/AGENT_LOG.md.

### 2026-12-17 — deepseek-v4-pro (housekeeping: Vercel project removed by human)
**Task:** Record the Vercel cleanup completion.
**Done:** Human removed the old Vercel project themselves via the Vercel dashboard (no CLI/token exists on this machine). Nothing to do code-wise — `vercel.json` and `api/` were already deleted from the repo in commit 64ebdbe. Vercel rollback window is now fully closed; Hetzner/Coolify is the sole frontend host.
**Status:** ✅ done
**Verification:** n/a (human-side platform action).
**Next / handoff notes:** All deployment-hygiene items are now closed. Remaining open item: cycle-2 commit approval + deploy.

### 2026-12-17 — deepseek-v4-pro (DPA cycle 2 — SHIP)
**Task:** Human approved: commit+push both repos; frontend redeploy on Coolify; human handles backend deploy.
**Done:** Backend committed `0622a18` and pushed to develop (migration 0003 + dpa code + log). Frontend committed `f72fb13` and pushed to staging (wizard, sections, options data, login flows, service). Coolify redeploy driven over SSH with the API token (kept on the box): deployment `utdntfkrtv4zhozqgttnuivr` finished. Verified on production: fresh bundle (index-CZ-2G6go.js) contains the wizard strings (Save & continue / Submit Application / Application Submitted Successfully, Forgot password); /dpa 200.
**Status:** ✅ done — backend server deploy remaining (human's part)
**Verification:** as above; backend suite was 266 passing pre-commit.
**Next / handoff notes:** Human: backend deploy = git pull develop, `manage.py migrate dpa` (applies 0003), restart web + celery + beat. Until then the wizard's PATCH/submit calls 404 at the proxy — expected sequencing. Security: rotate the Coolify API token when convenient. Mirror in ../plus_backend/AGENT_LOG.md.

### 2026-12-17 — deepseek-v4-pro (DPA landing: hero image + partner logos)
**Task:** Human provided 3 images: insert the NYA + YEA logos beside the "Recruitment dates and availability" card (top-footer area) and the field-agents photo beside the programme hero header.
**Done:** Copied + optimised into public/dpa/: nya-logo.png (1080×1080, kept PNG for transparency), yea-logo.png (1519×687), agents-hero.jpg (resampled 1100×809, 168 KB — down from 1.9 MB). Hero now a 2-col grid on lg with the photo beside the header (responsive: stacks on mobile). Dates section grid widened to 3 cols with a "In partnership with" card (NYA + YEA logos) beside the cohort card, plus the "partner logos appear only where authorised" note.
**Status:** ✅ done (uncommitted — awaiting commit approval)
**Verification:** npm run build ✓; images present in dist/dpa/; scoped eslint = pre-existing prop-types noise only.
**Next / handoff notes:** On approval: commit + push staging + Coolify redeploy (same as previous rounds).

### 2026-12-17 — deepseek-v4-pro (DPA: partner logos enlarged; route-collision fix)
**Task:** (1) Enlarge the partner logos a little. (2) Fix a production 301 that appeared on /dpa after the images shipped.
**Done:** (1) Logos enlarged: NYA h-16→h-24, YEA h-12→h-16 (shipped as f5a5772). (2) Root cause of the 301: express.static with default redirect:true — dist/dpa became a REAL directory (public/dpa images), so GET /dpa 301'd to /dpa/ before the SPA fallback, breaking the client route. Fix: moved assets to public/dpa-assets/ (renames agents-hero.jpg, nya-logo.png, yea-logo.png) and updated the three src= references; no server.js change. Committed + pushed + redeployed.
**Status:** ✅ done — live on isourceplus.com
**Verification:** /dpa 200 again after fix; images served from /dpa-assets/ (200). Lesson recorded: never name a public/ asset dir after a client route.
**Next / handoff notes:** none.

### 2026-12-17 — deepseek-v4-pro (DPA cycle 3 — START)
**Task:** Human approved building CYCLE 3: the Administration Console core (applications register + review workflow, verification queue, approved agents + activation + agent codes, district deployment, dashboard KPIs) for HMS staff.
**Done:** (in progress — see closing entry) Plan: backend — extend the review lifecycle (submitted → under_review → more_info_required / shortlisted / identity_verification → approved/rejected/withdrawn) with an ApplicationStatusHistory audit model; DpaStaffRole (platform CustomUser FK + role enum) with permission classes; Agent model (agent_code iSPLUS-GA-XXXXXX, status, assignment fields) + AgentEvent lifecycle log; ApplicationDocument review fields (verified_by/verified_at/remarks); /dpa/admin/ endpoints (dashboard KPIs, applications list/search/assign + status transitions, verification queue, agents register/activate/suspend/assign, deployment coverage). Frontend: staff-only /dpa-admin section (guard on platform staff auth) — dashboard, applications + detail, verifications, agents, deployment. Training/performance/reports/compliance/config/audit modules = later cycles (Django admin interim).
**Status:** 🔄 in progress
**Verification:** pending (backend pytest/check/migrations; frontend build/test/lint at the end)
**Next / handoff notes:** Mirror in ../plus_backend/AGENT_LOG.md. No commits until end-of-cycle approval.

### 2026-12-17 — deepseek-v4-pro (DPA cycle 3 — CLOSING)
**Task:** (Continuation of the cycle-3 START entry.) Complete the admin console backend + frontend and verify.
**Done (backend, plus_backend):** Migration 0004 (review statuses, ApplicationStatusHistory, DpaStaffRole, Agent + AgentEvent, doc review fields, application review fields). dpa/permissions.py (IsDpaStaff + role classes), dpa/admin_views.py: /dpa/admin/me/ (staff self-check for the guard), /staff/ (officer picker), /dashboard/ (KPIs + agents by region + recent), /applications/ (status/region/district/cohort/search/unassigned filters + pagination), detail, /transition/ (allowed-map guarded, audit rows, APPROVED→creates Agent + code, REJECTED→decision fields), /assign/, /verifications/ queue + document review (verified_by/verified_at/remarks), /agents/ register + detail + activate/suspend/reinstate/terminate/assign (events logged), /deployment/ coverage. 12 new admin tests → dpa 44/44; FULL suite 280 passed; check + makemigrations clean.
**Done (frontend, this repo):** dpa-admin.service.js; DpaAdminGuard (platform session + /dpa/admin/me/ gate, forbidden screen); DpaAdminLayout (nav shell + platform sign-out); pages: dashboard (KPI cards, recent applications deep-links, agents by region), applications (search/status/unassigned filters, list, detail dialog with status transitions + note, officer assign picker, documents with open links, status history), verifications (queue with remarks + verify/reject), agents (register with activate/suspend/reinstate/terminate + assign-district dialog with region→district cascade, deployment type, supervisor), deployment (per-district coverage table + region filter chips). Routes /dpa-admin/* in fullRoutes AND prelaunchRoutes behind the guard.
**Status:** ✅ done — awaiting commit approval (standing rule)
**Verification:** backend full pytest 280 passed (dpa 44); manage.py check clean; frontend npm run build ✓; npm test 22/22; scoped eslint = pre-existing react/prop-types noise only.
**Next / handoff notes:** SHIPPED 2026-12-17: backend `59a27dd` on develop, frontend `86f9f34` on staging, Coolify redeployed + verified (bundle contains "DPA Admin Console"; /dpa-admin 200). Human handles backend server deploy (migrate dpa 0004 + restart web) and assigns staff roles in Django admin → DPA staff roles. NOTE: deployed frontend admin pages need the backend /dpa/admin/* endpoints live first. Later cycles: training/performance/reports/compliance/config/audit modules. Mirror in ../plus_backend/AGENT_LOG.md.

### 2026-12-17 — deepseek-v4-pro (DPA cycle 4 — START)
**Task:** Human approved commencing CYCLE 4: agent self-service dashboard + business onboarding with referral attribution + commission engine + payouts (the financial-grade core).
**Done:** (in progress — see closing entry) Plan: backend — AgentReferral (business onboarding, immutable agent attribution, registration status, subscription attribution fields), CommissionPolicy snapshot, AgentCommission (status lifecycle pending→accrued→approved→paid/reversed/disputed/on_hold, policy-versioned rate, immutable once approved), CommissionLedgerEntry (statement support), PayoutBatch + PayoutItem (PAY-{year}-{seq}, segregation: Finance Officer prepares, Finance Approver approves), Agent monthly targets; agent endpoints /dpa/agent/ (me, dashboard KPIs, referrals CRUD, commissions, statements, performance) + admin finance endpoints (referrals verify/attribute-subscription, commissions calculate/approve/reject, payout batches create/approve/complete). Frontend: /dpa-agent section (overview, referrals create/list, commissions, statements, performance, profile) + admin referrals/commissions/payouts pages. Payment-webhook auto-attribution: shape defined now, wired to the platform payment service in a follow-up (flagged).
**Status:** 🔄 in progress
**Verification:** pending (backend pytest/check/migrations; frontend build/test/lint at the end)
**Next / handoff notes:** Mirror in ../plus_backend/AGENT_LOG.md. No commits until end-of-cycle approval.

### 2026-12-17 — deepseek-v4-pro (DPA cycle 4 — CLOSING)
**Task:** (Continuation of the cycle-4 START entry.) Complete the agent dashboard + finance stack end to end.
**Done (backend, plus_backend):** Migration 0005 (AgentReferral w/ immutable attribution + subscription fields, CommissionPolicy, AgentCommission + ledger, PayoutBatch/PayoutItem, agent monthly targets, FINANCE_APPROVER role). /dpa/agent/: me, dashboard KPIs, referrals create (consent + duplicate detection)/list/detail, commissions + totals, monthly statements from the ledger, performance (targets vs actuals). /dpa/admin/ finance: referrals register + verify (verified/duplicate/rejected) + attribute-subscription (immutable), commissions calculate (policy snapshot @ rate, ledger accrual; all_unprocessed batch mode) + list + approve/reject (segregated: FINANCE_APPROVER), payout batches create (FINANCE_OFFICER, from approved commissions) → approve (FINANCE_APPROVER) → complete (confirmed reference marks items + commissions PAID + ledger payment). Strict segregation enforced (officer cannot approve; approver cannot prepare). 11 new tests → dpa 55/55.
**Done (frontend, this repo):** dpa-agent.service.js; DpaAgentGuard (applicant token + Agent record) + DpaAgentLayout; agent pages: dashboard (KPIs + month), referrals (create dialog w/ consent + duplicate warning, list), commissions (list + totals), statements (monthly cards), performance (progress bars vs targets); admin finance pages: referrals (verify/mark duplicate/reject/attribute-subscription dialog), commissions (calculate-all button + approve/reject), payouts (create batch picker, approve, complete w/ payment reference) + nav links; routes /dpa-agent/* + 3 new admin pages in fullRoutes AND prelaunchRoutes.
**Status:** ✅ done — awaiting commit approval (standing rule)
**Verification:** backend dpa 55/55; manage.py check clean; FULL suite 292 passed; frontend npm run build ✓; npm test 22/22; scoped eslint = pre-existing react/prop-types noise only.
**Next / handoff notes:** On approval: commit backend to develop (migration 0005 + agent/finance APIs) + frontend to staging; deploy = migrate dpa + restart web + Coolify redeploy. Flagged dependency: commission attribution is manual via admin (finance) — wiring the platform payment webhook to auto-populate referral subscription fields is a follow-up. Also assign FINANCE_OFFICER / FINANCE_APPROVER roles in Django admin. Mirror in ../plus_backend/AGENT_LOG.md.

### 2026-12-17 — deepseek-v4-pro (DPA: dedicated admin login + payment-webhook attribution)
**Task:** Human requested: (1) a dedicated DPA admin login page with ONLY email + password (admins are provisioned via the CRM as platform staff — no shared /login); (2) wire the flagged payment-webhook auto-population.
**Done (backend, plus_backend):** (1) `DpaAdminLoginView` at POST /dpa/admin-login/: AllowAny + strict throttle, authenticates CustomUser via the platform login serializer, generic 401 for unknown AND non-staff accounts, issues the standard session via finalize_auth_response (tokens/cookies + 2FA gate preserved). No Turnstile (throttle compensates). (2) dpa/finance_services.py: idempotent `attribute_referral_payment` + `calculate_commission_for_referral` + `match_and_process_platform_transaction` (matches referral by platform_business_id → business email → business name). dpa/signals.py: post_save receiver on subscription.Transaction (sender=None + label guard, registered in apps.ready()) — on status="success" (non-trial), attributes the confirmed payment to the matching referral and accrues the commission automatically; exceptions are logged and never break the payment flow. 5 new tests (3 login, 2 hook incl. idempotency) → dpa 60/60.
**Done (frontend, this repo):** DpaAdminLoginPage at /dpa-admin/login (email + password only, persists the platform session, hard-navigates to /dpa-admin; 2FA accounts are pointed to the standard sign-in); guard now redirects to /dpa-admin/login; routes in fullRoutes + prelaunchRoutes.
**Status:** ✅ done — awaiting commit approval (standing rule)
**Verification:** backend dpa 60/60; manage.py check clean; full suite re-running in background; frontend build ✓; npm test 22/22; scoped eslint = prop-types noise only.
**Next / handoff notes:** On approval: commit backend to develop + frontend to staging; deploy = migrate dpa (0005) + restart web + celery (signals live in the web/worker processes) + Coolify redeploy. Reminder: cycle-4 commit approval still pending too — these changes bundle with it. Mirror in ../plus_backend/AGENT_LOG.md.

### 2026-12-17 — deepseek-v4-pro (cycle 4 SHIP)
**Task:** Human approved shipping cycle 4.
**Done:** Backend `f27d978` on develop; frontend `5fe32f4` on staging; Coolify redeployed + verified (/dpa-admin/login + /dpa-agent 200; bundle contains the new sign-in page). Human deployed the backend server themselves — verified externally: POST /api/v1/dpa/admin-login/ → 401 (endpoint live), GET /api/v1/dpa/agent/me/ → 401 (endpoint live).
**Status:** ✅ done — LIVE end to end
**Verification:** as above; backend suite was 297 passing pre-commit.
**Next / handoff notes:** Admins sign in at https://isourceplus.com/dpa-admin/login (staff roles assigned in Django admin). Agents see /dpa-agent after approval + activation. Watch items: celery healthcheck flag (cosmetic), Coolify token rotation. The DPA build (cycles 1–4) is now fully shipped.

### 2026-12-22 — deepseek-v4-pro (reconciliation: UI + status-view changes)
**Task:** Record the unlogged changes shipped after the cycle-4 ship entry.
**Done:** (1) Homepage "Want to be an agent?" button restyled as the brand-gradient CTA (2654011). (2) /dpa nav + hero "Login / Continue Application" restyled as CTA (67cfea5). (3) Wizard LocationPicker rewritten with the proven raw-Select cascade (loading states, district disabled until region chosen) + Community/town made optional end-to-end (563461f frontend + bedd7f8 backend). (4) District-pick persistence fix: onValueChange now passes the current region along (6b0948d). (5) /dpa/login sticky footer (828bffb). (6) "Go to my agent workspace" button on My Application (2ceaa21; backend payload agent flag 430096b). (7) Read-only STATUS VIEW for all non-draft statuses: dynamic titles/bodies/next-steps, decision reason, workspace CTA (23f05ff; backend decision fields 18e986a). (8) Sticky footer on /dpa/application (all three layouts) — uncommitted.
**Status:** ✅ done (items 1–7 shipped; item 8 uncommitted)
**Verification:** per-item builds/tests as noted in the individual turns; frontend 22/22.
**Next / handoff notes:** Commit + push + redeploy pending for the sticky-footer change and this entry; backend signal (agent auto-creation on approval) + server backfill of agent iSPLUS-GA-000001 pending commit/deploy — see backend log.
