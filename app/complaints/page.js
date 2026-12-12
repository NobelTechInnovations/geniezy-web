"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FiChevronLeft, FiMessageSquare } from "react-icons/fi";
import { complaintApi } from "../redux/services/apiService";
import usePageTitle from "../hooks/usePageTitle";

const STATUS = {
  open: { label: "Received", tone: "bg-gray-100 text-gray-700" },
  acknowledged: { label: "Acknowledged", tone: "bg-blue-50 text-blue-700" },
  in_progress: { label: "Being looked into", tone: "bg-amber-50 text-amber-700" },
  resolved: { label: "Resolved", tone: "bg-green-50 text-green-700" },
  closed: { label: "Closed", tone: "bg-gray-100 text-gray-600" },
};
const when = (d) => (d ? new Date(d).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "");

/** The buyer's complaints: file one (reference at once) and follow each to a decision. */
export default function ComplaintsPage() {
  return (
    <Suspense fallback={null}>
      <Complaints />
    </Suspense>
  );
}

function Complaints() {
  usePageTitle("Complaints");
  const router = useRouter();
  const params = useSearchParams();
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);
  const [categories, setCategories] = useState([]);
  const [showForm, setShowForm] = useState(Boolean(params.get("new") || params.get("order")));
  const [form, setForm] = useState({ category: params.get("order") ? "order" : "other", subject: "", details: "", order_number: params.get("order") || "" });
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [openRef, setOpenRef] = useState(params.get("ref"));

  const load = () => complaintApi.list()
    .then((r) => (r?.success ? setItems(r.data || []) : setError(r?.message || "Could not load your complaints")))
    .catch((err) => {
      if (err.response?.status === 401) return router.push("/login?redirect=/complaints");
      setError(err.response?.data?.message || "Could not load your complaints");
    });

  useEffect(() => {
    const token = typeof window !== "undefined" ? localStorage.getItem("geniezy_token") : null;
    if (!token) {
      router.push(`/login?redirect=${encodeURIComponent("/complaints" + (typeof window !== "undefined" ? window.location.search : ""))}`);
      return;
    }
    load();
    complaintApi.options().then((r) => r?.success && setCategories(r.data.categories || [])).catch(() => {});
  }, [router]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      const r = await complaintApi.file({ ...form, order_number: form.order_number.trim() || undefined });
      setNotice({ ok: true, text: `Registered. Your reference is ${r.data.reference}. We will acknowledge it within 24 hours and decide within 15 days.` });
      setForm({ category: "other", subject: "", details: "", order_number: "" });
      setShowForm(false);
      setOpenRef(r.data.reference);
      load();
    } catch (err) {
      setNotice({ ok: false, text: err.response?.data?.message || "Could not register your complaint" });
    } finally {
      setBusy(false);
    }
  };

  const input = "w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-brand focus:outline-none";
  return (
    <main className="bg-gray-50 min-h-screen">
      <div className="container mx-auto max-w-3xl px-4 py-6">
        <Link href="/orders" className="inline-flex min-h-11 items-center gap-1 text-sm text-brand hover:underline">
          <FiChevronLeft aria-hidden="true" /> Your orders
        </Link>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-semibold text-gray-900">Complaints</h1>
          {!showForm && (
            <button type="button" onClick={() => setShowForm(true)} className="inline-flex min-h-11 items-center rounded-full bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-dark">
              Raise a complaint
            </button>
          )}
        </div>
        <p className="mt-1 text-sm text-gray-600">
          You get a reference number at once. We acknowledge every complaint within 24 hours and give a decision within 15 days.{" "}
          <Link href="/policies/grievance" className="font-medium text-brand hover:underline">Grievance policy</Link>
        </p>

        {notice && (
          <p role="status" className={`mt-4 rounded-lg p-3 text-sm ${notice.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>{notice.text}</p>
        )}

        {showForm && (
          <form onSubmit={submit} className="mt-4 space-y-3 rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm">
                <span className="text-gray-700">What is it about?</span>
                <select className={`${input} mt-1`} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  {(categories.length ? categories : [{ id: "other", label: "Something else" }]).map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                </select>
              </label>
              <label className="block text-sm">
                <span className="text-gray-700">Order number (if any)</span>
                <input className={`${input} mt-1`} value={form.order_number} onChange={(e) => setForm({ ...form, order_number: e.target.value })} placeholder="e.g. OYK-…" />
              </label>
            </div>
            <label className="block text-sm">
              <span className="text-gray-700">Title</span>
              <input className={`${input} mt-1`} required maxLength={120} value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
            </label>
            <label className="block text-sm">
              <span className="text-gray-700">What happened?</span>
              <textarea className={`${input} mt-1`} required rows={5} maxLength={4000} value={form.details} onChange={(e) => setForm({ ...form, details: e.target.value })} />
            </label>
            <div className="flex gap-3">
              <button type="submit" disabled={busy} className="inline-flex min-h-11 items-center rounded-full bg-brand px-6 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60">
                {busy ? "Sending…" : "Submit"}
              </button>
              <button type="button" onClick={() => setShowForm(false)} className="min-h-11 px-4 text-sm text-gray-600 hover:underline">Cancel</button>
            </div>
          </form>
        )}

        <div className="mt-5">
          {error ? (
            <p role="alert" className="rounded-xl border border-red-100 bg-white p-6 text-center text-sm text-red-600">{error}</p>
          ) : !items ? (
            <div className="space-y-3" aria-busy="true">{[0, 1].map((i) => <div key={i} className="h-24 animate-pulse rounded-xl bg-gray-200" />)}</div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center rounded-xl border border-gray-100 bg-white py-12 text-center shadow-sm">
              <FiMessageSquare className="mb-3 text-4xl text-gray-300" aria-hidden="true" />
              <p className="text-sm text-gray-500">You have no complaints.</p>
            </div>
          ) : (
            <ul className="space-y-3">
              {items.map((c) => {
                const st = STATUS[c.status] || STATUS.open;
                const open = openRef === c.reference;
                return (
                  <li key={c.reference} className="rounded-xl border border-gray-100 bg-white shadow-sm">
                    <button type="button" onClick={() => setOpenRef(open ? null : c.reference)} className="flex w-full items-start justify-between gap-3 p-4 text-left hover:bg-gray-50">
                      <div className="min-w-0">
                        <p className="font-mono text-xs text-gray-500">{c.reference}</p>
                        <p className="mt-0.5 font-medium text-gray-900">{c.subject}</p>
                        <p className="text-xs text-gray-500">{c.category_label}{c.order_number ? ` · order ${c.order_number}` : ""} · {when(c.filed_at)}</p>
                      </div>
                      <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${st.tone}`}>{st.label}</span>
                    </button>
                    {open && (
                      <div className="space-y-3 border-t border-gray-100 p-4">
                        <p className="text-xs text-gray-500">
                          {c.status === "resolved" || c.status === "closed"
                            ? `Decided ${when(c.resolved_at)}`
                            : `Decision due by ${when(c.resolve_due)}`}
                        </p>
                        {c.resolution && <p className="rounded-lg bg-green-50 p-3 text-sm text-green-800"><strong>Decision:</strong> {c.resolution}</p>}
                        {c.messages.map((m, i) => (
                          <div key={i} className={`rounded-lg p-3 text-sm ${m.from === "staff" ? "bg-blue-50 text-gray-800" : "bg-gray-50 text-gray-700"}`}>
                            <p className="mb-1 text-xs text-gray-500">{m.from === "staff" ? "Oykloom support" : "You"} · {when(m.at)}</p>
                            <p className="whitespace-pre-wrap">{m.text}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </main>
  );
}
