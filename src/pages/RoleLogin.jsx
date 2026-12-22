import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Car,
  Loader2,
  Lock,
  Mail,
  Phone,
  Shield,
  User,
  Wrench,
} from 'lucide-react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { getHomePathForRole, useAuth } from '../context/AuthContext';

const ROLE_CONFIG = {
  customer: {
    title: 'Customer Portal',
    subtitle: 'Book verified 2W & 4W mechanics anywhere in Hyderabad.',
    allowSignUp: true,
    icon: Car,
    badgeClass: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
    buttonClass: 'bg-amber-500 text-slate-950 hover:bg-amber-400',
    ringClass: 'focus:border-amber-500 focus:ring-amber-500/30',
    glowClass: 'from-amber-500/15 via-transparent to-transparent',
  },
  mechanic: {
    title: 'Mechanic Portal',
    subtitle: 'Manage availability, accept Hyderabad jobs, and update repair status.',
    allowSignUp: true,
    icon: Wrench,
    badgeClass: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
    buttonClass: 'bg-emerald-500 text-slate-950 hover:bg-emerald-400',
    ringClass: 'focus:border-emerald-500 focus:ring-emerald-500/30',
    glowClass: 'from-emerald-500/15 via-transparent to-transparent',
  },
  admin: {
    title: 'Admin Console',
    subtitle: 'Monitor city-wide bookings, assign mechanics, and oversee operations.',
    allowSignUp: false,
    icon: Shield,
    badgeClass: 'border-violet-500/30 bg-violet-500/10 text-violet-300',
    buttonClass: 'bg-violet-500 text-white hover:bg-violet-400',
    ringClass: 'focus:border-violet-500 focus:ring-violet-500/30',
    glowClass: 'from-violet-500/15 via-transparent to-transparent',
  },
};

export default function RoleLogin() {
  const { role: rawRole } = useParams();
  const activeRole = ROLE_CONFIG[rawRole] ? rawRole : 'customer';
  const config = ROLE_CONFIG[activeRole];
  const RoleIcon = config.icon;

  const { user, role: currentUserRole, signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mode, setMode] = useState('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [formError, setFormError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Reset to sign-in when switching to a role that disallows sign-up (e.g. admin)
  useEffect(() => {
    if (!config.allowSignUp && mode === 'signup') {
      setMode('signin');
    }
    setFormError('');
    setInfoMessage('');
  }, [activeRole, config.allowSignUp, mode]);

  // Redirect authenticated users straight to their portal
  useEffect(() => {
    if (user && currentUserRole) {
      const target = getHomePathForRole(currentUserRole);
      navigate(target, { replace: true });
    }
  }, [user, currentUserRole, navigate]);

  const validate = () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      return 'Please enter a valid email address.';
    }
    if (!password || password.length < 6) {
      return 'Password must be at least 6 characters.';
    }
    if (mode === 'signup') {
      if (!fullName.trim() || fullName.trim().length < 2) {
        return 'Please enter your full name.';
      }
      const digitsOnly = phone.replace(/\D/g, '');
      if (digitsOnly.length < 10) {
        return 'Please enter a valid 10-digit phone number.';
      }
    }
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setInfoMessage('');

    const validationError = validate();
    if (validationError) {
      setFormError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signin') {
        const data = await signIn({
          email: email.trim(),
          password,
        });
        const resolvedRole =
          data?.user?.user_metadata?.role || activeRole;
        const fromPath = location.state?.from?.pathname;
        navigate(fromPath || getHomePathForRole(resolvedRole), {
          replace: true,
        });
      } else {
        const data = await signUp({
          email: email.trim(),
          password,
          fullName: fullName.trim(),
          phone: phone.trim(),
          role: activeRole,
          city: 'Hyderabad',
        });

        if (data?.session) {
          navigate(getHomePathForRole(activeRole), { replace: true });
        } else {
          setInfoMessage(
            'Account created! Please check your email to verify your address, then sign in.'
          );
          setMode('signin');
        }
      }
    } catch (err) {
      setFormError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar />

      <main className="relative flex min-h-[calc(100vh-65px)] items-center justify-center px-4 py-12">
        <div
          className={`pointer-events-none absolute inset-0 bg-gradient-to-b ${config.glowClass}`}
        />

        <div className="relative w-full max-w-md">
          <Link
            to="/"
            className="mb-5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 transition hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl backdrop-blur sm:p-8">
            {/* Role Switcher */}
            <div className="mb-6 grid grid-cols-3 gap-1.5 rounded-xl border border-slate-800 bg-slate-950 p-1 text-xs font-semibold">
              {Object.keys(ROLE_CONFIG).map((r) => (
                <Link
                  key={r}
                  to={`/login/${r}`}
                  className={`rounded-lg py-2 text-center capitalize transition ${
                    r === activeRole
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {r}
                </Link>
              ))}
            </div>

            {/* Header */}
            <div className="flex items-start gap-3">
              <span
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${config.badgeClass}`}
              >
                <RoleIcon className="h-5 w-5" />
              </span>
              <div>
                <h1 className="text-xl font-bold text-white">{config.title}</h1>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  {config.subtitle}
                </p>
              </div>
            </div>

            {/* Sign In / Sign Up Toggle */}
            {config.allowSignUp && (
              <div className="mt-6 flex border-b border-slate-800 text-sm font-medium">
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setFormError('');
                  }}
                  className={`flex-1 border-b-2 pb-2.5 transition ${
                    mode === 'signin'
                      ? 'border-white text-white'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setFormError('');
                  }}
                  className={`flex-1 border-b-2 pb-2.5 transition ${
                    mode === 'signup'
                      ? 'border-white text-white'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Create Account
                </button>
              </div>
            )}

            {/* Inline Feedback */}
            {formError && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {infoMessage && (
              <div className="mt-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-300">
                {infoMessage}
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
              {mode === 'signup' && config.allowSignUp && (
                <>
                  <div>
                    <label
                      htmlFor="fullName"
                      className="mb-1.5 block text-xs font-medium text-slate-300"
                    >
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                      <input
                        id="fullName"
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Karthik Reddy"
                        className={`w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-9 pr-3 text-sm text-white placeholder-slate-500 outline-none focus:ring-2 ${config.ringClass}`}
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="phone"
                      className="mb-1.5 block text-xs font-medium text-slate-300"
                    >
                      Mobile Number (Hyderabad)
                    </label>
                    <div className="relative">
                      <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                      <input
                        id="phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98480 12345"
                        className={`w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-9 pr-3 text-sm text-white placeholder-slate-500 outline-none focus:ring-2 ${config.ringClass}`}
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label
                  htmlFor="email"
                  className="mb-1.5 block text-xs font-medium text-slate-300"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className={`w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-9 pr-3 text-sm text-white placeholder-slate-500 outline-none focus:ring-2 ${config.ringClass}`}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-1.5 block text-xs font-medium text-slate-300"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    id="password"
                    type="password"
                    autoComplete={
                      mode === 'signin' ? 'current-password' : 'new-password'
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className={`w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-9 pr-3 text-sm text-white placeholder-slate-500 outline-none focus:ring-2 ${config.ringClass}`}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className={`mt-2 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:opacity-60 ${config.buttonClass}`}
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {mode === 'signin'
                  ? `Sign In as ${activeRole.charAt(0).toUpperCase() + activeRole.slice(1)}`
                  : `Create ${activeRole.charAt(0).toUpperCase() + activeRole.slice(1)} Account`}
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
