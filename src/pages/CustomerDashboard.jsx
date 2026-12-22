import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Bike,
  Car,
  Compass,
  Loader2,
  MapPin,
  Search,
  Wrench,
} from 'lucide-react';
import BookingModal from '../components/BookingModal';
import MechanicCard from '../components/MechanicCard';
import Navbar from '../components/Navbar';
import VehicleShowroom3D from '../components/VehicleShowroom3D';
import { useAuth } from '../context/AuthContext';
import {
  estimateEtaMinutes,
  haversineDistanceKm,
  listAvailableMechanics,
} from '../lib/api';

const HYDERABAD_CENTER = { lat: 17.4483, lng: 78.3915 };

const HYDERABAD_AREAS = [
  'All Areas',
  'Madhapur',
  'Gachibowli',
  'Kukatpally',
  'Banjara Hills',
  'Kondapur',
];

const VEHICLE_CATEGORIES = [
  { id: '2W', label: 'Sports Bike (2W)', icon: Bike },
  { id: '4W', label: 'Car (4W)', icon: Car },
];

function MechanicSkeletonCard() {
  return (
    <div className="animate-pulse rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <div className="h-4 w-40 rounded bg-slate-800" />
          <div className="h-3 w-28 rounded bg-slate-800" />
        </div>
        <div className="h-6 w-14 rounded-lg bg-slate-800" />
      </div>
      <div className="mt-4 flex gap-2">
        <div className="h-5 w-14 rounded bg-slate-800" />
        <div className="h-5 w-24 rounded bg-slate-800" />
      </div>
      <div className="mt-6 flex items-center justify-between border-t border-slate-800 pt-4">
        <div className="h-6 w-16 rounded bg-slate-800" />
        <div className="h-8 w-24 rounded-xl bg-slate-800" />
      </div>
    </div>
  );
}

export default function CustomerDashboard() {
  const { user, profile } = useAuth();

  const [vehicleCategory, setVehicleCategory] = useState('2W');
  const [selectedArea, setSelectedArea] = useState('All Areas');
  const [searchQuery, setSearchQuery] = useState('');
  const [mechanics, setMechanics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [bookingMechanic, setBookingMechanic] = useState(null);

  // GPS state (auto-detect with Hyderabad center fallback)
  const [customerCoords, setCustomerCoords] = useState(HYDERABAD_CENTER);
  const [gpsStatus, setGpsStatus] = useState('detecting'); // 'detecting' | 'live' | 'fallback'
  const [detectingGps, setDetectingGps] = useState(false);

  const detectLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setCustomerCoords(HYDERABAD_CENTER);
      setGpsStatus('fallback');
      return;
    }

    setDetectingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCustomerCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setGpsStatus('live');
        setDetectingGps(false);
      },
      () => {
        setCustomerCoords(HYDERABAD_CENTER);
        setGpsStatus('fallback');
        setDetectingGps(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }, []);

  useEffect(() => {
    detectLocation();
  }, [detectLocation]);

  const fetchMechanics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await listAvailableMechanics({
        area: selectedArea === 'All Areas' ? 'All' : selectedArea,
        vehicleType: vehicleCategory,
      });
      setMechanics(data || []);
    } catch (err) {
      setError(err.message || 'Failed to load Hyderabad mechanics.');
    } finally {
      setLoading(false);
    }
  }, [selectedArea, vehicleCategory]);

  useEffect(() => {
    fetchMechanics();
  }, [fetchMechanics]);

  // Filter by search query and sort by nearest distance first
  const sortedMechanics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = !q
      ? mechanics
      : mechanics.filter(
          (m) =>
            m.name?.toLowerCase().includes(q) ||
            m.specialty?.toLowerCase().includes(q) ||
            m.area?.toLowerCase().includes(q)
        );

    return filtered
      .map((mech) => {
        const distanceKm = haversineDistanceKm(
          customerCoords.lat,
          customerCoords.lng,
          mech.latitude,
          mech.longitude
        );
        const etaMinutes = estimateEtaMinutes(distanceKm);
        return { mech, distanceKm, etaMinutes };
      })
      .sort((a, b) => {
        if (a.distanceKm == null && b.distanceKm == null) return 0;
        if (a.distanceKm == null) return 1;
        if (b.distanceKm == null) return -1;
        return a.distanceKm - b.distanceKm;
      });
  }, [mechanics, searchQuery, customerCoords]);

  const previewVehicleType = vehicleCategory === '4W' ? 'car' : 'bike';

  return (
    <div className="min-h-screen bg-[#060911] text-slate-100">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header & Bike / Car Category Selector */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                Hyderabad Customer Portal
              </p>
              <button
                type="button"
                onClick={detectLocation}
                disabled={detectingGps}
                className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-0.5 text-[11px] font-semibold text-cyan-300 transition hover:bg-cyan-500/20 disabled:opacity-60"
              >
                {detectingGps ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Compass className="h-3 w-3" />
                )}
                {detectingGps
                  ? 'Detecting GPS...'
                  : gpsStatus === 'live'
                    ? 'Live GPS Active · Re-detect'
                    : 'Detect My Location (Using Hyd Center)'}
              </button>
            </div>
            <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
              Welcome, {profile?.full_name || user?.email}
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Showing verified mechanics sorted nearest to you first.
            </p>
          </div>

          <div
            role="group"
            aria-label="Vehicle category selector"
            className="inline-flex rounded-xl border border-slate-800 bg-slate-900/90 p-1"
          >
            {VEHICLE_CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const active = vehicleCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setVehicleCategory(cat.id)}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                    active
                      ? cat.id === '2W'
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-cyan-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Compact 3D Vehicle Showroom Preview Banner */}
        <section className="mt-6 grid items-center gap-5 rounded-2xl border border-slate-800/90 bg-slate-900/40 p-4 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <VehicleShowroom3D
              vehicleType={previewVehicleType}
              enableZoom={false}
              compact
              heightClass="h-52 sm:h-60"
            />
          </div>

          <div className="space-y-4 px-1 lg:col-span-7">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-300">
                {vehicleCategory === '2W'
                  ? 'Two-Wheeler Specialists Active'
                  : 'Four-Wheeler Specialists Active'}
              </span>
              <h2 className="mt-2.5 text-xl font-bold text-white">
                {vehicleCategory === '2W'
                  ? 'Doorstep Bike & Scooter Care Across Hyderabad'
                  : 'Certified Car Diagnostics, AC & Roadside Rescue'}
              </h2>
              <p className="mt-1 text-sm text-slate-300">
                {vehicleCategory === '2W'
                  ? 'Periodic tuning, clutch/brake overhaul, and roadside puncture or battery rescue.'
                  : 'OBD-II diagnostics, car AC recharge, battery jumpstarts, and brake/suspension care.'}
              </p>
            </div>

            {/* Area Filter Dropdown & Service Search Input */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="area-filter"
                  className="mb-1 block text-xs font-medium text-slate-400"
                >
                  Hyderabad Area
                </label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-400" />
                  <select
                    id="area-filter"
                    value={selectedArea}
                    onChange={(e) => setSelectedArea(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-9 pr-3 text-sm text-white outline-none focus:border-amber-500"
                  >
                    {HYDERABAD_AREAS.map((area) => (
                      <option key={area} value={area}>
                        {area}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="service-search"
                  className="mb-1 block text-xs font-medium text-slate-400"
                >
                  Search Service or Garage
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    id="service-search"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="e.g. AC, Battery, Brakes, PitStop..."
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-9 pr-3 text-sm text-white placeholder-slate-500 outline-none focus:border-amber-500"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Filtered Hyderabad Mechanics Grid (Nearest First) */}
        <section className="mt-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">
              Nearby Mechanics ({loading ? '...' : sortedMechanics.length})
            </h2>
            <span className="text-xs text-slate-400">
              Sorted by nearest · {vehicleCategory} · {selectedArea}
            </span>
          </div>

          {loading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((idx) => (
                <MechanicSkeletonCard key={idx} />
              ))}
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
                onClick={fetchMechanics}
                className="rounded-lg border border-rose-500/40 px-3 py-1.5 text-xs font-semibold hover:bg-rose-500/20"
              >
                Retry
              </button>
            </div>
          ) : sortedMechanics.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-10 text-center">
              <Wrench className="mx-auto h-8 w-8 text-slate-500" />
              <p className="mt-3 text-sm font-medium text-white">
                No matching {vehicleCategory} mechanics found.
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Try clearing your search query or switching to &ldquo;All Areas&rdquo;.
              </p>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {sortedMechanics.map(({ mech, distanceKm, etaMinutes }) => (
                <MechanicCard
                  key={mech.id}
                  mechanic={mech}
                  distanceKm={distanceKm}
                  etaMinutes={etaMinutes}
                  onBook={(selected) => setBookingMechanic(selected)}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      <BookingModal
        mechanic={bookingMechanic}
        vehicleCategory={vehicleCategory}
        customerId={user?.id}
        customerCoords={customerCoords}
        onClose={() => setBookingMechanic(null)}
      />
    </div>
  );
}
