"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supabase";

type ClientRow = {
  id: string;
  created_at: string;
  name: string;
  contact_name: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  location: string | null;
  notes: string | null;
};

function formatDate(d: Date) {
  return d.toLocaleString();
}

export default function ClientsPage() {
  const [rows, setRows] = useState<ClientRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [query, setQuery] = useState("");

  const [form, setForm] = useState({
    name: "",
    contact_name: "",
    contact_email: "",
    contact_phone: "",
    location: "",
    notes: "",
  });

  async function loadClients() {
    setLoading(true);
    setError(null);

    const { data, error } = await supabase
      .from("clients")
      .select(
        "id, created_at, name, contact_name, contact_email, contact_phone, location, notes"
      )
      .order("created_at", { ascending: false });

    if (error) {
      setError(error.message);
      setRows([]);
    } else {
      setRows((data ?? []) as ClientRow[]);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadClients();
  }, []);

  async function createClient() {
    setSaving(true);
    setError(null);

    const payload = {
      name: form.name.trim(),
      contact_name: form.contact_name.trim() || null,
      contact_email: form.contact_email.trim() || null,
      contact_phone: form.contact_phone.trim() || null,
      location: form.location.trim() || null,
      notes: form.notes.trim() || null,
    };

    if (!payload.name) {
      setError("Client name is required.");
      setSaving(false);
      return;
    }

    const { error } = await supabase.from("clients").insert(payload);

    if (error) {
      setError(error.message);
      setSaving(false);
      return;
    }

    setForm({
      name: "",
      contact_name: "",
      contact_email: "",
      contact_phone: "",
      location: "",
      notes: "",
    });

    setOpen(false);
    setSaving(false);
    loadClients();
  }

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((c) => {
      const name = (c.name ?? "").toLowerCase();
      const contact = (c.contact_name ?? "").toLowerCase();
      const email = (c.contact_email ?? "").toLowerCase();
      const location = (c.location ?? "").toLowerCase();
      return (
        name.includes(q) ||
        contact.includes(q) ||
        email.includes(q) ||
        location.includes(q)
      );
    });
  }, [rows, query]);

  return (
    <div className="p-8 bg-slate-50 min-h-screen">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Clients</h1>
          <p className="text-slate-500 mt-1">Manage client companies.</p>
        </div>

        <button
          onClick={() => setOpen(true)}
          className="rounded-xl bg-slate-900 text-white px-5 py-2 font-medium hover:bg-slate-800"
        >
          + Add Client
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
              <h2 className="text-lg font-semibold">Add Client</h2>
              <button
                onClick={() => setOpen(false)}
                className="text-slate-600 hover:text-slate-900"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input
                className="border rounded-lg px-3 py-2 md:col-span-2"
                placeholder="Client name *"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
              <input
                className="border rounded-lg px-3 py-2"
                placeholder="Contact name"
                value={form.contact_name}
                onChange={(e) =>
                  setForm({ ...form, contact_name: e.target.value })
                }
              />
              <input
                className="border rounded-lg px-3 py-2"
                placeholder="Contact phone"
                value={form.contact_phone}
                onChange={(e) =>
                  setForm({ ...form, contact_phone: e.target.value })
                }
              />
              <input
                className="border rounded-lg px-3 py-2 md:col-span-2"
                placeholder="Contact email"
                value={form.contact_email}
                onChange={(e) =>
                  setForm({ ...form, contact_email: e.target.value })
                }
              />
              <input
                className="border rounded-lg px-3 py-2 md:col-span-2"
                placeholder="Location"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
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
                onClick={createClient}
                className="rounded-lg bg-slate-900 text-white px-4 py-2"
                disabled={saving}
              >
                {saving ? "Saving..." : "Save Client"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toolbar */}
      <div className="bg-white rounded-2xl border shadow-sm overflow-hidden mb-4">
        <div className="p-4 border-b flex items-center justify-between">
          <input
            placeholder="Search clients (name, contact, email, location)..."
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
                <th className="p-4 text-sm font-medium text-slate-600">
                  Client
                </th>
                <th className="p-4 text-sm font-medium text-slate-600">
                  Contact
                </th>
                <th className="p-4 text-sm font-medium text-slate-600">
                  Email
                </th>
                <th className="p-4 text-sm font-medium text-slate-600">
                  Location
                </th>
                <th className="p-4 text-sm font-medium text-slate-600">
                  Created
                </th>
              </tr>
            </thead>

            <tbody>
              {filteredRows.length === 0 ? (
                <tr className="border-b">
                  <td className="p-4" colSpan={5}>
                    No clients yet
                  </td>
                </tr>
              ) : (
                filteredRows.map((c) => (
                  <tr key={c.id} className="border-b hover:bg-slate-50">
                    <td className="p-4 font-medium text-slate-900">{c.name}</td>
                    <td className="p-4 text-slate-700">
                      {c.contact_name || "—"}
                    </td>
                    <td className="p-4 text-slate-700">
                      {c.contact_email || "—"}
                    </td>
                    <td className="p-4 text-slate-700">{c.location || "—"}</td>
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