import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Loader2,
  MapPin,
  MessageSquare,
  Navigation,
  Phone,
  Star,
  Wrench,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import BookingChat from '../components/BookingChat';
import LiveTrackingMap from '../components/LiveTrackingMap';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import {
  createReview,
  listMyBookings,
  subscribeToCustomerBookings,
  unsubscribeChannel,
  updateBookingStatus,
} from '../lib/api';

const STATUS_BADGE = {
  pending: {
    label: 'Pending',
    className: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  },
  accepted: {
    label: 'Accepted',
    className: 'border-sky-500/30 bg-sky-500/10 text-sky-300',
  },
  rejected: {
    label: 'Rejected',
    className: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
  },
  in_progress: {
    label: 'In Progress',
    className: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300',
  },
  completed: {
    label: 'Completed',
    className: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  },
  cancelled: {
    label: 'Cancelled',
    className: 'border-slate-700 bg-slate-800/70 text-slate-400',
  },
};

function ReviewForm({ booking, customerId, onSubmitted }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await createReview({
        booking_id: booking.id,
        customer_id: customerId,
        mechanic_id: booking.mechanic_id,
        rating,
        comment: comment.trim(),
      });
      onSubmitted();
    } catch (err) {
      setError(err.message || 'Failed to submit review.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-4 rounded-xl border border-emerald-500/20 bg-slate-950/80 p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-white">
          Leave a Review for {booking.mechanic?.name || 'Mechanic'}
        </span>
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setRating(star)}
              aria-label={`Rate ${star} stars`}
              className="p-0.5 transition hover:scale-110"
            >
              <Star
                className={`h-4 w-4 ${
                  star <= rating
                    ? 'fill-amber-400 text-amber-400'
                    : 'text-slate-600'
                }`}
              />
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p className="mt-2 text-xs text-rose-300">{error}</p>
      )}

      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Share your experience with this mechanic..."
          className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-emerald-500"
        />
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
        >
          {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          Submit Review
        </button>
      </div>
    </form>
  );
}

export default function MyBookings() {
  const { user } = useAuth();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancellingId, setCancellingId] = useState(null);
  const [actionError, setActionError] = useState('');
  const [trackingBookingId, setTrackingBookingId] = useState(null);
  const [chatBookingId, setChatBookingId] = useState(null);

  const fetchBookings = useCallback(async () => {
    if (!user?.id) return;
    setError('');
    try {
      const data = await listMyBookings(user.id);
      setBookings(data || []);
    } catch (err) {
      setError(err.message || 'Failed to load your bookings.');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  // Subscribe to Realtime updates on public.bookings for this customer
  useEffect(() => {
    if (!user?.id) return undefined;
    const channel = subscribeToCustomerBookings(user.id, () => {
      fetchBookings();
    });
    return () => {
      unsubscribeChannel(channel);
    };
  }, [user?.id, fetchBookings]);

  const handleCancelBooking = async (bookingId) => {
    setActionError('');
    setCancellingId(bookingId);
    try {
      await updateBookingStatus(bookingId, 'cancelled');
      await fetchBookings();
    } catch (err) {
      setActionError(err.message || 'Could not cancel booking.');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#060911] text-slate-100">
      <Navbar />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">
              Live Booking Tracker
            </p>
            <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
              My Bookings
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Status updates automatically in real time as mechanics accept and complete jobs.
            </p>
          </div>
          <Link
            to="/dashboard"
            className="inline-flex items-center justify-center rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-amber-400"
          >
            + Book Another Mechanic
          </Link>
        </div>

        {actionError && (
          <div
            role="alert"
            className="mt-5 flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}

        <section className="mt-6 space-y-4">
          {loading ? (
            <div className="flex items-center justify-center rounded-2xl border border-slate-800 bg-slate-900/40 py-16">
              <Loader2 className="h-6 w-6 animate-spin text-amber-400" />
              <span className="ml-2.5 text-sm text-slate-300">
                Loading your bookings...
              </span>
            </div>
          ) : error ? (
            <div
              role="alert"
              className="flex items-center justify-between rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 text-sm text-rose-300"
            >
              <div className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 shrink-0" />
                <span>{error}</span>
              </div>
              <button
                type="button"
                onClick={fetchBookings}
                className="rounded-lg border border-rose-500/40 px-3 py-1.5 text-xs font-semibold hover:bg-rose-500/20"
              >
                Retry
              </button>
            </div>
          ) : bookings.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-12 text-center">
              <CalendarClock className="mx-auto h-9 w-9 text-slate-500" />
              <h2 className="mt-3 text-base font-semibold text-white">
                No bookings yet
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Browse verified Hyderabad mechanics and book your first doorstep service.
              </p>
              <Link
                to="/dashboard"
                className="mt-4 inline-flex rounded-xl bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400"
              >
                Find a Mechanic
              </Link>
            </div>
          ) : (
            bookings.map((booking) => {
              const badge =
                STATUS_BADGE[booking.status] || STATUS_BADGE.pending;
              const existingReview = Array.isArray(booking.review)
                ? booking.review[0]
                : booking.review;
              const cost = booking.final_price ?? booking.estimated_price ?? 0;

              return (
                <article
                  key={booking.id}
                  className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="text-base font-semibold text-white">
                          {booking.vehicle_make} {booking.vehicle_model}
                        </h2>
                        <span className="rounded-md border border-slate-700 bg-slate-950 px-2 py-0.5 font-mono text-xs text-slate-200">
                          {booking.vehicle_reg}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-400">
                        {booking.issue_category} ·{' '}
                        {new Date(booking.created_at).toLocaleString('en-IN', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="block text-[11px] text-slate-400">
                        {booking.final_price != null
                          ? 'Final Cost'
                          : 'Estimated Cost'}
                      </span>
                      <span className="text-lg font-bold text-amber-300">
                        ₹{cost}
                      </span>
                    </div>
                  </div>

                  {/* Notes & Address */}
                  <div className="mt-4 grid gap-3 rounded-xl border border-slate-800/80 bg-slate-950/60 p-3.5 text-xs sm:grid-cols-2">
                    <div>
                      <span className="font-semibold text-slate-300">
                        Location
                      </span>
                      <p className="mt-0.5 flex items-start gap-1 text-slate-400">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                        <span>
                          {booking.location_area} — {booking.location_address}
                        </span>
                      </p>
                    </div>
                    <div>
                      <span className="font-semibold text-slate-300">
                        Issue / Notes
                      </span>
                      <p className="mt-0.5 text-slate-400">
                        {booking.issue_description || 'No additional notes provided.'}
                      </p>
                    </div>
                  </div>

                  {/* Mechanic Contact Details */}
                  {booking.mechanic ? (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800/80 bg-slate-950/40 px-3.5 py-2.5 text-xs">
                      <div className="flex items-center gap-2 text-slate-200">
                        <Wrench className="h-3.5 w-3.5 text-cyan-400" />
                        <span className="font-semibold">
                          {booking.mechanic.name}
                        </span>
                        <span className="text-slate-400">
                          ({booking.mechanic.area})
                        </span>
                      </div>
                      <a
                        href={`tel:${booking.mechanic.phone}`}
                        className="inline-flex items-center gap-1 font-medium text-emerald-300 hover:underline"
                      >
                        <Phone className="h-3.5 w-3.5" />
                        {booking.mechanic.phone}
                      </a>
                    </div>
                  ) : (
                    <p className="mt-3 text-xs text-slate-400">
                      Awaiting mechanic assignment.
                    </p>
                  )}

                  {/* Actions for Active Bookings */}
                  {['pending', 'accepted', 'in_progress'].includes(
                    booking.status
                  ) && (
                    <div className="mt-4 flex flex-wrap justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setTrackingBookingId(booking.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-3.5 py-1.5 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500/20"
                      >
                        <Navigation className="h-3.5 w-3.5" />
                        Track Live Map
                      </button>
                      <button
                        type="button"
                        onClick={() => setChatBookingId(booking.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-1.5 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/20"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        Chat
                      </button>
                      {booking.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => handleCancelBooking(booking.id)}
                          disabled={cancellingId === booking.id}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-1.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                        >
                          {cancellingId === booking.id && (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          )}
                          Cancel Booking
                        </button>
                      )}
                    </div>
                  )}

                  {/* Review Form or Submitted Review for Completed Bookings */}
                  {booking.status === 'completed' &&
                    booking.mechanic_id &&
                    (existingReview ? (
                      <div className="mt-4 flex items-center justify-between rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-3.5 py-2.5 text-xs">
                        <div className="flex items-center gap-2 text-emerald-300">
                          <CheckCircle2 className="h-4 w-4" />
                          <span>
                            Your review: {existingReview.rating}/5
                            {existingReview.comment
                              ? ` — "${existingReview.comment}"`
                              : ''}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <ReviewForm
                        booking={booking}
                        customerId={user.id}
                        onSubmitted={fetchBookings}
                      />
                    ))}
                </article>
              );
            })
          )}
        </section>
      </main>

      <LiveTrackingMap
        booking={bookings.find((b) => b.id === trackingBookingId) || null}
        role="customer"
        onLocationUpdated={fetchBookings}
        onClose={() => setTrackingBookingId(null)}
      />

      <BookingChat
        booking={bookings.find((b) => b.id === chatBookingId) || null}
        currentUserId={user?.id}
        onClose={() => setChatBookingId(null)}
      />
    </div>
  );
}
