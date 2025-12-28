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

**Mock-First Architecture**: Services in `server/services/` abstract data access. Currently return mock data but are structured for easy migration to database queries. Each service function has TODO comments indicating where Supabase/database calls should go.

**Gravity Well Engine**: Pure TypeScript utility in `shared/gravity.ts` computes NOW/NEXT/LATER states for the guest interface based on time proximity to itinerary blocks.

**Shared Types**: Domain types in `shared/domain.ts` define the business logic types (Trip, Guest, ItineraryBlock, etc.) separately from database schema types.

**Two Interface Approach**:
- Operator routes: `/`, `/itinerary`, `/guests`, `/tasks`, `/shipping`, `/tournaments`, `/merch`
- Guest routes: `/guest` (mobile-first PWA design)

### Project Structure
```
client/src/
  components/
    guest/       # Mobile guest interface components
    operator/    # Desktop operator console components
    ui/          # shadcn/ui base components
  pages/         # Route page components
  lib/           # Utilities, query client, theme provider

server/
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