# DevTrack — Developer Task & Project Management Platform

## 1. Project Description

**DevTrack** is a full-stack MERN (MongoDB, Express.js, React, Node.js) developer productivity and project management platform. It provides a clean SaaS dashboard where developers can organize engineering projects, break them down into prioritized tasks, track real-time completion metrics, and manage their daily development activities securely.

---

## 2. Problem Statement

Developers often juggle multiple repositories, side projects, and sprint deliverables across scattered notes, spreadsheets, and heavyweight enterprise tools that introduce unnecessary friction. DevTrack solves this by offering a lightweight, fast, developer-focused workspace with project timelines, task prioritization, filtering/sorting, and live analytics backed by a strict per-user data isolation model.

---

## 3. Features

- **JWT Authentication & Security**
  - User registration and login with `bcrypt` password hashing
  - Signed JWT Bearer token authentication and persistent sessions
  - Protected frontend routes and private backend API endpoints
  - Helmet security headers, CORS restrictions, and rate limiting on `/api/auth` endpoints
  - Strict ownership enforcement so users can only view, edit, or delete their own projects and tasks
- **Real-Time SaaS Dashboard**
  - MongoDB-aggregated KPIs: Total Projects, Total Tasks, Completed Tasks, In-Progress Tasks, Pending (Todo) Tasks, and overall Task Completion Percentage
  - Visual Task Status Distribution and Priority Breakdown
  - Recent Projects and Recent Tasks feeds with quick actions
- **Project Management (CRUD)**
  - Create, list, view details, edit, and delete projects (with cascade deletion of associated tasks)
  - Track project status (`Planning`, `Active`, `On Hold`, `Completed`), start date, deadline, and per-project task completion progress
  - Search and filter projects by status and sort by newest, deadline, or name
- **Task Management (CRUD)**
  - Create, list, edit, and delete tasks linked to user-owned projects
  - Inline status updates (`Todo`, `In Progress`, `Completed`) and priority levels (`Low`, `Medium`, `High`)
  - Search tasks by title, filter by status, priority, or project, and sort by due date
- **Account Settings & UX**
  - Profile & password update page (`/settings`)
  - Responsive sidebar + top navbar layout for desktop and mobile
  - Toast notifications, loading indicators, empty states, confirmation modals before destructive deletions, and a 404 Not Found page

---

## 4. Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite, JavaScript (ES Modules), Tailwind CSS, React Router DOM v7, Axios, Lucide React |
| **Backend** | Node.js, Express.js, JWT (`jsonwebtoken`), `bcrypt`, Helmet, CORS, `express-rate-limit`, `dotenv` |
| **Database** | MongoDB, Mongoose ODM |
| **Testing** | Node.js Test Runner (`node:test`), Supertest |

---

## 5. Architecture Overview

DevTrack follows a decoupled client-server REST architecture:

1. **React SPA (`frontend/`)**:
   - Manages auth state via `AuthContext` and toast notifications via `ToastContext`.
   - Routes all API requests through a centralized Axios client (`services/api.js`) that injects the JWT `Authorization` header and handles `401` session expiration.
   - Protects private pages using `ProtectedRoute` and restricts `/login` and `/register` for authenticated sessions via `PublicRoute`.
2. **Express REST API (`backend/`)**:
   - Separates concerns across `routes/` (endpoint mapping + rate limiting), `controllers/` (business logic & ownership verification), `models/` (Mongoose schemas, hooks, and indexes), `middleware/` (`authMiddleware` JWT guard & centralized `errorMiddleware`), and `utils/` (`ApiError`, `asyncHandler`, `generateToken`, `validators`).
3. **MongoDB (`Mongoose`)**:
   - Stores `User`, `Project`, and `Task` collections with schema validations, foreign-key references (`owner`, `project`), and compound indexes for fast per-user filtering and dashboard aggregations.

---

## 6. Project Folder Structure

```text
DevTrack/
├── .gitignore
├── README.md
├── backend/
│   ├── .env.example
│   ├── app.js
│   ├── server.js
│   ├── package.json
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
│   │   └── api.test.js
│   └── utils/
│       ├── ApiError.js
│       ├── asyncHandler.js
│       ├── generateToken.js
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
        │   │   ├── Badge.jsx
        │   │   ├── Button.jsx
        │   │   ├── Card.jsx
        │   │   ├── ConfirmModal.jsx
        │   │   ├── EmptyState.jsx
        │   │   ├── FormFields.jsx
        │   │   ├── Spinner.jsx
        │   │   └── ToastContainer.jsx
        │   ├── dashboard/
        │   │   ├── RecentProjectsCard.jsx
        │   │   ├── RecentTasksCard.jsx
        │   │   ├── StatCard.jsx
        │   │   └── StatusDistributionCard.jsx
        │   ├── layout/
        │   │   ├── AppLayout.jsx
        │   │   ├── Navbar.jsx
        │   │   ├── ProtectedRoute.jsx
        │   │   ├── PublicRoute.jsx
        │   │   └── Sidebar.jsx
        │   ├── projects/
        │   │   └── ProjectCard.jsx
        │   └── tasks/
        │       └── TaskList.jsx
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

## 7. MongoDB Schema Descriptions

### `User` (`backend/models/User.js`)
- `name` (`String`, required, 2–80 chars)
- `email` (`String`, required, unique, lowercase, regex-validated)
- `password` (`String`, required, min 6 chars, `select: false`, hashed via `bcrypt` pre-save hook)
- `role` (`String`, optional, defaults to `"Software Developer"`)
- `createdAt`, `updatedAt` (Mongoose timestamps)

### `Project` (`backend/models/Project.js`)
- `name` (`String`, required, 2–120 chars)
- `description` (`String`, optional, max 2000 chars)
- `startDate` (`Date`, required)
- `deadline` (`Date`, required, validated `>= startDate`)
- `status` (`String`, enum: `Planning`, `Active`, `On Hold`, `Completed`, default: `Planning`)
- `owner` (`ObjectId` ref `User`, required, indexed)
- `createdAt`, `updatedAt` (Mongoose timestamps)
- Indexes: `{ owner: 1, createdAt: -1 }`, `{ owner: 1, status: 1 }`

### `Task` (`backend/models/Task.js`)
- `title` (`String`, required, 2–160 chars)
- `description` (`String`, optional, max 2000 chars)
- `project` (`ObjectId` ref `Project`, required, indexed)
- `priority` (`String`, enum: `Low`, `Medium`, `High`, default: `Medium`)
- `status` (`String`, enum: `Todo`, `In Progress`, `Completed`, default: `Todo`)
- `dueDate` (`Date`, required)
- `owner` (`ObjectId` ref `User`, required, indexed)
- `createdAt`, `updatedAt` (Mongoose timestamps)
- Indexes: `{ owner: 1, status: 1 }`, `{ owner: 1, priority: 1 }`, `{ owner: 1, dueDate: 1 }`, `{ project: 1, owner: 1 }`

---

## 8. API Endpoint Documentation

All endpoints return JSON in a consistent envelope: `{ "success": true|false, "message"?: "...", "data"?: ... }`. Protected endpoints require `Authorization: Bearer <token>`.

### Authentication (`/api/auth`)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new user and return user + JWT |
| `POST` | `/api/auth/login` | Public | Authenticate credentials and return user + JWT |
| `GET` | `/api/auth/me` | Private | Get currently authenticated user profile |
| `PUT` | `/api/auth/me` | Private | Update user name, role, or password |

### Projects (`/api/projects`)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/projects` | Private | Create a new project |
| `GET` | `/api/projects` | Private | List owned projects (`status`, `search`, `sort`, `page`, `limit`) |
| `GET` | `/api/projects/:id` | Private | Get project details and associated tasks |
| `PUT` | `/api/projects/:id` | Private | Update an owned project |
| `DELETE` | `/api/projects/:id` | Private | Delete an owned project and cascade delete its tasks |

### Tasks (`/api/tasks`)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/tasks` | Private | Create a task assigned to an owned project |
| `GET` | `/api/tasks` | Private | List owned tasks (`search`, `status`, `priority`, `project`, `sort`, `page`, `limit`) |
| `GET` | `/api/tasks/:id` | Private | Get single owned task |
| `PUT` | `/api/tasks/:id` | Private | Update task fields, status, or priority |
| `DELETE` | `/api/tasks/:id` | Private | Delete an owned task |

### Dashboard (`/api/dashboard`)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/dashboard/stats` | Private | Get aggregated counts, completion rate, distributions, and recent projects/tasks |

### Health Check
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Verify backend API availability |

---

## 9. Installation Instructions

### Prerequisites
- Node.js (v18+ recommended)
- npm (v9+ recommended)
- MongoDB (local MongoDB Community Server running on `127.0.0.1:27017` or a MongoDB Atlas connection string)

### Install Dependencies
```bash
# 1. Clone the repository
git clone <your-repo-url>
cd DevTrack

# 2. Install backend dependencies
cd backend
npm install

# 3. Install frontend dependencies
cd ../frontend
npm install
```

---

## 10. Environment Configuration

Create `backend/.env` from `backend/.env.example`:
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/devtrack
JWT_SECRET=your_super_secret_jwt_key_change_in_production
CLIENT_URL=http://localhost:5173
```

Create `frontend/.env` from `frontend/.env.example`:
```env
VITE_API_URL=http://localhost:5000/api
```

> **Note:** Never commit `.env` files or secrets to GitHub. Both `.env` files are excluded via `.gitignore`.

---

## 11. How to Run Frontend and Backend

Open two terminals from the repository root:

**Terminal 1 — Start Backend API (`http://localhost:5000`):**
```bash
cd backend
npm run dev
```
*(Or `npm start` for production mode without nodemon.)*

**Terminal 2 — Start Frontend (`http://localhost:5173`):**
```bash
cd frontend
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## 12. Testing Instructions

The backend includes an automated integration test suite (`backend/tests/api.test.js`) powered by Node's built-in test runner (`node:test`) and `supertest`, testing against a dedicated `devtrack_test` MongoDB database.

```bash
cd backend
npm test
```

The test suite verifies:
- User registration, duplicate email rejection, input validation, valid login, and invalid login rejection
- Rejection of unauthenticated requests (`401`) and invalid ObjectIds (`400`)
- Full Project & Task CRUD workflows, search, filtering, sorting, and cascade deletion
- Accurate MongoDB dashboard statistics
- Cross-user data isolation (`403` when User B attempts to read, edit, delete, or attach tasks to User A's resources)

To verify the frontend production bundle:
```bash
cd frontend
npm run build
```

---

## 13. Screenshots

> Replace the placeholders below with screenshots captured from your running local instance before submitting.

- **Login & Registration:** `![DevTrack Login](./screenshots/login.png)`
- **Dashboard Overview:** `![DevTrack Dashboard](./screenshots/dashboard.png)`
- **Projects List & Details:** `![DevTrack Projects](./screenshots/projects.png)`
- **Tasks Management & Filters:** `![DevTrack Tasks](./screenshots/tasks.png)`

---

## 14. Known Limitations

- **Single-user workspace:** Projects and tasks are scoped strictly to a single owner (`owner`); team sharing/multi-member project collaboration is not included in this scope.
- **No email verification / password reset flow:** Password changes are supported when authenticated via Account Settings, while forgot-password email recovery is out of scope.
- **Pagination UI:** Backend endpoints support `page` and `limit` pagination parameters; the frontend currently fetches up to 50–100 items per view without multi-page pagination controls.

---

## 15. Code0 AI Development Experience

> **[PLACEHOLDER — TO BE COMPLETED BY AUTHOR]**
>
> Document your personal experience using **Code0 AI** separately once you have completed those activities (e.g., prompts used, tasks assisted, review/debugging insights, and lessons learned). Do not populate this section until those activities have actually been performed.
