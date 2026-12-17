# DevTrack — Developer Task & Project Management Platform

## Project Overview

**DevTrack** is a full-stack MERN (MongoDB, Express.js, React, Node.js) developer productivity and project management platform designed to help engineers organize projects, manage prioritized tasks, and track real-time completion progress from a clean SaaS dashboard.

### Problem Statement
Developers frequently manage multiple repositories, engineering initiatives, and daily tasks across disconnected notes, spreadsheets, or heavy enterprise trackers that add friction to everyday workflows.

### Solution Overview
DevTrack provides a streamlined, single-workspace web application with JWT-authenticated accounts, per-user resource isolation, project timeline tracking, task prioritization and filtering, and live MongoDB-backed analytics.

### Key Objectives
- Provide secure user registration, login, and protected workspace routes using JWT and `bcrypt`.
- Enforce strict per-user data ownership across all project, task, and dashboard APIs.
- Deliver complete CRUD workflows for projects and tasks with search, filtering, sorting, and cascade cleanup.
- Surface real-time project and task metrics aggregated directly from MongoDB.
- Present a responsive, maintainable React + Tailwind CSS interface with clear validation, feedback, and error handling.

---

## Features

- **User Registration and Login**: Account creation and authentication with `bcrypt` password hashing (minimum 8-character password requirement).
- **JWT-Based Authentication**: Signed Bearer token authentication (`7d` expiry) persisted in client storage and verified via `/api/auth/me`.
- **Protected Routes**: Route guards (`ProtectedRoute` and `PublicRoute`) on the frontend and `protect` JWT middleware on private backend endpoints.
- **Project CRUD**: Create, view, edit, and delete projects with start/deadline date validation, status tracking (`Planning`, `Active`, `On Hold`, `Completed`), and cascade deletion of associated tasks.
- **Task CRUD**: Create, view, edit, and delete tasks assigned to user-owned projects.
- **Dashboard Statistics**: Live MongoDB aggregations displaying total projects, total tasks, completed/in-progress/pending counts, overall completion percentage, status and priority distributions, and recent activity.
- **Task Status and Priority Management**: Track task status (`Todo`, `In Progress`, `Completed`) and priority (`Low`, `Medium`, `High`), including inline status updates from the task table.
- **Search and Filtering**: Debounced title search plus filtering by status, priority, and project, and sorting by due date or creation order.
- **Form Validation**: Client-side validation paired with server-side Mongoose and controller validation.
- **Error Handling and Toast Notifications**: Centralized Express error middleware, Axios response interceptors, loading indicators, confirmation modals before destructive deletions, and toast notifications.
- **Responsive UI**: Mobile-friendly collapsible sidebar, sticky top navbar, and adaptive desktop tables / mobile cards.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite, JavaScript (ES Modules), Tailwind CSS, React Router DOM v7, Axios, Lucide React |
| **Backend** | Node.js, Express.js, JWT (`jsonwebtoken`), `bcrypt`, Helmet, CORS, `express-rate-limit`, `dotenv` |
| **Database** | MongoDB, Mongoose ODM |
| **Testing & Audit** | Node.js Test Runner (`node:test`), Supertest, `npm audit` |

---

## Architecture

DevTrack uses a decoupled client-server REST architecture:

1. **Frontend (`frontend/`)**:
   - Built with React, React Router DOM, and Tailwind CSS.
   - `AuthContext` manages user session state and validates persisted JWTs on load via `GET /api/auth/me`.
   - `ToastContext` provides global success, error, and info notifications.
   - `services/api.js` configures a shared Axios instance (`VITE_API_URL`) that attaches `Authorization: Bearer <token>` on outgoing requests and broadcasts `devtrack:unauthorized` on `401` responses for non-auth requests.
2. **Backend (`backend/`)**:
   - `server.js` loads environment variables, validates `JWT_SECRET` via `utils/validateJwtSecret.js`, connects to MongoDB via `config/db.js`, and starts the Express server.
   - `app.js` configures Helmet security headers, CORS (`CLIENT_URL`), JSON body parsing, route mounting, and centralized `notFound` / `errorHandler` middleware.
   - Requests flow through `routes/` -> `authMiddleware.protect` (on private routes) -> `controllers/` -> `models/` (MongoDB).
3. **Database (`MongoDB`)**:
   - Persists `User`, `Project`, and `Task` documents with schema validation, references, and compound indexes for per-user queries and aggregations.

---

## Project Structure

```text
DevTrack/
├── .gitignore
├── README.md
├── docs/
│   └── screenshots/
│       ├── login.png
│       ├── dashboard.png
│       ├── projects.png
│       ├── project-details.png
│       └── tasks.png
├── backend/
│   ├── .env.example
│   ├── app.js
│   ├── package.json
│   ├── server.js
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── dashboardController.js
│   │   ├── projectController.js
│   │   └── taskController.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   └── errorMiddleware.js
│   ├── models/
│   │   ├── Project.js
│   │   ├── Task.js
│   │   └── User.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── dashboardRoutes.js
│   │   ├── projectRoutes.js
│   │   └── taskRoutes.js
│   ├── tests/
│   │   ├── api.test.js
│   │   └── validateJwtSecret.test.js
│   └── utils/
│       ├── ApiError.js
│       ├── asyncHandler.js
│       ├── generateToken.js
│       ├── validateJwtSecret.js
│       └── validators.js
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── postcss.config.js
    ├── tailwind.config.js
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── index.css
        ├── main.jsx
        ├── components/
        │   ├── common/
        │   ├── dashboard/
        │   ├── layout/
        │   ├── projects/
        │   └── tasks/
        ├── context/
        │   ├── AuthContext.jsx
        │   └── ToastContext.jsx
        ├── hooks/
        │   ├── useDebounce.js
        │   └── useToast.js
        ├── pages/
        │   ├── DashboardPage.jsx
        │   ├── LoginPage.jsx
        │   ├── NotFoundPage.jsx
        │   ├── ProfilePage.jsx
        │   ├── ProjectDetailsPage.jsx
        │   ├── ProjectFormPage.jsx
        │   ├── ProjectsPage.jsx
        │   ├── RegisterPage.jsx
        │   ├── TaskFormPage.jsx
        │   └── TasksPage.jsx
        ├── services/
        │   ├── api.js
        │   ├── authService.js
        │   ├── dashboardService.js
        │   ├── projectService.js
        │   └── taskService.js
        └── utils/
            ├── constants.js
            └── formatters.js
```

---

## Database Design

### `User` (`backend/models/User.js`)
- `name`: `String` (required, trimmed, 2–80 chars)
- `email`: `String` (required, unique, lowercase, regex-validated)
- `password`: `String` (required, min 8 chars, `select: false`, hashed via `bcrypt` pre-save hook with 10 salt rounds)
- `role`: `String` (optional, default `"Software Developer"`)
- `createdAt`, `updatedAt`: Mongoose timestamps

### `Project` (`backend/models/Project.js`)
- `name`: `String` (required, trimmed, 2–120 chars)
- `description`: `String` (optional, max 2000 chars)
- `startDate`: `Date` (required)
- `deadline`: `Date` (required, validated `>= startDate`)
- `status`: `String` (enum: `Planning`, `Active`, `On Hold`, `Completed`; default `Planning`)
- `owner`: `ObjectId` referencing `User` (required, indexed)
- `createdAt`, `updatedAt`: Mongoose timestamps
- Indexes: `{ owner: 1, createdAt: -1 }`, `{ owner: 1, status: 1 }`

### `Task` (`backend/models/Task.js`)
- `title`: `String` (required, trimmed, 2–160 chars)
- `description`: `String` (optional, max 2000 chars)
- `project`: `ObjectId` referencing `Project` (required, indexed)
- `priority`: `String` (enum: `Low`, `Medium`, `High`; default `Medium`)
- `status`: `String` (enum: `Todo`, `In Progress`, `Completed`; default `Todo`)
- `dueDate`: `Date` (required)
- `owner`: `ObjectId` referencing `User` (required, indexed)
- `createdAt`, `updatedAt`: Mongoose timestamps
- Indexes: `{ owner: 1, status: 1 }`, `{ owner: 1, priority: 1 }`, `{ owner: 1, dueDate: 1 }`, `{ project: 1, owner: 1 }`

### Relationships
- One `User` owns many `Project` documents (`Project.owner -> User._id`).
- One `Project` contains many `Task` documents (`Task.project -> Project._id`), and each `Task` also stores `Task.owner -> User._id` for direct ownership checks.
- Deleting a `Project` via `DELETE /api/projects/:id` deletes all associated `Task` documents owned by that user.

---

## API Documentation

All endpoints return JSON (`{ "success": true|false, "message"?: "...", "data"?: ... }`). Protected endpoints require `Authorization: Bearer <token>`.

### Health Check
| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Verify backend API availability and server timestamp |

### Authentication (`/api/auth`)
| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new user and return user + JWT |
| `POST` | `/api/auth/login` | Public | Authenticate credentials and return user + JWT |
| `GET` | `/api/auth/me` | Private | Get currently authenticated user profile |
| `PUT` | `/api/auth/me` | Private | Update authenticated user's name, role, or password |

**Example — `POST /api/auth/register`**
```json
{
  "name": "Alex Rivera",
  "email": "alex@example.com",
  "password": "Password123!",
  "role": "Full-Stack Developer"
}
```

**Example — `POST /api/auth/login`**
```json
{
  "email": "alex@example.com",
  "password": "Password123!"
}
```

### Projects (`/api/projects`)
| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/projects` | Private | Create a new project owned by the authenticated user |
| `GET` | `/api/projects` | Private | List user's projects (`status`, `search`, `sort`, `page`, `limit`) |
| `GET` | `/api/projects/:id` | Private | Get project details, tasks, and task summary stats |
| `PUT` | `/api/projects/:id` | Private | Update an owned project |
| `DELETE` | `/api/projects/:id` | Private | Delete an owned project and its associated tasks |

**Example — `POST /api/projects`**
```json
{
  "name": "DevTrack Cloud API",
  "description": "REST API and telemetry service",
  "startDate": "2026-12-01",
  "deadline": "2026-12-30",
  "status": "Active"
}
```

### Tasks (`/api/tasks`)
| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/tasks` | Private | Create a task linked to an owned project |
| `GET` | `/api/tasks` | Private | List user's tasks (`search`, `status`, `priority`, `project`, `sort`, `page`, `limit`) |
| `GET` | `/api/tasks/:id` | Private | Get a single owned task |
| `PUT` | `/api/tasks/:id` | Private | Update task details, project, priority, status, or due date |
| `DELETE` | `/api/tasks/:id` | Private | Delete an owned task |

**Example — `POST /api/tasks`**
```json
{
  "title": "Configure JWT Auth",
  "description": "Implement bearer token verification",
  "project": "676000000000000000000001",
  "priority": "High",
  "status": "Todo",
  "dueDate": "2026-12-22"
}
```

### Dashboard (`/api/dashboard`)
| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/dashboard/stats` | Private | Retrieve aggregated project/task counts, completion rate, distributions, and recent items |

---

## Installation and Setup

### Prerequisites
- Node.js (v18+ recommended; verified on Node.js `v24.13.0`)
- npm
- MongoDB (local MongoDB Server on `127.0.0.1:27017` or MongoDB Atlas URI)

### 1. Clone the Repository
```bash
git clone <your-repository-url>
cd DevTrack
```

### 2. Install Backend Dependencies
```bash
cd backend
npm install
```

### 3. Install Frontend Dependencies
```bash
cd ../frontend
npm install
```

### 4. Configure Environment Variables

Copy the example templates into `.env` files (never commit `.env` files or real secrets):

**`backend/.env` (from [`backend/.env.example`](backend/.env.example)):**
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/devtrack
JWT_SECRET=replace_with_a_strong_random_secret
CLIENT_URL=http://localhost:5173
```

> **Production Note:** `backend/utils/validateJwtSecret.js` enforces that when `NODE_ENV=production`, `JWT_SECRET` must be at least 32 characters long, contain at least 8 distinct characters, and not begin with placeholder prefixes (`your`, `change`, `replace`, `example`, `devtrack`, `secret`, `password`).

**`frontend/.env` (from [`frontend/.env.example`](frontend/.env.example)):**
```env
VITE_API_URL=http://localhost:5000/api
```

### 5. Start the Backend Server
```bash
cd backend
npm run dev
# Or for production start:
npm start
```

### 6. Start the Frontend Development Server
```bash
cd frontend
npm run dev
```

Open `http://localhost:5173` in your browser.

### 7. Run Tests and Build Frontend
```bash
# Backend automated test suite
cd backend
npm test

# Frontend production build
cd ../frontend
npm run build
```

---

## Screenshots

Genuine screenshots captured from the running DevTrack application (`http://localhost:5173`):

### Login Page
![DevTrack Login Page](docs/screenshots/login.png)

### Dashboard
![DevTrack Dashboard](docs/screenshots/dashboard.png)

### Projects Page
![DevTrack Projects Page](docs/screenshots/projects.png)

### Project Details with Tasks
![DevTrack Project Details Page](docs/screenshots/project-details.png)

### Tasks Page
![DevTrack Tasks Page](docs/screenshots/tasks.png)

---

## Testing

The following commands were executed directly against the current codebase:

### Backend Integration & Unit Tests (`cd backend && npm test`)
- **Command**: `node --test --test-concurrency=1 tests/*.test.js`
- **Exit Status**: `0`
- **Actual Result**: **28 passed, 0 failed, 0 skipped** across **6 suites**:
  - `DevTrack REST API End-to-End Tests` (`backend/tests/api.test.js`): **17 passed** (health check + CSP header check, registration, duplicate email & validation rejection, login & invalid credential rejection, unauthorized `401` rejection, `/api/auth/me`, project CRUD + invalid ObjectId/date validation, task CRUD + status/priority update + search/filter/sort, dashboard stats accuracy, cross-user `403` data isolation, task delete, project cascade delete).
  - `DevTrack Bug Fix Regression Tests` (`backend/tests/regressions.test.js`): **7 passed** across 3 suites covering Bug 1 (password-change session preservation), Bug 2 (UTC vs `America/New_York` overdue consistency), and Bug 3 (strict calendar/leap-year date validation).
  - `JWT secret validation` (`backend/tests/validateJwtSecret.test.js`): **4 passed** (non-empty secret required, development secret allowed, short/placeholder production secrets rejected, strong 32+ char production secret accepted).

### Frontend Regression Tests (`cd frontend && node --test tests/regressions.test.js`)
- **Exit Status**: `0`
- **Actual Result**: **2 passed, 0 failed, 0 skipped** (Axios `shouldClearSessionOnError` behavior for `400` vs `401` and `formatDate` / `isTaskOverdue` consistency across `UTC` and `America/New_York`).

### Frontend Production Build (`cd frontend && npm run build`)
- **Command**: `vite build`
- **Exit Status**: `0`
- **Actual Result**: `✓ 1688 modules transformed`, generated `dist/index.html`, `dist/assets/index-*.css`, and `dist/assets/index-*.js`.

### Dependency Audits (`npm audit --omit=dev`)
- **Backend (`cd backend && npm audit --omit=dev`)**:
  - **Exit Status**: `1`
  - **Actual Result**: **6 vulnerabilities (2 moderate, 1 high, 3 critical)** — see [Security](#security) below for exact package details.
- **Frontend (`cd frontend && npm audit --omit=dev`)**:
  - **Exit Status**: `0`
  - **Actual Result**: **`found 0 vulnerabilities`**.

### Bug Investigation and Remediation

CodeZero Bug Hunter and PR Reviewer identified three reproducible edge cases. Each root cause was investigated in the existing codebase, fixed with minimal targeted changes, and covered by regression tests:

1. **Incorrect Current Password Causing Unintended Logout**:
   - **Root Cause**: `updateMe` in `backend/controllers/authController.js` returned HTTP `401` when `currentPassword` did not match, and the Axios response interceptor in `frontend/src/services/api.js` treated every `401` outside `/auth/login` and `/auth/register` as an expired session, clearing `localStorage` and logging the user out.
   - **Fix**: Updated `updateMe` to return HTTP `400` (`Current password is incorrect`) while leaving JWT failures at `401`, and extracted `shouldClearSessionOnError` in `frontend/src/services/api.js` as defense in depth.
2. **Timezone-Dependent Task Overdue Calculations**:
   - **Root Cause**: Date-only strings (`YYYY-MM-DD`) were stored as UTC midnight while `dashboardController.js` (`setHours(0,0,0,0)`) and `frontend/src/utils/formatters.js` (`isTaskOverdue`, `formatDate`) used local timezone midnight/formatting, causing tasks due today to appear overdue and dates to shift in western timezones.
   - **Fix**: Standardized date-only comparisons on UTC calendar dates (`YYYY-MM-DD`) via `getUtcStartOfDay` / `isTaskOverdue` in `backend/utils/validators.js`, updated `dashboardController.js` to use `getUtcStartOfDay()`, and updated `formatDate` (`timeZone: 'UTC'`) and `isTaskOverdue` in `frontend/src/utils/formatters.js`.
3. **Invalid Calendar Dates Accepted via JavaScript Date Rollover**:
   - **Root Cause**: `parseValidDate` in `backend/utils/validators.js` relied on `new Date(value)`, allowing impossible calendar dates such as `2026-02-30`, `2026-04-31`, and non-leap `2025-02-29` to roll over silently into March or May.
   - **Fix**: Updated `parseValidDate` to enforce `YYYY-MM-DD` / ISO-8601 format and verify UTC year/month/day round-trip equality (`Date.UTC`) so invalid months, invalid days, and non-leap `Feb 29` values are rejected with HTTP `400`.
4. **Verification & Remaining Risks**:
   - **Verification Commands**: `cd backend && npm test` (28/28 passed, exit `0`), `cd frontend && node --test tests/regressions.test.js` (2/2 passed, exit `0`), `cd frontend && npm run build` (exit `0`), `cd backend && npm audit --omit=dev` (6 vulnerabilities, exit `1`), `cd frontend && npm audit --omit=dev` (0 vulnerabilities, exit `0`).
   - **Remaining Limitations / Risks**: Date-only fields assume UTC calendar-day semantics rather than per-user local timezones; direct Mongoose model writes outside controllers are not independently guarded against JS `Date` rollover; `localStorage` JWT storage and the 6 backend `npm audit` dependency findings remain unresolved.

---

## Code0 VS Code Extension Usage

### Activity 1 – Architecture Analysis
- **Objective**: Review the full MERN codebase structure, frontend/backend separation of concerns, database schemas, request flow, authentication, and ownership enforcement.
- **What Code0 assisted with**: Analyzed the backend (`app.js`, `server.js`, `models/`, `controllers/`, `routes/`, `middleware/`) and frontend (`context/`, `services/`, `pages/`, `components/`) to verify request routing, JWT auth flow, Mongoose schema relationships, and per-user `owner` checks.
- **What I independently checked or verified**: *[Developer Confirmation Required: Confirm the specific manual architecture walkthrough or file inspections you performed alongside Code0 in VS Code.]*
- **Actual outcome**: Confirmed decoupled REST architecture with Mongoose references (`Project.owner`, `Task.project`, `Task.owner`) and owner checks across project and task endpoints.
- **Relevant files or evidence**: `backend/app.js`, `backend/server.js`, `backend/models/User.js`, `backend/models/Project.js`, `backend/models/Task.js`, `backend/controllers/projectController.js`, `backend/controllers/taskController.js`, `frontend/src/context/AuthContext.jsx`, `frontend/src/services/api.js`.

### Activity 2 – Security Review
- **Objective**: Audit authentication, password handling, authorization, query safety, HTTP headers, rate limiting, secret management, error handling, and dependencies.
- **What Code0 assisted with**: Reviewed JWT signing/verification, `bcrypt` hashing, `localStorage` token storage in `AuthContext`/`api.js`, ownership checks, regex escaping (`escapeRegex`) and ObjectId checks (`assertValidObjectId`), validation rules, CORS & Helmet config, `express-rate-limit` on `/api/auth/register` and `/api/auth/login`, `.env` / `.gitignore` exclusions, error responses in `errorMiddleware.js`, and `npm audit` vulnerabilities.
- **What I independently checked or verified**: *[Developer Confirmation Required: Confirm any manual security checks or `localStorage`/CORS trade-offs you reviewed directly in VS Code.]*
- **Actual outcome**: Identified areas to harden: environment-aware `JWT_SECRET` strength validation in production, increasing minimum password length from 6 to 8 characters, adjusting Helmet CSP `upgradeInsecureRequests` for non-production HTTP vs. production HTTPS, pinning `mongodb` override in `backend/package.json`, and confirming unresolved `npm audit` findings.
- **Relevant files or evidence**: `backend/middleware/authMiddleware.js`, `backend/middleware/errorMiddleware.js`, `backend/routes/authRoutes.js`, `backend/utils/validators.js`, `frontend/src/services/api.js`, `.gitignore`.

### Activity 3 – Security Remediation
- **Objective**: Apply targeted security fixes identified during the security review without breaking existing functionality.
- **What Code0 assisted with**:
  - Added `"overrides": { "mongoose": { "mongodb": "6.22.0" } }` in `backend/package.json` and updated `backend/package-lock.json`.
  - Created `backend/utils/validateJwtSecret.js` and integrated it into `backend/server.js` to reject missing secrets in all environments and weak/placeholder secrets (`< 32` chars, `< 8` unique chars, or placeholder prefixes) when `NODE_ENV === 'production'`.
  - Increased minimum password length from 6 to 8 characters in `backend/models/User.js`, `backend/controllers/authController.js`, `frontend/src/pages/RegisterPage.jsx`, `frontend/src/pages/ProfilePage.jsx`, and `backend/tests/api.test.js`.
  - Updated Helmet configuration in `backend/app.js` so `contentSecurityPolicy.directives.upgradeInsecureRequests` is `[]` in production and `null` outside production, and added CSP header assertions in `backend/tests/api.test.js`.
  - Verified `.gitignore` exclusions for `.env`, `backend/.env`, `frontend/.env` while keeping `.env.example` templates tracked.
- **What I independently checked or verified**: Verified `git diff`, `git check-ignore -v backend/.env frontend/.env`, and `git ls-files` confirming only `.env.example` templates are tracked and `.env` files are ignored.
- **Actual outcome**: All 4 remediation updates applied cleanly and verified by unit/integration tests and Git ignore checks; backend `npm audit --omit=dev` still reports 6 unresolved transitive/driver findings (documented below).
- **Relevant files or evidence**: `backend/package.json`, `backend/package-lock.json`, `backend/utils/validateJwtSecret.js`, `backend/tests/validateJwtSecret.test.js`, `backend/server.js`, `backend/app.js`, `backend/models/User.js`, `backend/controllers/authController.js`, `backend/tests/api.test.js`, `frontend/src/pages/RegisterPage.jsx`, `frontend/src/pages/ProfilePage.jsx`, `.gitignore`.

### Activity 4 – Automated Testing and Verification
- **Objective**: Verify that all API endpoints, security rules, JWT secret validation, frontend bundle, and dependency audits are accurately tested after remediation.
- **What Code0 assisted with**: Added `backend/tests/validateJwtSecret.test.js` and updated `backend/tests/api.test.js` for the 8-character password requirement and Helmet CSP header checks; executed test, build, and audit checks.
- **What I independently checked or verified**: Re-ran `backend` `npm test`, `frontend` `npm run build`, `backend` `npm audit --omit=dev`, and `frontend` `npm audit --omit=dev` directly in the workspace.
- **Actual outcome**:
  - `backend` `npm test`: **21/21 passed** (exit status `0`).
  - `frontend` `npm run build`: **Succeeded** (1688 modules transformed, exit status `0`).
  - `backend` `npm audit --omit=dev`: **6 vulnerabilities** (2 moderate, 1 high, 3 critical; exit status `1`).
  - `frontend` `npm audit --omit=dev`: **0 vulnerabilities** (exit status `0`).
- **Relevant files or evidence**: `backend/tests/api.test.js`, `backend/tests/validateJwtSecret.test.js`.

### Code0 Activity 4 — Bug Hunter Post-Fix Revalidation

Following the lifecycle of **Initial Bug Discovery -> Implementation of Fixes -> Regression Testing -> Independent Post-Fix Revalidation**, a read-only Code0 Bug Hunter analysis was performed on commit `6ad0f1d` after all three defects were fixed and regression tests were added.

#### Revalidation Objective & Scope Inspected
- **Objective**: Independently verify that all three previously reported defects are resolved, regression coverage is effective, and existing security and authorization controls remain intact without introducing new defects.
- **Scope Inspected**:
  - Password update flow and Axios session handling (`backend/controllers/authController.js`, `frontend/src/services/api.js`)
  - UTC date helpers and overdue calculations (`backend/utils/validators.js`, `backend/controllers/dashboardController.js`, `frontend/src/utils/formatters.js`)
  - Strict calendar date parsing (`backend/utils/validators.js`)
  - Dashboard and task APIs (`backend/controllers/dashboardController.js`, `backend/controllers/taskController.js`)
  - Backend and frontend regression tests (`backend/tests/regressions.test.js`, `frontend/tests/regressions.test.js`)
  - JWT validation, ownership checks, Helmet, password length, protected routes, and current Git working-tree state

#### Post-Fix Bug Verification
1. **Bug 1 — Wrong Current Password Caused Unexpected Logout**
   - **Original Defect**: An incorrect current password during a password update returned HTTP `401`, causing the frontend Axios interceptor to clear the user's session unexpectedly.
   - **Fix Verification**:
     - Incorrect current password now returns HTTP `400`.
     - `shouldClearSessionOnError()` handles frontend session-clearing behavior.
     - Genuine unauthorized or expired authentication continues to return HTTP `401`.
     - Regression tests verify incorrect-password handling, session preservation, successful password change, and invalid JWT behavior.
   - **Result**: **Verified Fixed.**

2. **Bug 2 — Timezone-Dependent Task Overdue Status**
   - **Original Defect**: Date-only task due dates could be interpreted differently depending on the timezone, causing incorrect overdue classification.
   - **Fix Verification**:
     - Backend date helpers use UTC date keys and UTC midnight.
     - Dashboard overdue calculations use the UTC start-of-day boundary.
     - Frontend date formatting and overdue classification use UTC.
     - Regression tests verify consistency under `UTC` and `America/New_York`, including today, yesterday, tomorrow, completed tasks, and dashboard overdue counts.
   - **Result**: **Verified Fixed.**

3. **Bug 3 — Invalid Calendar Dates Accepted or Normalized**
   - **Original Defect**: Impossible dates such as `2026-02-30` could be normalized rather than rejected.
   - **Fix Verification**:
     - Strict calendar validation exists for supported date-only and ISO-8601 formats.
     - UTC calendar round-trip validation rejects impossible dates.
     - Regression tests cover impossible dates, invalid formats, leap-year rules, and API validation.
     - **Direct Probe Results**:
       - `2026-02-30T00:00:00.000Z` rejected.
       - `2026-04-31T10:20:30Z` rejected.
       - `2025-02-29T00:00:00Z` rejected.
       - `2024-02-29T00:00:00Z` accepted.
   - **Result**: **Verified Fixed.**

#### Regression Testing Results
- **Backend test suite**: 28 passed, 0 failed.
- **Frontend regression tests**: 2 passed, 0 failed.
- **Frontend production build**: Successful.
- **Direct date validation probes**: Impossible dates rejected, valid leap date accepted.
- **Coverage**: Password update behavior, JWT validation, timezone consistency, dashboard overdue calculations, and strict date parsing (automated unit/integration and build verification; browser automation was not performed for this revalidation).

#### Security and Authorization Verification
Confirmed existing protections remained intact:
- Password minimum length of 8 characters.
- Production JWT secret validation.
- JWT verification and protected routes.
- Project and task ownership enforcement.
- Helmet security configuration.
- Cross-user authorization regression coverage.

#### Remaining Risks and Limitations
- JWT remains stored in `localStorage`, which carries risk if same-origin JavaScript is compromised.
- Browser automation does not cover the live Axios interceptor logout event.
- Existing production dependency advisories may remain outside the scope of this revalidation.
- ISO timestamp timezone-offset handling could warrant additional testing if user-facing timestamp inputs are introduced.
- Project deletion consistency remains a separate code-quality concern.

#### Final Assessment
- All three previously identified bugs were verified fixed.
- Existing security and authorization behavior remained intact.
- No new reproducible defect was found during the read-only revalidation.
- Backend tests, frontend regression tests, and frontend production build passed.
- This activity demonstrates post-fix verification in the software development lifecycle.

### Code0 Activity 5 — Test Writer

Code0 Test Writer reviewed the existing backend and frontend regression suites and expanded test coverage for previously untested edge cases and ownership paths (commit `42ae316`, pushed to `main`).

#### Test Coverage Improvements
- **Backend**:
  - Empty dashboard statistics and zero-task distributions
  - Malformed project and task IDs
  - Invalid task status and priority filters
  - Missing project reference during task creation
  - Task reassignment between projects owned by the same user
  - Rejection of reassignment to another user's project
  - Verification that a task remains unchanged after a rejected reassignment
- **Frontend**:
  - Handling `403 Forbidden` responses without clearing the session
  - Handling network errors without clearing the session
  - API error message precedence and fallback handling
  - Deterministic date-only input formatting
  - Invalid date formatting behavior

#### Files Changed
- Added `backend/tests/coverage.test.js`
- Extended `frontend/tests/regressions.test.js`
- Updated `frontend/package.json` with a frontend test script: `node --test tests/*.test.js`

#### Verified Results
- **Backend tests**: 31 passed, 0 failed
- **Frontend tests**: 3 passed, 0 failed
- **Frontend production build**: Successful
- **Git commit**: `42ae316` — `test: expand backend and frontend regression coverage` (pushed to `main`)

#### Limitations
- These tests do not provide full React DOM or browser-based component automation.
- Actual Axios interceptor behavior in a live browser session is not fully verified by these regression tests.
- Manual end-to-end testing in a running browser remains a useful additional validation step.

---

## Security

### Implemented Safeguards
- **Password Hashing**: `User` passwords are never stored in plain text; `bcrypt` hashes passwords with 10 salt rounds in a Mongoose pre-save hook (`select: false` prevents accidental serialization).
- **JWT Authentication & Expiration**: Tokens are signed with `JWT_SECRET` (`expiresIn: '7d'`) and validated on protected routes via `authMiddleware.protect`. `validateJwtSecret` blocks server startup if `JWT_SECRET` is missing, or if a weak/placeholder secret is used when `NODE_ENV=production`.
- **Protected API Routes & Ownership Verification**: All `/api/projects`, `/api/tasks`, `/api/dashboard`, and `/api/auth/me` routes require a valid Bearer token. Controllers explicitly verify `owner.toString() === req.user._id.toString()` before returning, updating, or deleting resources (returning `403` otherwise) and verify project ownership before linking tasks.
- **Input Validation**: Required fields, email format, password length (`>= 8`), project timeline (`deadline >= startDate`), and enums (`status`, `priority`) are validated on both frontend and backend.
- **MongoDB Query Safeguards**: ObjectIds are checked with `assertValidObjectId` (`mongoose.Types.ObjectId.isValid`), and search queries escape RegExp metacharacters via `escapeRegex` before building `$regex` filters.
- **Helmet & CORS**: `helmet()` sets security headers (with environment-aware `upgradeInsecureRequests` CSP directive) and `cors()` restricts origin access to `process.env.CLIENT_URL`.
- **Authentication Rate Limiting**: `express-rate-limit` limits `/api/auth/register` and `/api/auth/login` to 30 requests per 15 minutes (skipped when `NODE_ENV === 'test'`).
- **Environment Variable Protection**: `.env`, `backend/.env`, and `frontend/.env` are excluded in `.gitignore`, while sanitized `.env.example` files remain tracked.

### Known Trade-offs & Unresolved Security Audit Findings
DevTrack is **not claimed to be fully secure**:
- **Client Token Storage**: The JWT is stored in browser `localStorage` (`devtrack_token`) rather than an `HttpOnly` cookie, meaning XSS vulnerabilities in third-party scripts or future code could read the token.
- **Unresolved Backend Dependency Vulnerabilities (`npm audit --omit=dev` -> exit status `1`, 6 vulnerabilities: 3 critical, 1 high, 2 moderate)**:
  - `mongodb` (`6.22.0` override under `mongoose` `^8.9.5`) / `mongoose`: flagged as **critical** (`GHSA-qmhq-mh7j-xr7c` SRV validation, `GHSA-c5cf-gf4q-92vj` OIDC `ALLOWED_HOSTS`); resolving via `npm audit fix --force` requires a breaking major upgrade to `mongoose@9.13.6`.
  - `tar` (`<=8.0.1`), `glob` (`<=14.0.5`), `rimraf`, and `@mapbox/node-pre-gyp` (transitive build/install dependencies of `bcrypt`): flagged with **critical / high / moderate** advisories.
- **Frontend Dependency Audit (`npm audit --omit=dev` -> exit status `0`)**: **0 vulnerabilities**.

---

## Known Limitations

- **Single-user workspace**: Projects and tasks belong to a single `owner`; multi-user team collaboration is not implemented.
- **No password-reset email flow**: Authenticated users can update their password in Account Settings, but self-service forgot-password email recovery is not included.
- **Frontend pagination UI**: Backend list endpoints support `page` and `limit`, while the frontend fetches up to 50–100 items per view without pagination controls.
- **Tasks table horizontal scroll on mid-width desktop**: On the Tasks page at `1280×800`, the 6-column table slightly overflows horizontally inside its scroll container.
