## Tech Stack

- React 19+
- Vite
- Mantine UI
- React Router
- Axios (for API calls / backend communication)
- JavaScript (ES Modules)


## What Is Set Up

- React project initialized with Vite
- Mantine UI configured as the primary component library
  - No CSS set up
- Axios set up for making API calls to the backend
  - example usage in `Home.jsx` line 15
- Routing set up using React Router
- Environment-based API configuration (with .env files)
- Home page that calls the backend healthcheck endpoint
  - in `Home.jsx` and `App.jsx`

### Existing Functionality

- On page load, the Home page calls the backend:
`GET /api/healthcheck/`

- Displays backend status and message to confirm connectivity