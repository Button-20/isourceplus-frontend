// Supplier bid evaluation & ranking (GET …/evaluate/, POST …/score/).
// The backend restricts both to the issuing organisation.
import http from "@/services/lib/http";

const normalize = (data) => (Array.isArray(data) ? data : data?.results || []);

export async function evaluateRfx(refNum) {
  const { data } = await http.get(`rfxs/${encodeURIComponent(refNum)}/evaluate/`);
  return normalize(data);
}

export async function evaluateTender(refNum) {
  const { data } = await http.get(
    `tenders/${encodeURIComponent(refNum)}/evaluate/`,
  );
  return normalize(data);
}

// Record evaluator scores for one supplier response:
// { response_id, scores: [{ criteria, score, comment }] }.
export async function scoreRfx(refNum, payload) {
  const { data } = await http.post(
    `rfxs/${encodeURIComponent(refNum)}/score/`,
    payload,
  );
  return data;
}

export async function scoreTender(refNum, payload) {
  const { data } = await http.post(
    `tenders/${encodeURIComponent(refNum)}/score/`,
    payload,
  );
  return data;
}
