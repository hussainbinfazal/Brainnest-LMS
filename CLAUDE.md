# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a **Turborepo monorepo** managed with **pnpm workspaces**, containing a full-stack MERN application with:

- **apps/web** - Next.js 16 frontend (App Router, Turbopack, React 19, Tailwind CSS v4)
- **apps/Chat** - Express.js backend with Socket.io for real-time chat
- **apps/Worker** - Background worker service using BullMQ (Redis queues)
- **packages/shared** - Shared TypeScript utilities, models, types, DB helpers
- **packages/payment** - Payment utilities with Razorpay integration
- **packages/ai-service** - AI service with LangChain, Groq, Google GenAI

## Key Commands

### Root Workspace
```bash
pnpm install                 # Install all workspace dependencies
pnpm format                  # Format code with Prettier
pnpm format:check            # Check formatting without writing
```

### apps/web (Next.js Frontend)
```bash
cd apps/web
pnpm dev                     # Start dev server with Turbopack
pnpm build                   # Production build
pnpm start                   # Start production server
pnpm lint                    # Run ESLint
pnpm test                    # Run Jest tests
pnpm test:watch              # Watch mode for tests
pnpm test:coverage           # Test coverage report
pnpm seed:dev-users          # Seed development userse
```

### apps/Chat (Express + Socket.io Backend)
```bash
cd apps/Chat
pnpm dev                     # Start with ts-node-dev (auto-reload)
pnpm build                   # TypeScript compile
pnpm start                   # Run compiled JS
```

### apps/Worker (BullMQ Background Worker)
```bash
cd apps/Worker
pnpm dev                     # Start with tsx watch mode
pnpm build                   # TypeScript compile
pnpm start                   # Run compiled JS
pnpm typecheck               # Type-check without emit (watch mode)
```

### packages/shared
```bash
cd packages/shared
pnpm build                   # TypeScript compile
pnpm dev                     # Run with ts-node-dev
pnpm seed                    # Run database seed script
pnpm start                   # Run compiled JS
```

### packages/payment
```bash
cd packages/payment
pnpm build                   # TypeScript compile
pnpm dev                     # Watch mode compilation
```

### packages/ai-service
```bash
cd packages/ai-service
pnpm build                   # TypeScript compile
pnpm dev                     # Run with ts-node-dev
pnpm start                   # Run compiled JS
```

## Architecture & Structure

### Monorepo Configuration
- **pnpm-workspace.yaml** defines workspaces: `apps/*` and `packages/*`
- **tsconfig.base.json** sets up path aliases for `@repo/shared`, `@repo/payment`, `@repo/ai-service`
- All packages use **ES modules** (`"type": "module"`)
- TypeScript target: ESNext with bundler module resolution

### Path Aliases (from tsconfig.base.json)
```json
{
  "@repo/shared": ["packages/shared/src/index.ts"],
  "@repo/shared/*": ["packages/shared/src/*"],
  "@repo/payment": ["packages/payment/src/index.ts"],
  "@repo/payment/*": ["packages/payment/src/*"],
  "@repo/ai-service": ["packages/ai-service/src/index.ts"],
  "@repo/ai-service/*": ["packages/ai-service/src/*"]
}
```

### Shared Package (`@repo/shared`)
Core utilities used across all apps:
- **Database**: Mongoose models, MongoDB connection helpers
- **Types**: Shared TypeScript interfaces and types
- **Validation**: Zod schemas
- **Utilities**: Redis (ioredis, Upstash), BullMQ queue helpers, Cloudinary, logging (pino)
- **Auth**: JWT helpers, bcrypt utilities

### Payment Package (`@repo/payment`)
- Razorpay integration
- Credit pack purchase handlers
- Wallet transaction models
- Exports payment handlers and utilities

### AI Service Package (`@repo/ai-service`)
- LangChain integrations (Groq, Google GenAI, MongoDB vector store)
- Document processing and embedding
- AI-powered features for the platform

### Apps Communication
- `apps/Chat` imports from `@repo/shared`, `@repo/payment`, `@repo/worker`
- `apps/Worker` imports from `@repo/shared`, `@repo/payment`, `@repo/ai-service`, `@repo/web`
- `apps/web` (Next.js) uses shared types via path aliases

## Development Workflow

1. **Install dependencies**: Run `pnpm install` at root
2. **Start services** (each in separate terminal):
   - Redis server (required for BullMQ)
   - MongoDB (local or remote)
   - `pnpm -C apps/web dev` - Frontend (port 3000)
   - `pnpm -C apps/Chat dev` - Chat backend
   - `pnpm -C apps/Worker dev` - Background worker
3. **Environment files**: Each app needs its own `.env` (see individual package docs)

## Key Technologies

| Category | Technology |
|----------|------------|
| Frontend | Next.js 16, React 19, Tailwind CSS v4, Radix UI |
| Backend | Express 5, Socket.io, Mongoose 9 |
| Queue | BullMQ 5 (Redis) |
| Auth | NextAuth v5 (beta), JWT, bcryptjs |
| Payments | Razorpay |
| AI | LangChain, Groq, Google GenAI, MongoDB Vector Search |
| Database | MongoDB (Mongoose), Redis (ioredis, Upstash) |
| Images | Cloudinary, next-cloudinary |
| Testing | Jest, React Testing Library |
| Linting | ESLint 9, Prettier |

## Testing

- **apps/web**: Jest with ts-jest, jsdom environment
- Run single test: `pnpm -C apps/web test -- --testNamePattern="test name"`
- Coverage: `pnpm -C apps/web test:coverage`

## Common Patterns

### Importing Shared Code
```typescript
// In any app/package
import { UserModel, WalletModel } from '@repo/shared/models'
import { validatePayment } from '@repo/payment'
import { aiService } from '@repo/ai-service'
```

### Environment Variables
Each package manages its own `.env`:
- `apps/web/.env.local` - Next.js frontend
- `apps/Chat/.env` - Chat backend
- `apps/Worker/.env` - Worker service
- `packages/shared/.env` - Shared DB connections

### TypeScript Configuration
- All packages extend the base tsconfig via path aliases
- Use `"module": "esnext"`, `"moduleResolution": "bundler"`
- Strict mode enabled across packages

## Important Notes

- **Node.js 20+** required
- **pnpm 12.4.1+** (specified in package.json devEngines)
- **Redis** must be running for BullMQ queues
- **MongoDB** connection required for all services
- The repo uses **turbopack** for Next.js dev (faster builds)
- **ES modules only** - no CommonJS require() statements
- Path aliases are configured in tsconfig.base.json, not turbo.json (no turbo.json present)

## Git Workflow

- Main branch: `master`
- Current working branch: `optimization`
- Commit attribution includes: `Co-Authored-By: Claude Code <noreply@anthropic.com>`

## Related Documentation

- `readme.md` - Project overview and quick start
- `PRODUCT.md` - Product specifications
- `INTERVIEW_BRIEF.md` - Interview context
- `TEST_FAILURES_ANALYSIS.md` - Known test issues