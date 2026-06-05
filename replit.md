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
- **Routing**: Wouter (lightweight router). Key routes: `/` (landing), `/oscar/claim` (paid access entry — ONE-TIME Manus token gate), `/chat/:id` (chat), `/analysis/:id`, `/reveal/:id`, `/report/:id`, `/summary/:id`, `/founder-entry` (founder token-gated access). Blocked routes (show AccessBlocked screen, no session starts): `/welcome`, `/oscar/start`, `/landing/ai-reality-leadership-diagnostic`, `/system-demo`
- **State Management**: TanStack React Query for server state, with simple polling (3s interval) for conversation updates
- **UI Components**: shadcn/ui component library (new-york style) built on Radix UI primitives, styled with Tailwind CSS
- **Animations**: Framer Motion for page transitions and chat message animations
- **Styling**: Tailwind CSS with CSS variables for theming. Custom fonts: Outfit (display) and DM Sans (body). Clinical/professional color palette with teal primary
- **Session Persistence**: localStorage stores active session ID so users can resume conversations across page reloads
- **Path aliases**: `@/` maps to `client/src/`, `@shared/` maps to `shared/`

### Backend Architecture
- **Framework**: Express 5 on Node.js with TypeScript (run via `tsx`)
- **API Pattern**: REST API contracts in `shared/routes.ts` using Zod schemas. Frontend calls Vortex API directly (cross-origin) via centralized client in `client/src/lib/vortex.ts`
- **Vortex Runtime**: Core Vortex Runtime (https://core-vortex-run-time.replit.app) is the PRIMARY backend. All frontend API calls use `VITE_VORTEX_API_BASE_URL` with `X-OSCAR-UI-KEY` header. Centralized through `client/src/lib/vortex.ts` which provides `vortexFetch()` (JSON) and `vortexFetchSSE()` (streaming) with an HTML response guard. Vortex schema: conversations have `layer/tier/sentinelVeto/paidUnlocked` fields; messages have `mode/sentinelAudit` fields; message send returns SSE stream
- **AI Integration**: OpenAI SDK configured through Replit AI Integrations — used by local server routes (legacy/fallback), not by Vortex path
- **Replit Integrations**: Pre-built modules in `server/replit_integrations/` for chat, image generation, audio/voice, and batch processing (legacy)
- **Build Process**: Custom build script using Vite for client and esbuild for server. Server bundles specific deps to reduce cold start times. Output goes to `dist/`

### Data Storage
- **Database**: PostgreSQL via `DATABASE_URL` environment variable
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema**: Tables defined in `shared/schema.ts`:
  - `conversations` — id (serial), title (text), is_complete (boolean), created_at (timestamp)
  - `messages` — id (serial), conversation_id (FK to conversations), role (text: user/assistant/system), content (text), created_at (timestamp)
  - `conversation_events` — uuid id, conversation_id (text), event_type, question_id, section_id, time_spent_ms, metadata (jsonb), created_at
  - `system_settings` — key (text PK), value (text), updated_at — used for runtime-configurable settings like the active founder access token
- **Migrations**: Drizzle Kit with `drizzle-kit push` for schema sync (no migration files approach)
- **Storage Layer**: `server/storage.ts` implements `IStorage` interface with `DatabaseStorage` class wrapping Drizzle queries

### Session Persistence Behavior
- Active conversation ID stored in `localStorage` (key: `oscar_active_session`) via helpers in `client/src/lib/session.ts`
- On landing page load, the app checks localStorage for an active session, validates it against the server (must exist), and offers "Continue Diagnostic" or "Start Fresh"
- Session is cleared only when: user clicks "End Session" (marks conversation complete server-side), user clicks "Start Fresh", or the stored conversation no longer exists
- Tab switches, focus loss, browser refresh, and navigation away do NOT reset the session
- The chat page reinforces the session ID in localStorage on mount, and clears it on fetch errors (stale/deleted conversations)

### Data Sovereignty (Sovereign Close + Sovereign Memory v1.0)
- **Memory retained passively**: When user clicks "End Session", conversation is marked complete but data is retained in the database for future re-entry. Memory exists for the user, not about the user
- **Nothing acted on automatically**: Stored memory is passive — never used to push, nudge, accelerate decisions, or trigger workflows
- **Re-entry with consent**: When user returns, landing page detects prior completed sessions. Oscar acknowledges memory softly with a fixed, neutral greeting and offers explicit choice: continue from prior context or start fresh. Oscar never assumes continuation or auto-summarizes prior sessions.
- **User-owned outcomes**: Oscar does not forward conversations, introduce people, schedule calls, or automate any irreversible decision
- **Consent-based summary**: Oscar offers a written summary inline in chat only if the user requests it. The user must copy/save it manually
- **System prompt enforces**: The AI's closing behavior follows the Sovereign Close protocol — explains the sovereignty principle, offers a consent-based option, and reasserts full human control
- **Transcript store**: `client/src/lib/transcript-store.ts` is used as a cache when navigating from chat to summary page. Summary page also falls back to fetching from server if cache is empty

### API Endpoints
- `POST /api/conversations` — Create new conversation (accepts optional `priorConversationId` for re-entry with context injection)
- `GET /api/conversations/latest-completed` — Get the most recent completed conversation (for re-entry detection on landing page)
- `GET /api/conversations/:id` — Get conversation with messages
- `POST /api/conversations/:id/messages` — Send user message, get AI response
- `POST /api/conversations/:id/complete` — Mark conversation as complete (used by End Session)
- `POST /api/oscar/access/claim` — **Paid access gate**: validates Manus one-time token (server-to-server), starts Vortex session server-side, consumes token, returns `{ conversationId }`. Requires env vars: `MANUS_TOKEN_VERIFY_URL`, `MANUS_TOKEN_CONSUME_URL`, `MANUS_API_SECRET`, `VORTEX_API_BASE_URL`, `VORTEX_SHARED_KEY`. Returns 503 until configured.
- `POST /api/internal/founder-start` — Internal endpoint to start a training diagnostic session (requires FOUNDER_ACCESS_TOKEN)
- `GET /api/internal/admin/token-info?token=<current>` — Get token metadata (last rotated, source) without exposing the value
- `POST /api/internal/admin/rotate-token` — Rotate the founder access token (body: `{ currentToken }`, returns `{ newToken }`)
- Additional routes may exist in `server/replit_integrations/` modules (image generation, voice chat)

### Founder Access Token Rotation
- The training entry link at `/founder-entry?t=<token>` is protected by `FOUNDER_ACCESS_TOKEN`
- Token is now managed via `system_settings` DB table (key: `founder_access_token`), which takes precedence over the env var
- Founders can self-rotate the token at `/admin/token-settings` without developer involvement
- Old token is immediately invalidated on rotation; new random 64-char hex token is stored in the database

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

## Agent 4 Global Replit Rules

Standing instructions for Agent 4 work in this repo. These are governance rules, not architecture notes.

### Repo-Specific Addendum

- **Repo purpose:** OSCAR user interface and customer-facing experience, including OSCAR entry, checkout-adjacent navigation, access/claim surfaces, reveal/report surfaces, and related front-end presentation.
- **Production status:** Customer-facing / payment-adjacent. Treat as high-risk because visible copy, CTA wording, routing, checkout access, claim flow, and report surfaces may affect buyer trust and paid diagnostic fulfilment.
- **Allowed build areas:** Only files, routes, components, copy, or UI states explicitly named in a completed Founder-authorised Build Packet.
- **Forbidden areas:** No checkout route changes, no Stripe/payment link changes, no OSCAR CTA wording changes, no access-token flow changes, no claim/reveal/report routing changes, no customer-facing promise changes, no price wording changes, no form behaviour changes, no analytics/tracking changes, no deployment actions, and no publication of new customer-facing surfaces unless explicitly authorised.
- **Test commands:** Must be provided in the Build Packet. If missing, Agent 4 must ask for the correct test command and must not invent one.
- **Deployment restrictions:** No deployment, publish, or production promotion without explicit Founder HDG instruction.
- **Secrets boundaries:** Do not read, print, modify, rotate, rename, infer, or expose secrets. If a task appears to require secrets, stop and request Founder instruction.
- **Rollback rules:** Any customer-facing UI, route, CTA, checkout-adjacent, claim, or reveal change must include rollback instructions before work starts. If no rollback plan is provided, stop and return the packet as incomplete.
- **Review route:** Verification Report goes to ALEX for governance check and Founder decision preparation. Founder HDG required before any customer-facing change, payment-adjacent change, checkout routing change, or production deployment.