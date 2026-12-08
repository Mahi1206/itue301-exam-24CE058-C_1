# MediSlot Clinic Appointment Booking System (ITUE301 · Set B)

- **Course**: ITUE301: Advanced Web Development Frameworks (Open-Book Practical Examination)
- **Repository**: `itue301-exam-24CE058-C_1` (`https://github.com/Mahi1206/itue301-exam-24CE058-C_1.git`)
- **Roll Number**: `24CE058` | **Batch**: `C_1`
- **Tech Stack**: React (Vite) + Express.js + MongoDB (Mongoose) + `jsonwebtoken` + `bcrypt` + `node-cache` + Node.js `EventEmitter`

---

## Folder Structure

```text
├── backend/                  # Express.js REST API, Mongoose models, caching & events
│   ├── config/db.js          # MongoDB connection via MONGO_URI
│   ├── events/               # Custom EventEmitter subclass
│   ├── listeners/            # Asynchronous 2s SMS reminder listener
│   ├── middleware/           # requestLogger, authGuard, authorize, validateAppointment, 404 & errorHandler
│   ├── models/               # User, Doctor, Appointment schemas
│   ├── routes/               # authRoutes, doctorRoutes, appointmentRoutes
│   ├── utils/                # Shared constants & node-cache instance
│   ├── seed.js               # Seeds 4 doctors (1 unavailable) + demo accounts
│   ├── server.js             # Express entry point
│   └── .env.example
├── frontend/                 # React (Vite) single-page application
│   ├── src/
│   │   ├── components/       # AppointmentCard, NavBar, ProtectedRoute
│   │   ├── context/          # AuthContext ({ user, token, role, login, logout })
│   │   └── pages/            # LoginPage, BookAppointmentPage, MyAppointmentsPage, DoctorPanel (lazy)
│   └── .env.example
├── .env.example
├── .gitignore
└── README.md
```

---

## MongoDB Setup Steps

1. Ensure MongoDB Server is running locally on `127.0.0.1:27017` (or provide an Atlas connection string).
2. Create `backend/.env` from `backend/.env.example`:
   ```env
   MONGO_URI=mongodb://127.0.0.1:27017/medislot
   JWT_SECRET=your_super_secret_jwt_key_here
   PORT=5000
   ```
3. Seed initial doctors (4 doctors, including 1 with `isAvailable: false`) and demo accounts:
   ```bash
   cd backend
   npm install
   npm run seed
   ```
   Seeded demo credentials:
   - **Patient**: `patient@medislot.com` / `Patient@123`
   - **Doctor**: `doctor@medislot.com` / `Doctor@123`

---

## Backend Run Instructions

```bash
cd backend
npm install
npm start
# or directly:
node server.js
```

The API listens on `http://localhost:5000` with endpoints mounted at `/api/v1/`.

### API Endpoints (`/api/v1/`)

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/v1/auth/register` | Public | Register a patient (`bcrypt` hash, role forced to `patient`) |
| `POST` | `/api/v1/auth/login` | Public | Authenticate user and issue `1h` JWT (`{ id, role }`) |
| `GET` | `/api/v1/doctors` | Public | List doctors with fees (`node-cache` 60s TTL, `X-Cache` header) |
| `PATCH` | `/api/v1/doctors/:id` | Doctor | Toggle `isAvailable` and invalidate `doctors:all` cache |
| `POST` | `/api/v1/appointments` | Patient | Validate & book slot, compute fee on server, emit `appointment-booked` |
| `GET` | `/api/v1/appointments` | Doctor | List all clinic appointments for Doctor Panel queue |
| `GET` | `/api/v1/appointments/my` | Patient | List logged-in patient's appointments sorted newest first |
| `PATCH` | `/api/v1/appointments/:id/cancel` | Owner only | Cancel a `booked` appointment (`403` if not owner) |
| `PATCH` | `/api/v1/appointments/:id/status` | Doctor | Advance status (`booked → checked-in → in-consultation → completed`) |

---

## Frontend Run Instructions

1. Create `frontend/.env` from `frontend/.env.example`:
   ```env
   VITE_API_URL=http://localhost:5000/api/v1
   ```
2. Install dependencies and start the Vite dev server:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
3. Build for production:
   ```bash
   npm run build
   ```

---

## Richardson Maturity Model (Task 3)

MediSlot reaches **Level 2** of the Richardson Maturity Model because it organizes endpoints around distinct resource URIs (`/api/v1/doctors`, `/api/v1/appointments`) and applies standard HTTP verbs (`GET`, `POST`, `PATCH`) together with semantic HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not reach Level 3 because JSON responses do not embed HATEOAS hypermedia links describing available next state transitions.

---

## Lazy Loading Bundle Size Comparison (Task 2)

Measured from `npm run build` (`vite build`) in `frontend/`:

| Build Stage | Main JS Bundle | Gzipped Size | `DoctorPanel` Separate Chunk |
| --- | --- | --- | --- |
| Before `React.lazy` (static import) | `278.27 kB` (`dist/assets/index-BgLUv23c.js`) | `87.64 kB` | None (bundled in main JS) |
| After `React.lazy` + `Suspense` | `282.00 kB` (`dist/assets/index-C_bPJ8dw.js`) | `88.71 kB` | `7.01 kB` (`dist/assets/DoctorPanel-B2ri2qb8.js`, gzip `2.35 kB`) |

---

## Doctor List Cache Response-Time Comparison (Task 5)

Measured against `GET /api/v1/doctors` (`X-Cache: MISS` vs `X-Cache: HIT`):

| Request # | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
| --- | --- | --- |
| 1 | `144.41` | `1.47` |
| 2 | `35.19` | `11.28` |
| 3 | `13.44` | `1.27` |
| **Average** | **`64.35 ms`** | **`4.67 ms`** |

Cached responses (`X-Cache: HIT`) averaged `4.67 ms` compared to `64.35 ms` on cache misses—over 13x faster—because serving doctor records directly from in-memory `node-cache` avoids MongoDB query round-trips and document deserialization.

---

## Scaling Analysis (Task 5)

Running 3 backend instances behind a load balancer breaks stateful in-memory assumptions: each instance maintains an isolated `node-cache` (so `PATCH /doctors/:id` invalidates only one instance's cache while the other two serve stale availability), an isolated in-process `EventEmitter` (so pending background SMS reminders are lost if that instance restarts), and a non-atomic `findOne` slot-clash check (allowing two concurrent requests on different instances to pass simultaneously and double-book the same slot). To preserve stateless service design, replace `node-cache` with a shared distributed cache such as Redis, replace the in-process `EventEmitter` with a durable message queue/broker (e.g., Redis Pub/Sub, BullMQ, or RabbitMQ) consumed by worker processes, and enforce slot uniqueness in MongoDB with a partial unique index on `{ doctorId, date, timeSlot }` where `status != 'cancelled'` (or multi-document transactions).

---

## Report Screenshot Checklist (`24CE058_SetB_Report.pdf`)

1. `MyAppointmentsPage` showing `AppointmentCard`s with coloured status badges and both filters (`Status` & `Visit Type`).
2. Postman showing `POST /api/v1/appointments` returning `201`.
3. Postman showing `409` response for a double-booked slot (plus at least one mapped Mongoose error such as `400` ValidationError / `CastError` or `409` duplicate email).
4. `npm run build` output showing the separate `DoctorPanel` chunk and DevTools Network tab (Slow 3G) showing the chunk downloading only when `/doctor` is opened.
5. Postman response headers showing `X-Cache: MISS` then `X-Cache: HIT`.
6. Backend console logs showing `[POST] [/api/v1/appointments] [201]` logged before `[REMINDER] done`.
7. MongoDB Compass showing a saved `Appointment` document.
