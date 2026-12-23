# CivicPulse — AI-Powered Civic Intelligence & Smart Governance Platform

CivicPulse is a local-first, full-featured civic issue reporting, automated governance workflow, and smart municipal analytics platform built with React, TypeScript, Vite, Tailwind CSS, Recharts, and Lucide React.

> **No paid APIs, API keys, cloud databases, or external services required.** All NLP analysis, automation rules, SLA tracking, and data persistence operate locally in the browser using `localStorage`.

---

## Key Capabilities

### 1. AI Intelligence Engine (`CivicNLP v2.4` — Modular Rule-Based NLP)
- **Automatic Categorization**: Tokenizes, removes stopwords, stems irregular civic terms, and scores unigrams + bigrams across 6 categories (*Road Damage*, *Garbage*, *Water Leakage*, *Streetlights*, *Drainage*, *Public Sanitation*).
- **Safety-First Severity Detection**: Evaluates public safety hazards (live wires, open manholes, sinkholes, contamination, hospital/school proximity) to classify complaints as `Critical`, `High`, `Medium`, or `Low`.
- **Transparent Priority Scoring (0–100)**: Combines configurable weighted factors (*Severity*, *Safety Risk*, *Public Impact*, *Complaint Age*) plus automatic escalation boosts, showing the exact mathematical breakdown.
- **Department Routing & SLA Deadlines**: Maps categories automatically to the 5 municipal departments and sets severity-calibrated resolution deadlines.
- **Human-in-the-Loop Overrides**: Administrators can correct AI classifications; corrections update SLA targets and log into the Override Audit Log.

### 2. Automation Center (8 Live Workflows)
1. Automatic Complaint Classification
2. Automatic Department Assignment
3. Priority-Based Processing Queue
4. SLA Threshold Monitoring (configurable warning %)
5. Automatic Overdue Escalation (Levels 1–3 with priority boost)
6. Duplicate Complaint Detection (Jaccard similarity + category + ward + location overlap)
7. Smart Action Recommendations (clickable one-step execution)
8. Automated In-App Notification Dispatch

### 3. Analytics & Dynamic Civic Insights
- Real-time Recharts dashboards across 6 visualizations (*Category Distribution*, *Severity Distribution*, *Department Workload*, *8-Week Trends*, *Resolution Performance*, *Area-wise Analysis*).
- Dynamically computed insights (top issue, repeated ward hotspot, bottleneck department, immediate intervention queue, velocity trend, preventive cluster actions).
- Exportable **CSV** queues, **Markdown** executive briefings, and **JSON** store backups.

### 4. Dual Role Experiences
- **Public Landing Page** (`#/`): Hero with live queue telemetry, How It Works, interactive **Live AI Triage Sandbox**, capabilities, benefits, categories, and impact analytics.
- **Citizen Portal** (`#/citizen`): Citizen Dashboard, Report an Issue (with live AI preview & image upload preview), My Complaints, and Track Complaint lifecycle timeline.
- **Administrator Console** (`#/admin`): Overview, Complaint Management (filters, search, sorting, detail drawer), AI Intelligence Studio (playground, rule editor, keywords, overrides), Departments (reassignment drawer), Automation Center, Analytics & Insights, Notifications, and Settings (theme toggle, backup/import, Reset Demo Data).

---

## Project Structure

```text
CivicPulse/
├── src/
│   ├── components/
│   │   ├── admin/          # ComplaintDetailDrawer
│   │   ├── charts/         # Recharts civic analytics widgets
│   │   ├── civic/          # AIAnalysisCard, ImageUpload, TimelineStepper
│   │   ├── landing/        # LandingHero, LiveAISandbox
│   │   ├── layout/         # AppShell, NotificationBell, PublicHeader/Footer
│   │   ├── ui/             # Primitives, Badges, Overlays, States
│   │   └── BrandLogo.tsx
│   ├── config/             # Constants, departments, wards, AI defaults
│   ├── context/            # Centralized reactive StoreContext
│   ├── data/               # 30 realistic seeded complaints
│   ├── lib/                # Typed hash router
│   ├── pages/
│   │   ├── admin/          # 8 Administrator console pages
│   │   ├── citizen/        # 4 Citizen portal pages
│   │   ├── LandingPage.tsx
│   │   └── LoginPage.tsx
│   ├── services/           # NLP tokenizer, AI engine, duplicate, automation, insights, storage
│   │   └── __tests__/      # Vitest unit & workflow tests
│   ├── types/              # Domain TypeScript definitions
│   └── utils/              # Date, SLA, CSV, UID formatting utilities
├── START_WEBSITE.bat       # Windows one-click launch script
├── STOP_WEBSITE.bat        # Windows stop script
└── package.json
```

---

## Getting Started

### Prerequisites
- Node.js 18+ (tested on Node v24)
- npm 9+

### Install & Run

```bash
npm install
npm run dev
```

Or on Windows, double-click **`START_WEBSITE.bat`** (stops cleanly with **`STOP_WEBSITE.bat`**).

### Type Check, Test, and Build

```bash
npm run typecheck
npm test
npm run build
npm run preview
```

---

## Demo Data & Persistence

- Seeds **30 realistic complaints** across 6 categories, 5 departments, and 12 wards (including overdue/escalated cases, duplicate clusters, in-progress tickets, and resolved history).
- All user submissions, status updates, remarks, AI overrides, rule tweaks, and notifications persist across refreshes in `localStorage` (`civicpulse_store_v1`).
- Use **Admin Console → Settings → Reset Demo Data** at any time to restore the initial seed dataset.

---

## Known Limitations & Simulation Notice

- **AI Engine Simulation**: CivicNLP v2.4 uses deterministic rule-based NLP, stemming, keyword weighting, and scoring algorithms — not a hosted LLM or cloud ML inference service. The service interface (`analyzeComplaint`) is isolated so a real model API can be swapped in later.
- **Demo Authentication**: Role switching (`LoginPage`) runs locally in browser storage without backend auth tokens or password hashing.
- **Image Storage**: Uploaded photo previews are stored as DataURLs in `localStorage` (2 MB max per image) due to browser storage quotas.
- **Notifications**: Alerts are in-app only (no external SMS/email gateway).
