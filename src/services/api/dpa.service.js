// DPA (Digital Procurement Agent) public portal service.
//
// Uses a STANDALONE axios instance: the applicant pool is separate from the
// platform's company accounts, so its tokens must never flow through the
// shared http client's JWT refresh/logout interceptors.
import axios from "axios";

import { getApiBaseUrl } from "@/services/lib/env";
import { storage } from "@/services/lib/storage";

const dpaHttp = axios.create({ baseURL: getApiBaseUrl() });

const TOKEN_KEY = "dpaTokens";

export const dpaTokenStore = {
  get: () => storage.getJSON(TOKEN_KEY),
  set: (tokens) => storage.setJSON(TOKEN_KEY, tokens),
  clear: () => storage.remove(TOKEN_KEY),
};

export const getDpaAccessToken = () => dpaTokenStore.get()?.access ?? null;

const authHeaders = (access) => ({ Authorization: `Bearer ${access}` });

// --- Public reads -----------------------------------------------------------

export async function getDpaConfig() {
  const { data } = await dpaHttp.get("dpa/config/");
  return data;
}

export async function getDpaCohorts() {
  const { data } = await dpaHttp.get("dpa/cohorts/");
  return data;
}

export async function getDpaRegions() {
  const { data } = await dpaHttp.get("dpa/regions/");
  return data;
}

export async function getDpaDistricts(regionId) {
  const { data } = await dpaHttp.get("dpa/districts/", {
    params: regionId ? { region: regionId } : undefined,
  });
  return data;
}

// --- Application entry ------------------------------------------------------

export async function registerApplicant(payload) {
  const { data } = await dpaHttp.post("dpa/applicants/register/", payload);
  return data;
}

export async function verifyDpaEmail(contact, code) {
  const { data } = await dpaHttp.post("dpa/verify-email/", { contact, code });
  return data;
}

export async function verifyDpaMobile(contact, code) {
  const { data } = await dpaHttp.post("dpa/verify-mobile/", { contact, code });
  return data;
}

export async function resendDpaCode(contact, kind) {
  const { data } = await dpaHttp.post("dpa/resend-code/", { contact, kind });
  return data;
}

// --- Applicant session ------------------------------------------------------

export async function requestDpaLoginCode(contact, kind, turnstileToken) {
  const { data } = await dpaHttp.post("dpa/login/request-code/", {
    contact,
    kind,
    turnstile_token: turnstileToken || "",
  });
  return data;
}

export async function loginApplicant(contact, code, turnstileToken) {
  const { data } = await dpaHttp.post("dpa/login/", {
    contact,
    code,
    turnstile_token: turnstileToken || "",
  });
  return data;
}

export async function refreshDpaAccess(refresh) {
  const { data } = await dpaHttp.post("dpa/refresh/", { refresh });
  return data;
}

// --- Authenticated (applicant Bearer) ---------------------------------------

export async function getMyDpaApplication(access) {
  const { data } = await dpaHttp.get("dpa/me/application/", {
    headers: authHeaders(access),
  });
  return data;
}

// --- Support ----------------------------------------------------------------

export async function submitDpaEnquiry(payload) {
  const { data } = await dpaHttp.post("dpa/enquiries/", payload);
  return data;
}
