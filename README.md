# NoteNest

**A quieter place for your thoughts.**

NoteNest is a private, account-based notes app built with React, Vite, Tailwind CSS, DaisyUI, Express, MongoDB, and Supabase Auth.

## Features

- Google and GitHub OAuth through Supabase Auth
- Email/password sign-up, sign-in, email confirmation, and password recovery
- Create, edit, search, pin, sort, and organize notes
- Categories and up to 10 tags per note
- Lightweight Markdown preview for headings, emphasis, lists, checklists, code, quotes, links, and dividers
- Automatic server sync when editing existing notes
- Local draft recovery for new notes and unsynced edits, isolated by account on the current device
- Trash, restore, permanent deletion, and empty-trash controls
- Export all active notes as JSON backup or Markdown; export an individual note as Markdown
- Responsive writing workspace with loading, empty, error, and rate-limit states
- Owner-scoped API access: the backend verifies Supabase access tokens and scopes every note operation to the authenticated account

## Live application

[Open NoteNest](https://note-nest-eight-zeta.vercel.app/)

The frontend is deployed separately from the API. The app requires its configured Supabase project, backend service, and MongoDB database to be available.

## Tech stack

**Frontend:** React, React Router, Vite, Tailwind CSS, DaisyUI, Supabase JavaScript SDK, Axios, React Hot Toast, Lucide React.

**Backend:** Node.js, Express, MongoDB, Mongoose, Supabase token verification.

## Repository layout

```text
Note-Nest/
├── frontend/                 # React + Vite application
├── backend/                  # Express API and MongoDB models
│   ├── src/
│   └── test/                 # Node test-runner tests
├── .github/workflows/        # CI checks
└── package.json              # Render backend build/start scripts
```

## Run locally

Requirements: Node.js 22.12 or newer, npm, a MongoDB database, and a Supabase project.

### 1. Configure the backend

```bash
cd backend
npm ci
```

Copy `.env.example` to `.env` and provide:

- `MONGO_URI`: MongoDB connection string
- `PORT`: optional; defaults to `5001`
- `CORS_ORIGIN`: comma-separated allowed frontend origins
- `SUPABASE_URL`: Supabase project URL
- `SUPABASE_ANON_KEY`: Supabase publishable/anon key (server-side token verification)

Start the API:

```bash
npm run dev
```

The API health endpoint is `http://localhost:5001/health`.

### 2. Configure the frontend

In a second terminal:

```bash
cd frontend
npm ci
```

Copy `.env.example` to `.env` and provide:

- `VITE_SUPABASE_URL`: the same Supabase project URL
- `VITE_SUPABASE_ANON_KEY`: the Supabase publishable/anon key
- `VITE_API_URL`: backend origin, for example `http://localhost:5001`

Start the frontend:

```bash
npm run dev
```

Open the Vite URL printed in the terminal (normally `http://localhost:5173`).

## Tests and build checks

Run backend validation tests:

```bash
cd backend
npm ci
npm test
```

Run frontend checks:

```bash
cd frontend
npm ci
npm run lint
npm run build
```

GitHub Actions runs backend tests and frontend lint/build checks for pushes and pull requests.

## Deployment

### Backend (Render)

The repository root scripts are designed for a Render service whose Root Directory is the repository root:

- Build command: `npm run build`
- Start command: `npm start`

The root build script installs backend dependencies; the root start script starts the Express API. Set the backend environment variables listed above in Render.

### Frontend (Vercel)

Set the Vercel project Root Directory to `frontend`. Configure:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_API_URL` (the public Render API origin, without a trailing slash)

Set `CORS_ORIGIN` on the backend to the exact Vercel production origin. Also add the frontend's production and preview callback URLs to the Supabase Auth URL configuration and configure the Google/GitHub OAuth providers there.

### Data and recovery

- Notes are stored in MongoDB and associated with the authenticated Supabase user ID.
- Moving a note to Trash is reversible. Permanently deleting a note or emptying Trash cannot be undone.
- Unfinished new-note drafts and unsynced edits are stored in the current browser's local storage, under an account-specific key. They are not a cross-device backup.
- Use the JSON or Markdown export controls to keep an independent copy of active notes.
- Configure and periodically verify MongoDB backups separately; export controls are not a substitute for database backups.

Do not commit secrets or put a Supabase service-role key in frontend variables.

## Security notes

The backend verifies access tokens with Supabase before serving note routes. Note queries include the authenticated owner ID, and update payloads are allow-listed so clients cannot change ownership or deletion metadata. The API also applies request-size limits, basic security headers, a per-process IP rate limit, and an explicit CORS allowlist.

The in-memory rate limiter is intended for the current single-instance deployment. A multi-instance deployment should use shared rate-limit storage. Review production environment settings and database backups before storing important personal data.

---

Built by [Prithwish Das](https://github.com/PrithwishDas101).
