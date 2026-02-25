"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supabase";

type CandidateRow = {
  id: string;
  created_at: string;
  first_name: string;
  last_name: string;
  email: string | null;
  phone: string | null;
  location: string | null;
  skills: string | null;
  notes: string | null;
  resume_file_path: string | null;
  resume_file_name: string | null;
  resume_file_size: number | null;
};

function formatDate(d: Date) {
  return d.toLocaleString();
}

function formatBytes(bytes: number | null) {
  if (!bytes) return "";
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(1)} MB`;
}

export default function CandidatesPage() {
  const [rows, setRows] = useState<CandidateRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // modal + create
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    location: "",
    skills: "",
    notes: "",
  });

  // (optional) search
  const [query, setQuery] = useState("");

  async function loadCandidates() {
    setLoading(true);
    setError(null);

    const { data, error } = await supabase
      .from("candidates")
      .select(
        "id, created_at, first_name, last_name, email, phone, location, skills, notes, resume_file_path, resume_file_name, resume_file_size"
      )
      .order("created_at", { ascending: false });

    if (error) {
      setError(error.message);
      setRows([]);
    } else {
      setRows((data ?? []) as CandidateRow[]);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadCandidates();
  }, []);

  async function createCandidate() {
    setSaving(true);
    setError(null);

    const payload = {
      first_name: form.first_name.trim(),
      last_name: form.last_name.trim(),
      email: form.email.trim() || null,
      phone: form.phone.trim() || null,
      location: form.location.trim() || null,
      skills: form.skills.trim() || null,
      notes: form.notes.trim() || null,
    };

    if (!payload.first_name || !payload.last_name) {
      setError("First name and last name are required.");
      setSaving(false);
      return;
    }

    const { error } = await supabase.from("candidates").insert(payload);

    if (error) {
      setError(error.message);
      setSaving(false);
      return;
    }

    setForm({
      first_name: "",
      last_name: "",
      email: "",
      phone: "",
      location: "",
      skills: "",
      notes: "",
    });

    setOpen(false);
    setSaving(false);
    loadCandidates();
  }

  async function uploadResume(candidateId: string, file: File) {
    setError(null);

    try {
      const safeName = file.name.replace(/[^\w.\-]+/g, "_");
      const path = `resumes/${candidateId}/${Date.now()}_${safeName}`;

      const { error: uploadError } = await supabase.storage
        .from("documents")
        .upload(path, file);

      if (uploadError) throw uploadError;

      const { error: dbError } = await supabase
        .from("candidates")
        .update({
          resume_file_path: path,
          resume_file_name: file.name,
          resume_file_size: file.size,
        })
        .eq("id", candidateId);

      if (dbError) throw dbError;

      await loadCandidates();
    } catch (e: any) {
      setError(e?.message ?? "Upload failed");
    }
  }

  async function downloadResume(path: string) {
    setError(null);

    const { data, error } = await supabase.storage
      .from("documents")
      .createSignedUrl(path, 60);

    if (error) {
      setError(error.message);
      return;
    }

    window.open(data.signedUrl, "_blank");
  }

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((c) => {
      const name = `${c.first_name} ${c.last_name}`.toLowerCase();
      const email = (c.email ?? "").toLowerCase();
      const skills = (c.skills ?? "").toLowerCase();
      return name.includes(q) || email.includes(q) || skills.includes(q);
    });
  }, [rows, query]);

  return (
    <div className="p-8 bg-slate-50 min-h-screen">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Candidates</h1>
          <p className="text-slate-500 mt-1">
            Manage candidates and upload resumes.
          </p>
        </div>

        <button
          onClick={() => setOpen(true)}
          className="rounded-xl bg-slate-900 text-white px-5 py-2 font-medium hover:bg-slate-800"
        >
          + Add Candidate
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 text-red-700 px-4 py-3">
          {error}
        </div>
      )}

      {/* Modal */}
      {open && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-lg p-6 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Add Candidate</h2>
              <button
                onClick={() => setOpen(false)}
                className="text-slate-600 hover:text-slate-900"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input
                className="border rounded-lg px-3 py-2"
                placeholder="First name *"
                value={form.first_name}
                onChange={(e) =>
                  setForm({ ...form, first_name: e.target.value })
                }
              />
              <input
                className="border rounded-lg px-3 py-2"
                placeholder="Last name *"
                value={form.last_name}
                onChange={(e) =>
                  setForm({ ...form, last_name: e.target.value })
                }
              />
              <input
                className="border rounded-lg px-3 py-2"
                placeholder="Email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
              <input
                className="border rounded-lg px-3 py-2"
                placeholder="Phone"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
              <input
                className="border rounded-lg px-3 py-2 md:col-span-2"
                placeholder="Location"
                value={form.location}
                onChange={(e) =>
                  setForm({ ...form, location: e.target.value })
                }
              />
              <input
                className="border rounded-lg px-3 py-2 md:col-span-2"
                placeholder="Skills (comma separated)"
                value={form.skills}
                onChange={(e) => setForm({ ...form, skills: e.target.value })}
              />
              <textarea
                className="border rounded-lg px-3 py-2 md:col-span-2"
                placeholder="Notes"
                rows={3}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>

            <div className="flex justify-end gap-2 mt-4">
              <button
                onClick={() => setOpen(false)}
                className="border rounded-lg px-4 py-2"
                disabled={saving}
              >
                Cancel
              </button>
              <button
                onClick={createCandidate}
                className="rounded-lg bg-slate-900 text-white px-4 py-2"
                disabled={saving}
              >
                {saving ? "Saving..." : "Save Candidate"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toolbar */}
      <div className="bg-white rounded-2xl border shadow-sm overflow-hidden mb-4">
        <div className="p-4 border-b flex items-center justify-between">
          <input
            placeholder="Search candidates (name, email, skills)..."
            className="border rounded-lg px-3 py-2 w-full max-w-md"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="text-sm text-slate-500 ml-4">
            {filteredRows.length} total
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-6">Loading...</div>
        ) : (
          <table className="w-full text-left">
            <thead className="bg-slate-50 border-b">
              <tr>
                <th className="p-4 text-sm font-medium text-slate-600">Name</th>
                <th className="p-4 text-sm font-medium text-slate-600">
                  Email
                </th>
                <th className="p-4 text-sm font-medium text-slate-600">
                  Resume
                </th>
                <th className="p-4 text-sm font-medium text-slate-600">
                  Created
                </th>
              </tr>
            </thead>

            <tbody>
              {filteredRows.length === 0 ? (
                <tr className="border-b">
                  <td className="p-4" colSpan={4}>
                    No candidates yet
                  </td>
                </tr>
              ) : (
                filteredRows.map((c) => (
                  <tr key={c.id} className="border-b hover:bg-slate-50">
                    <td className="p-4">
                      {c.first_name} {c.last_name}
                    </td>
                    <td className="p-4 text-slate-700">{c.email || "—"}</td>

                    {/* Resume column */}
                    <td className="p-4">
                      {c.resume_file_path ? (
                        <div className="flex items-center gap-3">
                          <span className="text-sm rounded-full bg-emerald-50 text-emerald-700 px-3 py-1 border border-emerald-100">
                            Uploaded
                          </span>

                          <button
                            onClick={() => downloadResume(c.resume_file_path!)}
                            className="text-slate-700 hover:text-slate-900 underline underline-offset-4"
                          >
                            Download
                          </button>

                          <span className="text-xs text-slate-500">
                            {c.resume_file_name
                              ? `${c.resume_file_name}${
                                  c.resume_file_size
                                    ? ` • ${formatBytes(c.resume_file_size)}`
                                    : ""
                                }`
                              : ""}
                          </span>

                          <label className="cursor-pointer text-slate-700 hover:text-slate-900 underline underline-offset-4">
                            Replace
                            <input
                              type="file"
                              accept=".pdf,.doc,.docx"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                uploadResume(c.id, file);
                                e.currentTarget.value = "";
                              }}
                            />
                          </label>
                        </div>
                      ) : (
                        <div className="flex items-center gap-3">
                          <span className="text-sm rounded-full bg-slate-50 text-slate-600 px-3 py-1 border">
                            Not yet
                          </span>

                          <label className="cursor-pointer text-slate-700 hover:text-slate-900 underline underline-offset-4">
                            Upload
                            <input
                              type="file"
                              accept=".pdf,.doc,.docx"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                uploadResume(c.id, file);
                                e.currentTarget.value = "";
                              }}
                            />
                          </label>
                        </div>
                      )}
                    </td>

                    <td className="p-4 text-slate-700">
                      {formatDate(new Date(c.created_at))}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}