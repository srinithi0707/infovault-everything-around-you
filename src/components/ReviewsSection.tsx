import { FormEvent, useMemo, useState } from 'react';
import { CheckCircle2, MessageSquare, Star } from 'lucide-react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { isValidSafeHttpsUrl } from '../lib/defaults';
import type { ReviewItem } from '../types/portal';

interface ReviewsSectionProps {
  approvedReviews: ReviewItem[];
  loading: boolean;
  error: string | null;
}

export function ReviewsSection({
  approvedReviews,
  loading,
  error,
}: ReviewsSectionProps) {
  const [userName, setUserName] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [profileImageUrl, setProfileImageUrl] = useState('');
  const [honeypot, setHoneypot] = useState(''); // Anti-spam hidden field
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedOk, setSubmittedOk] = useState(false);

  const stats = useMemo(() => {
    const total = approvedReviews.length;
    if (total === 0) {
      return {
        total: 0,
        average: null as number | null,
        distribution: [5, 4, 3, 2, 1].map((s) => ({ stars: s, count: 0, pct: 0 })),
      };
    }
    const sum = approvedReviews.reduce((acc, r) => acc + r.rating, 0);
    const distribution = [5, 4, 3, 2, 1].map((stars) => {
      const count = approvedReviews.filter((r) => r.rating === stars).length;
      return { stars, count, pct: Math.round((count / total) * 100) };
    });
    return {
      total,
      average: sum / total,
      distribution,
    };
  }, [approvedReviews]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmittedOk(false);

    // Silent drop if spam bot filled honeypot
    if (honeypot.trim().length > 0) {
      setSubmittedOk(true);
      return;
    }

    const cleanName = userName.trim();
    const cleanComment = comment.trim();
    const cleanImg = profileImageUrl.trim();

    if (cleanName.length < 2 || cleanName.length > 80) {
      setFormError('Please enter your name (2–80 characters).');
      return;
    }
    if (cleanComment.length < 10 || cleanComment.length > 1200) {
      setFormError('Please write a review between 10 and 1,200 characters.');
      return;
    }
    if (cleanImg && !isValidSafeHttpsUrl(cleanImg)) {
      setFormError('Profile image URL must start with https:// or be left blank.');
      return;
    }

    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        userName: cleanName,
        rating: Math.min(5, Math.max(1, Math.round(rating))),
        comment: cleanComment,
        status: 'pending',
        displayDate: new Date().toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        }),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (cleanImg) {
        payload.profileImageUrl = cleanImg;
      }

      await addDoc(collection(db, 'reviews'), payload);
      setUserName('');
      setRating(5);
      setComment('');
      setProfileImageUrl('');
      setSubmittedOk(true);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, 'reviews');
      } catch {
        setFormError('Could not submit your review right now. Please try again in a moment.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="reviews" className="bg-white py-12 sm:py-16 lg:py-24 border-b border-[#E5E5E7]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10 sm:mb-12">
          <p className="text-sm font-semibold text-[#FF6B00] mb-2">Community Feedback</p>
          <h2 className="font-display font-bold text-[clamp(1.625rem,3.5vw,2.25rem)] leading-[1.15] tracking-tight text-[#0D0D0D]">
            What People Say About InfoVault
          </h2>
          <p className="text-sm sm:text-base text-[#52525B] mt-3 leading-relaxed">
            Ratings and reviews are calculated strictly from real, administrator-approved submissions. Every new review is moderated before public display.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-10 mb-12 sm:mb-14">
          {/* Left: Real Rating Breakdown */}
          <div className="lg:col-span-5 rounded-2xl bg-[#F6F6F7] border border-[#E5E5E7] p-5 sm:p-8 flex flex-col justify-between min-w-0">
            <div>
              <p className="text-xs font-semibold text-[#52525B] mb-2">Verified Rating Summary</p>
              <div className="flex items-end gap-3 mb-2">
                <span className="font-display font-extrabold text-[clamp(2.5rem,6vw,3rem)] text-[#0D0D0D] tabular-nums leading-none">
                  {stats.average !== null ? stats.average.toFixed(1) : '—'}
                </span>
                <div className="pb-1">
                  <div className="flex items-center gap-0.5 mb-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-4 h-4 ${
                          stats.average !== null && s <= Math.round(stats.average)
                            ? 'fill-[#FF6B00] text-[#FF6B00]'
                            : 'text-[#D4D4D8]'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-xs text-[#52525B] tabular-nums">
                    {stats.total} approved {stats.total === 1 ? 'review' : 'reviews'}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-2.5 mt-8 pt-6 border-t border-[#E5E5E7]">
              {stats.distribution.map((row) => (
                <div key={row.stars} className="flex items-center gap-3 text-xs">
                  <span className="w-10 font-mono text-[#0D0D0D] tabular-nums">
                    {row.stars} ★
                  </span>
                  <div className="flex-1 h-2 bg-[#E5E5E7] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#FF6B00] rounded-full transition-all duration-300"
                      style={{ width: `${row.pct}%` }}
                    />
                  </div>
                  <span className="w-8 text-right font-mono text-[#52525B] tabular-nums">
                    {row.count}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Submit Review Form */}
          <div className="lg:col-span-7 rounded-2xl border border-[#E5E5E7] bg-white p-5 sm:p-8 min-w-0">
            <h3 className="font-display font-bold text-xl text-[#0D0D0D] mb-1">
              Share Your Experience
            </h3>
            <p className="text-sm text-[#52525B] mb-6">
              Submitted reviews appear publicly once approved by an InfoVault administrator.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Honeypot anti-spam field */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="review-website-hp">Website</label>
                <input
                  id="review-website-hp"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="review-name"
                    className="block text-xs font-semibold text-[#0D0D0D] mb-1.5"
                  >
                    Your Name *
                  </label>
                  <input
                    id="review-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={userName}
                    onChange={(e) => setUserName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full min-h-[44px] rounded-xl border border-[#E5E5E7] bg-white px-3.5 py-2.5 text-sm text-[#0D0D0D] placeholder:text-[#A1A1AA] focus:border-[#FF6B00] focus:outline-none"
                  />
                </div>

                <div>
                  <span id="review-rating-label" className="block text-xs font-semibold text-[#0D0D0D] mb-1.5">
                    Star Rating *
                  </span>
                  <div
                    className="flex items-center gap-0.5 sm:gap-1 min-h-[44px]"
                    role="radiogroup"
                    aria-labelledby="review-rating-label"
                  >
                    {[1, 2, 3, 4, 5].map((value) => (
                      <button
                        key={value}
                        type="button"
                        role="radio"
                        aria-checked={rating === value}
                        onClick={() => setRating(value)}
                        aria-label={`Rate ${value} out of 5 stars`}
                        className="w-11 h-11 inline-flex items-center justify-center rounded-lg hover:bg-[#FFF3E8] transition-colors cursor-pointer shrink-0"
                      >
                        <Star
                          className={`w-6 h-6 transition-colors ${
                            value <= rating
                              ? 'fill-[#FF6B00] text-[#FF6B00]'
                              : 'text-[#D4D4D8]'
                          }`}
                        />
                      </button>
                    ))}
                    <span className="ml-1.5 text-xs font-mono text-[#52525B] tabular-nums">
                      {rating}/5
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="review-comment"
                  className="block text-xs font-semibold text-[#0D0D0D] mb-1.5"
                >
                  Written Review *
                </label>
                <textarea
                  id="review-comment"
                  required
                  rows={3}
                  minLength={10}
                  maxLength={1200}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Tell others how you use InfoVault..."
                  className="w-full rounded-xl border border-[#E5E5E7] bg-white px-3.5 py-2.5 text-sm text-[#0D0D0D] placeholder:text-[#A1A1AA] focus:border-[#FF6B00] focus:outline-none resize-none"
                />
              </div>

              <div>
                <label
                  htmlFor="review-avatar"
                  className="block text-xs font-semibold text-[#0D0D0D] mb-1.5"
                >
                  Optional Profile Image URL (https://)
                </label>
                <input
                  id="review-avatar"
                  type="url"
                  maxLength={500}
                  value={profileImageUrl}
                  onChange={(e) => setProfileImageUrl(e.target.value)}
                  placeholder="https://example.com/photo.jpg"
                  className="w-full min-h-[44px] rounded-xl border border-[#E5E5E7] bg-white px-3.5 py-2.5 text-sm text-[#0D0D0D] placeholder:text-[#A1A1AA] focus:border-[#FF6B00] focus:outline-none"
                />
              </div>

              {formError && (
                <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5" role="alert">
                  {formError}
                </p>
              )}

              {submittedOk && (
                <p className="text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2.5 flex items-center gap-2" aria-live="polite">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  Thank you! Your review has been submitted for administrator approval.
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto inline-flex items-center justify-center px-6 min-h-[48px] py-3 rounded-xl bg-[#0D0D0D] hover:bg-[#262629] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                {submitting ? 'Submitting Review...' : 'Submit Review for Approval'}
              </button>
            </form>
          </div>
        </div>

        {/* Approved Reviews Grid */}
        {error && (
          <div className="mb-6 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-44 rounded-2xl bg-[#F6F6F7] border border-[#E5E5E7]" />
            ))}
          </div>
        ) : approvedReviews.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D4D4D8] bg-[#F6F6F7]/50 p-12 text-center">
            <MessageSquare className="w-8 h-8 text-[#A1A1AA] mx-auto mb-3" />
            <p className="font-display font-bold text-base text-[#0D0D0D]">
              No approved reviews yet
            </p>
            <p className="text-sm text-[#52525B] mt-1 max-w-md mx-auto">
              Be the first real user to share feedback about InfoVault. Approved reviews will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {approvedReviews.map((rev) => (
              <article
                key={rev.id}
                className="rounded-2xl border border-[#E5E5E7] bg-white p-5 sm:p-6 flex flex-col justify-between min-w-0"
              >
                <div className="min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <div className="flex items-center gap-0.5 shrink-0" aria-label={`${rev.rating} out of 5 stars`}>
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-4 h-4 ${
                            s <= rev.rating
                              ? 'fill-[#FF6B00] text-[#FF6B00]'
                              : 'text-[#E5E5E7]'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-xs text-[#52525B] tabular-nums shrink-0">
                      {rev.displayDate}
                    </span>
                  </div>
                  <p className="text-sm text-[#0D0D0D] leading-relaxed mb-6 break-words">
                    &ldquo;{rev.comment}&rdquo;
                  </p>
                </div>
                <div className="flex items-center gap-3 pt-4 border-t border-[#E5E5E7] min-w-0">
                  {rev.profileImageUrl && isValidSafeHttpsUrl(rev.profileImageUrl) ? (
                    <img
                      src={rev.profileImageUrl}
                      alt={rev.userName}
                      width={36}
                      height={36}
                      loading="lazy"
                      decoding="async"
                      className="w-9 h-9 rounded-full object-cover border border-[#E5E5E7] shrink-0"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-[#0D0D0D] text-white font-display font-bold text-sm flex items-center justify-center shrink-0">
                      {rev.userName.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0D0D0D] truncate">
                      {rev.userName}
                    </p>
                    <p className="text-xs text-[#52525B]">Approved review</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
