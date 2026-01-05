# Trackademic

Trackademic is a comprehensive platform designed for academic tracking and management. This repository contains the source code for the entire ecosystem, including the backend API, web application, admin dashboard, and marketing site.

## Architecture

The project is structured into four main modules:

### 1. Backend (`/backend`)

The core API service powered by **Node.js** and **Express**.

- **Language:** TypeScript
- **Database:** PostgreSQL (via **Drizzle ORM**)
- **Caching:** Redis
- **Key Features:** Authentication, File Processing (PDF/Excel), AI Integration (Google Gemini), Real-time updates (Socket.io).

### 2. Web Application (`/web`)

The main user-facing application built with **React** and **Vite**.

- **Styling:** Tailwind CSS, Radix UI
- **State Management:** Redux Toolkit, TanStack Query
- **Routing:** TanStack Router

### 3. Admin Dashboard (`/admin`)

A dedicated dashboard for administrators to manage the platform.

- **Framework:** React (Vite)
- **UI Component Library:** MUI (Material UI)
- **State Management:** Redux Toolkit, TanStack Query

### 4. Marketing Site (`/marketing`)

The public-facing landing and information site.

- **Framework:** Astro
- **Styling:** Tailwind CSS

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v20+ recommended)
- [pnpm](https://pnpm.io/) (Package Manager)
- [Docker](https://www.docker.com/) & Docker Compose (for containerized execution)

### Option 1: Quick Start (Docker)

You can spin up the entire stack using Docker Compose. This will start the Backend, Frontend, Admin, Marketing, PostgreSQL, and Redis services.

```bash
docker compose up --build
```

**Service Endpoints:**

- **Marketing Site:** http://localhost:80
- **Web App:** http://localhost:5173
- **Admin Dashboard:** http://localhost:3000
- **Backend API:** http://localhost:5000

### Option 2: Manual Development Setup

If you prefer to run services individually for development:

#### 1. Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   pnpm install
   ```
3. Set up environment variables:
   - Create a `.env` file based on the example (or required variables).
   - Ensure a local PostgreSQL and Redis instance are running or configured.
4. Run migrations:
   ```bash
   pnpm db:generate
   pnpm db:migrate
   ```
5. Start the development server:
   ```bash
   pnpm dev
   ```

#### 2. Frontend (Web) Setup

1. Navigate to the web directory:
   ```bash
   cd web
   ```
2. Install dependencies:
   ```bash
   pnpm install
   ```
3. Start the development server:
   ```bash
   pnpm dev
   ```

#### 3. Admin Dashboard Setup

1. Navigate to the admin directory:
   ```bash
   cd admin
   ```
2. Install dependencies:
   ```bash
   pnpm install
   ```
3. Start the development server:
   ```bash
   pnpm dev
   ```

#### 4. Marketing Site Setup

1. Navigate to the marketing directory:
   ```bash
   cd marketing
   ```
2. Install dependencies:
   ```bash
   pnpm install
   ```
3. Start the development server:
   ```bash
   pnpm dev
   ```

---

## 🛠 Useful Commands

| Service       | Command            | Description                   |
| ------------- | ------------------ | ----------------------------- |
| **Backend**   | `pnpm dev`         | Start dev server with nodemon |
|               | `pnpm db:generate` | Generate Drizzle migrations   |
|               | `pnpm db:migrate`  | Apply Drizzle migrations      |
| **Web**       | `pnpm dev`         | Start Vite dev server         |
|               | `pnpm build`       | Build for production          |
| **Admin**     | `pnpm dev`         | Start Vite dev server         |
| **Marketing** | `pnpm dev`         | Start Astro dev server        |

## 🐳 Docker Services

- **Postgres:** Port `5432`
- **Redis:** Port `6379` (internal)
