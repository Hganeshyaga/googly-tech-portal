"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supabase";

type StatusHistoryRow = {
  id: string;
  submission_id: string;
  old_status: string | null;
  new_status: string;
  created_at?: string; // Supabase usually has this
};

type CandidateJoin = { first_name: string; last_name: string };
type ClientJoin = { name: string };

// IMPORTANT: joins may come as object OR array depending on relationship inference
type SubmissionPick = {
  id: string;
  role_title: string;
  status: string;
  candidates: CandidateJoin | CandidateJoin[] | null;
  clients: ClientJoin | ClientJoin[] | null;
};

function asOne<T>(v: T | T[] | null | undefined): T | null {
  if (!v) return null;
  return Array.isArray(v) ? v[0] ?? null : v;
}

function fmt(d?: string) {
  if (!d) return "";
  return new Date(d).toLocaleString();
}

export default function StatusHistoryPage() {
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const [submissions, setSubmissions] = useState<SubmissionPick[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");

  const [timeline, setTimeline] = useState<StatusHistoryRow[]>([]);
  const [timelineLoading, setTimelineLoading] = useState(false);

  async function loadSubmissions() {
    const { data, error } = await supabase
      .from("submissions")
      .select(
        `
        id,
        role_title,
        status,
        candidates(first_name,last_name),
        clients(name)
      `
      )
      .order("updated_at", { ascending: false });

    if (error) throw error;

    // safe cast (we normalize joins later)
    setSubmissions((data || []) as unknown as SubmissionPick[]);
  }

  async function loadTimeline(submissionId: string) {
    setTimelineLoading(true);
    setErrorMsg("");

    try {
      const { data, error } = await supabase
        .from("status_history")
        .select("id, submission_id, old_status, new_status, created_at")
        .eq("submission_id", submissionId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setTimeline((data || []) as StatusHistoryRow[]);
    } catch (e: any) {
      setErrorMsg(e?.message || "Failed to load timeline");
      setTimeline([]);
    } finally {
      setTimelineLoading(false);
    }
  }

  async function boot() {
    try {
      setLoading(true);
      setErrorMsg("");
      await loadSubmissions();
    } catch (e: any) {
      setErrorMsg(e?.message || "Failed to load submissions");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    boot();
  }, []);

  // auto select first submission
  useEffect(() => {
    if (!selectedId && submissions.length > 0) {
      const first = submissions[0];
      setSelectedId(first.id);
    }
  }, [submissions, selectedId]);

  // load timeline when selection changes
  useEffect(() => {
    if (selectedId) loadTimeline(selectedId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  const selected = useMemo(() => {
    return submissions.find((s) => s.id === selectedId) || null;
  }, [submissions, selectedId]);

  const selectedCandidate = asOne(selected?.candidates);
  const selectedClient = asOne(selected?.clients);

  const selectedLabel = selected
    ? `${selectedCandidate ? `${selectedCandidate.first_name} ${selectedCandidate.last_name}` : "—"} — ${
        selectedClient?.name || "—"
      } — ${selected.role_title} (${selected.status})`
    : "";

  return (
    <div className="p-8">
      <div>
        <h1 className="text-3xl font-semibold">Status History</h1>
        <p className="text-slate-600 mt-1">View timeline of status changes per submission.</p>
      </div>

      {errorMsg ? (
        <div className="mt-6 border border-red-300 bg-red-50 text-red-700 px-4 py-3 rounded-xl">
          {errorMsg}
        </div>
      ) : null}

      <div className="mt-6 border rounded-2xl p-6">
        <div className="text-sm text-slate-600 mb-2">Select a submission</div>

        <select
          className="w-full border rounded-xl px-4 py-3"
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          disabled={loading}
        >
          {submissions.map((s) => {
            const c = asOne(s.candidates);
            const cl = asOne(s.clients);
            const label = `${c ? `${c.first_name} ${c.last_name}` : "—"} — ${cl?.name || "—"} — ${
              s.role_title
            } (${s.status})`;
            return (
              <option key={s.id} value={s.id}>
                {label}
              </option>
            );
          })}
        </select>

        {selected ? (
          <div className="mt-3 text-slate-700">
            <span className="font-semibold">Selected:</span> {selectedLabel}
          </div>
        ) : null}
      </div>

      <div className="mt-6 border rounded-2xl p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Timeline</h2>
          <div className="text-sm text-slate-500">
            {timelineLoading ? "Loading..." : `${timeline.length} events`}
          </div>
        </div>

        <div className="mt-4 space-y-4">
          {!timelineLoading && timeline.length === 0 ? (
            <div className="text-slate-600">No status changes yet.</div>
          ) : null}

          {timeline.map((t) => (
            <div key={t.id} className="border rounded-2xl p-4 flex items-center justify-between">
              <div className="font-semibold">
                {(t.old_status || "—") + " → " + t.new_status}
              </div>
              <div className="text-sm text-slate-600">{fmt(t.created_at)}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}