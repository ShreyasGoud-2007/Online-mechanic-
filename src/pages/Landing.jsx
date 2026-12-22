import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Bike,
  Car,
  CheckCircle2,
  Clock,
  MapPin,
  Shield,
  Star,
  Wrench,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import VehicleShowroom3D from '../components/VehicleShowroom3D';

const HYDERABAD_AREAS = [
  'Madhapur',
  'Gachibowli',
  'Kukatpally',
  'Banjara Hills',
  'Kondapur',
];

const VEHICLE_SERVICES = [
  {
    type: 'Two-Wheeler (2W)',
    icon: Bike,
    accent: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
    startingPrice: '₹199',
    description:
      'Doorstep bike & scooter care across Hyderabad — from morning no-starts to periodic tuning.',
    highlights: [
      'Engine oil change & general tune-up',
      'Brake shoe, clutch plate & chain adjustment',
      'Tubeless puncture repair & battery jumpstart',
      'Spark plug, starter motor & wiring diagnostics',
    ],
  },
  {
    type: 'Four-Wheeler (4W)',
    icon: Car,
    accent: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
    startingPrice: '₹299',
    description:
      'Certified car technicians equipped for OBD scanning, AC servicing, and roadside rescue.',
    highlights: [
      'OBD-II engine diagnostics & sensor checks',
      'Car AC gas refill, cooling & filter service',
      'Battery replacement, alternator & starter rescue',
      'Brake pad, suspension & emergency towing support',
    ],
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Share Location & Vehicle',
    description:
      'Pick your Hyderabad area (e.g. Madhapur or Gachibowli), enter your vehicle registration like TS09AB1234, and describe the issue.',
    icon: MapPin,
  },
  {
    step: '02',
    title: 'Matched with Nearby Expert',
    description:
      'A verified 2W or 4W mechanic near you accepts the request with an upfront base visit fee in ₹ INR.',
    icon: Wrench,
  },
  {
    step: '03',
    title: 'Doorstep Fix & Transparent Billing',
    description:
      'Track job status live from accepted to completed, pay the final verified amount, and rate your mechanic.',
    icon: CheckCircle2,
  },
];

export default function Landing() {
  const [showroomVehicle, setShowroomVehicle] = useState('bike');

  return (
    <div className="min-h-screen bg-[#060911] text-slate-100">
      <Navbar />

      {/* Split Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-800/80">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(6,182,212,0.12),transparent_45%),radial-gradient(circle_at_bottom_left,rgba(245,158,11,0.14),transparent_45%)]" />

        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left: Headline + Hyderabad Service CTA */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-6"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3.5 py-1 text-xs font-semibold text-amber-300">
                <MapPin className="h-3.5 w-3.5" />
                24/7 On-Demand Mechanics · Hyderabad
              </div>

              <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
                Bike or Car Trouble?{' '}
                <span className="bg-gradient-to-r from-amber-400 via-orange-400 to-cyan-400 bg-clip-text text-transparent">
                  Verified Mechanics
                </span>{' '}
                at Your Doorstep.
              </h1>

              <p className="mt-4 text-base leading-relaxed text-slate-300 sm:text-lg">
                Skip the workshop queue. Book background-verified 2W and 4W technicians across{' '}
                <span className="font-medium text-white">
                  {HYDERABAD_AREAS.join(', ')}
                </span>{' '}
                with upfront ₹ INR visit fees and live job tracking.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  to="/login/customer"
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-6 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-400"
                >
                  Book a Mechanic
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/login/mechanic"
                  className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-5 py-3 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/20"
                >
                  <Wrench className="h-4 w-4" />
                  Mechanic Portal
                </Link>
                <Link
                  to="/login/admin"
                  className="inline-flex items-center gap-2 rounded-xl border border-violet-500/40 bg-violet-500/10 px-5 py-3 text-sm font-semibold text-violet-300 transition hover:bg-violet-500/20"
                >
                  <Shield className="h-4 w-4" />
                  Admin
                </Link>
              </div>

              {/* Trust Metrics */}
              <div className="mt-9 grid grid-cols-2 gap-3 border-t border-slate-800/80 pt-7 sm:grid-cols-4">
                <div className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-3">
                  <div className="flex items-center gap-1.5 text-base font-bold text-white">
                    <Clock className="h-4 w-4 text-amber-400" />
                    30 min
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-400">Avg. Dispatch</p>
                </div>
                <div className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-3">
                  <div className="text-base font-bold text-white">₹199</div>
                  <p className="mt-0.5 text-[11px] text-slate-400">Starting Visit</p>
                </div>
                <div className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-3">
                  <div className="flex items-center gap-1 text-base font-bold text-white">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    4.8/5
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-400">Hyd Rating</p>
                </div>
                <div className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-3">
                  <div className="text-base font-bold text-cyan-300">5 Hubs</div>
                  <p className="mt-0.5 text-[11px] text-slate-400">Across City</p>
                </div>
              </div>
            </motion.div>

            {/* Right: Interactive 3D Vehicle Showroom + Toggle Pill */}
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.08 }}
              className="lg:col-span-6"
            >
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Interactive 3D Garage Preview
                </span>

                {/* Sports Bike / Car Toggle Pill */}
                <div
                  role="group"
                  aria-label="Select 3D vehicle type"
                  className="inline-flex rounded-full border border-slate-800 bg-slate-900/90 p-1"
                >
                  <button
                    type="button"
                    onClick={() => setShowroomVehicle('bike')}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      showroomVehicle === 'bike'
                        ? 'bg-amber-500 text-slate-950 shadow-sm'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Bike className="h-3.5 w-3.5" />
                    Sports Bike
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowroomVehicle('car')}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      showroomVehicle === 'car'
                        ? 'bg-cyan-400 text-slate-950 shadow-sm'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Car className="h-3.5 w-3.5" />
                    Car
                  </button>
                </div>
              </div>

              <VehicleShowroom3D
                vehicleType={showroomVehicle}
                enableZoom={false}
                heightClass="h-[340px] sm:h-[420px]"
              />
            </motion.div>
          </div>
        </div>
      </section>

      {/* Bike & Car Service Highlights */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Bike &amp; Car Service Highlights
          </h2>
          <p className="mt-2 text-sm text-slate-400 sm:text-base">
            Specialized tools and genuine spares for two-wheelers and four-wheelers across Telangana.
          </p>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {VEHICLE_SERVICES.map((service) => {
            const Icon = service.icon;
            return (
              <div
                key={service.type}
                className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/60 p-6 transition hover:border-slate-700"
              >
                <div>
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <span
                        className={`flex h-11 w-11 items-center justify-center rounded-xl border ${service.accent}`}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <div>
                        <h3 className="text-lg font-semibold text-white">
                          {service.type}
                        </h3>
                        <p className="text-xs text-slate-400">
                          Doorstep &amp; Roadside Assistance
                        </p>
                      </div>
                    </div>
                    <span className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1 text-xs font-semibold text-amber-300">
                      From {service.startingPrice}
                    </span>
                  </div>

                  <p className="mt-4 text-sm text-slate-300">
                    {service.description}
                  </p>

                  <ul className="mt-5 space-y-2.5">
                    {service.highlights.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 text-sm text-slate-300"
                      >
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 border-t border-slate-800 pt-4">
                  <Link
                    to="/login/customer"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-400 transition hover:text-amber-300"
                  >
                    Book {service.type} Service
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section className="border-t border-slate-800/80 bg-slate-900/30">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              How It Works in 3 Simple Steps
            </h2>
            <p className="mt-2 text-sm text-slate-400 sm:text-base">
              Fast dispatch from Madhapur to Banjara Hills in minutes.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="relative rounded-2xl border border-slate-800 bg-slate-950/80 p-6"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-400">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="text-2xl font-black text-slate-800">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-[#060911]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-xs text-slate-400 sm:flex-row sm:px-6 lg:px-8">
          <p>
            © {new Date().getFullYear()} Online Mechanic · Serving Hyderabad, Telangana
          </p>
          <div className="flex items-center gap-4">
            <Link to="/login/customer" className="hover:text-white">
              Customer Portal
            </Link>
            <Link to="/login/mechanic" className="hover:text-white">
              Mechanic Portal
            </Link>
            <Link to="/login/admin" className="hover:text-white">
              Admin Portal
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
