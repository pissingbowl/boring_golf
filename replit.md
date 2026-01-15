# Boring Golf - Golf Trip Operator System

## Overview

Boring Golf is a golf trip coordination platform with two distinct interfaces: an Operator Console for trip organizers and a Guest Command App for trip participants. The system manages the full lifecycle of golf trips including itinerary scheduling, guest management, shipping logistics, tournament scoring, merchandise coordination, and expense tracking.

The core philosophy is that the interface should "disappear" - answering questions faster than users can ask them. For guests, this means a mobile-first "NOW/NEXT/LATER" gravity well interface. For operators, this means comprehensive awareness with risk visibility.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript, using Vite as the build tool
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack React Query for server state with aggressive caching (staleTime: Infinity)
- **UI Components**: shadcn/ui component library with Radix UI primitives
- **Styling**: Tailwind CSS with custom Masters-green themed design tokens
- **Theme**: Light/dark mode with CSS variables, localStorage persistence

### Backend Architecture
- **Runtime**: Node.js with Express
- **Language**: TypeScript with ES Modules
- **API Pattern**: RESTful JSON API under `/api/*` prefix
- **Build**: esbuild for server bundling, Vite for client

### Data Layer
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema Location**: `shared/schema.ts` contains all table definitions
- **Validation**: Zod schemas generated via drizzle-zod
- **Current State**: Mock data layer in `server/mocks/` for UI development, designed for easy swap to real database

### Key Design Patterns

**Mock-First Architecture**: Services in `server/services/` abstract data access. Some services now use real database queries while others still return mock data for UI development. Each service function is structured for easy migration.

**Multi-User Trip Management** (Database-backed):
- `tripMembers` table links users to trips with roles: owner, organizer, member
- `createTrip(tripData, userId)` inserts trip and automatically adds creator as "owner"
- `getUserTrips(userId)` fetches all trips where user is a member via database join
- API endpoints:
  - `POST /api/trips` - Create new trip (requires auth, creator becomes owner)
  - `GET /api/my-trips` - Fetch authenticated user's trips from database
  - `GET /api/trips/:id` - Fetch single trip by ID
- All trip operations require authentication - unauthenticated users are redirected to sign in
- Trip data is stored exclusively in the database (no localStorage for trips)
- Error handling: Toast notifications for API failures, redirect to sign in for 401 errors

**Gravity Well Engine**: Pure TypeScript utility in `shared/gravity.ts` computes NOW/NEXT/LATER states for the guest interface based on time proximity to itinerary blocks. Features:
- Time-aware visibility windows per block type (tee times show 45min before, meals 30min, transport 60min)
- Urgency levels: immediate, soon, upcoming, later
- State sentence generation based on context (time of day, current activity, trip day)
- Configurable per-user filtering by participant lists

**Guest Command App**: Mobile-first Gravity Well interface with intentionally sparse design:
- Primary state sentence as THE focus element
- NOW section: Only shown when activity is active or imminent (large 4xl time display)
- NEXT section: Exactly one upcoming item with time and location
- LATER section: Collapsed by default, expandable to show remaining itinerary
- Footer with minimal trip day progress (X / Y)
- 60-second auto-refresh for real-time updates

**Guest Routing**:
- `/my-trips`: Shows trip cards for all user's trips
- `/trip/:tripId`: Gravity Well view for specific trip with switch trip control
- `/guest`: Legacy route (backwards compatible)

**Pure Gravity Compute Function**: `computeGravityState` in `shared/gravity.ts` is the canonical implementation used by both server and client. The client re-exports from `client/src/lib/gravity/compute.ts`.

**Shared Types**: Domain types in `shared/domain.ts` define the business logic types (Trip, Guest, ItineraryBlock, etc.) separately from database schema types.

**Authentication & Onboarding**:
- Supabase Auth with magic link (email OTP) authentication
- Auth module in `server/auth/` with supabaseAuth.ts, routes.ts, index.ts
- Magic link flow: Landing page → signInWithOtp → Email → /api/auth/callback → /onboarding → /dashboard
- User schema in `shared/models/auth.ts` with profile fields (handicap, dietary, tshirtSize, homeAirport, shipping address fields, profileComplete)
- Session stored in PostgreSQL sessions table with express-session
- New users have profileComplete=false by default
- RequireProfileComplete wrapper in App.tsx redirects incomplete profiles to /onboarding
- Onboarding form collects: handicap, dietary restrictions, shirt size, home airport, shipping address
- Landing page stores prefill data in localStorage key `pendingProfile` before auth
- Onboarding loads from `pendingProfile` localStorage to prefill form fields
- PATCH /api/auth/profile endpoint updates user profile and sets profileComplete=true
- "Skip for now" option available for users who want to complete profile later
- Client-side Supabase client in `client/src/lib/supabase.ts` (uses VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY)
- Server-side Supabase admin client in `server/supabase.ts` (uses SUPABASE_SERVICE_ROLE_KEY)

**Two Interface Approach**:
- Operator routes: All operator pages are now nested under `/trips/:tripId/*`:
  - `/trips/:tripId/dashboard` - Trip dashboard with quick actions and stats
  - `/trips/:tripId/roster` - Guest/member management
  - `/trips/:tripId/itinerary` - Itinerary builder
  - `/trips/:tripId/tournaments` - Tournament management
  - `/trips/:tripId/tournaments/scorecard` - Live scorecard (nested under tournaments)
  - `/trips/:tripId/ledger` - Expense tracking
  - `/trips/:tripId/tasks` - Task management
  - `/trips/:tripId/shipping` - Shipping logistics
  - `/trips/:tripId/merch` - Merchandise coordination
  - `/trips/:tripId/live` - Live feed
- TripContext: `client/src/contexts/trip-context.tsx` provides trip data to all child components
- TripShell: `client/src/components/trip-shell.tsx` wraps trip pages with sidebar and header
- TripSidebar: `client/src/components/trip-sidebar.tsx` navigation using tripId from context
- Guest routes: `/my-trips`, `/trip/:tripId`, `/guest` (mobile-first, no sidebar, intentionally sparse when no action required)
- Onboarding route: `/onboarding` (for new user profile completion)
- Trip designer: `/trip-designer` for creating new trips
- Admin routes: `/admin/*` (separate auth, see Admin Panel section)

**Admin Panel** (Separate Authentication):
- Completely separate from main app auth - uses email/password login
- Admin credentials stored in environment variables: `ADMIN_EMAIL`, `ADMIN_PASSWORD`
- Session-based authentication with secure cookies (uses same session store as main app)
- Routes:
  - `/admin` - Login page
  - `/admin/dashboard` - Overview with stats and quick actions
  - `/admin/users` - User management (view, edit, delete, impersonate)
  - `/admin/trips` - Trip management (view, delete, join for testing)
  - `/admin/games` - Game management (view, delete)
  - `/admin/system` - System stats, environment info, background jobs, admin logs
  - `/admin/ops-back` - Knowledge base control room (courses, cities, history, easter eggs, tips, quotes)
- All admin actions are logged with timestamp, admin email, action type, and details

**OPS_BACK Control Room** (`/admin/ops-back`):
- Console-styled interface for managing knowledge entries
- Categories: course, city, history, easter_egg, tip, quote
- CRUD operations for adding/editing/deleting entries
- Toggle active/inactive status per entry
- In-memory storage (mock-first, ready for database migration)
- Backend: `/api/admin/ops-back/entries` (GET, POST, PATCH, DELETE)
- Backend: `/api/admin/ops-back/stats` (category counts)
- Schema: `knowledgeEntries` table in `shared/schema.ts`
- Admin routes are protected by `requireAdmin` middleware - redirects to login if not authenticated
- Backend: `server/admin/` contains routes.ts, logging.ts
- Frontend: `client/src/pages/admin/` contains all admin page components

**LIVE Feed**:
- Route: `/live` (operator console)
- Card carousel with 4 card types: hole info, weather, time countdown, logistics
- 8-second auto-advance with pause/play controls
- Keyboard navigation: Arrow keys to navigate, Spacebar to pause/play
- Pulsing red (#B8372D) dot indicator in sidebar nav

**Live Schedule Page** (`/live-schedule`):
- Masters broadcast-style gorgeous schedule view
- NOW/NEXT/TOMORROW sections with current event card
- Day progress bar (thin gold line with dot showing position)
- Topographic pattern background at 3% opacity
- Pulsing green "ON COURSE" badge for active rounds
- Course tips in italic, player avatar dots
- Hardcoded Pinehurst data for demo

**Charlie Scorecard** (`/charliescorecard`):
- Premium golf scorecard with live skins tracking
- Course selector dropdown with 10 courses (full scorecard data)
- Leaderboard view with position, avatar, score-to-par, skins count
- Scorecard view with horizontal scrolling grid, tap-to-edit cells
- Skins view with auto-calculated carryover logic ($20/skin default)
- Color-coded scoring: Eagle (gold), Birdie (green), Par (gray), Bogey (red)
- Live feed notifications sliding in from bottom

**Invite Flow**:
- `/trip/:tripId/invite`: Invite page with shareable link, copy/text buttons, email invites
- `/join/:tripId`: Public join page with trip details, join form (name, email, handicap, shirt size)
- localStorage persistence for invites with pending/accepted status
- SMS/share integration for inviting crew

**Trip Card Share Asset**:
- Instagram-ready shareable card component (1080x1350 aspect ratio)
- Dark background with topographic pattern, brass corner accents
- Shows trip name, location, dates, crew count, courses
- Share modal with copy link and native share support

**Itinerary Builder**:
- Add Event modal with 5 event types: Round, Meal, Activity, Travel, Free Time
- Type-specific form fields (course location, venue, carrier, from/to)
- Events stored in localStorage per trip
- Events displayed on dashboard "Upcoming Events" section

**Dashboard Quick Actions**:
- Invite Crew, Add Event, Share Trip, Live Schedule buttons
- Connected to trip data via localStorage
- Stats cards: Confirmed members, Lodging, Events count, Pending invites
- "My Trips" breadcrumb link for navigation

**Mobile Bottom Navigation**:
- Fixed bottom nav for mobile devices
- Dashboard, Itinerary, Live, Roster tabs
- More menu with Scorecard, Ledger options
- Pulsing red dot on Live indicator

**Golf Group Validation**:
- Games require all players to be assigned to groups (foursomes/threesomes) before scoring can begin
- GolfGroup type represents a group of players for a specific game/tee time
- GameReadiness type tracks validation status with specific error codes and affected member names
- API: GET `/api/games/:gameId/readiness` returns validation status
- API: GET `/api/games/:gameId/groups` returns groups for a game
- GameCard component fetches readiness and displays config error alert when groups are incomplete
- Scorecard button is disabled until all players are assigned to groups

### Project Structure
```
client/src/
  components/
    guest/       # Mobile guest interface components
    operator/    # Desktop operator console components
    ui/          # shadcn/ui base components
  pages/         # Route page components
    admin/       # Admin panel pages (separate auth)
  lib/           # Utilities, query client, theme provider

server/
  admin/         # Admin panel backend (routes, logging)
  mocks/         # Mock data for all entities
  services/      # Data access abstraction layer
  routes.ts      # API endpoint definitions
  storage.ts     # Database storage interface

shared/
  schema.ts      # Drizzle database schema
  domain.ts      # TypeScript domain types
  gravity.ts     # NOW/NEXT/LATER computation engine
```

## External Dependencies

### Database
- **PostgreSQL**: Primary database via `DATABASE_URL` environment variable
- **Drizzle Kit**: Database migrations in `./migrations` directory
- **Connection**: pg Pool with drizzle-orm adapter

### UI Dependencies
- **Radix UI**: Full suite of accessible primitives (dialog, dropdown, tabs, etc.)
- **Lucide React**: Icon library
- **date-fns**: Date manipulation and formatting
- **cmdk**: Command palette component

### Build & Development
- **Vite**: Dev server with HMR, client bundling
- **esbuild**: Server bundling for production
- **Replit Plugins**: Runtime error overlay, cartographer, dev banner (development only)

### State & Data
- **TanStack Query**: Server state management with configurable caching
- **Zod**: Schema validation for forms and API payloads