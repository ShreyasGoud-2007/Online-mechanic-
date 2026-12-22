import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  MapPin,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { createBooking } from '../lib/api';

const ISSUE_CATEGORIES = [
  'General Service',
  "Breakdown / Won't Start",
  'Battery Jumpstart',
  'Puncture / Tyre',
  'Brakes / Clutch',
  'Car AC / Electrical',
];

const REG_PATTERN = /^[A-Z]{2}\d{2}[A-Z]{1,3}\d{4}$/;

export default function BookingModal({
  mechanic,
  vehicleCategory,
  customerId,
  customerCoords,
  onClose,
}) {
  const navigate = useNavigate();

  const [vehicleMake, setVehicleMake] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');
  const [vehicleReg, setVehicleReg] = useState('');
  const [issueCategory, setIssueCategory] = useState('General Service');
  const [locationAddress, setLocationAddress] = useState('');
  const [issueDescription, setIssueDescription] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  if (!mechanic) return null;

  const handleRegChange = (e) => {
    const cleaned = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    setVehicleReg(cleaned);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!vehicleMake.trim() || !vehicleModel.trim()) {
      setFormError('Please enter your vehicle make and model.');
      return;
    }

    const normalizedReg = vehicleReg.trim().toUpperCase();
    if (!REG_PATTERN.test(normalizedReg)) {
      setFormError(
        'Enter a valid vehicle registration number (e.g. TS09AB1234).'
      );
      return;
    }

    if (!locationAddress.trim() || locationAddress.trim().length < 5) {
      setFormError('Please provide your Hyderabad doorstep address or landmark.');
      return;
    }

    if (!issueDescription.trim() || issueDescription.trim().length < 5) {
      setFormError('Please briefly describe the problem with your vehicle.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createBooking({
        customer_id: customerId,
        mechanic_id: mechanic.id,
        vehicle_type: vehicleCategory,
        vehicle_make: vehicleMake.trim(),
        vehicle_model: vehicleModel.trim(),
        vehicle_reg: normalizedReg,
        issue_category: issueCategory,
        issue_description: issueDescription.trim(),
        location_area: mechanic.area,
        location_address: locationAddress.trim(),
        estimated_price: mechanic.base_visit_fee,
        customer_lat: customerCoords?.lat ?? null,
        customer_lng: customerCoords?.lng ?? null,
        mechanic_lat: mechanic.latitude ?? null,
        mechanic_lng: mechanic.longitude ?? null,
      });
      setConfirmedBooking(created);
    } catch (err) {
      setFormError(err.message || 'Could not submit booking. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="booking-modal-title"
              className="text-lg font-bold text-white"
            >
              {confirmedBooking
                ? 'Booking Request Confirmed'
                : `Book ${mechanic.name}`}
            </h2>
            <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-slate-400">
              <MapPin className="h-3.5 w-3.5 text-amber-400" />
              {mechanic.area}, Hyderabad · Base Visit Fee ₹{mechanic.base_visit_fee}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking modal"
            className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {confirmedBooking ? (
          <div className="mt-5 space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
              <div>
                <p className="font-semibold">
                  Your {vehicleCategory} service request has been sent!
                </p>
                <p className="mt-1 text-xs text-emerald-300/90">
                  Track live status updates as {mechanic.name} accepts and dispatches.
                </p>
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/80 p-4 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Garage</span>
                <span className="font-medium text-white">{mechanic.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Vehicle</span>
                <span className="font-medium text-white">
                  {confirmedBooking.vehicle_make} {confirmedBooking.vehicle_model} (
                  {confirmedBooking.vehicle_reg})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Issue</span>
                <span className="font-medium text-white">
                  {confirmedBooking.issue_category}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Estimated Visit Fee</span>
                <span className="font-semibold text-amber-300">
                  ₹{confirmedBooking.estimated_price}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => navigate('/my-bookings')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-5 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400"
              >
                Go to My Bookings
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-3.5">
            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-300"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="booking-make"
                  className="mb-1 block text-xs font-medium text-slate-300"
                >
                  Vehicle Make
                </label>
                <input
                  id="booking-make"
                  type="text"
                  value={vehicleMake}
                  onChange={(e) => setVehicleMake(e.target.value)}
                  placeholder={
                    vehicleCategory === '2W' ? 'e.g. Royal Enfield' : 'e.g. Hyundai'
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label
                  htmlFor="booking-model"
                  className="mb-1 block text-xs font-medium text-slate-300"
                >
                  Vehicle Model
                </label>
                <input
                  id="booking-model"
                  type="text"
                  value={vehicleModel}
                  onChange={(e) => setVehicleModel(e.target.value)}
                  placeholder={
                    vehicleCategory === '2W' ? 'e.g. Classic 350' : 'e.g. Creta'
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="booking-reg"
                  className="mb-1 block text-xs font-medium text-slate-300"
                >
                  Registration No.
                </label>
                <input
                  id="booking-reg"
                  type="text"
                  maxLength={12}
                  value={vehicleReg}
                  onChange={handleRegChange}
                  placeholder="TS09AB1234"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm font-mono uppercase text-white placeholder-slate-500 outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label
                  htmlFor="booking-issue"
                  className="mb-1 block text-xs font-medium text-slate-300"
                >
                  Issue Category
                </label>
                <select
                  id="booking-issue"
                  value={issueCategory}
                  onChange={(e) => setIssueCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-amber-500"
                >
                  {ISSUE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="booking-address"
                className="mb-1 block text-xs font-medium text-slate-300"
              >
                Doorstep Address / Landmark ({mechanic.area})
              </label>
              <input
                id="booking-address"
                type="text"
                value={locationAddress}
                onChange={(e) => setLocationAddress(e.target.value)}
                placeholder="e.g. Plot 42, Near Cyber Towers, Madhapur"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label
                htmlFor="booking-desc"
                className="mb-1 block text-xs font-medium text-slate-300"
              >
                Problem Description
              </label>
              <textarea
                id="booking-desc"
                rows={3}
                value={issueDescription}
                onChange={(e) => setIssueDescription(e.target.value)}
                placeholder="Describe symptoms (e.g. engine cranks but won't start, AC blowing warm air)..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-amber-500"
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2 text-xs font-semibold text-slate-950 transition hover:bg-amber-400 disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Confirm Booking (₹{mechanic.base_visit_fee})
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
