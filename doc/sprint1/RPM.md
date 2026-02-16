# Release Plan: Sprint 1

**Release Name:** `< Sprint 1 Release >`  
**Date:** February 15, 2026  
**Status:** Initial Skeleton & MVP

---

## Release Objectives
The primary goal of Sprint 1 is to establish the core architecture and provide a functional Proof of Concept (PoC) for the user authentication flow and OCR capabilities.

### Specific Goals
* **Application Skeleton:** Establish routing and backend service architecture (Django + React).
* **Auth Flow:** Basic implementation of role-based login and registration.
* **UI Foundation:** Create dashboard skeletons for **Patient**, **Doctor**, and **Nurse** roles.
* **OCR Integration:** Initial implementation of image-to-text processing.

### Metrics for Measurement
| Feature | Success Metric (KPI) |
| :--- | :--- |
| **Authentication** | Users can register/login for all 3 types (Nurse, Doctor, Patient) with correct redirection. |
| **Dashboard UI** | UI matches Figma prototypes; response time is sub-2 seconds for visual cues. |
| **Navigation** | Routing correctly handles tab switching without state loss. |
| **OCR Component** | Users can successfully upload a file and see a text output saved to their profile. |

---

## Release Scope

### Included Features
- [x] **Login UI & Functionality:** Authenticated access control to dashboards.
- [x] **Registration System:** Role-based signup validating email and account type.
- [x] **Role-Based Dashboards:**
    - **Nurse:** Access point for shift to-do lists and intake records.
    - **Doctor:** Access point for patient queues and clinical notes.
    - **Patient:** Basic landing page placeholder for future implementation.
- [x] **OCR Document Scanning:** Image upload drop-box utilizing Tesseract for conversion.

### Excluded Features
* **Live Database Fetching for UI:** Most UI components currently use mock data/static structures due to Sprint 1 time constraints.
* **Advanced OCR Filtering:** Refining text output from the OCR is deferred to Sprint 2.

### Bug Fixes
* *None:* Initial release (no legacy bugs from previous sprints).

### Non-Functional Requirements
* **Sprint 1 Focus:** Focus is strictly on functional parity; performance and high-load security testing are scheduled for later sprints.

---

##  Dependencies and Limitations
* **Local Tesseract:** Requires Tesseract OCR engine installed on the local machine and `PyTesseract` python wrapper configured.
* **Environmental Variables:** Requires a `.env` file for `VITE_API_URL` to connect React to the Django backend.

---

## Deployment & Verification (Organizational Context)

### Detailed Deployment Instructions
1.  **Task Management:** Tasks are tracked and allocated via **JIRA**.
2.  **Communication:** Daily standups and Slack-based coordination to minimize merge conflicts on shared frontend components.
3.  **CI/CD:** Ensure all migrations are applied to the PostgreSQL instance before starting the server.

### Post Implementation Verification (PIV)
1.  Verify registration for each role (`Nurse`, `Doctor`, `Patient`).
2.  Confirm that `Doctor` login does **not** allow access to `Nurse` routes.
3.  Upload a `.png` or `.jpg` medical form to the OCR component and verify text feedback.

### Post Deployment Monitoring
* Collect team feedback on UI usability and responsiveness.
* Monitor Django logs for any `IntegrityErrors` during the registration process.

### Roll Back Strategy
* **Git Fallback:** In the event of a catastrophic failure, the team will revert to the last stable commit on the `dev` branch.
