import React, { useState } from 'react';
import { Star, MessageSquareCode, Reply, X, User } from 'lucide-react';
import { Review, Product } from '../types';
import { useAuth } from './AuthContext';
import { useLocalization } from './LocalizationContext';

interface ReviewsListProps {
  productId: string;
  productName: string;
  reviews: Review[];
  isDeveloper: boolean; // Is current user the developer of the product?
  hasVerifiedOwnership: boolean; // Has user actually purchased or downloaded this?
  onReviewSubmitted: (review: Review) => void;
  onReplySubmitted: (reviewId: string, replyText: string) => void;
}

export default function ReviewsList({
  productId,
  productName,
  reviews,
  isDeveloper,
  hasVerifiedOwnership,
  onReviewSubmitted,
  onReplySubmitted
}: ReviewsListProps) {
  const { user } = useAuth();
  const { t } = useLocalization();

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [replyText, setReplyText] = useState<Record<string, string>>({});
  const [activeReplyBox, setActiveReplyBox] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorVisible, setErrorVisible] = useState('');

  // Rating breakdowns percentages
  const totalReviews = reviews.length;
  const ratingCounts = [0, 0, 0, 0, 0]; // 1, 2, 3, 4, 5 stars
  reviews.forEach(r => {
    if (r.rating >= 1 && r.rating <= 5) {
      ratingCounts[r.rating - 1]++;
    }
  });

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;
    if (!user) return;

    setErrorVisible('');
    setSubmitting(true);

    try {
      const res = await fetch(`/api/products/${productId}/review`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          userId: user.id,
          userName: user.name,
          userAvatar: user.avatar || '',
          rating,
          comment
        })
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorVisible(data.error || 'Failed to submit review.');
      } else {
        onReviewSubmitted(data.review);
        setComment('');
        setRating(5);
      }
    } catch (e) {
      setErrorVisible('Connectivity issue. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendReply = async (reviewId: string) => {
    const text = replyText[reviewId];
    if (!text || !text.trim() || !user) return;

    try {
      const res = await fetch(`/api/products/${productId}/review/${reviewId}/reply`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          developerId: user.id,
          replyText: text
        })
      });

      if (res.ok) {
        const data = await res.json();
        onReplySubmitted(reviewId, text);
        setReplyText(prev => ({ ...prev, [reviewId]: '' }));
        setActiveReplyBox(null);
      }
    } catch (e) {
      console.error('Failed to submit developer reply:', e);
    }
  };

  return (
    <div id="product-reviews-section" className="space-y-8 text-left">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-center bg-white/[0.02] border border-white/5 rounded-2xl p-6">
        {/* Left Column: Average Evaluation */}
        <div className="text-center p-4">
          <h4 className="text-sm font-semibold tracking-wide uppercase text-gray-400 font-mono">
            Average Rating
          </h4>
          <span className="text-5xl font-extrabold text-white font-display mt-2 block">
            {totalReviews > 0 
              ? (reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews).toFixed(1)
              : '5.0'}
          </span>
          <div className="flex justify-center gap-1 mt-3">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star
                key={s}
                className={`w-4 h-4 fill-amber-400 text-amber-400`}
              />
            ))}
          </div>
          <p className="text-xs text-gray-500 font-mono mt-2">
            Based on {totalReviews} Reviews
          </p>
        </div>

        {/* Middle Column: Star Dist List */}
        <div className="md:col-span-2 space-y-2">
          {[5, 4, 3, 2, 1].map((sIdx) => {
            const count = ratingCounts[sIdx - 1];
            const pct = totalReviews > 0 ? (count / totalReviews) * 100 : 0;
            return (
              <div key={sIdx} className="flex items-center gap-3 text-xs text-gray-400">
                <span className="font-mono w-3">{sIdx}</span>
                <Star className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <div className="flex-1 h-2 bg-white/5 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-purple-500 to-fuchsia-500" 
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="font-mono text-gray-500 w-8 text-right">{count}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Review Submission Form block */}
      {user && !isDeveloper && (
        <div className="glass-card rounded-2xl p-6 border border-white/5 space-y-4">
          <h3 className="text-base font-semibold text-white tracking-tight font-display">
            Write a Review
          </h3>

          {!hasVerifiedOwnership ? (
            <div className="py-4 px-5 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-300 text-xs">
              Reviews require a verified purchase or download of {productName} before a user can post. Please install or purchase this product first.
            </div>
          ) : (
            <form onSubmit={handleSubmitReview} className="space-y-4">
              {errorVisible && (
                <p className="text-xs text-rose-400 font-medium">{errorVisible}</p>
              )}

              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-gray-400 font-mono">Select Rating:</span>
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setRating(s)}
                      className="text-amber-400 p-0.5 hover:scale-110 active:scale-95 transition-transform cursor-pointer"
                    >
                      <Star className={`w-5 h-5 ${s <= rating ? 'fill-amber-400 text-amber-400' : 'text-gray-700'}`} />
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Write your review comments here (No emojis permitted)..."
                rows={3}
                required
                className="w-full glass-input px-4 py-3 text-sm focus:ring-2 focus:ring-purple-500 font-sans"
              />

              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white rounded-xl text-xs font-semibold transition-all shadow-md active:scale-95 cursor-pointer font-display"
              >
                {submitting ? 'Submitting...' : 'Post Review'}
              </button>
            </form>
          )}
        </div>
      )}

      {/* Reviews Render Row */}
      <div className="space-y-4 pt-4">
        <h3 className="text-base font-semibold text-white tracking-tight border-b border-white/5 pb-2 font-display">
          User Feedback ({reviews.length})
        </h3>

        {reviews.length === 0 ? (
          <div className="text-center py-12 text-gray-500 text-sm font-sans">
            No feedback found. Be the first to download and write a review!
          </div>
        ) : (
          <div className="divide-y divide-white/5 space-y-4">
            {reviews.map((rev) => (
              <div key={rev.id} className="pt-4 first:pt-0 space-y-3">
                {/* Header Author block */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-purple-950/40 border border-white/10 flex items-center justify-center text-white font-bold text-xs shrink-0 font-display">
                      {rev.userAvatar ? (
                        <img src={rev.userAvatar} alt={rev.userName} className="w-full h-full object-cover rounded-full" />
                      ) : (
                        <User className="w-4 h-4 text-purple-400" />
                      )}
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-white tracking-tight font-display">
                        {rev.userName}
                      </h4>
                      <div className="flex items-center gap-2 mt-0.5">
                        <div className="flex gap-0.5">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-3 h-3 ${s <= rev.rating ? 'text-amber-400 fill-amber-400' : 'text-gray-700'}`}
                            />
                          ))}
                        </div>
                        <span className="text-[10px] text-gray-500 font-mono">{rev.date}</span>
                      </div>
                    </div>
                  </div>

                  {/* Dev Reply Action button */}
                  {isDeveloper && !rev.reply && (
                    <button
                      onClick={() => setActiveReplyBox(activeReplyBox === rev.id ? null : rev.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-white/10 text-white rounded-lg text-xs leading-none transition-colors cursor-pointer"
                    >
                      <Reply className="w-3.5 h-3.5" />
                      Reply
                    </button>
                  )}
                </div>

                {/* Comment contents */}
                <p className="text-sm text-gray-300 pl-13 leading-relaxed font-sans">
                  {rev.comment}
                </p>

                {/* Developer Answered block */}
                {rev.reply && (
                  <div className="ml-13 p-4 bg-purple-500/5 rounded-xl border border-purple-500/10 space-y-1.5">
                    <div className="flex items-center gap-2">
                      <MessageSquareCode className="w-4 h-4 text-fuchsia-400 shrink-0" />
                      <span className="text-xs font-semibold text-fuchsia-400 tracking-tight font-display">
                        Publisher's Response
                      </span>
                      <span className="text-[10px] text-gray-500 font-mono ml-auto">{rev.reply.date}</span>
                    </div>
                    <p className="text-xs text-gray-300 leading-relaxed font-sans">
                      {rev.reply.text}
                    </p>
                  </div>
                )}

                {/* Active Reply box widget */}
                {activeReplyBox === rev.id && (
                  <div className="ml-13 p-4 bg-white/[0.01] border border-white/5 rounded-xl space-y-3 text-right">
                    <div className="flex items-center justify-between border-b border-white/5 pb-1.5">
                      <span className="text-xs font-semibold text-gray-400 font-mono">Replying to {rev.userName}</span>
                      <button onClick={() => setActiveReplyBox(null)} className="text-gray-500 hover:text-white cursor-pointer select-none">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <textarea
                      value={replyText[rev.id] || ''}
                      onChange={(e) => setReplyText({ ...replyText, [rev.id]: e.target.value })}
                      placeholder="Type your response to the user..."
                      rows={2}
                      className="w-full glass-input px-3 py-2 text-xs focus:ring-1 focus:ring-purple-500 font-sans"
                    />
                    <button
                      onClick={() => handleSendReply(rev.id)}
                      className="px-4 py-1.5 bg-gradient-to-r from-purple-600 to-fuchsia-600 text-white font-semibold rounded-lg text-xs tracking-wide transition-all scale-95 active:scale-90 cursor-pointer font-display"
                    >
                      Send Message
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
