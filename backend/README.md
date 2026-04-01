## Tech Stack

- Django 5.x
- Django REST Framework (DRF)
- PostgreSQL
- Simple JWT (authentication-ready)
- django-cors-headers
- python-decouple (environment variable management)


## What Is Set Up

- Django project initialized using standard Django CLI
- API app (`api/` folder) for all future backend endpoints
- PostgreSQL database configuration (using environment variables)
  - in `settings.py`
- CORS enabled for frontend-backend communication
- A single Healthcheck API endpoint to verify connectivity
  - in `api/urls.py` and `api/views/views.py`
- Examples of inserting/retrieving data from the database
  - in `api/views/views.py` and `api/models/models.py`
- JWT authentication configured (not yet used anywhere)
  - in `settings.py`
- Folder `services/` for future business logic (e.g., OCR, NLP)

### Existing API Endpoint
- `GET /api/healthcheck/` → Used by the frontend Home page to confirm successful
frontend–backend communication.
- Lives in `api/urls.py` and `api/views/views.py`
- Example response:
    ```json
    {
        "status": "ok",
        "message": "Backend connected successfully"
    }
    ```

### Notes
- Database must exist before running migrations!!!
- Do NOT commit .env files
- All new endpoints should live inside the api app/folder
- Further instructions in the main README.md file

## Backend Docker CI (GitHub Actions)

The workflow at `.github/workflows/backend-docker.yml` automatically builds and pushes the backend Docker image to Docker Hub when code is pushed to the `main` branch.

### Required GitHub repository secrets

- `DOCKERHUB_USERNAME`: your Docker Hub username
- `DOCKERHUB_TOKEN`: Docker Hub access token (not your password)

### Published image

- `${DOCKERHUB_USERNAME}/githappens-backend:latest`