# Hostel Management System

## Overview

A production-ready full-stack Hostel Management System with admin portal and student self-service portal. Built with Vite + React frontend, Node.js + Express backend, and PostgreSQL database. Currency: Ghana Cedis (₵).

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
- **Build**: esbuild

## Default Credentials

- **Admin username**: admin
- **Admin password**: password
- **Students**: Set passwords from StudentDetail page → "Set Portal Password"

## Key Features

1. **Dual Auth** - Admin (username/password) + Student (email/password) with JWT, role-based routing
2. **Dashboard** - Stats overview (total rooms, students, occupancy, payments)
3. **Student Management** - CRUD with search/pagination, CSV bulk import, CSV export, portal access status
4. **Room Management** - CRUD with capacity/status tracking
5. **Room Allocations** - Assign/remove with transaction safety, allocation history tab (soft delete via `dateLeft`)
6. **Payments** - Record with description, toggle status, CSV export, filter by status
7. **Student Portal** - Self-service read-only view: profile, current room, payment records, room history
8. **Set Student Password** - Admin sets portal password from StudentDetail page

## API Routes

- `POST /api/auth/login` — Admin login
- `POST /api/auth/student-login` — Student portal login
- `GET /api/auth/me` — Current user info
- `GET /api/dashboard/stats` — Dashboard statistics
- `GET/POST /api/students` — List/create students (supports `?search=`, `?page=`, `?limit=`)
- `GET/PUT/DELETE /api/students/:id` — Manage student
- `POST /api/students/import` — Bulk CSV import
- `PUT /api/students/:id/password` — Set student portal password
- `GET/POST /api/rooms` — List/create rooms
- `GET/PUT/DELETE /api/rooms/:id` — Manage room (includes occupants list)
- `GET/POST /api/allocations` — List/create allocations (`?history=true` for past)
- `DELETE /api/allocations/:id` — Soft-delete allocation (sets `dateLeft`)
- `GET/POST /api/payments` — List/create payments (supports description field)
- `PUT/DELETE /api/payments/:id` — Update/delete payment
- `GET /api/student/me` — Student portal data (current room, history, payments)

## DB Schema Notes

- `students.password` — bcrypt hash for portal access (null = no portal access)
- `allocations.dateLeft` — null = current allocation; set = historical
- `payments.description` — optional text label on payment

## Key Commands

```bash
# Run all lib checks + codegen
pnpm --filter @workspace/api-spec run codegen

# Typecheck api-server
pnpm --filter @workspace/api-server run typecheck

# Typecheck frontend
pnpm --filter @workspace/hostel-management run typecheck

# Push DB schema changes
pnpm --filter @workspace/db run db:push
```

## Security Notes

- `JWT_SECRET` env var required in production (throws on startup if unset)
- Admin routes guarded by `requireAuth` middleware (role=admin)
- Student portal routes guarded by `requireStudentAuth` (role=student)
- Allocation creation wrapped in DB transaction to prevent race conditions
