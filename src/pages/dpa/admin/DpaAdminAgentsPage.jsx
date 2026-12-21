// DPA admin — agents register: lifecycle actions + district assignment.
import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { apiErrorMessage } from "@/services/lib/api-error";
import {
  activateDpaAgent,
  assignDpaAgent,
  listDpaAgents,
  reinstateDpaAgent,
  suspendDpaAgent,
  terminateDpaAgent,
} from "@/services/api/dpa-admin.service";
import { getDpaDistricts, getDpaRegions } from "@/services/api/dpa.service";
import { DEPLOYMENT_TYPES } from "@/data/dpa-form-options";

const AGENT_STATUS_LABELS = {
  inactive: "Inactive",
  active: "Active",
  suspended: "Suspended",
  terminated: "Terminated",
};

export default function DpaAdminAgentsPage() {
  const [rows, setRows] = useState({ results: [], count: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [assignAgent, setAssignAgent] = useState(null);
  const [regions, setRegions] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [form, setForm] = useState({
    region: "",
    district: "",
    community: "",
    deployment_type: "",
    supervisor: "",
  });

  useEffect(() => {
    document.title = "DPA Admin — Agents";
  }, []);

  const load = useCallback(() => {
    setLoading(true);
    const query = {};
    if (search.trim()) query.search = search.trim();
    if (status) query.status = status;
    listDpaAgents(query)
      .then(setRows)
      .catch((err) => toast.error(apiErrorMessage(err, "Couldn't load agents.")))
      .finally(() => setLoading(false));
  }, [search, status]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    getDpaRegions()
      .then(setRegions)
      .catch(() => setRegions([]));
  }, []);

  useEffect(() => {
    if (!form.region) {
      setDistricts([]);
      return;
    }
    getDpaDistricts(form.region)
      .then(setDistricts)
      .catch(() => setDistricts([]));
  }, [form.region]);

  const act = async (id, fn, okMessage) => {
    setBusyId(id);
    try {
      await fn();
      toast.success(okMessage);
      load();
    } catch (err) {
      toast.error(apiErrorMessage(err, "Action failed."));
    } finally {
      setBusyId(null);
    }
  };

  const openAssign = (agent) => {
    setAssignAgent(agent);
    setForm({
      region: agent.region ?? "",
      district: agent.district ?? "",
      community: agent.community ?? "",
      deployment_type: agent.deployment_type ?? "",
      supervisor: agent.supervisor ?? "",
    });
  };

  const saveAssign = async () => {
    try {
      await assignDpaAgent(assignAgent.id, form);
      toast.success("Deployment updated.");
      setAssignAgent(null);
      load();
    } catch (err) {
      toast.error(apiErrorMessage(err, "Couldn't save the assignment."));
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-bold">Agents</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {rows.count} agent{rows.count === 1 ? "" : "s"} in the register.
        </p>
      </header>

      <Card>
        <CardContent className="flex flex-wrap items-end gap-3 pt-6">
          <div className="min-w-52 flex-1 space-y-2">
            <Label htmlFor="agent-search">Search</Label>
            <Input
              id="agent-search"
              placeholder="Agent code, name or email"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="w-48 space-y-2">
            <Label>Status</Label>
            <Select value={status} onValueChange={(v) => setStatus(v === "all" ? "" : v)}>
              <SelectTrigger>
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {Object.entries(AGENT_STATUS_LABELS).map(([v, label]) => (
                  <SelectItem key={v} value={v}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <p className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading…
        </p>
      ) : (
        <div className="space-y-3">
          {rows.results.map((a) => (
            <Card key={a.id}>
              <CardContent className="space-y-3 pt-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium">
                      {a.agent_code} · {a.applicant_name}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {a.application_reference} · {a.applicant_email} ·{" "}
                      {a.district_name ?? "unassigned"} · {a.deployment_type || "no deployment type"}
                    </p>
                  </div>
                  <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs">
                    {AGENT_STATUS_LABELS[a.status] ?? a.status}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {a.status === "inactive" && (
                    <Button
                      size="sm"
                      onClick={() => act(a.id, () => activateDpaAgent(a.id), "Agent activated.")}
                      disabled={busyId === a.id}
                      className="bg-brand-gradient text-brand-foreground"
                    >
                      Activate
                    </Button>
                  )}
                  {a.status === "active" && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busyId === a.id}
                      onClick={() =>
                        act(a.id, () => suspendDpaAgent(a.id, ""), "Agent suspended.")
                      }
                    >
                      Suspend
                    </Button>
                  )}
                  {a.status === "suspended" && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busyId === a.id}
                      onClick={() => act(a.id, () => reinstateDpaAgent(a.id), "Agent reinstated.")}
                    >
                      Reinstate
                    </Button>
                  )}
                  {a.status !== "terminated" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-red-600 hover:text-red-700 dark:text-red-400"
                      disabled={busyId === a.id}
                      onClick={() =>
                        act(a.id, () => terminateDpaAgent(a.id, ""), "Agent terminated.")
                      }
                    >
                      Terminate
                    </Button>
                  )}
                  <Button size="sm" variant="outline" onClick={() => openAssign(a)}>
                    Assign district
                  </Button>
                </div>
                {a.events?.length > 0 && (
                  <p className="text-xs text-muted-foreground">
                    Last event: {a.events[0].event_type.replace(/_/g, " ")} ·{" "}
                    {new Date(a.events[0].created_at).toLocaleString()}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
          {!rows.results.length && (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No agents yet — approve an application to create one.
            </p>
          )}
        </div>
      )}

      <Dialog open={Boolean(assignAgent)} onOpenChange={(v) => !v && setAssignAgent(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Assign deployment — {assignAgent?.agent_code}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Region</Label>
                <Select
                  value={form.region}
                  onValueChange={(v) => setForm((f) => ({ ...f, region: v, district: "" }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select region" />
                  </SelectTrigger>
                  <SelectContent>
                    {regions.map((r) => (
                      <SelectItem key={r.id} value={r.id}>
                        {r.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>District</Label>
                <Select
                  value={form.district}
                  onValueChange={(v) => setForm((f) => ({ ...f, district: v }))}
                  disabled={!form.region}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={form.region ? "Select district" : "Region first"} />
                  </SelectTrigger>
                  <SelectContent>
                    {districts.map((d) => (
                      <SelectItem key={d.id} value={d.id}>
                        {d.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="agent-community">Community</Label>
                <Input
                  id="agent-community"
                  value={form.community}
                  onChange={(e) => setForm((f) => ({ ...f, community: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Deployment type</Label>
                <Select
                  value={form.deployment_type}
                  onValueChange={(v) => setForm((f) => ({ ...f, deployment_type: v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    {DEPLOYMENT_TYPES.map((t) => (
                      <SelectItem key={t.value} value={t.value}>
                        {t.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="agent-supervisor">Supervisor</Label>
              <Input
                id="agent-supervisor"
                value={form.supervisor}
                onChange={(e) => setForm((f) => ({ ...f, supervisor: e.target.value }))}
                placeholder="Supervisor name"
              />
            </div>
            <Button onClick={saveAssign} className="w-full bg-brand-gradient text-brand-foreground">
              Save assignment
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
