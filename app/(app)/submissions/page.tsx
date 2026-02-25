"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supabase";

type CandidateRow = { first_name: string; last_name: string; email: string | null };
type ClientRow = { name: string };

type Candidate = {
  id: string;
  first_name: string;
  last_name: string;
  email: string | null;
};

type Client = {
  id: number;
  name: string;
};

type Status = "Draft" | "In Progress" | "Interview" | "Submitted" | "Job Closed" | "Hired";
const STATUSES: Status[] = ["Draft", "In Progress", "Interview", "Submitted", "Job Closed", "Hired"];

type Submission = {
  id: string;
  created_at: string;
  updated_at: string | null;
  candidate_id: string;
  client_id: number;
  role_title: string;
  status: Status;
  notes: string | null;

  // Supabase join can be object OR array depending on relationship, so allow both.
  candidates?: CandidateRow | CandidateRow[] | null;
  clients?: ClientRow | ClientRow[] | null;
};

function formatDate(d: Date) {
  return d.toLocaleString();
}

function pickOne<T>(v: T | T[] | null | undefined): T | null {
  if (!v) return null;
  return Array.isArray(v) ? v[0] ?? null : v;
}

export default function SubmissionsPage() {
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [clients, setClients] = useState<Client[]>([]);

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<Status | "All">("All");

  // Create modal
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  const [formCandidateId, setFormCandidateId] = useState("");
  const [formClientId, setFormClientId] = useState(""); // string -> convert to number
  const [formRoleTitle, setFormRoleTitle] = useState("");
  const [formStatus, setFormStatus] = useState<Status>("Draft");
  const [formNotes, setFormNotes] = useState("");

  async function loadCandidates() {
    const { data, error } = await supabase
      .from("candidates")
      .select("id, first_name, last_name, email")
      .order("created_at", { ascending: false });

    if (error) throw error;
    setCandidates((data || []) as Candidate[]);
  }

  async function loadClients() {
    const { data, error } = await supabase
      .from("clients")
      .select("id, name")
      .order("created_at", { ascending: false });

    if (error) throw error;
    setClients((data || []) as Client[]);
  }

  async function loadSubmissions() {
    const { data, error } = await supabase
      .from("submissions")
      .select(
        `
        id,
        created_at,
        updated_at,
        candidate_id,
        client_id,
        role_title,
        status,
        notes,
        candidates(first_name,last_name,email),
        clients(name)
      `
      )
      .order("updated_at", { ascending: false });

    if (error) throw error;
    setSubmissions((data || []) as Submission[]);
  }

  async function boot() {
    try {
      setLoading(true);
      setErrorMsg("");
      await Promise.all([loadCandidates(), loadClients(), loadSubmissions()]);
    } catch (e: any) {
      setErrorMsg(e?.message || "Failed to fetch");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    boot();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    return submissions.filter((s) => {
      const cand = pickOne(s.candidates);
      const cl = pickOne(s.clients);

      const cName = `${cand?.first_name || ""} ${cand?.last_name || ""}`.trim();
      const clName = cl?.name || "";
      const email = cand?.email || "";

      const matchesQuery =
        !q ||
        cName.toLowerCase().includes(q) ||
        clName.toLowerCase().includes(q) ||
        (s.role_title || "").toLowerCase().includes(q) ||
        (email || "").toLowerCase().includes(q);

      const matchesStatus = statusFilter === "All" ? true : s.status === statusFilter;

      return matchesQuery && matchesStatus;
    });
  }, [submissions, query, statusFilter]);

  const counts = useMemo(() => {
    const base: Record<Status, number> = {
      Draft: 0,
      "In Progress": 0,
      Interview: 0,
      Submitted: 0,
      "Job Closed": 0,
      Hired: 0,
    };
    for (const s of submissions) base[s.status] = (base[s.status] || 0) + 1;
    return base;
  }, [submissions]);

  async function logStatusChange(submissionId: string, oldStatus: Status | null, newStatus: Status) {
    // write to status_history table (match your DB columns)
    const { error } = await supabase.from("status_history").insert({
      submission_id: submissionId,
      old_status: oldStatus,
      new_status: newStatus,
    });
    if (error) throw error;
  }

  async function moveSubmissionStatus(submissionId: string, newStatus: Status) {
    try {
      setErrorMsg("");

      const current = submissions.find((x) => x.id === submissionId);
      const oldStatus = current?.status ?? null;

      const { error } = await supabase
        .from("submissions")
        .update({
          status: newStatus,
          updated_at: new Date().toISOString(),
        })
        .eq("id", submissionId);

      if (error) throw error;

      // log history AFTER successful update
      await logStatusChange(submissionId, oldStatus, newStatus);

      await loadSubmissions(); // refresh UI (so you don't need manual refresh)
    } catch (e: any) {
      setErrorMsg(e?.message || "Update failed");
    }
  }

  function resetForm() {
    setFormCandidateId("");
    setFormClientId("");
    setFormRoleTitle("");
    setFormStatus("Draft");
    setFormNotes("");
  }

  async function createSubmission() {
    try {
      setCreating(true);
      setErrorMsg("");

      if (!formCandidateId) throw new Error("Select Candidate");
      if (!formClientId) throw new Error("Select Client");
      if (!formRoleTitle.trim()) throw new Error("Enter Role Title");

      const clientIdNum = Number(formClientId);
      if (!Number.isFinite(clientIdNum)) throw new Error("Client ID is invalid");

      const payload = {
        candidate_id: formCandidateId,
        client_id: clientIdNum,
        role_title: formRoleTitle.trim(),
        status: formStatus,
        notes: formNotes.trim() ? formNotes.trim() : null,
        updated_at: new Date().toISOString(),
      };

      const { data: inserted, error } = await supabase.from("submissions").insert(payload).select("id,status");
      if (error) throw error;

      // log create event (old_status is null)
      const newId = inserted?.[0]?.id;
      const newStatus = inserted?.[0]?.status as Status | undefined;
      if (newId && newStatus) {
        await logStatusChange(newId, null, newStatus);
      }

      setOpen(false);
      resetForm();
      await loadSubmissions();
    } catch (e: any) {
      setErrorMsg(e?.message || "Create failed");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="p-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">Submissions</h1>
          <p className="text-slate-600 mt-1">Track submissions across the pipeline.</p>
        </div>

        <button
          onClick={() => setOpen(true)}
          className="px-4 py-2 rounded-xl bg-slate-900 text-white hover:bg-slate-800"
        >
          + Create Submission
        </button>
      </div>

      {errorMsg ? (
        <div className="mt-6 border border-red-300 bg-red-50 text-red-700 px-4 py-3 rounded-xl">
          {errorMsg}
        </div>
      ) : null}

      {/* Cards */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-6 gap-4">
        {STATUSES.map((st) => (
          <div key={st} className="border rounded-2xl p-5">
            <div className="text-slate-600">{st}</div>
            <div className="text-4xl font-semibold mt-2">{counts[st]}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="mt-6 border rounded-2xl p-5 flex flex-col md:flex-row md:items-center gap-4 justify-between">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search submissions..."
          className="w-full md:w-[520px] border rounded-xl px-4 py-3 outline-none"
        />

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as any)}
          className="border rounded-xl px-4 py-3"
        >
          <option value="All">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="mt-6 border rounded-2xl overflow-hidden">
        <div className="px-5 py-3 text-slate-600">{loading ? "Loading..." : `${filtered.length} shown`}</div>

        <table className="w-full border-t">
          <thead className="bg-slate-50">
            <tr>
              <th className="text-left px-5 py-3 font-semibold">Candidate</th>
              <th className="text-left px-5 py-3 font-semibold">Client</th>
              <th className="text-left px-5 py-3 font-semibold">Role</th>
              <th className="text-left px-5 py-3 font-semibold">Status</th>
              <th className="text-left px-5 py-3 font-semibold">Updated</th>
              <th className="text-left px-5 py-3 font-semibold">Actions</th>
            </tr>
          </thead>

          <tbody>
            {!loading && filtered.length === 0 ? (
              <tr>
                <td className="px-5 py-6 text-slate-600" colSpan={6}>
                  No submissions yet
                </td>
              </tr>
            ) : null}

            {filtered.map((s) => {
              const cand = pickOne(s.candidates);
              const cl = pickOne(s.clients);

              const candidateName = `${cand?.first_name || ""} ${cand?.last_name || ""}`.trim();
              const clientName = cl?.name || "";

              return (
                <tr key={s.id} className="border-t">
                  <td className="px-5 py-4">{candidateName || "-"}</td>
                  <td className="px-5 py-4">{clientName || "-"}</td>
                  <td className="px-5 py-4">{s.role_title}</td>
                  <td className="px-5 py-4">{s.status}</td>
                  <td className="px-5 py-4">{formatDate(new Date(s.updated_at || s.created_at))}</td>
                  <td className="px-5 py-4">
                    <select
                      className="border rounded-xl px-4 py-2"
                      value={s.status}
                      onChange={(e) => moveSubmissionStatus(s.id, e.target.value as Status)}
                    >
                      {STATUSES.map((st) => (
                        <option key={st} value={st}>
                          Move to: {st}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Create Modal */}
      {open ? (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">Create Submission</h2>
              <button
                onClick={() => {
                  setOpen(false);
                  resetForm();
                }}
                className="text-slate-600 hover:text-slate-900"
              >
                ✕
              </button>
            </div>

            <div className="grid gap-4">
              <div>
                <div className="text-sm text-slate-600 mb-1">Candidate</div>
                <select
                  className="w-full border rounded-xl px-4 py-3"
                  value={formCandidateId}
                  onChange={(e) => setFormCandidateId(e.target.value)}
                >
                  <option value="">Select candidate</option>
                  {candidates.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.first_name} {c.last_name} {c.email ? `(${c.email})` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="text-sm text-slate-600 mb-1">Client</div>
                <select
                  className="w-full border rounded-xl px-4 py-3"
                  value={formClientId}
                  onChange={(e) => setFormClientId(e.target.value)}
                >
                  <option value="">Select client</option>
                  {clients.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="text-sm text-slate-600 mb-1">Role title</div>
                <input
                  className="w-full border rounded-xl px-4 py-3"
                  value={formRoleTitle}
                  onChange={(e) => setFormRoleTitle(e.target.value)}
                  placeholder="Ex: DevOps Engineer"
                />
              </div>

              <div>
                <div className="text-sm text-slate-600 mb-1">Status</div>
                <select
                  className="w-full border rounded-xl px-4 py-3"
                  value={formStatus}
                  onChange={(e) => setFormStatus(e.target.value as Status)}
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="text-sm text-slate-600 mb-1">Notes (optional)</div>
                <textarea
                  className="w-full border rounded-xl px-4 py-3"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="Optional notes..."
                />
              </div>

              <div className="flex justify-end gap-3 mt-2">
                <button
                  onClick={() => {
                    setOpen(false);
                    resetForm();
                  }}
                  className="px-4 py-2 rounded-xl border"
                  disabled={creating}
                >
                  Cancel
                </button>

                <button
                  onClick={createSubmission}
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-60"
                  disabled={creating}
                >
                  {creating ? "Creating..." : "Create"}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}