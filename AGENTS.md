# Online Mechanic — Workspace Rules

## Tech Stack
- Frontend: React (Vite), JavaScript/JSX, Tailwind CSS, React Router, Lucide React, Framer Motion
- Backend: Supabase (`@supabase/supabase-js`) — Auth, PostgreSQL, Row Level Security (RLS), Realtime
- Target Market: Hyderabad, Telangana, India (currency: ₹ INR, registration format e.g. TS09AB1234)

## Architecture Rules
- All Supabase queries MUST live in `src/lib/api.js`. Never write raw `supabase.from(...)` calls inside page components.
- Auth state and user profile/role (`customer`, `mechanic`, `admin`) MUST live in `src/context/AuthContext.jsx`.
- Keep all three role portals strictly separated:
  - Customer: `/dashboard`, `/my-bookings`
  - Mechanic: `/mechanic`
  - Admin: `/admin`
- Public routes: `/` (Landing), `/login/:role` (`customer`, `mechanic`, `admin`).

## Constraints
- Never hardcode Supabase URLs or anon keys; always read from `import.meta.env.VITE_SUPABASE_URL` and `import.meta.env.VITE_SUPABASE_ANON_KEY`.
- Never use TypeScript; stick to `.js` and `.jsx`.
- Always include loading states, empty states, and inline error handling on every data-fetching view.
- After every milestone, run `npm run build` and fix any errors before reporting completion.