import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Compass,
  Loader2,
  MapPin,
  MessageSquare,
  Navigation,
  Phone,
  Power,
  Star,
  Wrench,
  XCircle,
} from 'lucide-react';
import BookingChat from '../components/BookingChat';
import LiveTrackingMap from '../components/LiveTrackingMap';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import {
  acceptBooking,
  createMechanicProfile,
  getMyMechanicProfile,
  listMechanicBookings,
  subscribeToMechanicBookings,
  toggleMechanicAvailability,
  unsubscribeChannel,
  updateBookingStatus,
  updateMechanicLocation,
} from '../lib/api';

const HYDERABAD_AREAS = [
  'Madhapur',
  'Gachibowli',
  'Kukatpally',
  'Banjara Hills',
  'Kondapur',
  'Jubilee Hills',
  'Secunderabad',
  'Hitech City',
  'Ameerpet',
  'Miyapur',
];

const SERVICE_OPTIONS = [
  'General Service',
  'Puncture',
  'Engine Tune-up',
  'Brake Repair',
  'AC Repair',
  'Battery Jumpstart',
  'Oil Change',
  'Emergency Breakdown',
  'Towing',
];

const HYDERABAD_FALLBACK_COORDS = {
  lat: 17.4483,
  lng: 78.3915,
};

const STATUS_BADGE = {
  pending: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  accepted: 'border-sky-500/30 bg-sky-500/10 text-sky-300',
  in_progress: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300',
  completed: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  cancelled: 'border-slate-700 bg-slate-800/70 text-slate-400',
};

export default function MechanicDashboard() {
  const { user, profile } = useAuth();

  const [mechanic, setMechanic] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [togglingAvailability, setTogglingAvailability] = useState(false);
  const [savingGps, setSavingGps] = useState(false);
  const [gpsMessage, setGpsMessage] = useState('');
  const [busyBookingId, setBusyBookingId] = useState(null);
  const [activeTab, setActiveTab] = useState('pending');
  const [trackingBookingId, setTrackingBookingId] = useState(null);
  const [chatBookingId, setChatBookingId] = useState(null);

  // Optional estimated cost & notes per pending booking
  const [estimates, setEstimates] = useState({});
  const [notes, setNotes] = useState({});

  // Garage onboarding form state (shown when mechanic has no linked garage)
  const [shopName, setShopName] = useState('');
  const [shopPhone, setShopPhone] = useState('');
  const [shopArea, setShopArea] = useState('Madhapur');
  const [shopAddress, setShopAddress] = useState('');
  const [vehicleTypes, setVehicleTypes] = useState(['2W', '4W']);
  const [selectedServices, setSelectedServices] = useState([
    'General Service',
    'Puncture',
    'Battery Jumpstart',
  ]);
  const [baseVisitFee, setBaseVisitFee] = useState('199');
  const [experienceYears, setExperienceYears] = useState('5');
  const [garageCoords, setGarageCoords] = useState(HYDERABAD_FALLBACK_COORDS);
  const [gpsStatus, setGpsStatus] = useState('Default Hyderabad coordinates ready');
  const [detectingGarageGps, setDetectingGarageGps] = useState(false);
  const [registeringGarage, setRegisteringGarage] = useState(false);
  const [registerError, setRegisterError] = useState('');

  useEffect(() => {
    if (profile?.phone && !shopPhone) {
      setShopPhone(profile.phone);
    }
  }, [profile?.phone, shopPhone]);

  const loadPortal = useCallback(async () => {
    if (!user?.id) return;
    setError('');
    try {
      const mechProfile = await getMyMechanicProfile(user.id);
      setMechanic(mechProfile);
      if (mechProfile?.id) {
        const jobs = await listMechanicBookings(mechProfile.id);
        setBookings(jobs || []);
      } else {
        setBookings([]);
      }
    } catch (err) {
      setError(err.message || 'Failed to load mechanic portal.');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadPortal();
  }, [loadPortal]);

  // Realtime subscription on bookings filtered by mechanic_id
  useEffect(() => {
    if (!mechanic?.id) return undefined;
    const channel = subscribeToMechanicBookings(mechanic.id, () => {
      loadPortal();
    });
    return () => {
      unsubscribeChannel(channel);
    };
  }, [mechanic?.id, loadPortal]);

  const handleSaveGarageGps = () => {
    if (!mechanic) return;
    setActionError('');
    setGpsMessage('');

    if (!navigator.geolocation) {
      setActionError('Geolocation is not supported by your browser.');
      return;
    }

    setSavingGps(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const updated = await updateMechanicLocation(
            mechanic.id,
            pos.coords.latitude,
            pos.coords.longitude
          );
          setMechanic(updated);
          setGpsMessage('Garage GPS coordinates saved.');
        } catch (err) {
          setActionError(err.message || 'Failed to save garage GPS.');
        } finally {
          setSavingGps(false);
        }
      },
      (err) => {
        setActionError(
          err.message || 'Location permission denied. Enable GPS to save garage coordinates.'
        );
        setSavingGps(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleToggleAvailability = async () => {
    if (!mechanic) return;
    setActionError('');
    setTogglingAvailability(true);
    try {
      const updated = await toggleMechanicAvailability(
        mechanic.id,
        !mechanic.is_available
      );
      setMechanic(updated);
    } catch (err) {
      setActionError(err.message || 'Failed to update availability.');
    } finally {
      setTogglingAvailability(false);
    }
  };

  const handleAccept = async (booking) => {
    if (!mechanic) return;
    setActionError('');
    setBusyBookingId(booking.id);
    try {
      const rawEstimate = estimates[booking.id];
      const parsedEstimate =
        rawEstimate !== undefined && rawEstimate !== ''
          ? Number(rawEstimate)
          : booking.estimated_price;
      const noteText = notes[booking.id]?.trim();

      const extra = {};
      if (!Number.isNaN(parsedEstimate) && parsedEstimate >= 0) {
        extra.estimated_price = parsedEstimate;
      }
      if (noteText) {
        extra.issue_description = booking.issue_description
          ? `${booking.issue_description} | Mechanic Note: ${noteText}`
          : `Mechanic Note: ${noteText}`;
      }

      await acceptBooking(booking.id, mechanic.id, extra);
      await loadPortal();
    } catch (err) {
      setActionError(err.message || 'Could not accept booking.');
    } finally {
      setBusyBookingId(null);
    }
  };

  const handleReject = async (bookingId) => {
    setActionError('');
    setBusyBookingId(bookingId);
    try {
      await updateBookingStatus(bookingId, 'cancelled');
      await loadPortal();
    } catch (err) {
      setActionError(err.message || 'Could not reject booking.');
    } finally {
      setBusyBookingId(null);
    }
  };

  const handleAdvanceStatus = async (booking, nextStatus) => {
    setActionError('');
    setBusyBookingId(booking.id);
    try {
      const extra =
        nextStatus === 'completed'
          ? { final_price: booking.final_price ?? booking.estimated_price ?? 0 }
          : {};
      await updateBookingStatus(booking.id, nextStatus, extra);
      await loadPortal();
    } catch (err) {
      setActionError(err.message || 'Could not update job status.');
    } finally {
      setBusyBookingId(null);
    }
  };

  const pendingJobs = useMemo(
    () => bookings.filter((b) => b.status === 'pending'),
    [bookings]
  );

  const activeJobs = useMemo(
    () =>
      bookings.filter((b) =>
        ['accepted', 'in_progress', 'completed'].includes(b.status)
      ),
    [bookings]
  );

  return (
    <div className="min-h-screen bg-[#060911] text-slate-100">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        {loading ? (
          <div className="flex items-center justify-center rounded-2xl border border-slate-800 bg-slate-900/40 py-20">
            <Loader2 className="h-6 w-6 animate-spin text-emerald-400" />
            <span className="ml-2.5 text-sm text-slate-300">
              Loading mechanic portal...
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
              onClick={loadPortal}
              className="rounded-lg border border-rose-500/40 px-3 py-1.5 text-xs font-semibold hover:bg-rose-500/20"
            >
              Retry
            </button>
          </div>
        ) : !mechanic ? (
          <section className="mx-auto max-w-3xl rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl sm:p-8">
            <div className="flex items-start gap-3.5 border-b border-slate-800 pb-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-400">
                <Wrench className="h-5 w-5" />
              </div>
              <div>
                <span className="inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                  Mechanic Onboarding
                </span>
                <h1 className="mt-1.5 text-xl font-bold text-white sm:text-2xl">
                  Register Your Garage
                </h1>
                <p className="mt-1 text-sm text-slate-400">
                  Signed in as{' '}
                  <span className="font-medium text-slate-200">
                    {profile?.full_name || user?.email}
                  </span>
                  . Add your Hyderabad garage details to start receiving live customer bookings.
                </p>
              </div>
            </div>

            {registerError && (
              <div
                role="alert"
                className="mt-5 flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300"
              >
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{registerError}</span>
              </div>
            )}

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setRegisterError('');

                if (!shopName.trim()) {
                  setRegisterError('Garage / Shop Name is required.');
                  return;
                }
                if (!shopPhone.trim()) {
                  setRegisterError('Phone Number is required.');
                  return;
                }
                if (!shopAddress.trim()) {
                  setRegisterError('Full Street Address / Landmark is required.');
                  return;
                }
                if (vehicleTypes.length === 0) {
                  setRegisterError('Select at least one vehicle type (2W or 4W).');
                  return;
                }
                if (selectedServices.length === 0) {
                  setRegisterError('Select at least one service offered.');
                  return;
                }

                setRegisteringGarage(true);
                try {
                  const specialtyText = `${selectedServices.join(', ')} • ${shopAddress.trim()}`;
                  await createMechanicProfile({
                    profile_id: user.id,
                    name: shopName.trim(),
                    phone: shopPhone.trim(),
                    area: shopArea,
                    specialty: specialtyText,
                    vehicle_types: vehicleTypes,
                    base_visit_fee: Number(baseVisitFee || 199),
                    experience_years: Number(experienceYears || 5),
                    latitude: garageCoords.lat,
                    longitude: garageCoords.lng,
                  });
                  await loadPortal();
                } catch (err) {
                  setRegisterError(
                    err.message || 'Could not register garage. Please try again.'
                  );
                } finally {
                  setRegisteringGarage(false);
                }
              }}
              className="mt-6 space-y-5"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-300">
                    Garage / Shop Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    placeholder="e.g., Madhapur Pitstop Garage"
                    className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={shopPhone}
                    onChange={(e) => setShopPhone(e.target.value)}
                    placeholder="+91 98480 00000"
                    className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-300">
                    Hyderabad Area *
                  </label>
                  <select
                    value={shopArea}
                    onChange={(e) => setShopArea(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
                  >
                    {HYDERABAD_AREAS.map((areaOption) => (
                      <option key={areaOption} value={areaOption}>
                        {areaOption}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300">
                    Full Street Address / Landmark *
                  </label>
                  <input
                    type="text"
                    required
                    value={shopAddress}
                    onChange={(e) => setShopAddress(e.target.value)}
                    placeholder="Plot 42, Near Metro Pillar C1745"
                    className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              {/* Vehicle Types */}
              <div>
                <span className="block text-xs font-semibold text-slate-300">
                  Vehicle Types Supported *
                </span>
                <div className="mt-2 flex flex-wrap gap-3">
                  {[
                    { code: '2W', label: '2W (Bike / Scooter)' },
                    { code: '4W', label: '4W (Car)' },
                  ].map((vt) => {
                    const active = vehicleTypes.includes(vt.code);
                    return (
                      <button
                        key={vt.code}
                        type="button"
                        onClick={() =>
                          setVehicleTypes((prev) =>
                            prev.includes(vt.code)
                              ? prev.filter((item) => item !== vt.code)
                              : [...prev, vt.code]
                          )
                        }
                        className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition ${
                          active
                            ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                            : 'border-slate-700 bg-slate-950/60 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <CheckCircle2
                          className={`h-4 w-4 ${active ? 'text-emerald-400' : 'text-slate-600'}`}
                        />
                        {vt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Services Offered */}
              <div>
                <span className="block text-xs font-semibold text-slate-300">
                  Services Offered *
                </span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {SERVICE_OPTIONS.map((service) => {
                    const selected = selectedServices.includes(service);
                    return (
                      <button
                        key={service}
                        type="button"
                        onClick={() =>
                          setSelectedServices((prev) =>
                            prev.includes(service)
                              ? prev.filter((item) => item !== service)
                              : [...prev, service]
                          )
                        }
                        className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                          selected
                            ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                            : 'border-slate-700 bg-slate-950/60 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {service}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-300">
                    Base Visit Fee (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={baseVisitFee}
                    onChange={(e) => setBaseVisitFee(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300">
                    Years of Experience
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              {/* Garage GPS */}
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-semibold text-slate-200">
                    Garage GPS Coordinates
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Lat: <span className="font-mono text-cyan-300">{garageCoords.lat.toFixed(4)}</span>{' '}
                    • Lng:{' '}
                    <span className="font-mono text-cyan-300">{garageCoords.lng.toFixed(4)}</span>
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">{gpsStatus}</p>
                </div>
                <button
                  type="button"
                  disabled={detectingGarageGps}
                  onClick={() => {
                    if (!navigator.geolocation) {
                      setGarageCoords(HYDERABAD_FALLBACK_COORDS);
                      setGpsStatus('Geolocation unavailable — using Hyderabad center fallback.');
                      return;
                    }
                    setDetectingGarageGps(true);
                    setGpsStatus('Detecting your garage GPS...');
                    navigator.geolocation.getCurrentPosition(
                      (pos) => {
                        setGarageCoords({
                          lat: Number(pos.coords.latitude.toFixed(6)),
                          lng: Number(pos.coords.longitude.toFixed(6)),
                        });
                        setGpsStatus('Live garage GPS captured.');
                        setDetectingGarageGps(false);
                      },
                      () => {
                        setGarageCoords(HYDERABAD_FALLBACK_COORDS);
                        setGpsStatus('Location denied — using Hyderabad center fallback.');
                        setDetectingGarageGps(false);
                      },
                      { enableHighAccuracy: true, timeout: 10000 }
                    );
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-4 py-2.5 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500/20 disabled:opacity-60"
                >
                  {detectingGarageGps ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Compass className="h-4 w-4" />
                  )}
                  Detect My Garage GPS
                </button>
              </div>

              <button
                type="submit"
                disabled={registeringGarage}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-amber-400 disabled:opacity-60"
              >
                {registeringGarage && <Loader2 className="h-4 w-4 animate-spin" />}
                {registeringGarage ? 'Registering Garage...' : 'Register Garage & Go Live'}
              </button>
            </form>
          </section>
        ) : (
          <>
            {/* Shop Profile Header with Live Availability Toggle */}
            <section className="flex flex-col justify-between gap-5 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 sm:flex-row sm:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-0.5 text-xs font-semibold text-emerald-300">
                    Mechanic Portal
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-amber-300">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {Number(mechanic.rating ?? 4.5).toFixed(1)} ({mechanic.total_reviews ?? 0})
                  </span>
                </div>
                <h1 className="mt-2 text-2xl font-bold text-white">
                  {mechanic.name}
                </h1>
                <p className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                  <span className="inline-flex items-center gap-1 text-slate-300">
                    <MapPin className="h-3.5 w-3.5 text-amber-400" />
                    {mechanic.area}, Hyderabad
                  </span>
                  <span>{mechanic.specialty}</span>
                  <span>Base Visit: ₹{mechanic.base_visit_fee}</span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={savingGps}
                  onClick={handleSaveGarageGps}
                  className="inline-flex items-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-4 py-2.5 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500/20 disabled:opacity-60"
                >
                  {savingGps ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Compass className="h-4 w-4" />
                  )}
                  Save My Garage GPS
                </button>
                <button
                  type="button"
                  role="switch"
                  aria-checked={mechanic.is_available}
                  disabled={togglingAvailability}
                  onClick={handleToggleAvailability}
                  className={`inline-flex items-center gap-2.5 rounded-xl border px-4 py-2.5 text-xs font-semibold transition disabled:opacity-60 ${
                    mechanic.is_available
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                      : 'border-slate-700 bg-slate-950 text-slate-400 hover:text-white'
                  }`}
                >
                  <Power className="h-4 w-4" />
                  <span>
                    {togglingAvailability
                      ? 'Updating...'
                      : mechanic.is_available
                        ? 'Available for Jobs'
                        : 'Offline / Busy'}
                  </span>
                </button>
              </div>
            </section>

            {gpsMessage && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{gpsMessage}</span>
              </div>
            )}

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
            <div className="mt-6 flex gap-2 border-b border-slate-800 pb-3">
              <button
                type="button"
                onClick={() => setActiveTab('pending')}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  activeTab === 'pending'
                    ? 'bg-amber-500 text-slate-950'
                    : 'border border-slate-800 bg-slate-900 text-slate-300 hover:text-white'
                }`}
              >
                Incoming Requests ({pendingJobs.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('active')}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  activeTab === 'active'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'border border-slate-800 bg-slate-900 text-slate-300 hover:text-white'
                }`}
              >
                Active &amp; Completed Jobs ({activeJobs.length})
              </button>
            </div>

            {/* Tab Content */}
            <section className="mt-6 space-y-4">
              {activeTab === 'pending' ? (
                pendingJobs.length === 0 ? (
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-10 text-center">
                    <Clock className="mx-auto h-8 w-8 text-slate-500" />
                    <p className="mt-3 text-sm font-medium text-white">
                      No pending requests right now.
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      New Hyderabad customer bookings will appear here automatically.
                    </p>
                  </div>
                ) : (
                  pendingJobs.map((job) => (
                    <article
                      key={job.id}
                      className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-base font-semibold text-white">
                              {job.vehicle_make} {job.vehicle_model} ({job.vehicle_type})
                            </h2>
                            <span className="rounded border border-slate-700 bg-slate-950 px-2 py-0.5 font-mono text-xs text-slate-200">
                              {job.vehicle_reg}
                            </span>
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${
                                STATUS_BADGE[job.status] || STATUS_BADGE.pending
                              }`}
                            >
                              {job.status}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-400">
                            {job.issue_category} · {job.location_area} — {job.location_address}
                          </p>
                        </div>

                        <div className="text-right text-xs">
                          <span className="text-slate-400">Customer</span>
                          <p className="font-semibold text-white">
                            {job.customer?.full_name || 'Customer'}
                          </p>
                          {job.customer?.phone && (
                            <p className="inline-flex items-center gap-1 text-emerald-300">
                              <Phone className="h-3 w-3" />
                              {job.customer.phone}
                            </p>
                          )}
                        </div>
                      </div>

                      {job.issue_description && (
                        <p className="mt-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-xs text-slate-300">
                          {job.issue_description}
                        </p>
                      )}

                      <div className="mt-4 grid gap-3 sm:grid-cols-12">
                        <div className="sm:col-span-3">
                          <label className="mb-1 block text-[11px] font-medium text-slate-400">
                            Est. Cost (₹ INR)
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={
                              estimates[job.id] ?? job.estimated_price ?? ''
                            }
                            onChange={(e) =>
                              setEstimates((prev) => ({
                                ...prev,
                                [job.id]: e.target.value,
                              }))
                            }
                            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white outline-none focus:border-emerald-500"
                          />
                        </div>
                        <div className="sm:col-span-5">
                          <label className="mb-1 block text-[11px] font-medium text-slate-400">
                            Notes (optional)
                          </label>
                          <input
                            type="text"
                            value={notes[job.id] ?? ''}
                            onChange={(e) =>
                              setNotes((prev) => ({
                                ...prev,
                                [job.id]: e.target.value,
                              }))
                            }
                            placeholder="ETA 20 mins, carrying spare battery..."
                            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-emerald-500"
                          />
                        </div>
                        <div className="flex items-end justify-end gap-2 sm:col-span-4">
                          <button
                            type="button"
                            onClick={() => setTrackingBookingId(job.id)}
                            className="inline-flex items-center gap-1 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-3 py-2 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20"
                          >
                            <Navigation className="h-3.5 w-3.5" />
                            Map
                          </button>
                          <button
                            type="button"
                            onClick={() => setChatBookingId(job.id)}
                            className="inline-flex items-center gap-1 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-500/20"
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                            Chat
                          </button>
                          <button
                            type="button"
                            disabled={busyBookingId === job.id}
                            onClick={() => handleReject(job.id)}
                            className="inline-flex items-center gap-1 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Reject
                          </button>
                          <button
                            type="button"
                            disabled={busyBookingId === job.id}
                            onClick={() => handleAccept(job)}
                            className="inline-flex items-center gap-1 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                          >
                            {busyBookingId === job.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            )}
                            Accept
                          </button>
                        </div>
                      </div>
                    </article>
                  ))
                )
              ) : activeJobs.length === 0 ? (
                <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-10 text-center">
                  <Wrench className="mx-auto h-8 w-8 text-slate-500" />
                  <p className="mt-3 text-sm font-medium text-white">
                    No active jobs yet.
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Accept an incoming request to start tracking progress.
                  </p>
                </div>
              ) : (
                activeJobs.map((job) => (
                  <article
                    key={job.id}
                    className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-base font-semibold text-white">
                            {job.vehicle_make} {job.vehicle_model}
                          </h2>
                          <span className="rounded border border-slate-700 bg-slate-950 px-2 py-0.5 font-mono text-xs text-slate-200">
                            {job.vehicle_reg}
                          </span>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${
                              STATUS_BADGE[job.status] || STATUS_BADGE.accepted
                            }`}
                          >
                            {job.status.replace('_', ' ')}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-400">
                          {job.issue_category} · {job.location_area} — {job.location_address}
                        </p>
                      </div>

                      <div className="text-right">
                        <span className="block text-[11px] text-slate-400">
                          Amount
                        </span>
                        <span className="text-base font-bold text-amber-300">
                          ₹{job.final_price ?? job.estimated_price ?? 0}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-3.5 text-xs">
                      <div className="text-slate-300">
                        Customer:{' '}
                        <span className="font-semibold text-white">
                          {job.customer?.full_name || 'Customer'}
                        </span>{' '}
                        {job.customer?.phone ? `· ${job.customer.phone}` : ''}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {['accepted', 'in_progress'].includes(job.status) && (
                          <>
                            <button
                              type="button"
                              onClick={() => setTrackingBookingId(job.id)}
                              className="inline-flex items-center gap-1 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20"
                            >
                              <Navigation className="h-3.5 w-3.5" />
                              Track Live Map
                            </button>
                            <button
                              type="button"
                              onClick={() => setChatBookingId(job.id)}
                              className="inline-flex items-center gap-1 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/20"
                            >
                              <MessageSquare className="h-3.5 w-3.5" />
                              Chat
                            </button>
                          </>
                        )}
                        {job.status === 'accepted' && (
                          <button
                            type="button"
                            disabled={busyBookingId === job.id}
                            onClick={() =>
                              handleAdvanceStatus(job, 'in_progress')
                            }
                            className="rounded-xl bg-cyan-400 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-300 disabled:opacity-50"
                          >
                            Start Job (In Progress)
                          </button>
                        )}
                        {job.status === 'in_progress' && (
                          <button
                            type="button"
                            disabled={busyBookingId === job.id}
                            onClick={() =>
                              handleAdvanceStatus(job, 'completed')
                            }
                            className="rounded-xl bg-emerald-500 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                          >
                            Mark Completed
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                ))
              )}
            </section>
          </>
        )}
      </main>

      <LiveTrackingMap
        booking={bookings.find((b) => b.id === trackingBookingId) || null}
        role="mechanic"
        onLocationUpdated={loadPortal}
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
