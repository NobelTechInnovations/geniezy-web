'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { FiStar, FiCheckCircle, FiEdit2, FiClock, FiAlertCircle } from 'react-icons/fi';
import Dialog from '@/app/components/ui/Dialog';
import { useToast } from '@/app/components/ui/Toast';
import Stars from '@/app/components/ui/Stars';
import { reviewApi } from '@/app/redux/services/apiService';

const SORTS = [['recent', 'Most recent'], ['highest', 'Highest rated'], ['lowest', 'Lowest rated']];
const WORDS = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'];
const btn = 'min-h-11 px-5 text-sm';
const date = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
const plural = (n, word) => `${n.toLocaleString('en-IN')} ${word}${n === 1 ? '' : 's'}`;

function StarPicker({ value, onChange }) {
  return (
    <div>
      <div role="radiogroup" aria-label="Your rating" className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} star${n > 1 ? 's' : ''}, ${WORDS[n]}`}
            onClick={() => onChange(n)}
            className="flex h-11 w-11 items-center justify-center rounded-lg transition hover:bg-amber-50 focus-visible:outline-2 focus-visible:outline-brand"
          >
            <FiStar className={`text-3xl ${n <= value ? 'text-amber-500' : 'text-gray-300'}`} fill="currentColor" aria-hidden="true" />
          </button>
        ))}
      </div>
      <p className="mt-1 h-5 text-sm text-gray-600" aria-live="polite">{value ? WORDS[value] : 'Tap a star to rate'}</p>
    </div>
  );
}

function ReviewDialog({ productName, initial, onClose, onSaved, productId }) {
  const showToast = useToast();
  const [form, setForm] = useState({ rating: initial?.rating || 0, title: initial?.title || '', body: initial?.body || '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const remove = async () => {
    setBusy(true);
    setError('');
    try {
      const r = await reviewApi.remove(productId);
      showToast(r?.message || 'Your review is deleted');
      onSaved(null);
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not delete your review. Try again.');
      setBusy(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.rating) { setError('Choose a rating from 1 to 5 stars.'); return; }
    setBusy(true);
    setError('');
    try {
      const r = await reviewApi.save(productId, { rating: form.rating, title: form.title.trim(), body: form.body.trim() });
      showToast(r?.message || 'Thanks for your review');
      onSaved(r?.data);
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not save your review. Try again.');
      setBusy(false);
    }
  };

  return (
    <Dialog
      open
      title={initial ? 'Edit your review' : 'Write a review'}
      description={productName}
      onClose={onClose}
      busy={busy}
      footer={(
        <>
          {initial && (confirmDelete ? (
            <button type="button" onClick={remove} disabled={busy} className={`btn-plain ${btn} mr-auto !border-red-300 !text-red-700`}>Yes, delete it</button>
          ) : (
            <button type="button" onClick={() => setConfirmDelete(true)} disabled={busy} className={`btn-plain ${btn} mr-auto`}>Delete review</button>
          ))}
          <button type="button" onClick={onClose} disabled={busy} className={`btn-plain ${btn}`}>Cancel</button>
          <button type="submit" form="review-form" disabled={busy} className={`btn ${btn}`}>
            {busy && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" aria-hidden="true" />}
            {busy ? 'Saving…' : initial ? 'Update review' : 'Post review'}
          </button>
        </>
      )}
    >
      <form id="review-form" onSubmit={submit} noValidate className="space-y-5">
        <fieldset>
          <legend className="mb-1 text-sm font-semibold text-gray-900">Overall rating</legend>
          <StarPicker value={form.rating} onChange={(rating) => setForm((f) => ({ ...f, rating }))} />
        </fieldset>
        <div>
          <label htmlFor="review-title" className="mb-1 block text-sm font-semibold text-gray-900">Headline <span className="font-normal text-gray-500">(optional)</span></label>
          <input
            id="review-title"
            value={form.title}
            onChange={set('title')}
            maxLength={120}
            placeholder="What matters most?"
            className="field min-h-11 px-3 text-sm"
          />
        </div>
        <div>
          <label htmlFor="review-body" className="mb-1 block text-sm font-semibold text-gray-900">Your review <span className="font-normal text-gray-500">(optional)</span></label>
          <textarea
            id="review-body"
            value={form.body}
            onChange={set('body')}
            maxLength={3000}
            rows={5}
            placeholder="How was the quality, size and finish? Would you buy it again?"
            className="field px-3 py-2 text-sm"
          />
          <p className="mt-1 text-right text-xs text-gray-500">{form.body.length}/3000</p>
        </div>
        <p className="text-xs leading-relaxed text-gray-500">
          Reviews are checked before they go live, usually within minutes. Write about the product and your delivery;
          leave out phone numbers, emails, links and abusive words.
        </p>
        {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      </form>
    </Dialog>
  );
}

function ReviewItem({ review }) {
  return (
    <li className="py-4 first:pt-0">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="sr-only">{review.rating} out of 5 stars</span>
        <Stars value={review.rating} className="text-sm" />
        {review.title && <h3 className="text-sm font-semibold text-gray-900">{review.title}</h3>}
      </div>
      <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-gray-600">
        <span>{review.name}</span>
        <span aria-hidden="true">·</span>
        <span>{date(review.created_at)}</span>
        {review.verified_purchase && (
          <span className="inline-flex items-center gap-1 font-medium text-brand">
            <FiCheckCircle aria-hidden="true" /> Verified purchase
          </span>
        )}
        {review.mine && <span className="rounded-full bg-gray-100 px-2 py-0.5 font-medium text-gray-600">Your review</span>}
      </p>
      {review.body && <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-gray-700">{review.body}</p>}
    </li>
  );
}

/** Where the buyer's own review stands, while it isn't public (or after it was taken down). */
function MyReviewStatus({ review }) {
  if (!review || review.status === 'published') return null;
  const waiting = review.status === 'pending' || review.status === 'flagged';
  return (
    <div role="status" className={`rounded-lg border px-3 py-2.5 text-sm ${waiting ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-red-200 bg-red-50 text-red-800'}`}>
      <p className="flex items-center gap-1.5 font-semibold">
        {waiting ? <FiClock aria-hidden="true" /> : <FiAlertCircle aria-hidden="true" />}
        Your review: {review.status_label}
      </p>
      {review.status_note && <p className="mt-0.5 leading-relaxed">{review.status_note}</p>}
    </div>
  );
}

/**
 * Ratings and reviews. Anyone can read the published ones; a buyer can rate
 * a product once it has been delivered to them (a verified purchase), and
 * edit or delete that review later. New and edited reviews go live after
 * Oykloom's checks; the buyer sees where theirs stands.
 */
export default function ProductReviews({ productId, productName }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [sort, setSort] = useState('recent');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [failed, setFailed] = useState(false);
  const [writing, setWriting] = useState(false);

  const load = useCallback(async (page = 1) => {
    if (page === 1) setLoading(true); else setMore(true);
    try {
      const r = await reviewApi.list(productId, { page, sort });
      const next = r?.data;
      setData((prev) => (page > 1 && prev ? { ...next, reviews: [...prev.reviews, ...next.reviews] } : next));
      setFailed(false);
    } catch {
      if (page === 1) setFailed(true);
    } finally {
      setLoading(false);
      setMore(false);
    }
  }, [productId, sort]);

  useEffect(() => { if (productId) load(1); }, [productId, load]);

  const summary = data?.summary || { count: 0, average: 0, stars: {} };
  const viewer = data?.viewer || {};
  const here = `${pathname}${searchParams?.toString() ? `?${searchParams.toString()}` : ''}`;

  const action = viewer.can_review ? (
    <button type="button" onClick={() => setWriting(true)} className={`btn-plain ${btn} w-full`}>
      {viewer.my_review ? <><FiEdit2 aria-hidden="true" /> Edit your review</> : 'Write a review'}
    </button>
  ) : viewer.reason === 'sign_in' ? (
    <Link href={`/login?redirect=${encodeURIComponent(here)}`} className={`btn-plain ${btn} w-full`}>
      Sign in to write a review
    </Link>
  ) : viewer.reason === 'not_received' ? (
    <p className="text-sm text-gray-500">You can review this product once it has been delivered to you.</p>
  ) : null;

  return (
    <section id="reviews" aria-labelledby="pdp-reviews" className="card scroll-mt-32">
      <div className="flex items-center justify-between gap-3 border-b border-gray-200 px-5 py-4">
        <h2 id="pdp-reviews" className="scroll-mt-32 text-base font-semibold text-gray-900 sm:text-lg">Ratings &amp; reviews</h2>
        {summary.count > 0 && (
          <label className="flex items-center gap-2 text-sm text-gray-600">
            <span className="hidden sm:inline">Sort by</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="field min-h-10 w-auto px-2 text-sm"
            >
              {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
        )}
      </div>

      {loading && !data ? (
        <div className="grid gap-6 p-5 lg:grid-cols-3" aria-busy="true">
          <div className="h-32 animate-pulse rounded-lg bg-gray-100" />
          <div className="space-y-3 lg:col-span-2">
            <div className="h-16 animate-pulse rounded-lg bg-gray-100" />
            <div className="h-16 animate-pulse rounded-lg bg-gray-100" />
          </div>
        </div>
      ) : failed ? (
        <div className="p-5 text-sm text-gray-600">
          Reviews could not be loaded.{' '}
          <button type="button" onClick={() => load(1)} className="font-semibold text-brand hover:underline">Try again</button>
        </div>
      ) : (
        <div className="grid gap-6 p-5 lg:grid-cols-3">
          <div className="space-y-4">
            {summary.count > 0 ? (
              <>
                <div className="flex items-center gap-3">
                  <span className="text-4xl font-semibold tracking-tight text-gray-900">{summary.average.toFixed(1)}</span>
                  <div>
                    <Stars value={summary.average} className="text-lg" />
                    <p className="text-sm text-gray-500">{plural(summary.count, 'rating')}</p>
                  </div>
                </div>
                <ul className="space-y-1.5" aria-label="Ratings by stars">
                  {[5, 4, 3, 2, 1].map((s) => {
                    const n = summary.stars?.[s] || 0;
                    const pct = summary.count ? Math.round((n / summary.count) * 100) : 0;
                    return (
                      <li key={s} className="flex items-center gap-2 text-sm">
                        <span className="w-10 shrink-0 text-gray-600">{s} star</span>
                        <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-gray-100" aria-hidden="true">
                          <span className="block h-full rounded-full bg-amber-500" style={{ width: `${pct}%` }} />
                        </span>
                        <span className="w-10 shrink-0 text-right text-gray-500">{pct}%</span>
                      </li>
                    );
                  })}
                </ul>
              </>
            ) : (
              <div>
                <p className="font-semibold text-gray-900">No reviews yet</p>
                <p className="mt-1 text-sm text-gray-500">Reviews come from buyers who received this product.</p>
              </div>
            )}
            <MyReviewStatus review={viewer.my_review} />
            {action}
          </div>

          <div className="lg:col-span-2">
            {data?.reviews?.length ? (
              <>
                <ul className={`divide-y divide-gray-100 ${loading ? 'opacity-60' : ''}`}>
                  {data.reviews.map((r) => <ReviewItem key={r._id} review={r} />)}
                </ul>
                {data.page < data.pages && (
                  <button type="button" onClick={() => load(data.page + 1)} disabled={more} className={`btn-plain ${btn} mt-2`}>
                    {more ? 'Loading…' : 'Show more reviews'}
                  </button>
                )}
              </>
            ) : (
              <p className="text-sm text-gray-500">{summary.count ? '' : 'Be the first to share what you think once your order arrives.'}</p>
            )}
          </div>
        </div>
      )}

      {writing && (
        <ReviewDialog
          productId={productId}
          productName={productName}
          initial={viewer.my_review}
          onClose={() => setWriting(false)}
          onSaved={() => { setWriting(false); load(1); }}
        />
      )}
    </section>
  );
}
