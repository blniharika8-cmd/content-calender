# ContentFlow

Plan smarter. Create consistently. ContentFlow is a small-team content planning app with a status board, monthly calendar, and overlap detection for planned posts on the same channel and date.

## Requirements

- Node.js 18 or newer and npm
- MongoDB running locally or a MongoDB Atlas connection string

## Setup

1. Install server dependencies:

   ```sh
   cd server
   npm install
   ```

2. Copy `server/.env.example` to `server/.env` and set `MONGO_URI` to your own MongoDB connection string. The application does not include a database URI. Set `CLIENT_URL` to the client origin if it differs from `http://localhost:5173`.

3. Install client dependencies in a second terminal:

   ```sh
   cd client
   npm install
   ```

   Optionally copy `client/.env.example` to `client/.env` and update `VITE_API_URL` if your API runs somewhere other than `http://localhost:5000/api`.

## Run locally

Start the API from the `server` directory:

```sh
npm run dev
```

Start the Vite client from the `client` directory in another terminal:

```sh
npm run dev
```

Open the URL Vite prints (normally `http://localhost:5173`). The API listens on port `5000` by default. To use a different API URL, set `VITE_API_URL` in `client/.env` (for example, `VITE_API_URL=http://localhost:5000/api`).

## API endpoints

All post endpoints are under `/api/posts`.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Check API and database connection |
| GET | `/api/posts` | List posts |
| GET | `/api/posts/conflicts` | List groups of overlapping posts |
| POST | `/api/posts` | Create a post as draft |
| PUT | `/api/posts/:id` | Update post details without changing its status |
| PATCH | `/api/posts/:id/status` | Move one step forward or backward through statuses |
| DELETE | `/api/posts/:id` | Delete a post |

Overlapping posts share a channel and planned date and are not published. POST and PUT respond with `409` and the conflicting posts unless `allowOverlap: true` is sent. The status endpoint applies the same check when a published post is moved back into a planned state.

## Deployment

1. **MongoDB Atlas:** Create a cluster and database user, configure network access for the deployed API, then copy the connection string into the server's `MONGO_URI` environment variable.
2. **Render (server):** Create a Web Service from the repository, set the root directory to `server`, build command to `npm install`, and start command to `npm start`. Add `MONGO_URI` and set `CLIENT_URL` to the deployed Vercel client origin. Set `PORT` only if Render requires an explicit value; the server uses the platform-provided port.
3. **Vercel (client):** Import the repository, set the root directory to `client`, and set `VITE_API_URL` to the deployed Render API URL followed by `/api` (for example, `https://your-service.onrender.com/api`). Deploy the client.

For local development, the client uses `http://localhost:5000/api` when `VITE_API_URL` is not set.
