# JobTrack

JobTrack is a MERN job-application tracker. It gives job seekers one place to record applications, keep their status up to date, and see an overview of their search.

## Problem and objectives

Managing a job search across spreadsheets, email, and personal notes makes it easy to lose track of applications and follow-ups. JobTrack aims to:

- Keep application details and status in one dashboard.
- Make it easy to review progress and find applications by company or role.
- Keep each user’s applications private to their account.

## Technologies

- **MongoDB** with **Mongoose** for persistence and schema validation.
- **Express.js** and **Node.js** for the REST API.
- **React** with **Vite** for the web application.
- **React Router** for page navigation and protected routes.
- **Axios** for API requests.
- **Recharts** for the dashboard pipeline chart.
- **lucide-react** for interface icons.
- **bcryptjs** for password hashing and **jsonwebtoken** for authentication.

## Implemented features

- User registration and login with input validation.
- Password hashing and JWT-based API authentication.
- A minimum 32-byte `JWT_SECRET` requirement, checked before the backend connects to MongoDB.
- A responsive dashboard with application counts for total, Applied, Interview, Selected, and Rejected.
- Create, view, update, and delete job applications.
- Search applications by company or role and filter by status.
- User-scoped application data: job endpoints require a bearer token and only operate on the authenticated user’s records.
- Loading indicators, validation feedback, empty states, and API error messages.
- Logout and protected dashboard navigation.
- A backend health endpoint at `GET /api/health`.

The frontend keeps its JWT in `sessionStorage` and attaches it to protected API requests. The current backend returns JWTs in JSON and does not issue HttpOnly cookies, so the token is accessible to same-origin JavaScript and is not protected from an XSS vulnerability.

## Application Screenshots

### Account access

**Sign up**

![Sign up page](screenshots/signup-page.png)

**Sign in**

![Sign in page](screenshots/signin-page.png)

### Dashboard

**Application dashboard**

![Application dashboard](screenshots/dashboard.png)

**Dashboard alternate capture**

![Alternate dashboard capture](screenshots/dashboard1.png)

**Dashboard statistics**

![Dashboard statistics](screenshots/dashboard-statistics.png)

**Job applications list**

![Job applications list](screenshots/job-applications-list.png)

### Application management

**Add a job application**

![Add job application](screenshots/add-job-application.png)

**Edit a job application**

![Edit job application](screenshots/edit-job-application.png)

**Delete confirmation**

![Delete job application confirmation](screenshots/delete-job-application.png)

### Search and filters

**Search by company or role**

![Search applications](screenshots/search.png)

**Filter applications by status**

![Status filter](screenshots/filter.png)

**Additional status filter captures**

![Status filter capture 2](screenshots/filter(2).png)

![Status filter capture 3](screenshots/filter(3).png)

![Status filter capture 4](screenshots/filter(4).png)

## Project structure

```text
JobTrack/
├── backend/
│   ├── config/
│   │   ├── db.js
│   │   └── jwtSecret.js
│   ├── controllers/
│   │   ├── authController.js
│   │   └── jobController.js
│   ├── middleware/
│   │   └── authMiddleware.js
│   ├── models/
│   │   ├── JobApplication.js
│   │   └── User.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   └── jobRoutes.js
│   ├── tests/
│   │   ├── auth.test.js
│   │   └── jobs.test.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── public/
│   │   ├── favicon.svg
│   │   └── icons.svg
│   ├── src/
│   │   ├── api/
│   │   │   └── client.js
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── ApplicationDialog.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── context/
│   │   │   ├── AuthContext.js
│   │   │   ├── AuthProvider.jsx
│   │   │   └── useAuth.js
│   │   ├── pages/
│   │   │   ├── DashboardPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   └── RegisterPage.jsx
│   │   ├── App.css
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── eslint.config.js
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
└── .gitignore
```

`node_modules`, build output, and local `.env` files are omitted from this tree. The repository has separate package manifests for the backend and frontend; run their commands from their respective folders.

## Windows setup

### Prerequisites

- Node.js and npm.
- MongoDB Community Server running locally, or a MongoDB connection URI you can use.
- PowerShell.

### Install dependencies and configure the backend

From the project root:

```powershell
cd C:\Users\abc\JobTrack\backend
npm ci
```

If `backend\.env` does not already exist, copy the safe example:

```powershell
Copy-Item .env.example .env
```

Edit `backend\.env` with your local MongoDB URI and a private JWT secret. The example contains placeholders only:

```dotenv
PORT=5000
MONGO_URI=mongodb://localhost:27017/jobtrack
JWT_SECRET=replace-with-a-long-random-secret
```

Generate a random secret locally in PowerShell with:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Put the generated value in `JWT_SECRET`; it must be at least 32 bytes. Do not commit `backend\.env` or share its contents. The root `.gitignore` excludes `.env` files.

### Install frontend dependencies

Open another PowerShell terminal:

```powershell
cd C:\Users\abc\JobTrack\frontend
npm ci
```

## Start the application

Start MongoDB first. In one terminal, start the backend:

```powershell
cd C:\Users\abc\JobTrack\backend
npm run dev
```

The backend listens on port `5000` by default. For a non-development start, use `npm start`.

In another terminal, start the frontend:

```powershell
cd C:\Users\abc\JobTrack\frontend
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`). The frontend API client is configured for `http://localhost:5000`.

## API endpoints

Authentication endpoints do not require a bearer token:

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/auth/register` | Register with `name`, `email`, and `password`. |
| `POST` | `/api/auth/login` | Log in with `email` and `password`. |
| `GET` | `/api/health` | Check whether the backend is responding. |

All job-application endpoints require `Authorization: Bearer <JWT>`:

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/jobs` | Create an application. |
| `GET` | `/api/jobs` | List the authenticated user’s applications. |
| `GET` | `/api/jobs/:id` | Get one of the authenticated user’s applications. |
| `PUT` | `/api/jobs/:id` | Update one of the authenticated user’s applications. |
| `DELETE` | `/api/jobs/:id` | Delete one of the authenticated user’s applications. |

`GET /api/jobs` supports optional `search` and `status` query parameters. Search matches company or role; status may be `Applied`, `Interview`, `Selected`, or `Rejected`. For example:

```text
GET /api/jobs?search=designer&status=Interview
```

Job applications use `company`, `role`, `location`, `applicationDate`, `status`, `interviewDate`, and `notes`. Company and role are required; application date and status default to the current date and `Applied`.

## Tests and checks

Backend tests use Node’s built-in test runner and connect to MongoDB using `MONGO_TEST_URI`. Use a separate test database; do not point it at the application database. From the project root in PowerShell:

```powershell
$env:MONGO_TEST_URI = "mongodb://localhost:27017/jobtrack_test"
npm --prefix backend test
```

To clear the test URI from the current PowerShell session afterward:

```powershell
Remove-Item Env:\MONGO_TEST_URI
```

The backend tests cover JWT secret validation, authentication, job CRUD, filtering, validation, and user-data isolation. Frontend lint and production-build checks are available:

```powershell
npm --prefix frontend run lint
npm --prefix frontend run build
```

## Future enhancements

- HttpOnly, secure-cookie authentication and token refresh support.
- Password reset and email verification.
- Pagination and sorting for large application lists.
- Reminders, calendar integration, and follow-up tracking.
- More automated frontend and end-to-end tests.
- Deployment configuration and CI/CD.
