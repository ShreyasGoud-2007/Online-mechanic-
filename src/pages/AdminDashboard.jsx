import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Loader2,
  Shield,
  Users,
  Wrench,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import {
  adminUpdateBookingStatus,
  getAdminMetrics,
  listAllBookings,
  listAllMechanics,
  listAllProfiles,
  updateMechanic,
} from '../lib/api';

const BOOKING_STATUSES = [
  'pending',
  'accepted',
  'in_progress',
  'completed',
  'cancelled',
];

const ROLE_BADGE = {
  customer: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  mechanic: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  admin: 'border-violet-500/30 bg-violet-500/10 text-violet-300',
};

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('bookings');
  const [metrics, setMetrics] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [mechanics, setMechanics] = useState([]);
  const [profiles, setProfiles] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busyId, setBusyId] = useState(null);

  // Bookings Monitor filters
  const [statusFilter, setStatusFilter] = useState('all');
  const [bookingSearch, setBookingSearch] = useState('');

  // Local verified UI flags (non-destructive if schema lacks a verified column)
  const [verifiedMap, setVerifiedMap] = useState({});

  const loadAll = useCallback(async () => {
    setError('');
    try {
      const [m, b, mechs, profs] = await Promise.all([
        getAdminMetrics(),
        listAllBookings(),
        listAllMechanics(),
        listAllProfiles(),
      ]);
      setMetrics(m);
      setBookings(b || []);
      setMechanics(mechs || []);
      setProfiles(profs || []);
    } catch (err) {
      setError(err.message || 'Failed to load admin console data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const filteredBookings = useMemo(() => {
    const q = bookingSearch.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      if (!q) return true;
      return (
        b.vehicle_reg?.toLowerCase().includes(q) ||
        b.location_area?.toLowerCase().includes(q) ||
        b.customer?.full_name?.toLowerCase().includes(q) ||
        b.mechanic?.name?.toLowerCase().includes(q)
      );
    });
  }, [bookings, statusFilter, bookingSearch]);

  const handleStatusOverride = async (bookingId, nextStatus) => {
    setActionError('');
    setBusyId(bookingId);
    try {
      await adminUpdateBookingStatus(bookingId, nextStatus);
      await loadAll();
    } catch (err) {
      setActionError(err.message || 'Failed to override booking status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleMechanicAvailability = async (mech) => {
    setActionError('');
    setBusyId(mech.id);
    try {
      await updateMechanic(mech.id, { is_available: !mech.is_available });
      await loadAll();
    } catch (err) {
      setActionError(err.message || 'Failed to update mechanic availability.');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleVerified = (mechId) => {
    setVerifiedMap((prev) => ({
      ...prev,
      [mechId]: !(prev[mechId] ?? true),
    }));
  };

  return (
    <div className="min-h-screen bg-[#060911] text-slate-100">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-violet-400">
            Hyderabad Operations Center
          </p>
          <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
            Admin Console
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Monitor platform bookings, manage Hyderabad garages, and view registered users.
          </p>
        </div>

        {loading ? (
          <div className="mt-8 flex items-center justify-center rounded-2xl border border-slate-800 bg-slate-900/40 py-20">
            <Loader2 className="h-6 w-6 animate-spin text-violet-400" />
            <span className="ml-2.5 text-sm text-slate-300">
              Loading platform metrics...
            </span>
          </div>
        ) : error ? (
          <div
            role="alert"
            className="mt-8 flex items-center justify-between rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 text-sm text-rose-300"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={loadAll}
              className="rounded-lg border border-rose-500/40 px-3 py-1.5 text-xs font-semibold hover:bg-rose-500/20"
            >
              Retry
            </button>
          </div>
        ) : (
          <>
            {/* Top KPI Cards */}
            <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Total Users</span>
                  <Users className="h-4 w-4 text-amber-400" />
                </div>
                <p className="mt-2 text-2xl font-bold text-white">
                  {metrics?.totalUsers ?? profiles.length}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Total Mechanics</span>
                  <Wrench className="h-4 w-4 text-emerald-400" />
                </div>
                <p className="mt-2 text-2xl font-bold text-white">
                  {metrics?.totalMechanics ?? mechanics.length}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Total Bookings</span>
                  <ClipboardList className="h-4 w-4 text-cyan-400" />
                </div>
                <p className="mt-2 text-2xl font-bold text-white">
                  {metrics?.totalBookings ?? bookings.length}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Completed Rate</span>
                  <CheckCircle2 className="h-4 w-4 text-violet-400" />
                </div>
                <p className="mt-2 text-2xl font-bold text-white">
                  {metrics?.completedRate ?? 0}%
                </p>
              </div>
            </section>

            {actionError && (
              <div
                role="alert"
                className="mt-5 flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300"
              >
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{actionError}</span>
              </div>
            )}

            {/* Tabs */}
            <div className="mt-6 flex flex-wrap gap-2 border-b border-slate-800 pb-3">
              {[
                { id: 'bookings', label: 'Bookings Monitor' },
                { id: 'mechanics', label: 'Mechanics Management' },
                { id: 'users', label: 'Users Directory' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                    activeTab === tab.id
                      ? 'bg-violet-500 text-white'
                      : 'border border-slate-800 bg-slate-900 text-slate-300 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Tab Views */}
            {activeTab === 'bookings' && (
              <section className="mt-6 space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <input
                    type="search"
                    value={bookingSearch}
                    onChange={(e) => setBookingSearch(e.target.value)}
                    placeholder="Search reg (TS09...), customer, garage, or area..."
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-violet-500 sm:max-w-sm"
                  />
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white outline-none focus:border-violet-500"
                  >
                    <option value="all">All Statuses</option>
                    {BOOKING_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s.replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/50">
                  <table className="min-w-full divide-y divide-slate-800 text-left text-xs">
                    <thead className="bg-slate-950/70 text-slate-400">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Vehicle</th>
                        <th className="px-4 py-3 font-semibold">Customer</th>
                        <th className="px-4 py-3 font-semibold">Mechanic</th>
                        <th className="px-4 py-3 font-semibold">Area</th>
                        <th className="px-4 py-3 font-semibold">Amount</th>
                        <th className="px-4 py-3 font-semibold">Status Override</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80">
                      {filteredBookings.length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            className="px-4 py-8 text-center text-slate-400"
                          >
                            No bookings match your filters.
                          </td>
                        </tr>
                      ) : (
                        filteredBookings.map((b) => (
                          <tr key={b.id} className="hover:bg-slate-900/80">
                            <td className="px-4 py-3">
                              <span className="font-semibold text-white">
                                {b.vehicle_make} {b.vehicle_model}
                              </span>
                              <span className="ml-2 rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] text-slate-300">
                                {b.vehicle_reg}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-slate-300">
                              {b.customer?.full_name || 'Customer'}
                            </td>
                            <td className="px-4 py-3 text-slate-300">
                              {b.mechanic?.name || 'Unassigned'}
                            </td>
                            <td className="px-4 py-3 text-slate-300">
                              {b.location_area}
                            </td>
                            <td className="px-4 py-3 font-semibold text-amber-300">
                              ₹{b.final_price ?? b.estimated_price ?? 0}
                            </td>
                            <td className="px-4 py-3">
                              <select
                                disabled={busyId === b.id}
                                value={b.status}
                                onChange={(e) =>
                                  handleStatusOverride(b.id, e.target.value)
                                }
                                className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-white outline-none focus:border-violet-500 disabled:opacity-50"
                              >
                                {BOOKING_STATUSES.map((s) => (
                                  <option key={s} value={s}>
                                    {s.replace('_', ' ')}
                                  </option>
                                ))}
                              </select>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {activeTab === 'mechanics' && (
              <section className="mt-6 overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/50">
                <table className="min-w-full divide-y divide-slate-800 text-left text-xs">
                  <thead className="bg-slate-950/70 text-slate-400">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Garage</th>
                      <th className="px-4 py-3 font-semibold">Area</th>
                      <th className="px-4 py-3 font-semibold">Specialty</th>
                      <th className="px-4 py-3 font-semibold">Visit Fee</th>
                      <th className="px-4 py-3 font-semibold">Verified</th>
                      <th className="px-4 py-3 font-semibold">Availability</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {mechanics.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-4 py-8 text-center text-slate-400"
                        >
                          No mechanics found.
                        </td>
                      </tr>
                    ) : (
                      mechanics.map((m) => {
                        const isVerified = verifiedMap[m.id] ?? true;
                        return (
                          <tr key={m.id} className="hover:bg-slate-900/80">
                            <td className="px-4 py-3 font-semibold text-white">
                              {m.name}
                            </td>
                            <td className="px-4 py-3 text-slate-300">{m.area}</td>
                            <td className="px-4 py-3 text-slate-400">
                              {m.specialty}
                            </td>
                            <td className="px-4 py-3 font-semibold text-amber-300">
                              ₹{m.base_visit_fee}
                            </td>
                            <td className="px-4 py-3">
                              <button
                                type="button"
                                onClick={() => handleToggleVerified(m.id)}
                                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                                  isVerified
                                    ? 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300'
                                    : 'border-slate-700 bg-slate-800 text-slate-400'
                                }`}
                              >
                                <Shield className="h-3 w-3" />
                                {isVerified ? 'Verified' : 'Unverified'}
                              </button>
                            </td>
                            <td className="px-4 py-3">
                              <button
                                type="button"
                                disabled={busyId === m.id}
                                onClick={() => handleToggleMechanicAvailability(m)}
                                className={`rounded-full border px-3 py-0.5 text-[11px] font-semibold transition disabled:opacity-50 ${
                                  m.is_available
                                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                                    : 'border-slate-700 bg-slate-800 text-slate-400'
                                }`}
                              >
                                {m.is_available ? 'Available' : 'Offline'}
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </section>
            )}

            {activeTab === 'users' && (
              <section className="mt-6 overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/50">
                <table className="min-w-full divide-y divide-slate-800 text-left text-xs">
                  <thead className="bg-slate-950/70 text-slate-400">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Full Name</th>
                      <th className="px-4 py-3 font-semibold">Phone</th>
                      <th className="px-4 py-3 font-semibold">City</th>
                      <th className="px-4 py-3 font-semibold">Role</th>
                      <th className="px-4 py-3 font-semibold">Joined</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {profiles.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-4 py-8 text-center text-slate-400"
                        >
                          No registered users found.
                        </td>
                      </tr>
                    ) : (
                      profiles.map((u) => (
                        <tr key={u.id} className="hover:bg-slate-900/80">
                          <td className="px-4 py-3 font-semibold text-white">
                            {u.full_name || 'Unnamed User'}
                          </td>
                          <td className="px-4 py-3 text-slate-300">
                            {u.phone || '—'}
                          </td>
                          <td className="px-4 py-3 text-slate-300">
                            {u.city || 'Hyderabad'}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                                ROLE_BADGE[u.role] || ROLE_BADGE.customer
                              }`}
                            >
                              {u.role}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-slate-400">
                            {new Date(u.created_at).toLocaleDateString('en-IN')}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
