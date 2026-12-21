// DPA Administration Console service — platform staff auth (shared http client:
// JWT bearer + CSRF handled automatically).
import http from "@/services/lib/http";

// Dedicated admin sign-in (email + password only; no Turnstile).
export async function loginDpaAdmin(email, password) {
  const { data } = await http.post("dpa/admin-login/", {
    email: email.trim(),
    password,
  });
  return data;
}

export async function getDpaAdminMe() {
  const { data } = await http.get("dpa/admin/me/");
  return data;
}

export async function getDpaAdminStaff() {
  const { data } = await http.get("dpa/admin/staff/");
  return data;
}

export async function getDpaAdminDashboard() {
  const { data } = await http.get("dpa/admin/dashboard/");
  return data;
}

export async function listDpaAdminApplications(params) {
  const { data } = await http.get("dpa/admin/applications/", { params });
  return data;
}

export async function getDpaAdminApplication(id) {
  const { data } = await http.get(`dpa/admin/applications/${id}/`);
  return data;
}

export async function transitionDpaApplication(id, payload) {
  const { data } = await http.post(`dpa/admin/applications/${id}/transition/`, payload);
  return data;
}

export async function assignDpaApplication(id, officerId) {
  const { data } = await http.post(`dpa/admin/applications/${id}/assign/`, {
    officer_id: officerId || "",
  });
  return data;
}

export async function getDpaVerificationQueue(params) {
  const { data } = await http.get("dpa/admin/verifications/", { params });
  return data;
}

export async function reviewDpaDocument(docId, payload) {
  const { data } = await http.post(
    `dpa/admin/verifications/documents/${docId}/review/`,
    payload,
  );
  return data;
}

export async function listDpaAgents(params) {
  const { data } = await http.get("dpa/admin/agents/", { params });
  return data;
}

export async function getDpaAgent(id) {
  const { data } = await http.get(`dpa/admin/agents/${id}/`);
  return data;
}

export async function activateDpaAgent(id) {
  const { data } = await http.post(`dpa/admin/agents/${id}/activate/`);
  return data;
}

export async function suspendDpaAgent(id, reason) {
  const { data } = await http.post(`dpa/admin/agents/${id}/suspend/`, {
    reason: reason || "",
  });
  return data;
}

export async function reinstateDpaAgent(id) {
  const { data } = await http.post(`dpa/admin/agents/${id}/reinstate/`);
  return data;
}

export async function terminateDpaAgent(id, reason) {
  const { data } = await http.post(`dpa/admin/agents/${id}/terminate/`, {
    reason: reason || "",
  });
  return data;
}

export async function assignDpaAgent(id, payload) {
  const { data } = await http.post(`dpa/admin/agents/${id}/assign/`, payload);
  return data;
}

export async function getDpaDeployment() {
  const { data } = await http.get("dpa/admin/deployment/");
  return data;
}

// --- Cycle 4: finance admin ---

export async function listDpaAdminReferrals(params) {
  const { data } = await http.get("dpa/admin/referrals/", { params });
  return data;
}

export async function verifyDpaReferral(id, payload) {
  const { data } = await http.post(`dpa/admin/referrals/${id}/verify/`, payload);
  return data;
}

export async function attributeDpaReferralSubscription(id, payload) {
  const { data } = await http.post(
    `dpa/admin/referrals/${id}/attribute-subscription/`,
    payload,
  );
  return data;
}

export async function calculateDpaCommissions(payload) {
  const { data } = await http.post("dpa/admin/commissions/calculate/", payload);
  return data;
}

export async function listDpaAdminCommissions(params) {
  const { data } = await http.get("dpa/admin/commissions/", { params });
  return data;
}

export async function approveDpaCommission(id) {
  const { data } = await http.post(`dpa/admin/commissions/${id}/approve/`);
  return data;
}

export async function rejectDpaCommission(id, reason) {
  const { data } = await http.post(`dpa/admin/commissions/${id}/reject/`, {
    reason: reason || "",
  });
  return data;
}

export async function listDpaPayoutBatches() {
  const { data } = await http.get("dpa/admin/payouts/");
  return data;
}

export async function createDpaPayoutBatch(commissionIds) {
  const { data } = await http.post("dpa/admin/payouts/create/", {
    commission_ids: commissionIds,
  });
  return data;
}

export async function approveDpaPayoutBatch(id) {
  const { data } = await http.post(`dpa/admin/payouts/${id}/approve/`);
  return data;
}

export async function completeDpaPayoutBatch(id, paymentReference) {
  const { data } = await http.post(`dpa/admin/payouts/${id}/complete/`, {
    payment_reference: paymentReference,
  });
  return data;
}
