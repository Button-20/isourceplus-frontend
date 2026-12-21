// DPA agent self-service dashboard service — applicant Bearer tokens.
import axios from "axios";

import { getApiBaseUrl } from "@/services/lib/env";
import { getDpaAccessToken } from "@/services/api/dpa.service";

const agentHttp = axios.create({ baseURL: getApiBaseUrl() });

const headers = () => {
  const access = getDpaAccessToken();
  return access ? { Authorization: `Bearer ${access}` } : {};
};

export async function getAgentMe() {
  const { data } = await agentHttp.get("dpa/agent/me/", { headers: headers() });
  return data;
}

export async function getAgentDashboard() {
  const { data } = await agentHttp.get("dpa/agent/dashboard/", { headers: headers() });
  return data;
}

export async function listAgentReferrals(params) {
  const { data } = await agentHttp.get("dpa/agent/referrals/", {
    headers: headers(),
    params,
  });
  return data;
}

export async function createAgentReferral(payload) {
  const { data } = await agentHttp.post("dpa/agent/referrals/", payload, {
    headers: headers(),
  });
  return data;
}

export async function listAgentCommissions(params) {
  const { data } = await agentHttp.get("dpa/agent/commissions/", {
    headers: headers(),
    params,
  });
  return data;
}

export async function getAgentStatements() {
  const { data } = await agentHttp.get("dpa/agent/statements/", {
    headers: headers(),
  });
  return data;
}

export async function getAgentPerformance() {
  const { data } = await agentHttp.get("dpa/agent/performance/", {
    headers: headers(),
  });
  return data;
}
