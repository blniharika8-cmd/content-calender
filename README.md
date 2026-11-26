# ContentFlow — Content Calendar Management System

ContentFlow is a full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) Content Calendar Management System built with Tailwind CSS, JWT authentication, and Lucide icons. It helps creators and teams plan, preview, schedule, and manage social media posts across Instagram, Facebook, LinkedIn, X (Twitter), and YouTube.

## Features

- **JWT & bcrypt Authentication:** Secure user registration, login, logout, password hashing, and per-user data isolation.
- **SaaS Dashboard:** Live MongoDB-backed metrics for Scheduled, Published, Draft, and Pending posts, plus Upcoming Scheduled Posts, Recent Activity, and Content Performance Overview.
- **Interactive Content Calendar:** Monthly, Weekly, and Daily views with status color coding, platform filtering, click-date-to-create, and inline edit/delete actions.
- **Post Management & Filters:** Dedicated Posts page with status tabs, keyword search (title, caption, hashtags), platform filters, and sorting.
- **Rich Post Editor & Live Preview:** Platform selector with icons, image upload with instant preview, hashtag parsing, form validation, and live social post preview before saving.
- **Responsive UI:** Collapsible sidebar drawer for mobile and full workspace layout for desktop.

## Project Structure

```text
content-calender/
├── backend/
│   ├── config/          # MongoDB connection setup
│   ├── controllers/     # Auth and post route handlers
│   ├── middleware/      # JWT protection, Multer image upload, error handling
│   ├── models/          # Mongoose User and Post schemas
│   ├── routes/          # Express API routers
│   ├── tests/           # Automated Node test suite
│   ├── uploads/         # Uploaded post images (gitignored)
│   ├── app.js           # Express app configuration
│   └── server.js        # Server entrypoint
├── frontend/
│   ├── src/
│   │   ├── api/         # Fetch client & media URL helper
│   │   ├── components/  # Reusable UI, CalendarGrid, PostFormModal, PostPreview
│   │   ├── constants/   # Platform & status metadata
│   │   ├── context/     # AuthContext and ToastContext
│   │   └── pages/       # AuthPage, DashboardPage, CalendarPage, PostsPage
│   └── vite.config.js   # Vite dev proxy for /api and /uploads
├── .gitignore
└── README.md
```

## Prerequisites

- **Node.js** 18+ and **npm**
- **MongoDB** (local MongoDB Community Server or a free MongoDB Atlas cluster)

## Environment Variables

### Backend (`backend/.env`)

Copy `backend/.env.example` to `backend/.env`:

| Variable | Description | Example |
| --- | --- | --- |
| `PORT` | Backend HTTP port | `5000` |
| `MONGO_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/content_calendar` |
| `JWT_SECRET` | Secret key for signing JWTs | `your_long_random_secret_key` |
| `JWT_EXPIRES_IN` | JWT expiration window | `7d` |
| `CLIENT_URL` | Allowed frontend origin(s) for CORS | `http://localhost:5173` |

### Frontend (`frontend/.env`, optional for local dev)

Vite proxies `/api` and `/uploads` to `http://localhost:5000` automatically in development. For custom API origins or production builds, copy `frontend/.env.example` to `frontend/.env`:

| Variable | Description | Example |
| --- | --- | --- |
| `VITE_API_URL` | Base URL of the backend API | `http://localhost:5000/api` |

## Installation & Running Locally

1. **Install backend dependencies and configure environment:**

   ```sh
   cd backend
   npm install
   cp .env.example .env
   ```

   Edit `backend/.env` and set `MONGO_URI` and `JWT_SECRET`.

2. **Install frontend dependencies:**

   ```sh
   cd ../frontend
   npm install
   ```

3. **Start the backend server (Terminal 1):**

   ```sh
   cd backend
   npm run dev
   ```

4. **Start the frontend dev server (Terminal 2):**

   ```sh
   cd frontend
   npm run dev
   ```

   Open `http://localhost:5173` in your browser.

## Running Backend Tests

The backend includes automated integration tests using Node's built-in test runner and `mongodb-memory-server`:

```sh
cd backend
npm test
```

## API Endpoints

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Check API & MongoDB connection |
| `POST` | `/api/auth/register` | Public | Register a new user |
| `POST` | `/api/auth/login` | Public | Authenticate user & get JWT |
| `GET` | `/api/auth/me` | Bearer | Get current user profile |
| `GET` | `/api/posts/stats` | Bearer | Dashboard counts, platform breakdown, upcoming, activity |
| `GET` | `/api/posts` | Bearer | List/filter posts (`status`, `platform`, `search`, `sort`) |
| `GET` | `/api/posts/:id` | Bearer | Get single post owned by user |
| `POST` | `/api/posts` | Bearer | Create post (`multipart/form-data` or JSON) |
| `PUT` | `/api/posts/:id` | Bearer | Update post (`multipart/form-data` or JSON) |
| `DELETE` | `/api/posts/:id` | Bearer | Delete post & attached image |

## Deployment

- **Database (MongoDB Atlas):** Create a free cluster, add a database user, allow network access, and copy the connection string into `MONGO_URI`.
- **Backend (Render / Railway):** Deploy `backend/` as a Node web service (`npm install`, start command `npm start`) with `MONGO_URI`, `JWT_SECRET`, and `CLIENT_URL` set to your deployed frontend URL.
- **Frontend (Vercel / Netlify):** Deploy `frontend/` (`npm run build`, output directory `dist`) with `VITE_API_URL=https://your-backend-url.onrender.com/api`.
