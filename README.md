# MeetSpace.Nirmaan

**MeetSpace.Nirmaan** is a centralized, role-based meeting room booking, governance, utilization reporting, and facilities management portal built for Nirmaan organizations.

---

## 1. Overview & Problems Solved

MeetSpace.Nirmaan replaces manual or ad-hoc room scheduling with an automated, conflict-free workflow:

- **Double-Booking Prevention**: Algorithmic time-slot overlap detection prevents conflicting reservations on the same room.
- **Facilities & Inventory Tracking**: Tracks room capacities, locations, maintenance status, and equipment (projectors, video conferencing, whiteboards, TVs, conference phones, AC).
- **Multi-Stage Approval Governance**: Routes requests through **Department Head** $\rightarrow$ **HR / Admin** approval tiers with optional alternate room reallocation.
- **Notifications & Email Alerts**: Combines in-app notification polling with asynchronous SMTP emails (via Nodemailer) for submissions, approvals, rejections, extensions, and cancellations.
- **Audit & Compliance**: Records status transitions, approval decisions, failed login attempts, and mutation events in persistent database tables.

---

## 2. System Architecture & Tech Stack

### Technology Stack

| Layer | Evaluated Options | Live Implementation | Why Chosen |
| :--- | :--- | :--- | :--- |
| **Frontend** | Next.js, Angular, Vue, React 18 + Vite | **React 18 + Vite 8** (Port `8300`) | Fast HMR, client-side SPA routing via React Router v7, smooth calendar state management. |
| **UI & Charts** | TailwindCSS, Bootstrap, Ant Design, MUI | **Material UI v5 (`@mui/material`, `@mui/icons-material`, `@mui/x-data-grid`) + ApexCharts** | Enterprise component system, Light/Dark mode (`ColorModeContext`), responsive Grid, interactive utilization charts. |
| **Client State & HTTP** | Redux, Zustand, Fetch, Axios | **React Context API + Axios** | `AuthContext` and `ColorModeContext` manage session/theme cleanly; Axios interceptors inject Bearer JWTs and handle `401` redirects. |
| **Backend API** | Django, Spring Boot, Laravel, Express | **Node.js (v18+) + Express 4** (Port `5000`) | Lightweight asynchronous REST API with modular route/controller structure and file export support (ExcelJS, PDFKit). |
| **Database & ORM** | MongoDB, PostgreSQL, SQLite, MySQL | **MySQL (XAMPP, Port `3306`) + Sequelize v6** | ACID transactions, foreign-key integrity across bookings/approvals, automatic schema sync (`sequelize.sync()`). |
| **Auth & Security** | Sessions, Passport, OAuth2, JWT | **JWT + Bcrypt.js + Google OAuth + Helmet + Rate Limit + CORS** | Stateless token auth, hashed passwords, granular RBAC, brute-force attempt logging, and security headers. |
| **Notifications** | WebSockets, SSE, Polling + SMTP | **DB Notification Polling + Nodemailer (SMTP)** | Reliable corporate-firewall-friendly delivery with unread counters and email alerts. |

### Architecture Diagram

![MeetSpace.Nirmaan System Architecture](Images/meetspace_architecture_design.png)

```mermaid
flowchart TB
    subgraph ClientLayer ["1. Client Layer (React 18 + Vite :8300)"]
        UI["MUI v5 UI (Light/Dark Theme + ApexCharts)"]
        Router["React Router v7 (/meeting-room/*)"]
        Contexts["AuthContext & ColorModeContext"]
        AxiosClient["Axios HTTP Client (Bearer JWT + 401 Interceptor)"]
        UI --> Router --> Contexts --> AxiosClient
    end

    subgraph SecurityLayer ["2. Gateway & Security Layer"]
        Proxy["Vite Dev Proxy (/api -> :5000)"]
        Helmet["Helmet Security Headers"]
        RateLimiter["Express Rate Limiter (500 prod / 5000 dev per 15m)"]
        CORS["CORS Policy (CLIENT_URL)"]
        Morgan["Morgan Request Logger"]
        Proxy --> Helmet --> RateLimiter --> CORS --> Morgan
    end

    subgraph ServerLayer ["3. Application Server Layer (Node.js + Express :5000)"]
        AuthMW["Auth & RBAC Middleware (authenticate / requirePermission)"]
        Controllers["Controllers (Auth, Users, Departments, Rooms, Bookings, Approvals, Notifications, Settings)"]
        Services["Email Service (Nodemailer) & Activity Audit Logger"]
        AuthMW --> Controllers --> Services
    end

    subgraph DataLayer ["4. Persistence Layer (MySQL :3306 + Sequelize v6)"]
        Sequelize["Sequelize ORM (18 Synchronized Models)"]
        Tables[("users, roles, permissions, departments, meeting_rooms, room_facilities, meeting_bookings, booking_participants, approval_requests, approval_history, booking_status_history, notifications, activity_logs, ...")]
        Sequelize --> Tables
    end

    AxiosClient -->|"HTTP /api/*"| Proxy
    Morgan --> AuthMW
    Controllers --> Sequelize
```

---

## 3. Authentication, Roles & Permissions (RBAC)

### Authentication Flow

```mermaid
sequenceDiagram
    autonumber
    actor User as User / Browser
    participant FE as React Frontend (:8300)
    participant AuthMW as Auth Middleware
    participant AuthCtrl as Auth Controller
    participant DB as MySQL (Sequelize)

    User->>FE: Submit Email & Password (or Google OAuth)
    FE->>AuthCtrl: POST /api/auth/login (or /google-login)
    AuthCtrl->>DB: Lookup User + Role + Permissions
    DB-->>AuthCtrl: User record
    AuthCtrl->>AuthCtrl: Verify password with Bcrypt
    alt Invalid Credentials
        AuthCtrl->>DB: Record in login_attempts
        AuthCtrl-->>FE: 401 Unauthorized
        FE-->>User: Display error message
    else Valid Credentials
        AuthCtrl->>AuthCtrl: Sign JWT (JWT_SECRET, JWT_EXPIRES_IN)
        AuthCtrl-->>FE: 200 OK { token, user }
        FE->>FE: Persist token/user in localStorage & AuthContext
        FE-->>User: Navigate to /meeting-room/dashboard
    end

    Note over User,DB: Subsequent Protected API Requests
    FE->>AuthMW: GET /api/booking/rooms (Authorization: Bearer <token>)
    AuthMW->>AuthMW: Verify JWT signature & expiry
    alt Invalid / Expired Token
        AuthMW-->>FE: 401 Unauthorized
        FE->>FE: Clear localStorage & redirect to /login
    else Valid Token
        AuthMW->>DB: Load active user & role permissions
        AuthMW->>AuthCtrl: Proceed to route handler
        AuthCtrl-->>FE: 200 OK (JSON Payload)
    end
```

### Role Hierarchy (5 Roles, 57 Granular Permissions)

| Role | Permissions | Scope & Capabilities |
| :--- | :--- | :--- |
| **Super Admin** | **57 / 57** | Unrestricted access across all modules: users, roles/permissions, departments, rooms, facilities, bookings, approvals, reports, activity logs, and system settings. |
| **Admin** | **39 / 57** | Room inventory & maintenance, user/department management, report exports, activity logs, and **Tier-2 final approval / alternate room reallocation**. |
| **Department Head** | **22 / 57** | Self-service bookings, report viewing, and **Tier-1 departmental approval** for team requests. |
| **Employee** | **20 / 57** | Check availability, create/edit/cancel personal bookings, invite attendees, extend meetings, and manage notifications. |
| **Viewer** | **7 / 57** | Read-only access to dashboard metrics, calendar, room specs, confirmed schedules, availability search, and notifications. |

> Granular `module:action` permissions are defined in [seedRolesPermissions.js](backend/src/seeders/seedRolesPermissions.js) and enforced via `requirePermission` / `authorize` middleware, with user-level override support via `UserPermission`.

---

## 4. Booking & Multi-Stage Approval Lifecycle

```mermaid
stateDiagram-v2
    [*] --> pending_department_head: User submits booking request

    state pending_department_head {
        [*] --> DeptHeadReview
        DeptHeadReview --> DeptHeadApproved: Department Head approves
        DeptHeadReview --> RejectedByDeptHead: Department Head rejects
    }

    RejectedByDeptHead --> rejected
    DeptHeadApproved --> pending_hr: Forwarded to HR / Admin

    state pending_hr {
        [*] --> AdminHRReview
        AdminHRReview --> AdminApproved: Admin approves (optional room reallocation)
        AdminHRReview --> RejectedByAdmin: Admin rejects
    }

    RejectedByAdmin --> rejected
    AdminApproved --> confirmed

    confirmed --> completed: End time passed (auto-completed)
    confirmed --> cancelled: Cancelled by organizer
    pending_department_head --> cancelled: Cancelled before approval
    pending_hr --> cancelled: Cancelled before approval

    rejected --> [*]
    cancelled --> [*]
    completed --> [*]
```

### Key Booking Rules
1. **Conflict Detection**: Checks `meeting_room_id`, `meeting_date`, `status NOT IN ('rejected', 'cancelled')`, and overlapping time bounds (`start_time < endTime AND end_time > startTime`).
2. **Capacity Validation**: Rejects requests when `participants_count > room.capacity`.
3. **Alternate Room Reallocation**: During approval, Admins can reassign a booking to an available alternate room after re-checking slot conflicts.
4. **Meeting Extensions**: Organizers can extend active confirmed bookings (`POST /api/booking/bookings/:id/extend`) if no subsequent conflict exists.
5. **Auto-Completion**: Confirmed bookings whose `meeting_date` / `end_time` have elapsed are automatically transitioned to `completed` to keep room availability and statistics current.

---

## 5. Folder Structure

```text
MeetSpace.Nirmaan/
├── backend/
│   ├── src/
│   │   ├── app.js                         # Express app, Helmet, CORS, rate limiter, routes
│   │   ├── server.js                      # Server bootstrap & Sequelize sync (port 5000)
│   │   ├── config/database.js             # MySQL Sequelize connection (Asia/Kolkata TZ)
│   │   ├── controllers/                   # Auth, users, departments, notifications, settings, activity
│   │   ├── middleware/                    # JWT auth, RBAC authorization, error handlers
│   │   ├── models/                        # 11 core Sequelize models + central model registry
│   │   ├── modules/meeting/
│   │   │   ├── controllers/               # Room, booking, approval, notification controllers
│   │   │   ├── models/                    # 7 meeting module models
│   │   │   ├── routes/                    # bookingRoutes.js & managementRoutes.js
│   │   │   └── services/                  # Availability & notification services
│   │   ├── routes/                        # Top-level API router (/api)
│   │   ├── seeders/                       # Roles/permissions, users/departments, meeting rooms
│   │   ├── services/                      # Nodemailer email & notification services
│   │   └── utils/activity.js              # Activity audit logger
│   ├── .env                               # Backend environment configuration
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.jsx                        # React Router v7 routes & theme provider
│   │   ├── main.jsx                       # Application entry point
│   │   ├── theme.js                       # MUI v5 light/dark theme (#0A2947 / #2563EB)
│   │   ├── api/client.js                  # Axios instance & blob download helper
│   │   ├── components/                    # ProtectedRoute, dialogs, loading screen
│   │   ├── context/                       # AuthContext & ColorModeContext
│   │   ├── layouts/                       # DashboardLayout, Sidebar, Header
│   │   ├── modules/meeting/
│   │   │   ├── api/booking.js             # Booking module API calls
│   │   │   ├── components/                # Booking, Admin, Reports (ApexCharts), Common
│   │   │   └── pages/MeetingRoomBooking.jsx
│   │   └── pages/                         # Landing, Login, Users
│   ├── vite.config.js                     # Vite dev server (port 8300, proxy /api -> :5000)
│   └── package.json
├── database/
│   ├── schema.sql                         # SQL schema reference
│   └── manual-creation.sql                # Manual SQL setup script
├── Images/
│   ├── meetspace_architecture_design.png  # System architecture schematic
│   └── nirmaan tm logo.png                # Brand asset
└── README.md
```

---

## 6. Quick Start & Setup

### Prerequisites
- **Node.js**: v18+
- **MySQL**: 5.7+ (XAMPP recommended, port `3306`)
- **npm**

### 1. Start MySQL (XAMPP on Windows)
```powershell
cmd /c C:\xampp\mysql_start.bat
```
Ensure the `meetspace.nirmaan` database exists in MySQL (or create it via phpMyAdmin / MySQL CLI).

### 2. Install Dependencies
```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 3. Configure Environment (`backend/.env`)
```env
# Server
PORT=5000
NODE_ENV=development

# Database (XAMPP MySQL)
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=meetspace.nirmaan
DB_USER=root
DB_PASSWORD=

# JWT
JWT_SECRET=your_long_random_secret_key
JWT_EXPIRES_IN=1d

# Google OAuth (optional)
GOOGLE_CLIENT_ID=your_google_client_id

# CORS
CLIENT_URL=http://localhost:8300

# Mail / SMTP (optional)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
SMTP_FROM=Meetspace@nirmaan.org
EMAIL_FROM=Meetspace@nirmaan.org
```

### 4. Start Backend & Seed Demo Data
Start the backend once to synchronize the 18 Sequelize tables, or run the seeders in order:

```bash
cd backend

# Start API server (http://localhost:5000)
npm start
# or for auto-reload:
npm run dev
```

To initialize roles, permissions, demo departments/users, and 4 demo meeting rooms (`MR-01` to `MR-04`):
```bash
cd backend
node src/seeders/seedRolesPermissions.js
node src/seeders/seedUsersDepartments.js
node src/seeders/seedMeetingRooms.js
```

### 5. Start Frontend
```bash
cd frontend
npm run dev
```
The frontend opens at **http://localhost:8300** (configured with `strictPort: true` in [vite.config.js](frontend/vite.config.js) and proxied `/api` requests to `http://localhost:5000`).

### Default Seeded Test Credentials

| Email | Password | Role | Permissions |
| :--- | :--- | :--- | :--- |
| `superadmin@nirmaan.org` | `Super@123` | Super Admin | 57 |
| `admin@nirmaan.org` | `Admin@123` | Admin | 39 |
| `manager@nirmaan.org` | `Manager@123` | Department Head | 22 |
| `emp1@nirmaan.org` – `emp5@nirmaan.org` | `Employee@123` | Employee | 20 |
| `viewer@nirmaan.org` | `Viewer@123` | Viewer | 7 |

Seeded Meeting Rooms: `MR-01` (Sarvepalli Radhakrishnan, cap 12), `MR-02` (Ratan Tata, cap 12), `MR-03` (Dr. Bidhan Chandra Roy, cap 10), `MR-04` (Sunderlal Bahuguna, cap 10).

---

## 7. Database Models (18 Synchronized Models)

Defined and associated in [backend/src/models/index.js](backend/src/models/index.js):

- **Core & RBAC (11)**: `User`, `Role`, `Department`, `Permission`, `RolePermission`, `UserPermission`, `LoginAttempt`, `PasswordResetOtp`, `Notification`, `ActivityLog`, `AppSetting`
- **Meeting Module (7)**: `MeetingRoom`, `RoomFacility`, `MeetingBooking`, `BookingParticipant`, `ApprovalRequest`, `ApprovalHistory`, `BookingStatusHistory`

---

## 8. API Endpoints Reference

Base URL: `http://localhost:5000/api` (see [backend/src/routes/index.js](backend/src/routes/index.js))

### Health & Settings
- `GET /api/health` — Server health & timestamp
- `GET /api/settings` — Fetch feature toggles & settings
- `PUT /api/settings` — Update settings (`Super Admin`)

### Authentication (`/api/auth`)
- `POST /api/auth/login` — Email/password login (issues JWT)
- `POST /api/auth/google-login` — Google OAuth login
- `POST /api/auth/register` — Self-registration
- `GET /api/auth/config` — Auth configuration
- `POST /api/auth/forgot-password` — Request password reset OTP
- `POST /api/auth/reset-password` — Reset password with OTP
- `GET /api/auth/me` — Current authenticated user profile
- `POST /api/auth/change-password` — Change password
- `PUT /api/auth/profile` — Update user profile

### Users (`/api/users`) & Departments (`/api/departments`)
- `GET /api/users/roles` — List roles
- `GET /api/users/roles/:id/permissions`, `PUT /api/users/roles/:id/permissions` — Role permission matrix (`Super Admin` only)
- `PUT /api/users/:id/permissions` — Per-user permission overrides (`Super Admin` only)
- `GET /api/users`, `GET /api/users/:id`, `POST /api/users`, `PUT /api/users/:id`, `PATCH /api/users/:id/status`, `DELETE /api/users/:id`, `GET /api/users/:id/access-preview`
- `GET /api/departments`, `GET /api/departments/:id`, `POST /api/departments`, `PUT /api/departments/:id`, `PATCH /api/departments/:id/status`, `DELETE /api/departments/:id`, `GET /api/departments/:id/members`

### Notifications (`/api/notifications`)
- `GET /api/notifications` — List user notifications & unread count
- `PATCH /api/notifications/read-all` — Mark all as read
- `PATCH /api/notifications/:id/read` — Mark single notification as read
- `DELETE /api/notifications` — Clear notifications

### Booking Operations (`/api/booking`)
- **Bookings**: `GET /bookings`, `GET /bookings/availability`, `GET /dashboard-summary`, `POST /bookings`, `GET /bookings/:id`, `PUT /bookings/:id`, `DELETE /bookings/:id`, `POST /bookings/:id/extend`
- **Rooms**: `GET /rooms/public-count`, `GET /rooms/public`, `GET /rooms/available-alternates`, `GET /rooms/stats`, `GET /rooms`, `GET /rooms/:id/schedule`, `GET /rooms/:id`, `POST /rooms`, `PUT /rooms/:id`, `DELETE /rooms/:id`, `PATCH /rooms/:id/maintenance`, `DELETE /rooms/:id/maintenance/:windowId`
- **Approvals**: `GET /approvals/pending`, `GET /approvals/dashboard`, `GET /approvals/stats`, `GET /approvals/history/:bookingId`, `POST /approvals/:id/approve`, `POST /approvals/:id/reject`
- **Booking Notifications**: `GET /notifications/unread-count`, `GET /notifications/stats`, `GET /notifications`, `PUT /notifications/read-all`, `PUT /notifications/:id/read`, `DELETE /notifications/:id`, `DELETE /notifications`, `POST /notifications/send-test-email`

### Permission-Guarded Management API (`/api/meeting`)
- **Rooms**: `GET /rooms`, `GET /rooms/:id`, `POST /rooms`, `PUT /rooms/:id`, `PATCH /rooms/:id/status`, `DELETE /rooms/:id`, `GET /rooms/check-availability`, `GET /rooms/search-available`
- **Bookings**: `GET /`, `GET /:id`, `POST /`, `PUT /:id`, `POST /:id/submit`, `POST /:id/cancel`, `GET /occupancy/report`
- **Approvals**: `GET /approvals`, `GET /approvals/pending`, `GET /approvals/:id`, `POST /approvals/:id/approve`, `POST /approvals/:id/reject`, `POST /approvals/:id/comment`, `GET /approvals/history`
- **Notifications**: `GET /notifications`, `GET /notifications/unread-count`, `GET /notifications/:id`, `PATCH /notifications/:id/read`, `PATCH /notifications/mark-all-read`, `DELETE /notifications/:id`, `DELETE /notifications`

---

## 9. Frontend Routes & Features

| Route | View / Page | Access | Features |
| :--- | :--- | :--- | :--- |
| `/`, `/welcome` | Landing | Public | Organization overview & live room availability preview |
| `/login` | Login | Public | Email/password sign-in, Google OAuth, OTP password reset |
| `/meeting-room/dashboard` | Dashboard | Authenticated | Room availability summary, pending approvals, activity overview |
| `/meeting-room/book` | Book Room | Authenticated | Interactive calendar, slot conflict checks, room & facility filters |
| `/meeting-room/my-bookings` | My Bookings | Authenticated | Booking status tracking, details modal, extensions, cancellations |
| `/meeting-room/operations` | Room Operations | Super Admin, Admin, Portal Admin, Manager | Sub-tabs for Booking Approvals, Meeting Rooms, and Room Maintenance / Pause |
| `/meeting-room/admin` | Admin Control Center | Super Admin, Admin, Portal Admin | Tabbed management for Approvals, Users & Roles, Departments, Rooms, and RBAC Matrix |
| `/meeting-room/reports` | Utilization Reports | Super Admin, Admin, Portal Admin | ApexCharts utilization analytics with date/room/department filters |

---

## 10. Verification Summary & Troubleshooting

### Security & Verification Checklist
- **Security Hardening**: `helmet`, strict `cors` (`CLIENT_URL`), `express-rate-limit` (`500` req/15m prod, `5000` dev), parameterized Sequelize queries, `bcryptjs` password hashing, and JWT verification.
- **Auditability**: Status transitions, approvals, login attempts, and administrative mutations are recorded in `booking_status_history`, `approval_history`, `login_attempts`, and `activity_logs`.
- **UI & Theme**: Light/Dark theme persistence, Material UI icons (`@mui/icons-material`), and responsive mobile drawer / desktop sidebar via `DashboardLayout`.

### Common Troubleshooting
- **Port `5000` or `8300` already in use**:
  ```powershell
  netstat -ano | findstr :5000
  netstat -ano | findstr :8300
  taskkill /PID <PID> /F
  ```
- **MySQL connection failed**: Verify XAMPP MySQL is listening on port `3306` (`netstat -ano | findstr :3306`), confirm `DB_NAME=Meetspace` exists, and check `backend/.env`.
- **Vite cache issues**:
  ```powershell
  cd frontend
  Remove-Item -Recurse -Force node_modules\.vite -ErrorAction SilentlyContinue
  npm run dev
  ```

---

## 11. Manual Data Creation (API / SQL / UI)

### Method 1: REST API (`curl` / PowerShell)
1. **Login** as Super Admin or Admin to get a JWT token:
   ```bash
   curl -X POST http://localhost:5000/api/auth/login \
     -H "Content-Type: application/json" \
     -d '{"email":"superadmin@nirmaan.org","password":"Super@123"}'
   ```
2. **Create a Department**:
   ```bash
   curl -X POST http://localhost:5000/api/departments \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer <TOKEN>" \
     -d '{"name":"Engineering","code":"ENG","description":"Engineering Department"}'
   ```
3. **Create a User**:
   ```bash
   curl -X POST http://localhost:5000/api/users \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer <TOKEN>" \
     -d '{"email":"manager-eng@nirmaan.org","password":"Test@123","first_name":"Engineering","last_name":"Manager","role_id":3,"department_id":1}'
   ```
4. **Create a Meeting Room**:
   ```bash
   curl -X POST http://localhost:5000/api/booking/rooms \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer <TOKEN>" \
     -d '{"name":"Conference A","room_number":"CR-101","building":"Building A","floor":1,"location":"Building A, 1st Floor","capacity":10,"room_type":"conference_room"}'
   ```

### Method 2: SQL / Seeders
- Run `database/manual-creation.sql` in phpMyAdmin / MySQL against `Meetspace`, or run the Node seeders in `backend/src/seeders/`:
  ```bash
  cd backend
  node src/seeders/seedRolesPermissions.js
  node src/seeders/seedUsersDepartments.js
  node src/seeders/seedMeetingRooms.js
  ```

### Method 3: Admin UI
- Open `http://localhost:8300/meeting-room/admin` (for Users, Departments, and Roles & Permissions) or `http://localhost:8300/meeting-room/operations` (for Booking Approvals, Meeting Rooms, and Room Maintenance).
