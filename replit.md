# Influencer Automation Platform

## Overview

This is an influencer outreach automation platform built as a full-stack web application. The platform helps users discover, evaluate, and manage influencer partnerships across multiple social media platforms (YouTube, Twitch, TikTok, Instagram). It features a sophisticated scoring system called "Moneyball Score" that ranks creators from S-tier (elite) to D-tier (low priority) based on reach, engagement, content quality, and authenticity metrics. The application includes creator search, campaign management, offer calculation with ROI projections, and comprehensive analytics dashboards.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework & Routing**
- React 18 with TypeScript using Vite as the build tool
- Client-side routing via Wouter (lightweight alternative to React Router)
- Single-page application (SPA) architecture with code splitting support

**UI & Styling System**
- Radix UI primitives for accessible, unstyled components
- shadcn/ui component library built on top of Radix UI
- Tailwind CSS with custom design tokens following Linear/Vercel-inspired design system
- Dark mode by default with light mode support via theme provider
- Custom color palette with tier-based color coding (S=Purple, A=Blue, B=Green, C=Yellow, D=Red)
- CSS variables for consistent theming across light/dark modes
- Typography: Inter for UI/body text, JetBrains Mono for metrics/numbers

**State Management**
- TanStack React Query (v5) for server state management
- React Hook Form with Zod validation for form state
- Local component state using React hooks
- No global state management library needed

**Data Visualization**
- Recharts for charts and graphs (pie charts, bar charts, line charts)
- Custom progress bars and score breakdowns

### Backend Architecture

**Runtime & Framework**
- Node.js with Express.js server
- TypeScript throughout for type safety
- ESM modules (type: "module" in package.json)

**API Design**
- RESTful API architecture
- JSON request/response format
- Routes organized by resource (creators, searches, campaigns, offers, analytics)
- Custom error handling middleware
- Request logging middleware with duration tracking

**Development Setup**
- Vite dev server in middleware mode for HMR during development
- Production build serves static assets from Express
- Separate dev/build/start scripts
- Replit-specific plugins for development features

### Data Storage

**Database**
- PostgreSQL via Neon serverless
- Drizzle ORM for type-safe database queries
- WebSocket connection pooling for serverless environments
- Schema-first approach with TypeScript types generated from Drizzle schema

**Data Models**
- Users: Authentication and user management
- Creators: Influencer profiles with platform-specific data
- Scores: Detailed breakdown of 100-point scoring system (reach, engagement, content, authenticity)
- Searches: Saved creator searches with filters
- SearchCreators: Many-to-many relationship between searches and creators
- Campaigns: Outreach campaign management
- CampaignCreators: Campaign-creator relationships with outreach status tracking
- Offers: ROI calculations and offer projections

**Enums**
- Platform: YOUTUBE, TWITCH, TIKTOK, INSTAGRAM
- Tier: S, A, B, C, D (quality ranking)
- SearchStatus: PENDING, PROCESSING, COMPLETED, FAILED
- CampaignStatus: DRAFT, ACTIVE, PAUSED, COMPLETED
- OutreachStatus: IDENTIFIED, CONTACTED, RESPONDED, SIGNED, REJECTED
- OfferType: CPV (cost per view), CPM (cost per mille)

### Authentication & Authorization

**Current Implementation**
- Users table exists with username/password fields
- No active authentication middleware in routes (to be implemented)
- Session storage configured with connect-pg-simple (PostgreSQL session store)
- Placeholder for JWT/NextAuth integration mentioned in attached documents

**Security Considerations**
- Password hashing not yet implemented
- CORS configuration not visible in current setup
- Environment variables for sensitive data (DATABASE_URL)

## External Dependencies

### Third-Party Services

**Database**
- Neon Serverless PostgreSQL: Primary data storage with WebSocket connections
- Connection string stored in DATABASE_URL environment variable

**Social Media Platform APIs**
- YouTube API: For fetching creator data and metrics
- Twitch API: For streaming platform creator information
- TikTok API: Integration planned/placeholder
- Instagram API: Integration planned/placeholder

### Key NPM Packages

**Frontend Core**
- react, react-dom: UI framework
- @tanstack/react-query: Server state management
- wouter: Lightweight routing
- react-hook-form: Form management
- zod: Schema validation
- @hookform/resolvers: Form validation integration

**UI Components**
- @radix-ui/*: 20+ primitive components (dialog, dropdown, popover, etc.)
- recharts: Data visualization
- lucide-react: Icon library
- react-icons: Additional icons (TikTok, Instagram)
- cmdk: Command palette component
- embla-carousel-react: Carousel functionality

**Styling**
- tailwindcss: Utility-first CSS
- class-variance-authority: Component variant management
- tailwind-merge + clsx: Class name utilities

**Backend Core**
- express: Web server framework
- drizzle-orm: Database ORM
- @neondatabase/serverless: PostgreSQL driver
- drizzle-zod: Zod schema generation from Drizzle
- ws: WebSocket library for Neon connections

**Development Tools**
- vite: Build tool and dev server
- @vitejs/plugin-react: React support for Vite
- typescript, tsx: TypeScript runtime
- esbuild: Production bundler for server code
- drizzle-kit: Database migrations and schema management

**Replit-Specific**
- @replit/vite-plugin-runtime-error-modal: Error overlay
- @replit/vite-plugin-cartographer: Code mapping
- @replit/vite-plugin-dev-banner: Development banner

### Build & Deployment

**Build Process**
- Frontend: Vite builds to dist/public
- Backend: esbuild bundles server code to dist/index.js
- Separate TypeScript compilation for type checking
- Database migrations via drizzle-kit push

**Environment Requirements**
- NODE_ENV for development/production switching
- DATABASE_URL for PostgreSQL connection
- Port configuration for Express server