# Oscar (Open Diagnostic) - AI Diagnostic Chat Tool

## Overview

Oscar is an AI-powered diagnostic chat application where users interact with an AI consultant named "Oscar" to explore whether they have a real AI-related decision to make. The application follows a conversational flow: users land on a page, start a diagnostic session, chat with the AI, and receive an informational diagnostic summary when complete.

The project uses a monorepo structure with three main directories:
- `client/` — React SPA frontend
- `server/` — Express API backend
- `shared/` — Shared TypeScript types, schemas, and API contracts

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript, bundled by Vite
- **Routing**: Wouter (lightweight router) with three main routes: `/` (landing), `/chat/:id` (chat), `/summary/:id` (summary)
- **State Management**: TanStack React Query for server state, with simple polling (3s interval) for conversation updates
- **UI Components**: shadcn/ui component library (new-york style) built on Radix UI primitives, styled with Tailwind CSS
- **Animations**: Framer Motion for page transitions and chat message animations
- **Styling**: Tailwind CSS with CSS variables for theming. Custom fonts: Outfit (display) and DM Sans (body). Clinical/professional color palette with teal primary
- **Session Persistence**: localStorage stores active session ID so users can resume conversations across page reloads
- **Path aliases**: `@/` maps to `client/src/`, `@shared/` maps to `shared/`

### Backend Architecture
- **Framework**: Express 5 on Node.js with TypeScript (run via `tsx`)
- **API Pattern**: REST API with typed contracts defined in `shared/routes.ts` using Zod schemas
- **AI Integration**: OpenAI SDK configured through Replit AI Integrations (`AI_INTEGRATIONS_OPENAI_API_KEY` and `AI_INTEGRATIONS_OPENAI_BASE_URL` env vars). The AI acts as "Oscar" with a detailed system prompt controlling behavior (progressive disclosure, no commercial language, mandatory closing statement)
- **Replit Integrations**: Pre-built modules in `server/replit_integrations/` for chat, image generation, audio/voice, and batch processing. These use Replit's OpenAI-compatible API proxy
- **Build Process**: Custom build script using Vite for client and esbuild for server. Server bundles specific deps to reduce cold start times. Output goes to `dist/`

### Data Storage
- **Database**: PostgreSQL via `DATABASE_URL` environment variable
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema**: Two tables defined in `shared/schema.ts`:
  - `conversations` — id (serial), title (text), is_complete (boolean), created_at (timestamp)
  - `messages` — id (serial), conversation_id (FK to conversations), role (text: user/assistant/system), content (text), created_at (timestamp)
- **Migrations**: Drizzle Kit with `drizzle-kit push` for schema sync (no migration files approach)
- **Storage Layer**: `server/storage.ts` implements `IStorage` interface with `DatabaseStorage` class wrapping Drizzle queries

### Session Persistence Behavior
- Active conversation ID stored in `localStorage` (key: `oscar_active_session`) via helpers in `client/src/lib/session.ts`
- On landing page load, the app checks localStorage for an active session, validates it against the server (must exist), and offers "Continue Diagnostic" or "Start Fresh"
- Session is cleared only when: user clicks "End Session" (deletes conversation data server-side), user clicks "Start Fresh", or the stored conversation no longer exists
- Tab switches, focus loss, browser refresh, and navigation away do NOT reset the session
- The chat page reinforces the session ID in localStorage on mount, and clears it on fetch errors (stale/deleted conversations)

### Data Sovereignty (Sovereign Close v1.0)
- **No records kept after session end**: When user clicks "End Session", all conversation data (messages + conversation row) is permanently deleted from the database
- **Client-side transcript only**: The summary page reads transcript from an in-memory store (`client/src/lib/transcript-store.ts`), not from the server. Refreshing the summary page loses the transcript
- **User-owned outcomes**: Oscar does not forward conversations, introduce people, schedule calls, store records, or automate any irreversible decision
- **Consent-based summary**: Oscar offers a written summary inline in chat only if the user requests it. The user must copy/save it manually
- **System prompt enforces**: The AI's closing behavior follows the Sovereign Close protocol — explains the sovereignty principle, offers a consent-based option, and reasserts full human control

### API Endpoints
- `POST /api/conversations` — Create new conversation (also stores Oscar's opening message)
- `GET /api/conversations/:id` — Get conversation with messages
- `POST /api/conversations/:id/messages` — Send user message, get AI response
- `POST /api/conversations/:id/complete` — Delete conversation data and end session (used by End Session)
- Additional routes may exist in `server/replit_integrations/` modules (image generation, voice chat)

### Development vs Production
- **Dev**: Vite dev server with HMR proxied through Express, uses `tsx` to run TypeScript directly
- **Prod**: Client built to `dist/public/`, server bundled to `dist/index.cjs`, served as static files with SPA fallback

## External Dependencies

### Required Services
- **PostgreSQL Database**: Must be provisioned with `DATABASE_URL` environment variable set. Used for all conversation and message persistence
- **Replit AI Integrations (OpenAI-compatible)**: Requires `AI_INTEGRATIONS_OPENAI_API_KEY` and `AI_INTEGRATIONS_OPENAI_BASE_URL` environment variables. Powers the Oscar AI diagnostic conversations, image generation, and voice features

### Key NPM Packages
- **drizzle-orm** + **drizzle-zod** + **drizzle-kit**: Database ORM and schema management
- **@tanstack/react-query**: Server state management
- **wouter**: Client-side routing
- **framer-motion**: Animations
- **shadcn/ui** (Radix UI + Tailwind): UI component system
- **zod**: Schema validation (shared between client and server)
- **connect-pg-simple**: PostgreSQL session store (available but sessions not prominently used)
- **openai**: OpenAI SDK for AI integrations
- **date-fns**: Date formatting