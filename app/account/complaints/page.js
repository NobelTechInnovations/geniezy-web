"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FiChevronLeft, FiMessageSquare } from "react-icons/fi";
import { complaintApi } from "../../redux/services/apiService";
import usePageTitle from "../../hooks/usePageTitle";

const STATUS = {
  open: { label: "Received", tone: "bg-gray-100 text-gray-700" },
  acknowledged: { label: "Acknowledged", tone: "bg-info-50 text-info-700" },
  in_progress: { label: "Being looked into", tone: "bg-amber-50 text-amber-800" },
  resolved: { label: "Resolved", tone: "bg-brand-soft text-brand" },
  closed: { label: "Closed", tone: "bg-gray-100 text-gray-600" },
  rejected: { label: "Not upheld", tone: "bg-amber-50 text-amber-800" },
};
const when = (d) => (d ? new Date(d).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "");

const AUTHOR = { staff: "Oykloom support", buyer: "You" };
const BUBBLE = { staff: "bg-brand-faint text-gray-800", seller: "bg-amber-50 text-gray-800", buyer: "bg-gray-50 text-gray-700" };

/** The buyer's reply box: staff read it, and for an order its seller too (without your phone or email). */
function ReplyBox({ complaint, onSent }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!complaint.can_reply) return null;
  const send = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    setError("");
    try {
      const r = await complaintApi.reply(complaint.reference, text.trim());
      setText("");
      onSent(r.data);
    } catch (err) {
      setError(err.response?.data?.message || "Could not send your message");
    } finally {
      setBusy(false);
    }
  };
  const id = `reply-${complaint.reference}`;
  return (
    <form onSubmit={send} className="space-y-2">
      <label htmlFor={id} className="text-xs font-medium text-gray-600">Reply</label>
      <textarea id={id} rows={3} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} className="field w-full px-3 py-2 text-sm"
        placeholder={complaint.order_number ? "Write to Oykloom support and the seller" : "Write to Oykloom support"} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-gray-500">{complaint.order_number ? "The seller sees your first name and this chat, never your phone or email." : "Only Oykloom support reads this."}</p>
        <button type="submit" disabled={busy || !text.trim()} className="btn min-h-10 px-5 text-sm">{busy ? "Sending…" : "Send"}</button>
      </div>
      {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
    </form>
  );
}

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
      if (err.response?.status === 401) return router.push("/login?redirect=/account/complaints");
      setError(err.response?.data?.message || "Could not load your complaints");
    });

  useEffect(() => {
    const token = typeof window !== "undefined" ? localStorage.getItem("geniezy_token") : null;
    if (!token) {
      router.push(`/login?redirect=${encodeURIComponent("/account/complaints" + (typeof window !== "undefined" ? window.location.search : ""))}`);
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

  const input = "field px-3 py-2.5 text-sm";
  return (
    <main className="bg-canvas min-h-screen">
      <div className="container mx-auto max-w-3xl px-4 py-6">
        <Link href="/account" className="inline-flex min-h-11 items-center gap-1 text-sm text-brand hover:underline">
          <FiChevronLeft aria-hidden="true" /> Your account
        </Link>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-semibold text-gray-900">Your complaints</h1>
          {!showForm && (
            <button type="button" onClick={() => setShowForm(true)} className="btn min-h-11 px-5 text-sm">
              Raise a complaint
            </button>
          )}
        </div>
        <p className="mt-1 text-sm text-gray-600">
          You get a reference number at once. We acknowledge every complaint within 24 hours and give a decision within 15 days.{" "}
          <Link href="/policies/grievance" className="font-medium text-brand hover:underline">Grievance policy</Link>
        </p>

        {notice && (
          <p role="status" className={`mt-4 rounded-lg p-3 text-sm ${notice.ok ? "bg-brand-soft text-brand" : "bg-red-50 text-red-700"}`}>{notice.text}</p>
        )}

        {showForm && (
          <form onSubmit={submit} className="card mt-4 space-y-3 p-5">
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
              <button type="submit" disabled={busy} className="btn min-h-11 px-6 text-sm">
                {busy ? "Sending…" : "Submit"}
              </button>
              <button type="button" onClick={() => setShowForm(false)} className="btn-plain min-h-11 px-5 text-sm">Cancel</button>
            </div>
          </form>
        )}

        <div className="mt-5">
          {error ? (
            <p role="alert" className="card p-6 text-center text-sm text-red-600">{error}</p>
          ) : !items ? (
            <div className="space-y-3" aria-busy="true">{[0, 1].map((i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-gray-100" />)}</div>
          ) : items.length === 0 ? (
            <div className="card flex flex-col items-center py-12 text-center">
              <FiMessageSquare className="mb-3 text-4xl text-gray-300" aria-hidden="true" />
              <p className="text-sm text-gray-500">You have no complaints.</p>
            </div>
          ) : (
            <ul className="space-y-3">
              {items.map((c) => {
                const st = (c.outcome === "rejected" && STATUS.rejected) || STATUS[c.status] || STATUS.open;
                const open = openRef === c.reference;
                return (
                  <li key={c.reference} className="card overflow-hidden">
                    <button type="button" onClick={() => setOpenRef(open ? null : c.reference)} className="flex w-full items-start justify-between gap-3 p-4 text-left hover:bg-gray-50">
                      <div className="min-w-0">
                        <p className="font-mono text-xs text-gray-500">{c.reference}</p>
                        <p className="mt-0.5 font-medium text-gray-900">{c.subject}</p>
                        <p className="text-xs text-gray-500">{c.category_label}{c.order_number ? ` · order ${c.order_number}` : ""} · {when(c.filed_at)}</p>
                      </div>
                      <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${st.tone}`}>{st.label}</span>
                    </button>
                    {open && (
                      <div className="space-y-3 border-t border-gray-200 p-4">
                        <p className="text-xs text-gray-500">
                          {c.status === "resolved" || c.status === "closed"
                            ? `Decided ${when(c.resolved_at)}`
                            : `Decision due by ${when(c.resolve_due)}`}
                        </p>
                        {c.resolution && (c.outcome === "rejected"
                          ? <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900"><strong>Not upheld:</strong> {c.resolution}</p>
                          : <p className="rounded-lg bg-brand-soft p-3 text-sm text-brand-dark"><strong>Decision:</strong> {c.resolution}</p>)}
                        {c.messages.map((m, i) => (
                          <div key={i} className={`rounded-lg p-3 text-sm ${BUBBLE[m.from] || BUBBLE.buyer}`}>
                            <p className="mb-1 text-xs text-gray-500">{m.from === "seller" ? `Seller · ${m.by_name || "the shop"}` : AUTHOR[m.from] || "You"} · {when(m.at)}</p>
                            <p className="whitespace-pre-wrap">{m.text}</p>
                          </div>
                        ))}
                        <ReplyBox complaint={c} onSent={(updated) => setItems((list) => list.map((x) => (x.reference === updated.reference ? updated : x)))} />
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
