import { MapPin, Navigation, Phone, Star, Wrench } from 'lucide-react';

export default function MechanicCard({
  mechanic,
  distanceKm,
  etaMinutes,
  onBook,
}) {
  const serviceTags = [
    ...(mechanic.vehicle_types || []),
    ...(mechanic.specialty
      ? mechanic.specialty
          .split(/[,&]/)
          .map((s) => s.trim())
          .filter(Boolean)
      : []),
  ];

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/70 p-5 shadow-sm transition hover:border-amber-500/40 hover:bg-slate-900">
      <div>
        {/* Top Row: Live dot + Distance badge + Rating */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {mechanic.is_available && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                Available Now
              </span>
            )}
            {distanceKm != null && (
              <span className="inline-flex items-center gap-1 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-300">
                <Navigation className="h-3 w-3" />
                {distanceKm} km away · ~{etaMinutes} mins
              </span>
            )}
          </div>

          <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2 py-0.5 text-xs font-semibold text-white">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            {Number(mechanic.rating ?? 4.5).toFixed(1)}
            <span className="text-[11px] font-normal text-slate-400">
              ({mechanic.total_reviews ?? 0})
            </span>
          </span>
        </div>

        {/* Garage Name & Area */}
        <div className="mt-3">
          <h3 className="text-base font-bold text-white">{mechanic.name}</h3>
          <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-amber-300">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            {mechanic.area}, Hyderabad
          </p>
        </div>

        {/* Service & Vehicle Tags */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {serviceTags.slice(0, 4).map((tag) => (
            <span
              key={tag}
              className="rounded-md border border-slate-800 bg-slate-950/80 px-2 py-0.5 text-[11px] font-medium text-slate-300"
            >
              {tag}
            </span>
          ))}
        </div>

        <div className="mt-3.5 flex flex-wrap items-center gap-3 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1">
            <Wrench className="h-3.5 w-3.5 text-cyan-400" />
            {mechanic.experience_years} yrs exp
          </span>
          <span className="inline-flex items-center gap-1">
            <Phone className="h-3.5 w-3.5 text-slate-500" />
            {mechanic.phone}
          </span>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-800 pt-4">
        <div>
          <span className="block text-[11px] text-slate-400">
            Base Visit Fee
          </span>
          <span className="text-lg font-bold text-white">
            ₹{mechanic.base_visit_fee}
          </span>
        </div>
        <button
          type="button"
          onClick={() => onBook(mechanic)}
          className="rounded-xl bg-amber-500 px-5 py-2.5 text-xs font-bold text-slate-950 shadow-md shadow-amber-500/20 transition hover:bg-amber-400"
        >
          Book Now
        </button>
      </div>
    </article>
  );
}
