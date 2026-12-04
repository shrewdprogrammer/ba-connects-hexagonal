# BA Connects

> A marketplace that connects **clients** with vetted **Business Analytics professionals**, from the first request to a completed project, with chat, milestones, dispute handling and admin moderation.

Built as a **System Integration and Architecture** project to demonstrate the **Hexagonal Architecture (Ports & Adapters)** pattern in a real, working web application.

<p align="center">
  <a href="https://ba-connects-hexagonal.onrender.com/">
    <img src="https://img.shields.io/badge/%F0%9F%9A%80%20LIVE%20DEMO-Open%20BA%20Connects-244a43?style=for-the-badge" alt="Live Demo" />
  </a>
</p>

## 🌐 Live Demo

**👉 [https://ba-connects-hexagonal.onrender.com](https://ba-connects-hexagonal.onrender.com/)**

> ⏳ **Note:** the site is on Render's free tier, so the first load may take 30 to 60 seconds while the server wakes up.

### 🔑 Demo Accounts

| Role | Email | Password |
|---|---|---|
| **Admin** | `niel@admin.com` | `niel1234` |
| **Professional** | `patrick@prof.com` | `patrick1234` |
| **Client** | `nath@client.com` | `nath1234` |

## Screenshots

| Landing page | Client dashboard |
|---|---|
| ![Landing page](doc/landingpage.png) | ![Client dashboard](doc/client.png) |

| Professional dashboard | Admin dashboard |
|---|---|
| ![Professional dashboard](doc/professional.png) | ![Admin dashboard](doc/admin.png) |

### Workspace chat

![Workspace chat](doc/workspacechat.png)

---

## Table of Contents

1. [Overview](#1-overview)
2. [Features](#2-features)
3. [Tech Stack](#3-tech-stack)
4. [Architecture](#4-architecture)
5. [Folder Structure](#5-folder-structure)
6. [Getting Started](#6-getting-started)
7. [NPM Scripts](#7-npm-scripts)
8. [Data Model](#8-data-model)
9. [How a Request Flows Through the Layers](#9-how-a-request-flows-through-the-layers)
10. [Testing and Architecture Checks](#10-testing-and-architecture-checks)
11. [Troubleshooting](#11-troubleshooting)
12. [Author](#12-author)

---

## 1. Overview

BA Connects lets businesses find analytics experts (data cleaning, dashboards, forecasting, BI, and more) and work with them inside a secure workspace.

There are three kinds of users:

| Role | What they do |
|---|---|
| **Client** | Browse the expert directory, send requests, track progress, chat with the expert, report issues |
| **Professional** | Maintain a public expert profile, accept or decline requests, move projects through milestones |
| **Admin** | Verify experts, suspend users, review disputes and flagged chat messages, manage services, broadcast announcements, view the audit log |

## 2. Features

- Role-based sign up, sign in and protected dashboards
- Expert directory with search, service filters and sorting
- Request lifecycle: `pending → accepted → work started → delivered → completed` (or `declined` / `withdrawn` / `cancelled`)
- Per-project workspace chat with file attachments (Cloudinary, Firebase Storage, or small inline files)
- Project dissolve by mutual agreement, with admin arbitration if the parties disagree
- Reporting of disputes and chat messages for admin review
- Live notification bell and admin announcements
- Audit log with CSV export
- Light and dark theme, responsive layout

## 3. Tech Stack

| Concern | Technology |
|---|---|
| UI | HTML, CSS, vanilla JavaScript (no framework, no build step) |
| Database / Auth / Files | Firebase **v10.7.1 compat** (Authentication, Firestore, Storage) via CDN |
| Optional file hosting | Cloudinary (unsigned upload preset) |
| Static server | Node.js + Express |
| Architecture checks | Custom Node scripts in `scripts/` |

## 4. Architecture

The project follows **Hexagonal Architecture**. The business logic (the *core*) sits in the middle and knows nothing about Firebase, the DOM, or the browser. Everything outside talks to it through **ports**, and **adapters** plug into those ports.

```mermaid
flowchart LR
    UI["Driving adapter<br/>Web UI<br/>(pages, portal.js)"] -->|inbound ports<br/>BA.services| CORE
    subgraph CORE["Application core"]
        APP["Application services<br/>(use cases)"] --> DOM["Domain<br/>(pure rules)"]
    end
    CORE -->|outbound ports| FB["Driven adapter<br/>Firebase / Firestore"]
    CORE -->|outbound ports| MEM["Driven adapter<br/>In-memory (tests)"]
    CORE -->|outbound ports| ATT["Driven adapter<br/>Cloudinary / Storage"]
```

### Layer responsibilities

| Layer | Folder | Responsibility |
|---|---|---|
| **Domain** | `core/domain` | Pure business rules: request lifecycle, profile validation, audit filtering. No I/O. |
| **Ports** | `core/ports` | Contracts. *Inbound* = what the core offers to the UI. *Outbound* = what the core needs from the outside. |
| **Application** | `core/application` | Use cases (register, send request, accept, dissolve, resolve dispute...). Uses the domain and injected outbound ports. |
| **Driven adapters** | `adapters/driven` | Implement outbound ports (Firestore repositories, auth gateway, attachment storage, in-memory fake). |
| **Driving adapter** | `adapters/driving/web` | The web UI. Calls **only** `BA.services`. |
| **Bootstrap** | `bootstrap` | Composition root: wires adapters into the core and publishes `BA.services`. |

### Dependency rules (enforced by `npm run check`)

| Layer | May use | Must NOT use |
|---|---|---|
| `core/domain` | itself only | ports, application, adapters, DOM, storage, network, Firebase |
| `core/ports` | itself only | application, adapters, DOM, UI |
| `core/application` | domain + injected ports | adapters, Firebase, DOM, UI |
| `adapters/driven` | the ports contract | application, domain, UI |
| `adapters/driving` | `BA.services` only | adapters, ports, domain, Firebase |
| `bootstrap` | everything (it wires both sides) | n/a |

## 5. Folder Structure

```
ba-connects/
├─ package.json                      Project metadata and npm scripts
├─ server/
│  └─ app.js                         Express server that serves the client folder
├─ scripts/
│  ├─ check-hexagon.js               Architecture rule checker (npm run check)
│  ├─ smoke-core.js                  Runs the core with in-memory adapters (npm run test:core)
│  └─ migrate-to-hexagonal.js        One-time migration from the old 3-layer layout
└─ client/Clients-server/
   │
   ├─ core/                          THE HEXAGON (no Firebase, no DOM)
   │  ├─ domain/                     Pure rules
   │  │  ├─ constants.js             Services, stages, fee rate, dashboard routes
   │  │  ├─ shared.js                Small helpers (dates, sorting, completion %)
   │  │  ├─ profile.js               Profile validation, verification, expert search
   │  │  ├─ request.js               Request lifecycle, dissolve rules, upload limits
   │  │  └─ audit.js                 Audit filtering, CSV export, announcement visibility
   │  ├─ ports/
   │  │  ├─ in/inboundPorts.js       What the core offers the UI
   │  │  └─ out/outboundPorts.js     What the core needs from the outside
   │  └─ application/               Use cases
   │     ├─ platformService.js       Session, audit log, notifications, service catalog
   │     ├─ authService.js           Register, login, logout, route guard
   │     ├─ requestService.js        Requests, dissolve flow, disputes, flags, chat
   │     └─ userService.js           Profiles, expert verification, admin user tools
   │
   ├─ adapters/
   │  ├─ driven/                     OUTBOUND adapters (implement the outbound ports)
   │  │  ├─ firebase/
   │  │  │  ├─ firebaseClient.js     The ONLY file that initialises Firebase
   │  │  │  ├─ firebaseAuthGateway.js
   │  │  │  ├─ firestoreMarkers.js   Server timestamp / delete-field markers
   │  │  │  ├─ firestoreUserRepository.js
   │  │  │  ├─ firestoreRequestRepository.js
   │  │  │  ├─ firestoreModerationRepository.js   Disputes and flags
   │  │  │  ├─ firestoreNotificationRepository.js Notifications and announcements
   │  │  │  ├─ firestoreAuditRepository.js
   │  │  │  ├─ firestoreSettingsRepository.js
   │  │  │  └─ attachmentStorage.js  Cloudinary / Firebase Storage / inline files
   │  │  └─ memory/
   │  │     └─ inMemoryPorts.js      Fake adapters for tests and demos
   │  │
   │  └─ driving/web/                INBOUND adapter (the user interface)
   │     ├─ pages/                   main, signin, signup, client-/professional-/admin-dashboard .html
   │     ├─ js/                      portal.js (shared UI), script.js (landing page)
   │     └─ css/                     styles.css, portal.css
   │
   └─ bootstrap/                     COMPOSITION ROOT
      ├─ loadHexagon.js              Loads all scripts in the right order (one tag per page)
      ├─ compose.js                  Verifies contracts and builds the core
      └─ firebaseBoot.js             Plugs Firebase adapters in and publishes BA.services
```

## 6. Getting Started

### Prerequisites

- **Node.js 18 or newer** and npm
- A **Firebase project** with **Authentication (Email/Password)**, **Cloud Firestore**, and optionally **Storage** enabled

### Step 1: Clone and install

```bash
git clone <your-repository-url>
cd ba-connects
npm install
```

### Step 2: Connect your Firebase project

Open `client/Clients-server/adapters/driven/firebase/firebaseClient.js` and replace the `config` object with your own Firebase web app settings (Firebase console → Project settings → Your apps).

> The Firebase web config is not a secret. Your data is protected by **Firestore and Storage security rules**, not by hiding this key.

### Step 3: Publish security rules

Firebase rules are **not included** in this repository. Create and publish `firestore.rules` (and `storage.rules` if you use Storage) in the Firebase console. Without them you will see a *"Permission denied"* message in the app.

### Step 4 (optional): Enable Cloudinary uploads

In `adapters/driven/firebase/attachmentStorage.js`, fill in:

```js
const CLOUDINARY_CLOUD_NAME = "your-cloud-name";
const CLOUDINARY_UPLOAD_PRESET = "your-unsigned-preset";
```

If left empty, the app uses Firebase Storage, then falls back to inline storage for files up to 600 KB.

### Step 5: Start the server

```bash
npm start
```

Open **http://localhost:3000**. The server redirects `/` to the landing page. Use `npm run dev` for auto-restart while editing the server.

> Always open the app through `http://localhost:3000`. Double-clicking an HTML file will not work because the scripts load other files by path.

### Step 6: Create your accounts

| Account | How to create it |
|---|---|
| **Client** | Sign up and choose *Client* |
| **Professional** | Sign up and choose *Professional*, then complete the profile. Experts appear in the directory only after admin approval. |
| **Admin** | Sign up normally, then in the Firestore console open `users/<uid>` and change the `role` field to `admin`. Sign in again. |

## 7. NPM Scripts

| Command | What it does |
|---|---|
| `npm start` | Starts the Express server on port 3000 (override with `PORT`) |
| `npm run dev` | Same, with auto-restart (`node --watch`) |
| `npm run check` | Verifies no file breaks the hexagonal dependency rules |
| `npm run test:core` | Runs the full core (auth, requests, dissolve, chat, audit) with in-memory adapters, no Firebase or browser |
| `npm run migrate` | One-time migration from the older 3-layer folders. Commit first; it deletes `Data/` and `Business/` |

## 8. Data Model

Firestore collections used by the Firebase adapters:

| Collection | Purpose |
|---|---|
| `users` | Profiles for clients, professionals and admins (role, status, verification) |
| `requests` | Client requests and projects (status, stage, dissolve state) |
| `requests/{id}/messages` | Workspace chat messages and system events |
| `disputes` | Issues and dissolve disagreements raised by users |
| `flags` | Chat messages reported for review |
| `notifications` | Per-user notifications |
| `announcements` | Admin broadcasts to everyone, clients, or experts |
| `auditLogs` | Record of important platform events |
| `settings/services` | Admin-managed list of service categories |

## 9. How a Request Flows Through the Layers

Example: *a professional accepts a client request.*

```
Click "Accept request"           professional-dashboard.html   (driving adapter)
        │  S.requests.accept(req, profile)
        ▼
requestService.accept()          core/application              (use case)
        │  D.requests.update(...)   D.notifications...   D.audit...
        ▼
Outbound ports                   core/ports/out                (contracts)
        │
        ▼
firestoreRequestRepository       adapters/driven/firebase      (writes to Firestore)
```

The UI never touches Firebase, and the core never touches the DOM. To swap Firebase for another backend (or the in-memory fake), only the **driven adapters** and **bootstrap** change.

## 10. Testing and Architecture Checks

```bash
npm run check       # Hexagon OK (N files checked).
npm run test:core   # Core runs without Firebase or a DOM. All good.
```

- `check-hexagon.js` scans every JS and HTML file and fails if a layer reaches in a forbidden direction (for example, the UI calling Firebase directly).
- `smoke-core.js` boots the real core with `inMemoryPorts.js`, which also proves every adapter satisfies its port contract.

## 11. Troubleshooting

| Problem | Likely cause and fix |
|---|---|
| *Permission denied* toast | Firestore/Storage rules are not published for your project |
| Blank page or `BA is not defined` | Opened the HTML file directly. Run `npm start` and use `http://localhost:3000` |
| *Firestore needs an index* | Open the browser console and follow the link Firebase provides |
| Email/password sign-in error | Enable **Email/Password** in Firebase console → Authentication → Sign-in method |
| File upload blocked or fails | Publish Storage rules, or configure Cloudinary. Otherwise files over 600 KB cannot be stored inline |
| Expert not visible in directory | The expert must be **approved** by an admin and not suspended |

## 12. Author

**Niel P. Estigoy, Sean Mendoza, Patrick Simara, Nathaniel Orlina**
System Integration and Architecture project

---

*© 2026 PNR, BA Connects. All rights reserved.*
