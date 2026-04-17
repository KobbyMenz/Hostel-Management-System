# Hostel Management System

## Overview

A full-stack Hostel Management System built with Vite + React frontend, Node.js + Express backend, and PostgreSQL database.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite (artifact: hostel-management)
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Auth**: JWT (jsonwebtoken) + bcryptjs
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Default Credentials

- **Username**: admin
- **Password**: password

## Key Features

1. **Authentication** - JWT-based login/logout
2. **Dashboard** - Stats overview (total rooms, students, occupancy, payments)
3. **Student Management** - CRUD with search/pagination
4. **Room Management** - CRUD with capacity tracking and status
5. **Room Allocations** - Assign/remove students from rooms with validation
6. **Payments** - Record and track payment status (paid/pending)

## API Routes

- `POST /api/auth/login` — Login
- `GET /api/auth/me` — Get current user
- `GET /api/dashboard/stats` — Dashboard statistics
- `GET/POST /api/students` — List/create students
- `GET/PUT/DELETE /api/students/:id` — Manage student
- `GET/POST /api/rooms` — List/create rooms
- `GET/PUT/DELETE /api/rooms/:id` — Manage room (includes occupants list)
- `GET/POST /api/allocations` — List/create allocations
- `DELETE /api/allocations/:id` — Remove allocation
- `GET/POST /api/payments` — List/create payments
- `PUT/DELETE /api/payments/:id` — Update/delete payment

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Database Schema

Tables: `users`, `students`, `rooms`, `allocations`, `payments`

See `lib/db/src/schema/` for Drizzle schema definitions.
