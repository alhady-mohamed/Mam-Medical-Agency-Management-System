<div align="center">

# MAM Medical Consultancy — Medi-Bridge Enterprise

**Offline-First Enterprise Medical Referral Facilitation & Clinical Management Platform**

Built & Engineered by **[Eng Mohamed Alhady](https://mohamedalhady.com)** · [mohamedalhady.com](https://mohamedalhady.com)

![React](https://img.shields.io/badge/React-18.3-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6.2-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-Firestore-FFCA28?style=flat-square&logo=firebase&logoColor=black)
![PWA](https://img.shields.io/badge/PWA-Offline_Ready-5A0FC8?style=flat-square&logo=pwa&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-10B981?style=flat-square)

</div>

---

## Overview

**MAM Medical Consultancy (Medi-Bridge Enterprise)** is a modern, full-featured healthcare facilitation and clinical operations Progressive Web App (PWA). It connects regional patient intake hubs (**Hargeisa, Mogadishu, Addis Ababa**) with accredited international specialist hospitals across **Nairobi, Istanbul, Dubai, and New Delhi**.

The platform unifies a public-facing patient referral portal with an enterprise internal clinical suite—covering patient triage, SOAP & ICD-10 consultations, certified medical interpreters, diagnostic reporting, multi-currency finance, HR operations, and granular Role-Based Access Control (RBAC).

---

## Key Capabilities

### Public Medical Portal & Case Tracking
- **Multilingual Showcase:** Full internationalization in **English**, **Somali**, **Arabic (full RTL layout)**, and **Amharic**.
- **Live Referral Dossier Lookup:** Patients and family representatives can verify case progress, consultation schedules, diagnostics, and billing status by referral ID.
- **Online Referral Intake:** Structured medical inquiry submission directly from the landing portal.

### Clinical & Hospital Operations
- **Executive Clinical Dashboard:** Real-time KPI summary strip, 6-month cashflow area chart, case pipeline breakdown by status/specialty, and triage priority queues.
- **Patient Registry & Triage:** Complete patient intake, urgency prioritization, attachment storage, and offline draft queuing.
- **Appointments & SOAP Consultations:** Scheduling queue with ICD-10 clinical coding, specialist assignment, and session status tracking.
- **Specialists & Medical Interpreters:** Verified directory of physicians and certified bilingual interpreters across Somali, Arabic, Turkish, English, and Amharic.
- **Partner Hospital Network:** Multi-country hospital registry with department capabilities and referral routing.

### Finance, HR & Governance
- **Multi-Gateway Finance:** Income/expense tracking, monthly accounting period closing, itemized invoicing, and instant **PDF receipt/report export** (`jsPDF` + `jspdf-autotable`).
- **Human Resources (HR):** Staff directory, live shift clock-in/out attendance tracking, leave management, recruitment pipelines, and payroll records.
- **Workspace Notes & Notifications:** Private and team clinical checklists, reminders, and centralized alert management.
- **RBAC Security & Audit Trail:** Page/tab/action-level role permissions, automatic 15-minute inactivity session timeout, and audit logging.

### Offline-First PWA Architecture
- **Installable Cross-Platform App:** Configurable Workbox Service Worker (`vite-plugin-pwa`) with standalone mobile/desktop installation and iOS guided install flow.
- **Resilient Offline Sync Engine:** IndexedDB + `localStorage` fallback queue (`services/offlineSyncService.ts`) paired with Firebase Firestore multi-tab persistent local cache (`persistentMultipleTabManager`).
- **Automatic Recovery:** Top-level `AppErrorBoundary` and Vite preload chunk-recovery listeners prevent blank screens across mobile PWA updates.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite 6 |
| **Styling & Motion** | Tailwind CSS v4 (`@tailwindcss/vite`), Framer Motion, Lucide React |
| **Data & Persistence** | Firebase Firestore (persistent multi-tab cache), IndexedDB |
| **PWA & Offline** | `vite-plugin-pwa`, Workbox Service Worker, custom Background Sync queue |
| **Charts & Reporting** | Recharts, jsPDF, jsPDF-AutoTable, html2canvas, QRCode |

---

## Project Structure

```text
.
├── App.tsx                       # Root layout, RBAC navigation, Suspense & ErrorBoundary
├── index.tsx                     # Application entry point, PWA registration & chunk recovery
├── index.html                    # Pre-splash shell, typography & PWA metadata
├── index.css                     # Tailwind CSS v4 theme tokens & RTL utilities
├── constants.ts                  # Translations, color presets, roles & default datasets
├── types.ts                      # Domain TypeScript interfaces & models
├── components/                   # Reusable UI, ErrorBoundary, SplashScreen, PWA & Theme controls
├── hooks/                        # Custom React hooks (usePWAInstall, useOnlineStatus, useOfflineSync, timeout)
├── pages/                        # Feature modules (Landing, Login, Dashboard, Patients, Appointments, etc.)
├── services/                     # Firebase initialization, DataProvider, Offline Sync & PDF generators
├── public/                       # Static PWA icons, manifest assets & optimized brand logos
├── scripts/                      # PWA icon generation utility (Sharp)
├── firestore.rules               # Cloud Firestore security rules & schema validation
├── firebase-blueprint.json       # Firestore data schema blueprint
└── vite.config.ts                # Vite, Tailwind CSS v4 & Workbox PWA configuration
```

---

## Getting Started

### Prerequisites
- **Node.js** `>= 18.x`
- **npm** `>= 9.x`
- A Firebase project with **Cloud Firestore** enabled (if deploying your own instance)

### 1. Clone the Repository
```bash
git clone https://github.com/alhady-mohamed/mam-medical-consultancy.git
cd mam-medical-consultancy
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment & Firebase
Copy `.env.example` to `.env` if you plan to configure optional keys:
```bash
cp .env.example .env
```
Update `firebase-applet-config.json` with your Firebase project credentials and deploy `firestore.rules` to your Firestore database if self-hosting.

### 4. Run Development Server
```bash
npm run dev
```
The development server runs at `http://localhost:3000`.

### 5. Type-Check & Production Build
```bash
npm run lint     # Run TypeScript compiler checks (tsc --noEmit)
npm run build    # Build production bundle & generate Service Worker in dist/
npm run preview  # Preview the production build locally
```

---

## Security Notes for Self-Hosting

- Never commit `.env` or server-side private service account keys (`.gitignore` excludes `.env*` by default while preserving `.env.example`).
- Ensure your production `firestore.rules` restrict collections according to your authentication provider before opening access to live patient data.

---

## Author & Maintainer

**Eng Mohamed Alhady**  
Software Engineer & Full-Stack Systems Architect  
- **Website:** [https://mohamedalhady.com](https://mohamedalhady.com)

---

## License

This project is licensed under the **MIT License** — see the [LICENSE](./LICENSE) file for details.
