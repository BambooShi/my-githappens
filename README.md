[![Open in Codespaces](https://classroom.github.com/assets/launch-codespace-2972f46106e565e64193e422d61a12cf1da4916b45550586e14ef0a7c637dd04.svg)](https://classroom.github.com/open-in-codespaces?assignment_repo_id=22258569)
[![CI](https://github.com/UTSC-CSCC01-Software-Engineering-I/term-group-project-c01w26-project-githappens/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/UTSC-CSCC01-Software-Engineering-I/term-group-project-c01w26-project-githappens/actions/workflows/ci.yml)

# Healthcare OCR and Voice-To-Text System

A full-stack Healthcare Management System built with **Django (backend)**, **React + Mantine UI (frontend)** and **PostgreSQL (database)**.    

<br>

## Project Overview

This healthcare management system aims to provide a robust platform for patient data management, clinical workflows, and administrative tasks.

### Key Features

- **User Roles**:  
  - Patients, Nurses, and Doctors can log in with role-specific access and privileges.  

- **Document Upload & Processing**:  
  - Users can upload images of medical documents such as patient details, diagnoses, lab results, or administrative forms.  
  - Advanced **OCR** and **medical term extraction models** automatically extract text from uploaded images.  
  - Extracted information is stored in **FHIR (Fast Healthcare Interoperability Resources) format** for structured, standardized medical data.  

- **Approval Workflow**:  
  - Before being finalized and stored, extracted data is reviewed and approved by a nurse or doctor to ensure accuracy.  

- **Voice-to-Text Input**:  
  - Doctors, nurses, or patients can fill text fields via voice input instead of typing.  
  - Supports transcription of diagnostic sessions to automatically populate patient records.  

### Current Project Structure (Sprint 0)
- `backend/` → Django backend with REST API
- `frontend/` → React + Mantine UI frontend
- `.env` → Environment variables
- `README.md` → Project documentation

<br>

## Model-View-Controller (MVC) Architecture

This project follows the **MVC (Model-View-Controller) architectural pattern**, which separates concerns into three interconnected layers:

### Architecture Diagram

```
┌────────────────────────────────────────────────────────────────┐
│                         MVC ARCHITECTURE                       │
├────────────────────────────────────────────────────────────────┤
│                                            │                   │
│  FRONTEND (React + Mantine UI)             │ BACKEND (Django)  │
│  ═══════════════════════════════           │ ═════════════════ │
│                                            │                   │
│  ┌──────────────────────────────┐          │ ┌─────────────┐   │
│  │        VIEW (React UI)       │          │ │ CONTROLLER  │   │
│  │  - User Interface Components │   HTTP/  │ │ (API Views) │   │
│  │    - App.jsx (App Shell)     │   JSON   │ │  Endpoints  │   │
│  │    - Home.jsx (Page)         │ ◄──────► │ └──────┬──────┘   │
│  │  - Mantine UI Components     │          │        │          │
│  │  - Local React State         │          │        │          │
│  │  - API Calls (Axios)         │          │        │ Query    │
│  └──────────────────────────────┘          │        │          │
│                                            │ ┌──────▼──────┐   │
│                                            │ │    MODEL    │   │
│                                            │ │(Django ORM +│   │
│                                            │ │ PostgreSQL) │   │
│                                            │ │ - Users     │   │
│                                            │ │ - Documents │   │
│                                            │ │ - Med Data  │   │
│                                            │ └─────────────┘   │
│                                            │                   │
│  PORT: 3000 (Dev)                          │ PORT: 8000 (Dev)  │
│                                            │                   │
└────────────────────────────────────────────────────────────────┘
```

### How MVC Works in This Project

#### 1. **Model (Database Layer)**
- **Location**: `backend/api/models/` (Django ORM)
- **Database**: PostgreSQL
- **Django Integration**: Django ORM models define the data structure
- **Responsibility**: Store and retrieve patient data, documents, sessions, etc.

#### 2. **View (Presentation Layer)**
- **Location**: `frontend/src/` (React components)
- **Tech**: React 19 + Mantine UI
- **Responsibility**: Display data to users, capture user input, manage UI state
- **Related Files**:
  - `App.jsx` → Root component with routing
  - `pages/Home.jsx` → Page components
  - `components/` → Reusable UI components
  - `services/` → API integration (Axios)

#### 3. **Controller (Application Logic)**
- **Location**: `backend/api/views/` (Django REST Framework views)
- **Tech**: Django views and DRF serializers
- **Responsibility**: Handle HTTP requests, process business logic, communicate with database
- **Related Files**:
  - `backend/api/views/views.py` → API endpoints and request handlers
  - `backend/api/urls.py` → Route definitions

### MVC Example: Healthcheck Endpoint

This demonstrates how data flows through the MVC architecture:

```
USER INTERACTION (VIEW)
│
├─ User loads frontend at http://localhost:3000
│
├─ React App.jsx renders Home.jsx component
  │
  ├─React Home.jsx component calls healthcheck endpoint
      │
      ├─ HTTP GET Request to http://localhost:8000/api/healthcheck/
      │  (via Axios in services/)
      │
      ▼
  CONTROLLER (REQUEST HANDLING)
      │
      ├─ Django URL router receives request at /api/healthcheck/
      ├─ Routes to api/views/views.py health_check() function
      ├─ View validates request
      ├─ Calls business logic if needed
      ├─ Calls database logic if needed 
          ├─ (where Django ORM will interact with PostgreSQL)
      │
      ├─ Returns JSON response:
      │   {
      │      "status": "ok",
      │      "message": "Backend connected successfully"
      │   }
      │
      ▼
  RESPONSE BACK TO VIEW
      │
      ├─ Frontend receives JSON response
      ├─ React re-renders component with new data
      ├─ User sees "Status: ok" displayed in UI
```

For Sprint 0, we've established this basic MVC connectivity with a minimal example

**Locations of code for this example data flow:**
- **View**: React component at `frontend/src/pages/Home.jsx`
- **Controller**: Django REST API endpoint at `backend/api/views/views.py: health_check()`
- **Model**: Django models structure in `backend/api/models/models.py`
- **Communication**: Frontend makes HTTP request to backend via Axios in `frontend/src/services/`

**How to see it working:**
1. Start backend:
   ```bash
   cd backend
   python manage.py runserver
   ```

2. In another terminal, start frontend:
   ```bash
   cd frontend
   npm run dev
   ```

3. Visit http://localhost:3000
4. Frontend will automatically call `/api/healthcheck/` endpoint
5. You'll see the response rendered on the page

This conforms to the complete MVC cycle: **UI → Request → Server Processing → Database → Response → Display**.

As the project grows, we'll add more MVC components following this same MVC pattern to maintain clean architecture and separation of concerns.

<br>

## Installation Instructions
### Prerequisites

Assuming the following software is installed on the local machine:
- Python 3.11+
- Django 5.2+
- Node.js 20+
- PostgreSQL 15+  
- Git
- pip

Below are the steps to set up the development environment for both frontend and backend. Please follow them in order.

### Frontend Setup
1. Navigate to the frontend directory:
    ```bash
    cd frontend
    ```

2. Install Node dependencies:
    ```bash
    npm install
    ```

3. Create a .env file based on .env.example:
    ```bash
    cp .env.example .env
    ```

4. Run the dev server (http://localhost:3000):
    ```bash
    npm run dev
    ```

### Database Setup
Each teammate currently requires a local PostgreSQL database for development.
1. Install PostgreSQL locally (App is recommended).

2. Create a database named `appstorage` (may be changed later):
   - Using psql CLI: `CREATE DATABASE appstorage;`
  
### Backend Setup
(Assuming database setup is completed)

1. In root directory, create and activate a Python virtual environment:
    ```bash
    python -m venv venv
    source venv/bin/activate   # Linux/macOS
    venv\Scripts\activate      # Windows
    ```

2. From root directory, install Python dependencies:
    ```bash
    pip install -r requirements.txt
    ```

3. Navigate to the backend directory:
    ```bash
    cd backend
    ```

4. Create a .env file based on .env.example:
    ```bash
    cp .env.example .env
    ```
    Update your postgres password in this file.

5. Make migrations (run whenever new models are added):
   (assuming database has been set up)
    ```bash
    python manage.py makemigrations
    ```

6. Apply migrations (run whenever there are new migrations):
   (assuming database has been set up)
    ```bash
    python manage.py migrate
    ```

7. Run the backend server (http://localhost:8000):
    ```bash
    python manage.py runserver
    ```

<br> 

## Contribution Guidelines

## CI Pipeline (GitHub Actions)

This project now includes a CI workflow at `.github/workflows/ci.yml`.

### What CI Runs
- **Frontend job**
  - Installs dependencies in `frontend/`
  - Runs `npm run test:coverage`
  - Uploads `frontend/coverage` as an artifact

- **Backend job**
  - Starts a PostgreSQL service container
  - Installs dependencies in `backend/`
  - Runs Django tests with coverage:
    - `python -m coverage run manage.py test`
    - `python -m coverage report`
    - `python -m coverage xml -o coverage.xml`
  - Uploads `backend/coverage.xml` as an artifact

### Triggers
- On every push to any branch
- On every pull request

### Where to View Results
1. Open your GitHub repository.
2. Go to **Actions**.
3. Select the latest **CI** run.
4. Open each job (`Frontend Tests`, `Backend Tests`) for logs and artifacts.

### Branch Protection (Recommended)
To require CI before merge:
1. Open GitHub **Settings** → **Branches**.
2. Create (or edit) a branch protection rule for `main`.
3. Enable **Require a pull request before merging**.
4. Enable **Require status checks to pass before merging**.
5. Select CI checks from this workflow (`Frontend Tests` and `Backend Tests`, or `CI / Frontend Tests` and `CI / Backend Tests` depending on GitHub display).
6. Save the rule.

### Ticketing Tools
- Use **Jira** for issue tracking
  - Create tickets for tasks, bugs, and features
  - Enable Jira-GitHub integration for automatic linking
- Each ticket should at least have the following:
  - Clear title and description
  - Priority
  - Status (To Do / In Progress / Done)
  - Linked to relevant branches, commits, and PRs

### Branching Strategy
We follow Git Flow:
- `main` → production-ready code
- `develop` → integration branch for features
- `feature/<name>` → individual feature branches
- `release/<version>` → preparation for a new production release
- `hotfix/<name>` → critical fixes

Branch name contains Jira ticket ID to allow automatic linking:
  - `feature/PROJ-123-add-login`
  - `bugfix/PROJ-456-fix-crash`

### Commit Guidelines
General commit message structure: <br>
```
<JIRA-Issue-ID> <type>: <short description>

Optional longer explanation in the body...
```

Use conventional commit `<type>`:
- `feat:` → new feature
- `fix:` → bug fix
- `docs:` → documentation
- `style:` → formatting, styling
- `refactor:` → code changes without feature addition
- `test:` → adding or updating tests
- `chore:` → maintenance tasks
- ... (see https://www.conventionalcommits.org/en/v1.0.0/ for details)

Commit message should:
- Use imperative mood:
  - `add login feature`
  - `fix crash on startup`
- Reference Jira ticket IDs when applicable:
  - `PROJ-123 fix: handle missing JWT token`

### Pull Request Workflow
1. Branch from `develop`.
2. Push commits to the new branch.
3. Open a PR against `develop`.
   1. PR title should reference Jira ticket ID and summarize changes.
      - `PROJ-123: Implement user login flow`
4. In the PR description, include:
   1. Short summary of changes
   2. A Link to the Jira ticket
   3. Testing steps
   4. Any relevant screenshots or documentation.
5. Add 1 or more reviewers for code review.
6. Merge only after approvals and passing mandatory tests.