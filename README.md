# Smart Task Management System

A full-stack Python web application for managing tasks with real-time WebSocket updates, REST APIs, PostgreSQL storage, and Pandas/NumPy analytics.

---

## Table of Contents

- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Features](#features)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Setup & Installation](#setup--installation)
- [Environment Variables](#environment-variables)
- [Running the Application](#running-the-application)
- [API Reference](#api-reference)
- [WebSocket Events](#websocket-events)
- [Analytics Module](#analytics-module)
- [Database Schema](#database-schema)
- [Evaluation Criteria Coverage](#evaluation-criteria-coverage)

---

## Overview

The Smart Task Management System allows users to register, log in, and manage their tasks through a responsive web dashboard. Tasks support priority levels (Low / Medium / High) and statuses (Pending / In Progress / Completed). The dashboard shows real-time analytics powered by Pandas and NumPy, and any task change is instantly broadcast to all connected clients via WebSockets.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Web Framework | Flask 3.0.3 |
| Authentication | Flask-Login 0.6.3 + flask-bcrypt 1.0.1 |
| Database ORM | Flask-SQLAlchemy 3.1.1 |
| Database Driver | psycopg2-binary 2.9.9 |
| Real-time | Flask-SocketIO 5.3.6 + eventlet 0.36.1 |
| Analytics | Pandas 2.2.2 + NumPy 1.26.4 |
| Frontend | HTML5, Vanilla CSS, Vanilla JavaScript |
| Config | python-dotenv 1.0.1 |

---

## Features

### Authentication
- User registration with bcrypt password hashing
- Session-based login / logout using Flask-Login
- All task and analytics routes protected with `@login_required`

### REST API
- `GET    /api/tasks`         — Fetch all tasks for the logged-in user
- `POST   /api/tasks`         — Create a new task
- `PUT    /api/tasks/<id>`    — Update an existing task
- `DELETE /api/tasks/<id>`    — Delete a task

### Task Fields
Each task stores: **Title**, **Description**, **Priority** (Low/Medium/High), **Status** (Pending/In Progress/Completed), **Created Date**, **User ID**

### Analytics (Pandas & NumPy)
- `GET /api/analytics` — Returns JSON with:
  - Total tasks, Completed, Pending, In Progress counts
  - Completion percentage (computed with `np.round`)
  - Priority distribution (`pd.value_counts`)
  - Daily task creation trend (`pd.groupby`)

### WebSockets
- Flask-SocketIO with eventlet async mode
- `task_update` event broadcast on every create / update / delete
- Frontend receives event and refreshes both task list and analytics without a page reload
- Toast notification displayed to the user on each update

### Frontend
- Dark / Light mode toggle (preference saved in `localStorage`)
- Responsive sidebar layout (CSS Grid/Flexbox)
- Stats cards with live analytics
- Completion progress bar
- Add / Edit task modal
- Delete confirmation modal
- Priority color-coded task cards (Red=High, Amber=Medium, Green=Low)
- Status badges per task

---

## Project Structure

```
task_manager/
├── app/
│   ├── __init__.py           # Flask app factory, extensions init
│   ├── config.py             # Config class (reads .env)
│   ├── models.py             # SQLAlchemy models: User, Task
│   ├── auth.py               # Blueprint: /auth/register, /auth/login, /auth/logout
│   ├── tasks.py              # Blueprint: REST API for tasks + dashboard route
│   ├── analytics.py          # Blueprint: /api/analytics (Pandas + NumPy)
│   ├── sockets.py            # Flask-SocketIO connect/disconnect handlers
│   ├── templates/
│   │   ├── base.html         # Base layout (flash messages, scripts)
│   │   ├── login.html        # Login page
│   │   ├── register.html     # Registration page
│   │   └── dashboard.html    # Main app (tasks + analytics + modals)
│   └── static/
│       ├── css/style.css     # Full UI design system (dark/light theme)
│       └── js/app.js         # Frontend logic (fetch, WebSocket, modals)
├── schema.sql                # Database DDL schema (for submission)
├── requirements.txt          # All Python dependencies (pinned)
├── run.py                    # Application entry point
├── .env                      # Your local environment variables (NOT committed)
├── .env.example              # Environment variable template
└── README.md
```

---

## Prerequisites

- Python 3.10 or higher
- PostgreSQL 14 or higher
- pip
- Git

---

## Setup & Installation

### 1. Clone the repository
```bash
git clone <your-github-repo-url>
cd task_manager
```

### 2. Create and activate a virtual environment
```bash
python -m venv venv

# Windows
venv\Scripts\activate

# Linux / macOS
source venv/bin/activate
```

### 3. Install dependencies
```bash
pip install -r requirements.txt
```

### 4. Configure environment variables
```bash
# Windows
copy .env.example .env

# Linux / macOS
cp .env.example .env
```
Then edit `.env` — see [Environment Variables](#environment-variables) below.

### 5. Create the PostgreSQL database
```bash
# Windows (add postgres bin to PATH first)
$env:PGPASSWORD="your_password"
$env:PATH += ";C:\Program Files\PostgreSQL\16\bin"
psql -U postgres -c "CREATE DATABASE task_manager;"

# Linux / macOS
psql -U postgres -c "CREATE DATABASE task_manager;"
```

### 6. Run the application
```bash
python run.py
```

Visit **http://localhost:5000**

The database tables (`users`, `tasks`) are created automatically on first startup via `db.create_all()`.

---

## Environment Variables

Create a `.env` file in the project root (copy from `.env.example`):

```env
SECRET_KEY=your-random-secret-key-here
DATABASE_URL=postgresql://postgres:yourpassword@localhost:5432/task_manager
DEBUG=True
```

| Variable | Description |
|----------|-------------|
| `SECRET_KEY` | Flask session signing key — use a long random string in production |
| `DATABASE_URL` | Full PostgreSQL connection string |
| `DEBUG` | Set to `False` in production |

> **Note:** Never commit your `.env` file. It is listed in `.gitignore`.

---

## Running the Application

```bash
# Development (with auto-reload)
python run.py
```

> `eventlet.monkey_patch()` is called as the **very first line** in `run.py` before any other imports. This is required for WebSockets to work correctly with Flask-SocketIO on Windows.

---

## API Reference

All task and analytics endpoints require an active login session.

### Authentication

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/auth/register` | Registration page | No |
| `POST` | `/auth/register` | Register a new user | No |
| `GET` | `/auth/login` | Login page | No |
| `POST` | `/auth/login` | Log in | No |
| `GET` | `/auth/logout` | Log out and redirect | Yes |

**Register (POST /auth/register)**
```json
// Request body
{ "username": "alice", "email": "alice@example.com", "password": "secret123" }

// Success 201
{ "message": "Registered successfully." }

// Error 409
{ "error": "Username already taken." }
```

**Login (POST /auth/login)**
```json
// Request body
{ "username": "alice", "password": "secret123" }

// Success 200
{ "message": "Logged in successfully." }

// Error 401
{ "error": "Invalid username or password." }
```

---

### Tasks

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/tasks` | Get all tasks for current user |
| `POST` | `/api/tasks` | Create a new task |
| `PUT` | `/api/tasks/<id>` | Update a task by ID |
| `DELETE` | `/api/tasks/<id>` | Delete a task by ID |

**Task Object**
```json
{
  "id": 1,
  "title": "Build REST API",
  "description": "Complete the Flask endpoints",
  "priority": "High",
  "status": "In Progress",
  "created_at": "2026-05-08 11:54"
}
```

**Create Task (POST /api/tasks)**
```json
// Request body
{
  "title": "Build REST API",
  "description": "Complete the Flask endpoints",
  "priority": "High",
  "status": "In Progress"
}
// Returns: task object, status 201
```

**Update Task (PUT /api/tasks/1)**
```json
// Request body — all fields optional
{ "status": "Completed" }
// Returns: updated task object, status 200
```

**Delete Task (DELETE /api/tasks/1)**
```json
// Returns
{ "message": "Task deleted." }
```

---

### Analytics

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/analytics` | Get analytics for current user's tasks |

**Response**
```json
{
  "total": 5,
  "completed": 2,
  "pending": 1,
  "in_progress": 2,
  "completion_percentage": 40.0,
  "priority_distribution": {
    "High": 2,
    "Medium": 2,
    "Low": 1
  },
  "daily_trend": [
    { "date": "2026-05-08", "count": 3 },
    { "date": "2026-05-09", "count": 2 }
  ]
}
```

Analytics are computed using:
- `pandas.DataFrame` — loaded from task query results
- `pd.Series.value_counts()` — priority distribution
- `pd.groupby + dt.date` — daily trend
- `numpy.round()` — completion percentage

---

## WebSocket Events

The application uses **Flask-SocketIO** with **eventlet** in async mode.

| Event | Direction | When |
|-------|-----------|------|
| `connect` | Server → Client | On successful WebSocket handshake |
| `task_update` | Server → Client | After any task create / update / delete |

**`task_update` payload examples:**
```json
// Task created
{ "action": "created", "task": { ...task object... } }

// Task updated
{ "action": "updated", "task": { ...task object... } }

// Task deleted
{ "action": "deleted", "task_id": 3 }
```

The frontend (app.js) listens for `task_update` and automatically re-fetches both `/api/tasks` and `/api/analytics` concurrently using `Promise.all`, then re-renders the dashboard without a page reload.

---

## Database Schema

Tables are auto-created on startup. The static DDL is in `schema.sql`.

```sql
CREATE TABLE users (
    id            SERIAL PRIMARY KEY,
    username      VARCHAR(80)  UNIQUE NOT NULL,
    email         VARCHAR(120) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE tasks (
    id          SERIAL PRIMARY KEY,
    title       VARCHAR(200) NOT NULL,
    description TEXT,
    priority    VARCHAR(20)  NOT NULL DEFAULT 'Medium',
    status      VARCHAR(30)  NOT NULL DEFAULT 'Pending',
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE
);
```

**To regenerate `schema.sql` from your live database before submission:**
```bash
pg_dump --schema-only -U postgres task_manager > schema.sql
```

---

## Evaluation Criteria Coverage

| Criteria | Marks | Implementation |
|----------|-------|----------------|
| Flask & REST APIs | 25 | 4 task endpoints + 3 auth endpoints, blueprint architecture |
| PostgreSQL Integration | 20 | SQLAlchemy ORM, `users` + `tasks` tables, FK with cascade delete |
| Code Quality | 20 | App factory pattern, blueprints, `.env` config, clean separation of concerns |
| Pandas & NumPy Usage | 15 | DataFrame analytics, `value_counts`, `groupby`, `np.round` |
| WebSocket Feature | 10 | Flask-SocketIO, `task_update` event on every mutation, live toast notifications |
| Frontend UI | 10 | Responsive dashboard, dark/light mode, modals, priority badges |
| **Total** | **100** | |
