# Online Mechanic — Hyderabad 2W & 4W On-Demand Vehicle Repair

An on-demand vehicle repair and doorstep mechanic booking platform built for **Hyderabad, Telangana** (`₹` INR, `TS09AB1234` registration support), featuring Swiggy/Zomato-style GPS mechanic discovery, interactive 3D vehicle previews, live dual-location map tracking, and real-time customer-mechanic chat.

---

## Key Features

- **Swiggy / Zomato-Style Nearby Discovery**
  - Automatically detects customer GPS (with a Hyderabad center fallback) and sorts available garages by nearest distance (`km`) and estimated arrival time (`mins`).
  - Filter by vehicle category (`2W` / `4W`), Hyderabad area (`Madhapur`, `Gachibowli`, `Kukatpally`, `Banjara Hills`, `Kondapur`, and more), or service keyword.
- **Interactive 3D Vehicle Showcase**
  - Powered by **Three.js** and **React Three Fiber** (`src/components/VehicleShowroom3D.jsx`), allowing users to toggle between a **2W Sports Bike** and a **4W Car** with studio lighting and orbit controls.
- **Live Dual-GPS Tracking Map**
  - Built with **Leaflet** and **React-Leaflet** (`src/components/LiveTrackingMap.jsx`) using OpenStreetMap tiles.
  - Displays live Customer and Mechanic pins, real-time distance between them, and one-click GPS coordinate updates synced over Supabase Realtime.
- **Real-Time Customer ↔ Mechanic Chat**
  - Powered by **Supabase Realtime** (`postgres_changes` on `public.messages`) inside `src/components/BookingChat.jsx` for instant booking-scoped messaging.
- **Three Role-Based Portals**
  - **Customer (`/dashboard`, `/my-bookings`)**: Discover nearby mechanics, book with vehicle registration & issue details, track live status/map/chat, and submit 1–5 star reviews.
  - **Mechanic (`/mechanic`)**: Self-serve **"Register Your Garage"** onboarding, live availability switch, Garage GPS capture, incoming job queue (`Accept` / `Reject` with ₹ estimates), and status progression (`Accepted` → `In Progress` → `Completed`).
  - **Admin (`/admin`)**: Platform KPIs, Bookings Monitor, Mechanics Management, and Users Directory.

---

## Tech Stack

- **Frontend**: React (Vite), JavaScript/JSX, Tailwind CSS, React Router, Lucide React, Framer Motion
- **3D Graphics**: `three`, `@react-three/fiber`, `@react-three/drei`
- **Maps & Geolocation**: `leaflet`, `react-leaflet`, Browser Geolocation API, Haversine distance/ETA
- **Backend & Realtime**: Supabase (`@supabase/supabase-js`) — Auth, PostgreSQL, Row Level Security (RLS), Realtime

---

## Local Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/ShreyasGoud-2007/Online-mechanic-.git
   cd Online-mechanic-
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   Copy `.env.example` to `.env` and add your Supabase credentials:
   ```env
   VITE_SUPABASE_URL=your_supabase_project_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

4. **Set up the Supabase database**
   - Open your Supabase project's **SQL Editor**.
   - Run the contents of [`supabase/schema.sql`](supabase/schema.sql) to create tables (`profiles`, `mechanics`, `bookings`, `reviews`, `messages`), triggers, RLS policies, Realtime publication entries, and 5 seeded Hyderabad garages.

5. **Run the development server**
   ```bash
   npm run dev
   ```

6. **Build for production**
   ```bash
   npm run build
   ```

---

## Folder Structure

```text
├── public/
│   └── models/                  # 3D .glb assets (sports_bike.glb, car.glb)
├── supabase/
│   └── schema.sql               # PostgreSQL schema, RLS policies, triggers & seed data
├── src/
│   ├── components/              # Navbar, VehicleShowroom3D, MechanicCard, BookingModal,
│   │                            # LiveTrackingMap, BookingChat, ProtectedRoute
│   ├── context/
│   │   └── AuthContext.jsx      # Supabase Auth session, profile & role state
│   ├── lib/
│   │   ├── supabase.js          # Supabase client initialization
│   │   └── api.js               # Centralized Supabase queries, Realtime & GPS helpers
│   ├── pages/
│   │   ├── Landing.jsx          # Public landing page with 3D hero
│   │   ├── RoleLogin.jsx        # Role-based Sign In / Sign Up (/login/:role)
│   │   ├── CustomerDashboard.jsx
│   │   ├── MyBookings.jsx
│   │   ├── MechanicDashboard.jsx
│   │   └── AdminDashboard.jsx
│   ├── App.jsx
│   └── main.jsx
├── .env.example
└── package.json
```
