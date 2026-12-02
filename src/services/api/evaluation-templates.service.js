// Evaluation templates — reusable weighted criteria per spend category.
import http from "@/services/lib/http";

export const TEMPLATE_EVENT_TYPES = [
  { value: "tender", label: "Tender" },
  { value: "rfx", label: "RFx" },
  { value: "any", label: "Any (both)" },
];

export async function listEvaluationTemplates() {
  const { data } = await http.get("evaluation-templates/");
  return Array.isArray(data) ? data : data?.results || [];
}

export async function createEvaluationTemplate(payload) {
  const { data } = await http.post("evaluation-templates/", payload);
  return data;
}

export async function updateEvaluationTemplate(id, payload) {
  const { data } = await http.patch(`evaluation-templates/${id}/`, payload);
  return data;
}

export async function deleteEvaluationTemplate(id) {
  await http.delete(`evaluation-templates/${id}/`);
}
