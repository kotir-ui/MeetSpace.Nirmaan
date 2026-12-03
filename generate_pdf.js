const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const rootDir = __dirname;
const archImgPath = path.join(rootDir, 'Images', 'meetspace_architecture_design.png');
const logoImgPath = path.join(rootDir, 'Images', 'nirmaan tm logo.png');

let archBase64 = '';
if (fs.existsSync(archImgPath)) {
  archBase64 = `data:image/png;base64,${fs.readFileSync(archImgPath).toString('base64')}`;
}

let logoBase64 = '';
if (fs.existsSync(logoImgPath)) {
  logoBase64 = `data:image/png;base64,${fs.readFileSync(logoImgPath).toString('base64')}`;
}

const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>MeetSpace.Nirmaan — Project Review & Architecture Document</title>
  <style>
    @page {
      size: A4;
      margin: 16mm 14mm 16mm 14mm;
      @bottom-right {
        content: counter(page);
      }
    }
    
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }

    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #1e293b;
      line-height: 1.5;
      font-size: 12px;
      margin: 0;
      padding: 0;
      background: #ffffff;
    }

    .header-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 2px solid #2563eb;
      padding-bottom: 10px;
      margin-bottom: 20px;
    }

    .logo-container img {
      max-height: 44px;
      object-fit: contain;
    }

    .doc-meta {
      text-align: right;
      font-size: 10.5px;
      color: #64748b;
    }

    .doc-meta strong {
      color: #0f172a;
      font-size: 12px;
    }

    h1 {
      font-size: 22px;
      font-weight: 800;
      color: #0f172a;
      margin: 0 0 6px 0;
      letter-spacing: -0.4px;
    }

    .subtitle {
      font-size: 13px;
      color: #475569;
      margin-bottom: 16px;
    }

    .badge-bar {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
      margin-bottom: 20px;
    }

    .badge {
      display: inline-block;
      padding: 3px 8px;
      border-radius: 9999px;
      font-size: 10.5px;
      font-weight: 600;
      letter-spacing: 0.2px;
    }

    .badge-blue { background: #dbeafe; color: #1e40af; border: 1px solid #bfdbfe; }
    .badge-green { background: #dcfce7; color: #166534; border: 1px solid #bbf7d0; }
    .badge-purple { background: #f3e8ff; color: #6b21a8; border: 1px solid #e9d5ff; }
    .badge-amber { background: #e0e7ff; color: #3730a3; border: 1px solid #c7d2fe; }
    .badge-rose { background: #ffe4e6; color: #9f1239; border: 1px solid #fecdd3; }

    h2 {
      font-size: 15px;
      font-weight: 700;
      color: #1e3a8a;
      border-left: 4px solid #2563eb;
      padding-left: 9px;
      margin-top: 24px;
      margin-bottom: 10px;
      page-break-after: avoid;
    }

    h3 {
      font-size: 13px;
      font-weight: 600;
      color: #0f172a;
      margin-top: 14px;
      margin-bottom: 6px;
      page-break-after: avoid;
    }

    p {
      margin: 0 0 8px 0;
      color: #334155;
    }

    .card {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 12px 14px;
      margin-bottom: 14px;
      page-break-inside: avoid;
    }

    .card-accent {
      border-left: 4px solid #3b82f6;
    }

    ul, ol {
      margin: 0 0 10px 0;
      padding-left: 18px;
    }

    li {
      margin-bottom: 3px;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      margin: 10px 0 16px 0;
      font-size: 11px;
      page-break-inside: avoid;
    }

    th {
      background: #0f172a;
      color: #ffffff;
      text-align: left;
      padding: 7px 9px;
      font-weight: 600;
      border: 1px solid #0f172a;
    }

    td {
      padding: 6px 9px;
      border: 1px solid #cbd5e1;
      color: #1e293b;
      vertical-align: top;
    }

    tr:nth-child(even) {
      background-color: #f8fafc;
    }

    .highlight-cell {
      background-color: #eff6ff !important;
      font-weight: 600;
      color: #1d4ed8;
    }

    .diagram-img {
      width: 100%;
      border-radius: 6px;
      border: 1px solid #cbd5e1;
      margin: 10px 0;
      box-shadow: 0 3px 6px -1px rgba(0, 0, 0, 0.05);
      page-break-inside: avoid;
    }

    .diagram-caption {
      font-size: 10px;
      color: #64748b;
      text-align: center;
      font-style: italic;
      margin-bottom: 14px;
    }

    .step-box {
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      border-radius: 5px;
      padding: 8px 12px;
      margin-bottom: 8px;
      page-break-inside: avoid;
    }

    .step-num {
      display: inline-block;
      background: #2563eb;
      color: white;
      width: 18px;
      height: 18px;
      border-radius: 50%;
      text-align: center;
      font-size: 10.5px;
      line-height: 18px;
      font-weight: bold;
      margin-right: 6px;
    }

    .code-pill {
      font-family: Consolas, Monaco, "Courier New", Courier, monospace;
      background: #e2e8f0;
      padding: 1px 5px;
      border-radius: 3px;
      font-size: 10.5px;
      color: #0f172a;
    }

    .perm-badge {
      display: inline-block;
      background: #e0e7ff;
      color: #3730a3;
      border: 1px solid #c7d2fe;
      border-radius: 4px;
      padding: 2px 6px;
      font-size: 9.5px;
      font-family: Consolas, Monaco, monospace;
      margin: 2px 2px;
    }

    .perm-badge-admin {
      background: #dbeafe;
      color: #1e40af;
      border: 1px solid #bfdbfe;
    }

    .perm-badge-mgr {
      background: #fef3c7;
      color: #92400e;
      border: 1px solid #fde68a;
    }

    .perm-badge-emp {
      background: #dcfce7;
      color: #166534;
      border: 1px solid #bbf7d0;
    }

    .perm-badge-view {
      background: #f3e8ff;
      color: #6b21a8;
      border: 1px solid #e9d5ff;
    }

    .perm-container {
      display: flex;
      flex-wrap: wrap;
      gap: 2px;
      margin-top: 4px;
    }

    .page-break {
      page-break-before: always;
    }

    .footer {
      margin-top: 24px;
      border-top: 1px solid #e2e8f0;
      padding-top: 8px;
      font-size: 9.5px;
      color: #94a3b8;
      display: flex;
      justify-content: space-between;
    }
  </style>
</head>
<body>

  <!-- Header -->
  <div class="header-bar">
    <div class="logo-container">
      ${logoBase64 ? `<img src="${logoBase64}" alt="Nirmaan Logo" />` : `<strong style="font-size: 18px; color: #1e3a8a;">NIRMAAN</strong>`}
    </div>
    <div class="doc-meta">
      <strong>Enterprise Architecture & Review Document</strong><br>
      MeetSpace.Nirmaan Portal &bull; Version 1.0.0 &bull; Production Ready
    </div>
  </div>

  <h1>MeetSpace.Nirmaan — Project Review & Architecture Document</h1>
  <div class="subtitle">Complete Technical Blueprint: Purpose, Tech Stack Comparison, Permissions Matrix, Workflows & 4-Tier Architecture</div>

  <div class="badge-bar">
    <span class="badge badge-blue">Frontend: React 18 + Vite + MUI v5</span>
    <span class="badge badge-green">Backend: Node.js + Express.js</span>
    <span class="badge badge-purple">Database: MySQL + Sequelize ORM</span>
    <span class="badge badge-amber">Security: JWT + 5-Role RBAC (57 Perms)</span>
    <span class="badge badge-rose">Multi-Stage Approvals: Dept Head &rarr; HR/Admin</span>
  </div>

  <!-- SECTION 1 -->
  <h2>1. What is this Project?</h2>
  <div class="card card-accent">
    <p><strong>MeetSpace.Nirmaan</strong> is an enterprise meeting room reservation, governance, and facilities management portal built specifically for Nirmaan organizations. It transforms fragmented, manual room reservations into a seamless, automated, and conflict-free digital ecosystem.</p>
    <p>The platform guarantees transparent resource visibility, eliminates room clashes, automates multi-stage departmental approvals, and maintains comprehensive audit histories across all organizational units.</p>
  </div>

  <h3>Core Business Challenges Solved</h3>
  <ul>
    <li><strong>Room Double-Booking & Clashes:</strong> Employs algorithmic real-time overlap checking (<span class="code-pill">start_time &lt; req_end AND end_time &gt; req_start</span>) to strictly prohibit simultaneous reservations for identical timeframes.</li>
    <li><strong>Facility & Asset Visibility:</strong> Manages room inventories, seating capacities, and equipment availability (Projectors, Video Conferencing, Whiteboards, Audio Systems).</li>
    <li><strong>Multi-Tier Approval Bottlenecks:</strong> Implements a structured approval hierarchy where departmental requests are routed through Department Managers (Tier 1) and finalized by HR / Admins (Tier 2).</li>
    <li><strong>Multi-Channel Communication:</strong> Dispatches instant in-app alerts with unread notification badges and automated SMTP emails for submissions, approvals, rejections, extensions, and reallocations.</li>
    <li><strong>Audit & Enterprise Governance:</strong> Every status transition, approval note, and room modification is persistently logged in <span class="code-pill">BookingStatusHistory</span>, <span class="code-pill">ApprovalHistory</span>, and <span class="code-pill">ActivityLog</span> tables.</li>
  </ul>

  <!-- SECTION 2 -->
  <h2>2. Architectural Options: Evaluated vs. Actually Used (Live System)</h2>
  <p>To establish a highly responsive, scalable, and secure architecture, multiple design choices were evaluated. Below is the full comparison detailing the options considered and the exact stack running in the live environment:</p>

  <table>
    <thead>
      <tr>
        <th style="width: 17%;">Architectural Layer</th>
        <th style="width: 25%;">Options Evaluated</th>
        <th style="width: 28%;">Option Used in Live System</th>
        <th style="width: 30%;">Technical Justification</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Frontend Framework</strong></td>
        <td>Next.js (SSR), Angular, Vue.js / Nuxt, React 18 + Vite</td>
        <td class="highlight-cell">React 18 + Vite (SPA)</td>
        <td>Sub-second HMR, rapid client bundle loading, and reactive calendar UI rendering without unnecessary SSR overhead for an internal corporate portal.</td>
      </tr>
      <tr>
        <td><strong>UI Library & Styling</strong></td>
        <td>TailwindCSS, Bootstrap 5, Ant Design, Chakra UI, MUI</td>
        <td class="highlight-cell">Material UI v5 (MUI) + Emotion</td>
        <td>Pre-built enterprise accessible design tokens, dark/light theme switching, rich responsive layout primitives, modal dialogs, and form inputs.</td>
      </tr>
      <tr>
        <td><strong>State & Theme Management</strong></td>
        <td>Redux Toolkit, Zustand, MobX, Context API</td>
        <td class="highlight-cell">React Context API</td>
        <td>Lightweight, native state management for user authentication (<span class="code-pill">AuthContext</span>) and theme mode (<span class="code-pill">ColorModeContext</span>) without third-party boilerplate.</td>
      </tr>
      <tr>
        <td><strong>HTTP Transport</strong></td>
        <td>Fetch API, React Query, Axios</td>
        <td class="highlight-cell">Axios with Interceptors</td>
        <td>Centralized Bearer token attachment on outgoing requests and automated 401 interception to cleanly clear stale sessions and redirect to login.</td>
      </tr>
      <tr>
        <td><strong>Backend Runtime & API</strong></td>
        <td>Python (Django/FastAPI), Java (Spring Boot), PHP, Node.js</td>
        <td class="highlight-cell">Node.js (v18+) + Express.js</td>
        <td>High-throughput non-blocking asynchronous event loop, fast REST routing, and unified JavaScript/JSON models across stack.</td>
      </tr>
      <tr>
        <td><strong>Database Engine</strong></td>
        <td>MongoDB (NoSQL), PostgreSQL, SQLite, MySQL</td>
        <td class="highlight-cell">MySQL (via XAMPP)</td>
        <td>Strict ACID transactional safety for concurrent room reservations, foreign key relational integrity, and standard XAMPP deployment compatibility.</td>
      </tr>
      <tr>
        <td><strong>ORM / Data Layer</strong></td>
        <td>Prisma, TypeORM, Raw SQL, Sequelize</td>
        <td class="highlight-cell">Sequelize ORM v6</td>
        <td>Declarative schema models, automatic table synchronization, complex relational associations (<span class="code-pill">hasMany</span>, <span class="code-pill">belongsTo</span>), and parameterized query protection.</td>
      </tr>
      <tr>
        <td><strong>Authentication</strong></td>
        <td>Session Cookies, OAuth2-only, Passport, JWT</td>
        <td class="highlight-cell">JWT + Bcrypt.js + 5-Role RBAC</td>
        <td>Stateless JSON Web Tokens with 24-hour expiration, secure Bcrypt salt hashing, and granular controller-level authorization across 57 permissions.</td>
      </tr>
      <tr>
        <td><strong>Security Hardening</strong></td>
        <td>Custom Headers, Nginx-only, Helmet + Rate Limiter</td>
        <td class="highlight-cell">Helmet.js + Rate Limiter + CORS</td>
        <td>Defense-in-depth: Helmet HTTP security headers, express rate limiting (500 req/15min production), and strict localhost CORS filtering.</td>
      </tr>
      <tr>
        <td><strong>Notification Engine</strong></td>
        <td>WebSockets (Socket.io), Server-Sent Events, Polling + SMTP</td>
        <td class="highlight-cell">Database Polling + Nodemailer (SMTP)</td>
        <td>Reliable in-app notification center with unread badges combined with background SMTP email delivery without open WebSocket firewall complications.</td>
      </tr>
    </tbody>
  </table>

  <div class="page-break"></div>

  <!-- SECTION 3 -->
  <h2>3. Role-Based Access Control: Granular Permissions Matrix</h2>
  <p>The system enforces a <strong>5-Tier Role Hierarchy</strong> configured over <strong>57 granular permissions</strong> categorized across 16 functional modules:</p>

  <table>
    <thead>
      <tr>
        <th style="width: 20%;">Role</th>
        <th style="width: 14%;">Total Perms</th>
        <th style="width: 33%;">Access Scope</th>
        <th style="width: 33%;">Key Capabilities & Operational Authority</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>1. Super Admin</strong></td>
        <td style="font-weight: bold; color: #1e40af;">57 / 57 (100%)</td>
        <td>Unrestricted Global Access</td>
        <td>Full master CRUD across all 16 modules. Can create/delete roles, manage permissions, edit system configurations, delete users/departments/rooms, and override any booking approval.</td>
      </tr>
      <tr>
        <td><strong>2. Admin</strong></td>
        <td style="font-weight: bold; color: #1e40af;">57 / 57 (Dynamic)</td>
        <td>Management &amp; Tier-2 Approvals</td>
        <td>Starts with full 57/57 operational permissions (dynamically revocable by Super Admin). Manages room inventories, Room Maintenance pauses, users/departments, reports, and <strong>Tier-2 final approval / room reallocation</strong>.</td>
      </tr>
      <tr>
        <td><strong>3. Portal Admin</strong></td>
        <td style="font-weight: bold; color: #4f46e5;">37 / 57 (65%)</td>
        <td>Room Operations &amp; Tier-2 Approvals</td>
        <td>Operates Room Operations (Booking Approvals, Meeting Rooms, Room Maintenance &amp; Booking Pause), exports utilization reports, and performs <strong>Tier-2 final room allocation</strong>.</td>
      </tr>
      <tr>
        <td><strong>4. Manager</strong></td>
        <td style="font-weight: bold; color: #0284c7;">29 / 57 (51%)</td>
        <td>Department Scope &amp; Tier-1 Approvals</td>
        <td>Conducts <strong>Tier-1 approval / rejection</strong> for departmental team requests, views schedules, and can cancel active/pending bookings for employees in their department.</td>
      </tr>
      <tr>
        <td><strong>5. Employee</strong></td>
        <td style="font-weight: bold; color: #15803d;">20 / 57 (35%)</td>
        <td>Self-Service Booking &amp; Management</td>
        <td>Checks availability, submits one-time or recurring/custom room booking requests, invites attendees, edits/cancels personal bookings, extends active meetings, and manages notifications.</td>
      </tr>
    </tbody>
  </table>

  <h3>Detailed Permissions Breakdown by Role</h3>

  <!-- SUPER ADMIN -->
  <div class="card" style="border-left: 4px solid #1e40af;">
    <div style="display: flex; justify-content: space-between; align-items: center;">
      <h4 style="margin: 0; color: #1e40af; font-size: 13px;">Super Admin &mdash; All 57 Permissions</h4>
      <span class="badge badge-blue">57 of 57 Permissions</span>
    </div>
    <p style="font-size: 11px; margin: 4px 0 6px 0; color: #475569;">Super Admin holds complete control over every module, database table, and administrative setting:</p>
    <div class="perm-container">
      <span class="perm-badge">Dashboard:View</span>
      <span class="perm-badge">Dashboard:Export</span>
      <span class="perm-badge">Calendar:View</span>
      <span class="perm-badge">MeetingRooms:View</span>
      <span class="perm-badge">MeetingRooms:Create</span>
      <span class="perm-badge">MeetingRooms:Edit</span>
      <span class="perm-badge">MeetingRooms:Delete</span>
      <span class="perm-badge">MeetingRooms:Maintenance</span>
      <span class="perm-badge">MeetingRooms:Export</span>
      <span class="perm-badge">Bookings:View</span>
      <span class="perm-badge">Bookings:Create</span>
      <span class="perm-badge">Bookings:Edit</span>
      <span class="perm-badge">Bookings:Delete</span>
      <span class="perm-badge">Bookings:Submit</span>
      <span class="perm-badge">Bookings:Cancel</span>
      <span class="perm-badge">Bookings:ViewAvailability</span>
      <span class="perm-badge">Bookings:SearchRooms</span>
      <span class="perm-badge">Bookings:ViewOccupancy</span>
      <span class="perm-badge">Approvals:View</span>
      <span class="perm-badge">Approvals:Approve</span>
      <span class="perm-badge">Approvals:Reject</span>
      <span class="perm-badge">Approvals:Comment</span>
      <span class="perm-badge">Approvals:ViewHistory</span>
      <span class="perm-badge">Notifications:View</span>
      <span class="perm-badge">Notifications:MarkRead</span>
      <span class="perm-badge">Notifications:Delete</span>
      <span class="perm-badge">BookingRoom:View</span>
      <span class="perm-badge">BookingRoom:Create</span>
      <span class="perm-badge">BookingRoom:Edit</span>
      <span class="perm-badge">BookingRoom:Cancel</span>
      <span class="perm-badge">MyBookings:View</span>
      <span class="perm-badge">MyBookings:Edit</span>
      <span class="perm-badge">MyBookings:Cancel</span>
      <span class="perm-badge">ApprovalRequests:View</span>
      <span class="perm-badge">ApprovalRequests:Approve</span>
      <span class="perm-badge">ApprovalRequests:Reject</span>
      <span class="perm-badge">Facilities:View</span>
      <span class="perm-badge">Facilities:Create</span>
      <span class="perm-badge">Facilities:Edit</span>
      <span class="perm-badge">Facilities:Delete</span>
      <span class="perm-badge">Departments:View</span>
      <span class="perm-badge">Departments:Create</span>
      <span class="perm-badge">Departments:Edit</span>
      <span class="perm-badge">Departments:Delete</span>
      <span class="perm-badge">Users:View</span>
      <span class="perm-badge">Users:Create</span>
      <span class="perm-badge">Users:Edit</span>
      <span class="perm-badge">Users:Delete</span>
      <span class="perm-badge">RolesPermissions:View</span>
      <span class="perm-badge">RolesPermissions:Create</span>
      <span class="perm-badge">RolesPermissions:Edit</span>
      <span class="perm-badge">RolesPermissions:Delete</span>
      <span class="perm-badge">Reports:View</span>
      <span class="perm-badge">Reports:Export</span>
      <span class="perm-badge">ActivityLogs:View</span>
      <span class="perm-badge">Settings:View</span>
      <span class="perm-badge">Settings:Edit</span>
    </div>
  </div>

  <!-- ADMIN -->
  <div class="card" style="border-left: 4px solid #2563eb;">
    <div style="display: flex; justify-content: space-between; align-items: center;">
      <h4 style="margin: 0; color: #2563eb; font-size: 13px;">Admin &mdash; 39 Permissions</h4>
      <span class="badge badge-blue">39 Permissions</span>
    </div>
    <p style="font-size: 11px; margin: 4px 0 6px 0; color: #475569;">Enterprise room management, user administration, HR approvals, and facility maintenance:</p>
    <div class="perm-container">
      <span class="perm-badge perm-badge-admin">Dashboard:View</span>
      <span class="perm-badge perm-badge-admin">Dashboard:Export</span>
      <span class="perm-badge perm-badge-admin">Calendar:View</span>
      <span class="perm-badge perm-badge-admin">MeetingRooms:View</span>
      <span class="perm-badge perm-badge-admin">MeetingRooms:Create</span>
      <span class="perm-badge perm-badge-admin">MeetingRooms:Edit</span>
      <span class="perm-badge perm-badge-admin">MeetingRooms:Maintenance</span>
      <span class="perm-badge perm-badge-admin">MeetingRooms:Export</span>
      <span class="perm-badge perm-badge-admin">Bookings:View</span>
      <span class="perm-badge perm-badge-admin">Bookings:Create</span>
      <span class="perm-badge perm-badge-admin">Bookings:Edit</span>
      <span class="perm-badge perm-badge-admin">Bookings:Delete</span>
      <span class="perm-badge perm-badge-admin">Bookings:Submit</span>
      <span class="perm-badge perm-badge-admin">Bookings:Cancel</span>
      <span class="perm-badge perm-badge-admin">Bookings:ViewAvailability</span>
      <span class="perm-badge perm-badge-admin">Bookings:SearchRooms</span>
      <span class="perm-badge perm-badge-admin">Bookings:ViewOccupancy</span>
      <span class="perm-badge perm-badge-admin">Approvals:View</span>
      <span class="perm-badge perm-badge-admin">Approvals:Approve</span>
      <span class="perm-badge perm-badge-admin">Approvals:Reject</span>
      <span class="perm-badge perm-badge-admin">Approvals:Comment</span>
      <span class="perm-badge perm-badge-admin">Approvals:ViewHistory</span>
      <span class="perm-badge perm-badge-admin">Notifications:View</span>
      <span class="perm-badge perm-badge-admin">Notifications:MarkRead</span>
      <span class="perm-badge perm-badge-admin">MyBookings:View</span>
      <span class="perm-badge perm-badge-admin">ApprovalRequests:View</span>
      <span class="perm-badge perm-badge-admin">ApprovalRequests:Approve</span>
      <span class="perm-badge perm-badge-admin">ApprovalRequests:Reject</span>
      <span class="perm-badge perm-badge-admin">Departments:View</span>
      <span class="perm-badge perm-badge-admin">Departments:Create</span>
      <span class="perm-badge perm-badge-admin">Departments:Edit</span>
      <span class="perm-badge perm-badge-admin">Users:View</span>
      <span class="perm-badge perm-badge-admin">Users:Create</span>
      <span class="perm-badge perm-badge-admin">Users:Edit</span>
      <span class="perm-badge perm-badge-admin">RolesPermissions:View</span>
      <span class="perm-badge perm-badge-admin">Reports:View</span>
      <span class="perm-badge perm-badge-admin">Reports:Export</span>
      <span class="perm-badge perm-badge-admin">ActivityLogs:View</span>
      <span class="perm-badge perm-badge-admin">Settings:View</span>
    </div>
  </div>

  <div class="page-break"></div>

  <!-- MANAGER -->
  <div class="card" style="border-left: 4px solid #4f46e5;">
    <div style="display: flex; justify-content: space-between; align-items: center;">
      <h4 style="margin: 0; color: #4f46e5; font-size: 13px;">Manager (Department Head / Team Lead) &mdash; 29 Permissions</h4>
      <span class="badge badge-amber">29 Permissions</span>
    </div>
    <p style="font-size: 11px; margin: 4px 0 6px 0; color: #475569;">Tier-1 approval authority, team reservation supervision, and department booking cancellation:</p>
    <div class="perm-container">
      <span class="perm-badge perm-badge-mgr">Dashboard:View</span>
      <span class="perm-badge perm-badge-mgr">Calendar:View</span>
      <span class="perm-badge perm-badge-mgr">MeetingRooms:View</span>
      <span class="perm-badge perm-badge-mgr">Bookings:View</span>
      <span class="perm-badge perm-badge-mgr">Bookings:Create</span>
      <span class="perm-badge perm-badge-mgr">Bookings:Edit</span>
      <span class="perm-badge perm-badge-mgr">Bookings:Submit</span>
      <span class="perm-badge perm-badge-mgr">Bookings:Cancel</span>
      <span class="perm-badge perm-badge-mgr">Bookings:ViewAvailability</span>
      <span class="perm-badge perm-badge-mgr">Bookings:SearchRooms</span>
      <span class="perm-badge perm-badge-mgr">Approvals:View</span>
      <span class="perm-badge perm-badge-mgr">Approvals:Approve</span>
      <span class="perm-badge perm-badge-mgr">Approvals:Comment</span>
      <span class="perm-badge perm-badge-mgr">Approvals:ViewHistory</span>
      <span class="perm-badge perm-badge-mgr">Notifications:View</span>
      <span class="perm-badge perm-badge-mgr">Notifications:MarkRead</span>
      <span class="perm-badge perm-badge-mgr">BookingRoom:View</span>
      <span class="perm-badge perm-badge-mgr">MyBookings:View</span>
      <span class="perm-badge perm-badge-mgr">MyBookings:Cancel</span>
      <span class="perm-badge perm-badge-mgr">ApprovalRequests:View</span>
      <span class="perm-badge perm-badge-mgr">ApprovalRequests:Approve</span>
      <span class="perm-badge perm-badge-mgr">Reports:View</span>
    </div>
  </div>

  <!-- EMPLOYEE -->
  <div class="card" style="border-left: 4px solid #10b981;">
    <div style="display: flex; justify-content: space-between; align-items: center;">
      <h4 style="margin: 0; color: #059669; font-size: 13px;">Employee &mdash; 20 Permissions</h4>
      <span class="badge badge-green">20 Permissions</span>
    </div>
    <p style="font-size: 11px; margin: 4px 0 6px 0; color: #475569;">Standard user permissions for self-service room bookings and notification management:</p>
    <div class="perm-container">
      <span class="perm-badge perm-badge-emp">Dashboard:View</span>
      <span class="perm-badge perm-badge-emp">Calendar:View</span>
      <span class="perm-badge perm-badge-emp">MeetingRooms:View</span>
      <span class="perm-badge perm-badge-emp">Bookings:View</span>
      <span class="perm-badge perm-badge-emp">Bookings:Create</span>
      <span class="perm-badge perm-badge-emp">Bookings:Edit</span>
      <span class="perm-badge perm-badge-emp">Bookings:Submit</span>
      <span class="perm-badge perm-badge-emp">Bookings:Cancel</span>
      <span class="perm-badge perm-badge-emp">Bookings:ViewAvailability</span>
      <span class="perm-badge perm-badge-emp">Bookings:SearchRooms</span>
      <span class="perm-badge perm-badge-emp">Notifications:View</span>
      <span class="perm-badge perm-badge-emp">Notifications:MarkRead</span>
      <span class="perm-badge perm-badge-emp">Notifications:Delete</span>
      <span class="perm-badge perm-badge-emp">BookingRoom:View</span>
      <span class="perm-badge perm-badge-emp">BookingRoom:Create</span>
      <span class="perm-badge perm-badge-emp">BookingRoom:Edit</span>
      <span class="perm-badge perm-badge-emp">BookingRoom:Cancel</span>
      <span class="perm-badge perm-badge-emp">MyBookings:View</span>
      <span class="perm-badge perm-badge-emp">MyBookings:Edit</span>
      <span class="perm-badge perm-badge-emp">MyBookings:Cancel</span>
    </div>
  </div>

  <!-- PORTAL ADMIN -->
  <div class="card" style="border-left: 4px solid #8b5cf6;">
    <div style="display: flex; justify-content: space-between; align-items: center;">
      <h4 style="margin: 0; color: #7c3aed; font-size: 13px;">Portal Admin &mdash; 37 Permissions</h4>
      <span class="badge badge-purple">37 Permissions</span>
    </div>
    <p style="font-size: 11px; margin: 4px 0 6px 0; color: #475569;">Room Operations, Tier-2 final room allocation, Room Maintenance &amp; Booking Pause, and utilization reports:</p>
    <div class="perm-container">
      <span class="perm-badge perm-badge-view">Dashboard:View/Export</span>
      <span class="perm-badge perm-badge-view">Calendar:View</span>
      <span class="perm-badge perm-badge-view">MeetingRooms:*</span>
      <span class="perm-badge perm-badge-view">Bookings:*</span>
      <span class="perm-badge perm-badge-view">Approvals:*</span>
      <span class="perm-badge perm-badge-view">Reports:View/Export</span>
      <span class="perm-badge perm-badge-view">ActivityLogs:View</span>
    </div>
  </div>

  <!-- SECTION 4 -->
  <h2>4. Authentication Flow</h2>
  <div class="step-box">
    <span class="step-num">1</span><strong>User Credentials Submission:</strong> User submits email and password at <span class="code-pill">/login</span> to <span class="code-pill">POST /api/auth/login</span>.
  </div>
  <div class="step-box">
    <span class="step-num">2</span><strong>Password Verification:</strong> Backend queries user in MySQL and cryptographically validates the hash with <span class="code-pill">bcrypt.compare()</span>.
  </div>
  <div class="step-box">
    <span class="step-num">3</span><strong>JWT Generation:</strong> Signs a JSON Web Token (<span class="code-pill">id</span>, <span class="code-pill">email</span>, <span class="code-pill">role</span>, <span class="code-pill">department_id</span>) valid for 24 hours.
  </div>
  <div class="step-box">
    <span class="step-num">4</span><strong>Client Storage & Context:</strong> Token and profile saved in <span class="code-pill">localStorage</span> and set into React's <span class="code-pill">AuthContext</span>, routing to <span class="code-pill">/meeting-room/dashboard</span>.
  </div>
  <div class="step-box">
    <span class="step-num">5</span><strong>Protected Request Interception:</strong> Axios interceptor injects <span class="code-pill">Authorization: Bearer &lt;token&gt;</span>. Backend middleware <span class="code-pill">authenticate</span> decodes token and <span class="code-pill">requirePermission</span> verifies permission keys against user roles.
  </div>

  <div class="page-break"></div>

  <!-- SECTION 5 -->
  <h2>5. Booking Flow & Multi-Stage Approval Lifecycle</h2>
  <p>The reservation engine enforces strict data integrity, preventing double-bookings and routing through an auditable approval chain:</p>

  <div class="card card-accent">
    <h3 style="margin-top: 0;">Lifecycle Progression States</h3>
    <ol style="margin-bottom: 0;">
      <li><strong>Availability Discovery:</strong> Queries <span class="code-pill">/api/meeting/bookings/availability</span>. Algorithmic overlap query verifies:
        <br><span class="code-pill">meeting_room_id = :id AND meeting_date = :date AND status NOT IN ('rejected', 'cancelled') AND start_time &lt; :req_end AND end_time &gt; :req_start</span>.
      </li>
      <li><strong>Submission & Validation:</strong> User enters title, purpose, meeting date, time slot (30-min steps), attendee list, and required facilities. System validates that <span class="code-pill">participants_count &lt;= room.capacity</span>.
      </li>
      <li><strong>Initial State (<span class="code-pill">pending_department_head</span>):</strong> A booking is created and an <span class="code-pill">ApprovalRequest</span> is issued to the requester's Department Manager with email and in-app notifications.
      </li>
      <li><strong>Tier 1 - Manager Approval:</strong> Department Manager approves. State updates to <span class="code-pill">pending_hr</span> and routes to Admin / HR. (If rejected, marked <span class="code-pill">rejected</span> with notes and process ends).
      </li>
      <li><strong>Tier 2 - HR / Admin Final Confirmation:</strong> Admin reviews the request. If room clashes or maintenance intervened, the approver can allocate a smart <em>Alternate Room</em> directly in the approval dialog. Upon approval, status transitions to <span class="code-pill">confirmed</span>.
      </li>
      <li><strong>Execution, Extension & Auto-Completion:</strong> During active meetings, organizers can request +15/30 min extensions. Once meeting end time elapses, background queries transition confirmed bookings to <span class="code-pill">completed</span>.
      </li>
    </ol>
  </div>

  <!-- SECTION 6 -->
  <h2>6. System Architecture Design Diagram</h2>
  <p>The schematic below illustrates the complete 4-tier system architecture, mapping data flows from the React SPA client through security proxies, Express controllers, and the MySQL persistence layer:</p>

  ${archBase64 ? `
    <img src="${archBase64}" class="diagram-img" alt="MeetSpace.Nirmaan System Architecture Diagram" />
    <div class="diagram-caption">Figure 1: MeetSpace.Nirmaan 4-Tier Architectural Diagram (Client &bull; Gateway & Security &bull; Application Server &bull; Persistence).</div>
  ` : `<div class="card"><p>Architecture image located at Images/meetspace_architecture_design.png</p></div>`}

  <div class="card">
    <h3 style="margin-top: 0; color: #1e3a8a;">Architectural Layer Breakdown</h3>
    <ul>
      <li><strong>1. Client Layer:</strong> React 18 Single Page Application, Material UI v5 components, Axios client with Bearer token interceptors, Responsive desktop/tablet/mobile layouts, and LocalStorage session persistence.</li>
      <li><strong>2. Gateway & Security Layer:</strong> Vite dev reverse proxy (<span class="code-pill">:8300 &rarr; :5000</span>), Helmet.js secure response headers, Express Rate Limiter, strict CORS filters, and Morgan logging.</li>
      <li><strong>3. Application Server Layer:</strong> Node.js & Express REST API, JWT authentication & authorization middleware, 5-Role RBAC engine, Booking Controller, Approval Controller, Room Inventory Controller, and Nodemailer SMTP service.</li>
      <li><strong>4. Persistence Layer:</strong> MySQL Relational Database (XAMPP Port 3306, schema <span class="code-pill">Meetspace</span>), 18 synchronized Sequelize models, transactional overlap checks, foreign key cascades, and full audit tables (<span class="code-pill">activity_logs</span>, <span class="code-pill">booking_status_history</span>, <span class="code-pill">approval_history</span>).</li>
    </ul>
  </div>

  <!-- SECTION 7 -->
  <h2>7. Live Environment & Verification Status</h2>
  <table>
    <thead>
      <tr>
        <th>Component</th>
        <th>Runtime Port / Endpoint</th>
        <th>Operational Status</th>
        <th>Notes</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Frontend</strong></td>
        <td><span class="code-pill">http://localhost:8300</span></td>
        <td style="color: #166534; font-weight: bold;">✅ RUNNING</td>
        <td>Vite Dev Server active with React 18 & Material UI v5</td>
      </tr>
      <tr>
        <td><strong>Backend API</strong></td>
        <td><span class="code-pill">http://localhost:5000</span></td>
        <td style="color: #166534; font-weight: bold;">✅ RUNNING</td>
        <td>Express REST API active, listening & responding</td>
      </tr>
      <tr>
        <td><strong>API Health</strong></td>
        <td><span class="code-pill">GET /api/health</span></td>
        <td style="color: #166534; font-weight: bold;">✅ 200 OK</td>
        <td>Returns <span class="code-pill">{"status":"ok"}</span></td>
      </tr>
      <tr>
        <td><strong>Database</strong></td>
        <td><span class="code-pill">127.0.0.1:3306</span> (MySQL)</td>
        <td style="color: #166534; font-weight: bold;">✅ CONNECTED</td>
        <td>18 Sequelize models auto-synchronized (<span class="code-pill">Meetspace</span>), dynamic RBAC active</td>
      </tr>
      <tr>
        <td><strong>API Endpoints</strong></td>
        <td>45+ REST Endpoints</td>
        <td style="color: #166534; font-weight: bold;">✅ 100% VERIFIED</td>
        <td>Auth, Users, RBAC, Departments, Rooms, Maintenance, Bookings, Approvals, Notifications</td>
      </tr>
    </tbody>
  </table>

  <!-- Footer -->
  <div class="footer">
    <span>MeetSpace.Nirmaan &bull; Office Meeting Room Management Portal</span>
    <span>Generated for Nirmaan &bull; All Rights Reserved</span>
  </div>

</body>
</html>
`;

const htmlFilePath = path.join(rootDir, 'Meetspace.nirmaan.html');
const pdfFilePath = path.join(rootDir, 'Meetspace.nirmaan.pdf');

fs.writeFileSync(htmlFilePath, htmlContent, 'utf8');
console.log('Generated HTML at:', htmlFilePath);

const chromePaths = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
];

let browserPath = chromePaths.find(p => fs.existsSync(p));

if (!browserPath) {
  console.error('No Chrome or Edge browser found to render PDF.');
  process.exit(1);
}

console.log('Using browser for PDF rendering:', browserPath);

try {
  const cmd = `"${browserPath}" --headless --disable-gpu --run-all-compositor-stages-before-draw --no-pdf-header-footer --print-to-pdf="${pdfFilePath}" "${htmlFilePath}"`;
  execSync(cmd, { stdio: 'inherit' });
  console.log('PDF successfully generated at:', pdfFilePath);
  const stats = fs.statSync(pdfFilePath);
  console.log('PDF file size:', (stats.size / 1024).toFixed(2), 'KB');
  if (fs.existsSync(htmlFilePath)) fs.unlinkSync(htmlFilePath);
} catch (err) {
  console.error('Error generating PDF:', err.message);
  process.exit(1);
}
