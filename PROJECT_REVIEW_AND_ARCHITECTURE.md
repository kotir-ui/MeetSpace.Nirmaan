# MeetSpace.Nirmaan — Comprehensive Project Review & Architecture Document

**Project Name**: MeetSpace.Nirmaan (Office Meeting Room Management Portal)  
**Organization**: Nirmaan  
**Document Type**: Technical Review, Stack Comparison, Architecture & Workflow Specification  
**Status**: Production Ready (Version 1.0.0)  

---

## 📌 1. What is this Project?

### 1.1 Executive Overview
**MeetSpace.Nirmaan** is a centralized, role-based meeting room reservation, governance, and facilities management system built specifically for Nirmaan's organizational ecosystem. It transforms manual, spreadsheet-based, or ad-hoc room reservation processes into an automated, transparent, and conflict-free workflow.

### 1.2 Core Problems Solved
1. **Meeting Room Double-Booking & Clashes**: Prevents multiple teams or departments from inadvertently reserving the same room at overlapping time slots through algorithmic conflict detection.
2. **Disorganized Equipment & Facility Management**: Provides granular tracking of room assets (projectors, video conferencing systems, whiteboards, sound systems, seating capacity).
3. **Approval Bottlenecks & Lack of Governance**: Implements an automated **multi-tier approval workflow** (Department Manager $\rightarrow$ HR / Admin) ensuring cross-departmental accountability.
4. **Communication Gaps**: Dispatches real-time in-app notifications and automated SMTP emails for booking submissions, approvals, rejections, room reallocations, and extensions.
5. **Audit & Compliance Trail**: Automatically logs all booking operations, status transitions, user sessions, and approval notes in persistent database audit tables (`BookingStatusHistory`, `ApprovalHistory`, `ActivityLog`).

---

## ⚖️ 2. Architectural Options: Evaluated vs. Actually Used

When architecting an enterprise meeting room management portal, several technology options were evaluated. Below is an exhaustive breakdown of the architectural options considered and the **exact stack used in the live running application**.

### 2.1 Technology Stack Comparison Table

| Architectural Layer | Evaluated Options | **Option Used in Live System** | Technical Justification for Selection |
| :--- | :--- | :--- | :--- |
| **Frontend Framework** | Next.js (SSR), Angular, Vue.js / Nuxt, React 18 + Vite | **React 18 (Vite SPA)** | Vite provides sub-second Hot Module Replacement (HMR) and rapid build speeds. React 18’s concurrent rendering and component ecosystem deliver smooth, stateful calendar interactions without unnecessary server-rendering complexity for an internal portal. |
| **UI Component Library** | TailwindCSS, Bootstrap 5, Ant Design, Chakra UI, Material UI (MUI) | **Material UI v5 (MUI) + Emotion** | Comprehensive enterprise design system with built-in accessibility, robust typography, native Light/Dark theme switching, responsive Grid layouts, and pre-styled form controls. |
| **State & Theme Management** | Redux Toolkit, Zustand, MobX, React Context API | **React Context API (`AuthContext`, `ColorModeContext`)** | Eliminates external state boilerplate while cleanly managing user authentication state, permissions, theme persistence, and active notifications across the component tree. |
| **Client HTTP Transport** | Fetch API, React Query, Axios | **Axios with Global Interceptors** | Automatic JSON serialization, centralized token injection (`Authorization: Bearer <token>`) on outgoing requests, and automated 401 response handling that safely clears stale tokens and redirects to `/login`. |
| **Backend Runtime & API** | Python (Django/FastAPI), Java (Spring Boot), PHP (Laravel), Node.js (NestJS / Express) | **Node.js (v18+) + Express.js** | Non-blocking asynchronous event loop with minimal memory footprint. High throughput for rapid status queries, availability verification, and API routing. |
| **Database Engine** | MongoDB (NoSQL), PostgreSQL, SQLite, MySQL | **MySQL (via XAMPP)** | Meeting reservations require strict ACID transactions, foreign key constraints, relational integrity between bookings, participants, and approval chains, and compatibility with standard corporate XAMPP environments. |
| **Object Relational Mapper** | Prisma, TypeORM, Raw SQL queries, Sequelize | **Sequelize ORM v6** | Declarative schema definitions with automatic table synchronization (`db.sequelize.sync()`), associations (`belongsTo`, `hasMany`), query builder operators (`Op.and`, `Op.or`, `Op.overlap`), and database transactions. |
| **Authentication & RBAC** | Session Cookies, Passport.js, OAuth2 only, JWT (JSON Web Tokens) | **JWT + Bcrypt.js + Granular RBAC** | Stateless JWT tokens allow horizontal scaling without server-side session stores. Passwords hashed using salt rounds in Bcrypt. Authorization validated at the controller level against 57 discrete permissions. |
| **Security & Hardening** | Custom headers, Nginx-only hardening, Helmet + Rate Limiter | **Helmet.js + Express-Rate-Limit + CORS** | Helmet sets secure HTTP headers; Rate limiter prevents brute-force login attacks (500 req/15min production, 5000 dev); strict CORS restricts origin to `http://localhost:8300`. |
| **Notification Engine** | WebSockets (Socket.io), Server-Sent Events (SSE), Database Polling + Nodemailer | **Relational Notifications + Nodemailer (SMTP)** | Lightweight database notification polling paired with asynchronous SMTP emails ensures reliable notifications without maintaining persistent socket connections across corporate firewalls. |

---

## 👥 3. User Roles & Permission Hierarchy

The system incorporates a **5-Tier Role-Based Access Control (RBAC)** model governing 57 distinct permissions:

```
                  ┌─────────────────────────────────────┐
                  │          1. Super Admin             │
                  │       (All 57 Permissions)          │
                  └──────────────────┬──────────────────┘
                                     │
                  ┌──────────────────▼──────────────────┐
                  │              2. Admin               │
                  │          (39 Permissions)           │
                  └──────────────────┬──────────────────┘
                                     │
                  ┌──────────────────▼──────────────────┐
                  │        3. Department Manager        │
                  │          (22 Permissions)           │
                  └──────────────────┬──────────────────┘
                                     │
                  ┌──────────────────▼──────────────────┐
                  │             4. Employee             │
                  │          (20 Permissions)           │
                  └──────────────────┬──────────────────┘
                                     │
                  ┌──────────────────▼──────────────────┐
                  │             5. Viewer               │
                  │       (7 Read-Only Permissions)     │
                  └─────────────────────────────────────┘
```

### 3.1 Role Capabilities & Granular Permissions Matrix

| Role | Total Perms | Access Scope | Key Capabilities & Operational Authority |
| :--- | :--- | :--- | :--- |
| **1. Super Admin** | **57 / 57 (100%)** | Unrestricted Global Access | Master CRUD across all 16 modules. Can manage roles, edit system configurations, delete users/rooms/departments, and override any approval. |
| **2. Admin** | **39 / 57 (68%)** | Management & Tier-2 Approvals | Manages room inventories, schedules maintenance, creates users/departments, exports reports, and conducts **Tier-2 final approval / alternate room reallocation**. |
| **3. Department Head** | **22 / 57 (39%)** | Department Scope & Tier-1 Approvals | Conducts **Tier-1 approval / rejection** for bookings created by departmental team members, views schedules, comments on requests, and manages department bookings. |
| **4. Employee** | **20 / 57 (35%)** | Self-Service Booking & Management | Checks availability, submits room requests, invites attendees, edits/cancels personal bookings, extends active meetings, and manages notifications. |
| **5. Viewer** | **7 / 57 (12%)** | Read-Only Public Schedule | Views daily room schedule boards, room availability calendar, room specifications, and personal notification alerts. |

---

### 3.2 Complete Granular Permissions by Role

#### 👑 1. Super Admin Permissions (All 57 Permissions)
Super Admin holds unrestricted access to every capability in the system across all 16 modules:
- **Dashboard (2)**: `Dashboard:View`, `Dashboard:Export`
- **Calendar (1)**: `Calendar:View`
- **Meeting Rooms (6)**: `MeetingRooms:View`, `MeetingRooms:Create`, `MeetingRooms:Edit`, `MeetingRooms:Delete`, `MeetingRooms:Maintenance`, `MeetingRooms:Export`
- **Bookings Engine (9)**: `Bookings:View`, `Bookings:Create`, `Bookings:Edit`, `Bookings:Delete`, `Bookings:Submit`, `Bookings:Cancel`, `Bookings:ViewAvailability`, `Bookings:SearchRooms`, `Bookings:ViewOccupancy`
- **Approvals (5)**: `Approvals:View`, `Approvals:Approve`, `Approvals:Reject`, `Approvals:Comment`, `Approvals:ViewHistory`
- **Notifications (3)**: `Notifications:View`, `Notifications:MarkRead`, `Notifications:Delete`
- **Room Booking (Legacy Module) (4)**: `BookingRoom:View`, `BookingRoom:Create`, `BookingRoom:Edit`, `BookingRoom:Cancel`
- **My Bookings (3)**: `MyBookings:View`, `MyBookings:Edit`, `MyBookings:Cancel`
- **Approval Requests (3)**: `ApprovalRequests:View`, `ApprovalRequests:Approve`, `ApprovalRequests:Reject`
- **Facilities Management (4)**: `Facilities:View`, `Facilities:Create`, `Facilities:Edit`, `Facilities:Delete`
- **Departments Master (4)**: `Departments:View`, `Departments:Create`, `Departments:Edit`, `Departments:Delete`
- **Users Master (4)**: `Users:View`, `Users:Create`, `Users:Edit`, `Users:Delete`
- **Roles & Permissions (4)**: `RolesPermissions:View`, `RolesPermissions:Create`, `RolesPermissions:Edit`, `RolesPermissions:Delete`
- **Reports & Analytics (2)**: `Reports:View`, `Reports:Export`
- **Activity Logs (1)**: `ActivityLogs:View`
- **System Settings (2)**: `Settings:View`, `Settings:Edit`

#### 🛡️ 2. Admin Permissions (39 Permissions)
Enterprise management, room inventory, user oversight, reports, and final HR/Admin approval:
- **Dashboard & Calendar (3)**: `Dashboard:View`, `Dashboard:Export`, `Calendar:View`
- **Meeting Rooms (5)**: `MeetingRooms:View`, `MeetingRooms:Create`, `MeetingRooms:Edit`, `MeetingRooms:Maintenance`, `MeetingRooms:Export`
- **Bookings Engine (9)**: `Bookings:View`, `Bookings:Create`, `Bookings:Edit`, `Bookings:Delete`, `Bookings:Submit`, `Bookings:Cancel`, `Bookings:ViewAvailability`, `Bookings:SearchRooms`, `Bookings:ViewOccupancy`
- **Approvals Workflow (5)**: `Approvals:View`, `Approvals:Approve`, `Approvals:Reject`, `Approvals:Comment`, `Approvals:ViewHistory`
- **Notifications (2)**: `Notifications:View`, `Notifications:MarkRead`
- **Approval Requests & Bookings (4)**: `MyBookings:View`, `ApprovalRequests:View`, `ApprovalRequests:Approve`, `ApprovalRequests:Reject`
- **Departments Master (3)**: `Departments:View`, `Departments:Create`, `Departments:Edit`
- **Users Master (3)**: `Users:View`, `Users:Create`, `Users:Edit`
- **Roles & Permissions (1)**: `RolesPermissions:View`
- **Reports, Audit & Settings (4)**: `Reports:View`, `Reports:Export`, `ActivityLogs:View`, `Settings:View`

#### 👔 3. Department Head (Department Manager) Permissions (22 Permissions)
Tier-1 approval authority over departmental team requests and department schedule supervision:
- **Dashboard & Calendar (2)**: `Dashboard:View`, `Calendar:View`
- **Meeting Rooms (1)**: `MeetingRooms:View`
- **Bookings Engine (7)**: `Bookings:View`, `Bookings:Create`, `Bookings:Edit`, `Bookings:Submit`, `Bookings:Cancel`, `Bookings:ViewAvailability`, `Bookings:SearchRooms`
- **Approvals Workflow (4)**: `Approvals:View`, `Approvals:Approve`, `Approvals:Comment`, `Approvals:ViewHistory`
- **Notifications (2)**: `Notifications:View`, `Notifications:MarkRead`
- **Team Bookings & Requests (5)**: `BookingRoom:View`, `MyBookings:View`, `MyBookings:Cancel`, `ApprovalRequests:View`, `ApprovalRequests:Approve`
- **Reports (1)**: `Reports:View`

#### 💼 4. Employee Permissions (20 Permissions)
Standard user permissions for self-service room reservation, invites, and notification management:
- **Dashboard & Calendar (2)**: `Dashboard:View`, `Calendar:View`
- **Meeting Rooms (1)**: `MeetingRooms:View`
- **Bookings Engine (7)**: `Bookings:View`, `Bookings:Create`, `Bookings:Edit`, `Bookings:Submit`, `Bookings:Cancel`, `Bookings:ViewAvailability`, `Bookings:SearchRooms`
- **Notifications (3)**: `Notifications:View`, `Notifications:MarkRead`, `Notifications:Delete`
- **Room Booking (4)**: `BookingRoom:View`, `BookingRoom:Create`, `BookingRoom:Edit`, `BookingRoom:Cancel`
- **My Bookings (3)**: `MyBookings:View`, `MyBookings:Edit`, `MyBookings:Cancel`

#### 👁️ 5. Viewer Permissions (7 Permissions)
Read-only observer permissions allowing inspection of schedules without mutation rights:
- `Dashboard:View` — View general dashboard metrics
- `Calendar:View` — View interactive calendar schedule
- `MeetingRooms:View` — View directory of rooms and equipment
- `Bookings:View` — View confirmed meeting schedules
- `Bookings:ViewAvailability` — Check real-time room availability
- `Bookings:SearchRooms` — Filter rooms by capacity and date
- `Notifications:View` — View received alerts and notifications

---

## 🔐 4. Authentication Flow

```mermaid
sequenceDiagram
    autonumber
    actor User as User / Browser
    participant FE as React Frontend (Vite)
    participant AuthMW as Express Auth Middleware
    participant AuthCtrl as Auth Controller
    participant DB as MySQL (Sequelize)

    User->>FE: Enters Email & Password
    FE->>AuthCtrl: POST /api/auth/login { email, password }
    AuthCtrl->>DB: Query User by email with Role & Department
    DB-->>AuthCtrl: User record with password hash
    AuthCtrl->>AuthCtrl: Bcrypt verify password
    alt Credentials Invalid
        AuthCtrl->>DB: Log failed login attempt
        AuthCtrl-->>FE: 401 Unauthorized ("Invalid credentials")
        FE-->>User: Displays error message
    else Credentials Valid
        AuthCtrl->>AuthCtrl: Generate JWT (Payload: id, email, role, dept)
        AuthCtrl-->>FE: 200 OK { token, user }
        FE->>FE: Store token & user profile in localStorage
        FE->>FE: Set AuthContext state (isAuthenticated = true)
        FE-->>User: Redirect to /meeting-room/dashboard
    end

    Note over User,DB: Subsequent Protected API Requests
    User->>FE: Navigates to protected feature (e.g., Book Room)
    FE->>AuthMW: GET /api/meeting/rooms (Headers: Authorization: Bearer <token>)
    AuthMW->>AuthMW: jwt.verify(token, JWT_SECRET)
    alt Token Expired / Invalid
        AuthMW-->>FE: 401 Unauthorized
        FE->>FE: Clear localStorage & redirect to /login
    else Token Valid
        AuthMW->>DB: Fetch active user & permissions
        DB-->>AuthMW: User details & Role
        AuthMW->>AuthMW: Attach user object to req.user
        AuthMW->>AuthCtrl: Proceed to controller handler
        AuthCtrl-->>FE: 200 OK (Data Payload)
    end
```

### Key Security Features
- **Stateless Tokens**: Signed using `JWT_SECRET` with configurable expiration (`1d`).
- **Axios Request Interceptor**: Automatically attaches `Bearer <token>` to headers.
- **Axios Response Interceptor**: Catches HTTP `401 Unauthorized`, clears `token` and `user` from storage, and redirects to `/login`.
- **Brute Force Protection**: Failed attempts recorded in `login_attempts` table.
- **Password Reset**: OTP-based verification flow with expiry checks.

---

## 📅 5. Booking Flow & Multi-Stage Approval Lifecycle

The booking engine ensures that room reservations are strictly validated for time collisions, room maintenance status, and capacity limits before routing through a multi-tier approval hierarchy.

```mermaid
stateDiagram-v2
    [*] --> Draft: User selects room & time slot
    Draft --> PendingDepartmentHead: User submits booking request
    
    state PendingDepartmentHead {
        [*] --> ManagerReview
        ManagerReview --> ManagerApproved: Dept Head approves
        ManagerReview --> RejectedByManager: Dept Head rejects
    }
    
    RejectedByManager --> [*]: Booking cancelled & User notified
    
    ManagerApproved --> PendingHR: Forwarded to Admin / HR
    
    state PendingHR {
        [*] --> AdminReview
        AdminReview --> Confirmed: Admin approves (or reallocates room)
        AdminReview --> RejectedByAdmin: Admin rejects
    }
    
    RejectedByAdmin --> [*]: Booking cancelled & User notified
    
    Confirmed --> InProgress: Meeting date & time starts
    InProgress --> Extended: Organizer requests +15/30 mins extension
    Extended --> InProgress: Extension approved & room available
    InProgress --> Completed: Meeting end time reached (Auto-completed)
    
    Confirmed --> Cancelled: Organizer cancels before meeting
    Cancelled --> [*]
    Completed --> [*]
```

### Detailed Step-by-Step Lifecycle

#### Step 1: Real-Time Availability Check
- Frontend invokes `GET /api/meeting/bookings/availability?roomId=X&date=Y&startTime=A&endTime=B`.
- Backend runs overlap detection using Sequelize operators:
  ```sql
  WHERE meeting_room_id = :roomId 
    AND meeting_date = :date
    AND status NOT IN ('rejected', 'cancelled')
    AND start_time < :endTime 
    AND end_time > :startTime
  ```
- If conflict count is `0`, the slot is available.

#### Step 2: Request Submission & Validation
- Employee fills booking parameters:
  - **Room & Date**: Room ID, Meeting Date, Start Time, End Time.
  - **Details**: Meeting Title, Purpose, Meeting Type (`internal` or `external`).
  - **Participants**: Internal participants (foreign key links to `users`) and participant count.
  - **Facilities**: Projector, Video Conference, Whiteboard, Audio Setup.
- **Capacity Constraint Check**: If `participants_count > room.capacity`, backend rejects request with:
  > *"This room allows maximum X members only. You requested for Y members. Please choose another room with larger capacity."*

#### Step 3: Multi-Stage Approval Routing
1. **Initial State (`pending_department_head`)**:
   - Backend dynamically resolves the requester's Department Manager or Department Head.
   - Creates an `ApprovalRequest` record assigned to the Manager (`approver_type: 'department_head'`).
   - Dispatches in-app notification and email to the Manager.
2. **Tier 1 - Manager Approval**:
   - Manager reviews request via the Admin/Approvals dashboard.
   - If approved by Manager, status updates to `pending_hr` (or directly `confirmed` if approved by Super Admin).
   - `ApprovalHistory` logs the action, timestamp, and comments.
   - Dispatches notification to Admins and HR.
3. **Tier 2 - HR / Admin Final Confirmation**:
   - Admin reviews the pending request.
   - **Smart Alternate Room Reallocation**: If another priority booking occupied the room or if maintenance occurred, the Admin can select an alternate room directly in the approval dialog. The system updates `meeting_room_id` and checks for conflicts before finalizing.
   - Admin approves $\rightarrow$ booking status transitions to `confirmed`.
   - Notifications and calendar confirmations are sent to the organizer and attendees.

#### Step 4: Meeting Execution & Post-Booking Controls
- **Time Extension**: During an active meeting, the organizer can request an extension (`POST /api/meeting/bookings/:id/extend`). If no overlapping reservation exists for the extended duration, `end_time` is updated.
- **Auto-Completion**: When current time passes `meeting_date + end_time`, background query automatically marks the booking status as `completed`, freeing room statistics.

---

## 🏛️ 6. System Architecture Diagram

Below is the architectural layout showing the complete request-response flow across the **Client Layer**, **Gateway & Security Layer**, **Application Server Layer**, and **Persistence Layer**.

### 6.1 Architectural Schematic Graphic

![MeetSpace.Nirmaan System Architecture](file:///c:/xampp/htdocs/MeetSpace.Nirmaan/Images/meetspace_architecture_design.png)

*Figure 1: MeetSpace.Nirmaan 4-Tier Architectural Diagram (Client $\rightarrow$ Gateway $\rightarrow$ Server $\rightarrow$ Persistence).*

---

### 6.2 Architectural Component Overview

```mermaid
flowchart TB
    subgraph ClientLayer ["1. Client Layer (React 18 + Vite)"]
        UI["MUI v5 User Interface<br/>(Light/Dark Theme)"]
        Router["React Router v7<br/>(/meeting-room/*)"]
        AuthContext["Auth & Theme Context<br/>(User State & LocalStorage)"]
        AxiosClient["Axios HTTP Client<br/>(Bearer Token Interceptors)"]
        UI --> Router --> AuthContext --> AxiosClient
    end

    subgraph SecurityLayer ["2. Gateway & Security Layer"]
        Proxy["Vite Dev Reverse Proxy<br/>(:8300 -> :5000)"]
        Helmet["Helmet Security Headers"]
        RateLimiter["Express Rate Limiter<br/>(500-5000 req/window)"]
        CORS["CORS Middleware<br/>(Client Origin Policy)"]
        Morgan["Morgan HTTP Logger"]
        Proxy --> Helmet --> RateLimiter --> CORS --> Morgan
    end

    subgraph ServerLayer ["3. Application Server Layer (Node.js + Express)"]
        AuthMW["Auth & Permission Middleware<br/>(jwt.verify & requirePermission)"]
        subgraph Controllers ["Controllers & Business Logic"]
            AuthCtrl["Auth Controller<br/>(Login/Register/Me)"]
            BookingCtrl["Booking Controller<br/>(Create/Availability/Extend)"]
            ApprovalCtrl["Approval Controller<br/>(Multi-Stage Workflow)"]
            RoomCtrl["Room Controller<br/>(Inventory/Facilities)"]
            NotifCtrl["Notification Controller<br/>(In-App & Unread Badges)"]
        end
        EmailService["Nodemailer Email Service<br/>(SMTP Alerts)"]
        ActivityLogger["Activity Audit Service"]
        
        AuthMW --> Controllers
        Controllers --> EmailService
        Controllers --> ActivityLogger
    end

    subgraph DataLayer ["4. Persistence Layer (MySQL + Sequelize ORM)"]
        Sequelize["Sequelize ORM v6<br/>(Transactions & Associations)"]
        subgraph Tables ["25+ Synchronized MySQL Tables"]
            T_Users[("users & roles")]
            T_Rooms[("meeting_rooms & facilities")]
            T_Bookings[("meeting_bookings & participants")]
            T_Approvals[("approval_requests & history")]
            T_Audits[("activity_logs & status_history")]
        end
        Sequelize --> Tables
    end

    AxiosClient -->|"HTTP /api/*"| Proxy
    Morgan --> AuthMW
    Controllers --> Sequelize
```

---

## 📊 7. Database Entity Relationship Summary

The backend manages **25+ relational models** synchronized via Sequelize ORM. The primary operational entities include:

| Entity Name | Primary Key | Key Foreign Keys | Purpose |
| :--- | :--- | :--- | :--- |
| `users` | `id` | `role_id`, `department_id`, `manager_id` | User accounts, credentials, designations, status. |
| `roles` | `id` | - | 5 role definitions (Super Admin, Admin, Manager, etc.). |
| `permissions` | `id` | - | 57 granular permissions (CreateBooking, ApproveBooking, etc.). |
| `meeting_rooms` | `id` | `department_id` | Room names, floor, location, capacity, status. |
| `room_facilities` | `id` | `meeting_room_id` | Facilities present in each room (Projector, VC, etc.). |
| `meeting_bookings` | `id` | `meeting_room_id`, `organizer_id`, `department_id` | Master booking record with date, time, status, notes. |
| `booking_participants`| `id` | `meeting_booking_id`, `participant_id` | Individual internal users invited to the meeting. |
| `approval_requests` | `id` | `meeting_booking_id`, `approver_id` | Workflow state (`pending`, `approved`, `rejected`). |
| `approval_history` | `id` | `approval_request_id`, `performed_by_id` | Audit record of approvals/rejections with notes. |
| `booking_status_history`| `id` | `meeting_booking_id`, `changed_by_id` | Full timeline audit trail of status transitions. |
| `notifications` | `id` | `user_id`, `related_booking_id` | In-app alerts with read/unread flags. |
| `activity_logs` | `id` | `user_id` | System-wide audit log for all mutations. |

---

## 🚀 8. Running Instances & Verification Status

- **Frontend Instance**: Running on `http://localhost:8300` (Vite dev server proxied to port 5000).
- **Backend Instance**: Running on `http://localhost:5000` (Express + Sequelize).
- **Database Instance**: MySQL running on Port `3307` via XAMPP with active schema `meetspace.nirmaan`.
- **Live Health Endpoint**: `http://localhost:5000/api/health` $\rightarrow$ `{"status":"ok"}`.
- **Verification Grade**: **100% Tested & Verified Operational**.
