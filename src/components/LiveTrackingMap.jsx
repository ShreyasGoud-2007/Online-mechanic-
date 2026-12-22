import { useState } from 'react';
import L from 'leaflet';
import {
  AlertCircle,
  Compass,
  Loader2,
  MapPin,
  Navigation,
  X,
} from 'lucide-react';
import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet';
import {
  estimateEtaMinutes,
  haversineDistanceKm,
  updateBookingLocation,
} from '../lib/api';

function createPinIcon(label, bgHex, borderHex) {
  return L.divIcon({
    className: '',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:9999px;background:${bgHex};border:3px solid ${borderHex};color:#020617;font-weight:800;font-size:13px;box-shadow:0 4px 12px rgba(0,0,0,0.45);">${label}</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -16],
  });
}

const CUSTOMER_ICON = createPinIcon('C', '#f59e0b', '#fef3c7');
const MECHANIC_ICON = createPinIcon('M', '#22d3ee', '#cffafe');

export default function LiveTrackingMap({
  booking,
  role = 'customer',
  onLocationUpdated,
  onClose,
}) {
  const [updatingGps, setUpdatingGps] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [gpsSuccess, setGpsSuccess] = useState('');

  if (!booking) return null;

  const customerLat = booking.customer_lat ?? 17.4483;
  const customerLng = booking.customer_lng ?? 78.3915;
  const mechanicLat =
    booking.mechanic_lat ?? booking.mechanic?.latitude ?? 17.4401;
  const mechanicLng =
    booking.mechanic_lng ?? booking.mechanic?.longitude ?? 78.3489;

  const centerLat = (customerLat + mechanicLat) / 2;
  const centerLng = (customerLng + mechanicLng) / 2;

  const distanceKm = haversineDistanceKm(
    customerLat,
    customerLng,
    mechanicLat,
    mechanicLng
  );
  const etaMins = estimateEtaMinutes(distanceKm);

  const handleUpdateMyGps = () => {
    setGpsError('');
    setGpsSuccess('');

    if (!navigator.geolocation) {
      setGpsError('Geolocation is not supported by your browser.');
      return;
    }

    setUpdatingGps(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          await updateBookingLocation(booking.id, role, latitude, longitude);
          setGpsSuccess('Live GPS coordinates updated.');
          if (onLocationUpdated) {
            await onLocationUpdated();
          }
        } catch (err) {
          setGpsError(err.message || 'Failed to save live GPS.');
        } finally {
          setUpdatingGps(false);
        }
      },
      (err) => {
        setGpsError(
          err.message || 'Location permission denied. Enable GPS to share live pin.'
        );
        setUpdatingGps(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Live GPS Tracking Map"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-3xl overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-5 py-4">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-white">
              <Navigation className="h-4 w-4 text-cyan-400" />
              Live Dual-Location Tracking
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              {booking.vehicle_make} {booking.vehicle_model} ({booking.vehicle_reg}) ·{' '}
              {distanceKm != null ? (
                <span className="font-semibold text-amber-300">
                  {distanceKm} km apart (~{etaMins} mins)
                </span>
              ) : (
                'Hyderabad'
              )}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleUpdateMyGps}
              disabled={updatingGps}
              className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-400 px-3.5 py-2 text-xs font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:opacity-60"
            >
              {updatingGps ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Compass className="h-3.5 w-3.5" />
              )}
              Update My Live GPS
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close live map"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Feedback */}
        {(gpsError || gpsSuccess) && (
          <div
            className={`flex items-center gap-2 px-5 py-2.5 text-xs ${
              gpsError
                ? 'bg-rose-500/10 text-rose-300'
                : 'bg-emerald-500/10 text-emerald-300'
            }`}
          >
            {gpsError ? (
              <AlertCircle className="h-4 w-4 shrink-0" />
            ) : (
              <MapPin className="h-4 w-4 shrink-0" />
            )}
            <span>{gpsError || gpsSuccess}</span>
          </div>
        )}

        {/* Map */}
        <div className="h-[380px] w-full bg-slate-950">
          <MapContainer
            center={[centerLat, centerLng]}
            zoom={13}
            scrollWheelZoom
            className="h-full w-full"
          >
            <TileLayer
              attribution="&copy; OpenStreetMap contributors"
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <Marker position={[customerLat, customerLng]} icon={CUSTOMER_ICON}>
              <Popup>
                <div className="text-xs">
                  <p className="font-bold">Customer Location</p>
                  <p>{booking.location_address || booking.location_area}</p>
                </div>
              </Popup>
            </Marker>
            <Marker position={[mechanicLat, mechanicLng]} icon={MECHANIC_ICON}>
              <Popup>
                <div className="text-xs">
                  <p className="font-bold">
                    {booking.mechanic?.name || 'Assigned Mechanic'}
                  </p>
                  <p>{booking.mechanic?.area || 'Hyderabad'}</p>
                </div>
              </Popup>
            </Marker>
          </MapContainer>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 bg-slate-950/80 px-5 py-3 text-xs text-slate-300">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-3 w-3 rounded-full bg-amber-400" />
              Customer Pin
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-3 w-3 rounded-full bg-cyan-400" />
              Mechanic Pin
            </span>
          </div>
          <span className="text-slate-400">
            Pins update automatically when either side shares live GPS.
          </span>
        </div>
      </div>
    </div>
  );
}
