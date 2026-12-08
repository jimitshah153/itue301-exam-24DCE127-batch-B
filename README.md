# MediSlot Clinic Appointment Booking System

Full-stack clinic appointment booking platform built with **React (Vite)**, **Express.js**, and **MongoDB (Mongoose)** for **ITUE301: Advanced Web Development Frameworks (Set B)**.

---

## Project Structure

```text
.
├── .env.example
├── .gitignore
├── README.md
├── backend/
│   ├── .env.example
│   ├── events/
│   │   └── appointmentEvents.js
│   ├── listeners/
│   │   └── reminderListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── requestLogger.js
│   │   └── validateAppointment.js
│   ├── models/
│   │   ├── Appointment.js
│   │   ├── Doctor.js
│   │   └── User.js
│   ├── routes/
│   │   ├── appointmentRoutes.js
│   │   ├── authRoutes.js
│   │   └── doctorRoutes.js
│   ├── utils/
│   │   └── cache.js
│   ├── package.json
│   ├── seed.js
│   └── server.js
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── components/
        │   ├── AppointmentCard.jsx
        │   ├── NavBar.jsx
        │   └── ProtectedRoute.jsx
        ├── context/
        │   └── AuthContext.jsx
        ├── pages/
        │   ├── BookAppointmentPage.jsx
        │   ├── DoctorPanel.jsx
        │   ├── LoginPage.jsx
        │   └── MyAppointmentsPage.jsx
        ├── utils/
        │   └── api.js
        ├── App.jsx
        ├── index.css
        └── main.jsx
```

---

## MongoDB Setup & Seeding

1. Start MongoDB locally on port `27017` (or use a MongoDB Atlas connection string).
2. Create `backend/.env` from `backend/.env.example`:
   ```env
   MONGO_URI=mongodb://127.0.0.1:27017/medislot
   JWT_SECRET=replace_with_a_strong_random_secret_key
   PORT=5000
   CLIENT_ORIGIN=http://localhost:5173
   ```
   *(Never commit `.env` to Git.)*
3. Seed sample doctors (including 1 unavailable doctor) and starter accounts:
   ```bash
   cd backend
   npm install
   npm run seed
   ```
   Seeded login credentials for quick testing:
   - **Patient**: `patient@medislot.com` / `Patient@123`
   - **Doctor**: `doctor@medislot.com` / `Doctor@123`

---

## Running Backend & Frontend

### 1. Start the Backend (`/backend`)
```bash
cd backend
npm install
npm start        # or: node server.js
```
The API server starts on `http://localhost:5000`.

### 2. Start the Frontend (`/frontend`)
Create `frontend/.env` from `frontend/.env.example`:
```env
VITE_API_URL=http://localhost:5000
```
Then install dependencies and start the Vite dev server:
```bash
cd frontend
npm install
npm run dev
```
The React app opens on `http://localhost:5173`.

---

## REST API Endpoints (`/api/v1`)

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Register a patient (`bcrypt` hash, role always `patient`) |
| `POST` | `/api/v1/auth/login` | Public | Verify password and issue JWT (`id`, `role`, `1h` expiry) |
| `GET` | `/api/v1/doctors` | Public | List doctors with fees (`node-cache` 60s TTL, `X-Cache`) |
| `PATCH` | `/api/v1/doctors/:id` | Doctor | Toggle `isAvailable` and invalidate `doctors:all` cache |
| `POST` | `/api/v1/appointments` | Patient | Book appointment (server-side fee & clash check + event emit) |
| `GET` | `/api/v1/appointments/my` | Patient | List logged-in patient's appointments (newest first) |
| `PATCH` | `/api/v1/appointments/:id/cancel` | Owner only | Cancel own `booked` appointment (`403` if not owner) |
| `PATCH` | `/api/v1/appointments/:id/status` | Doctor | Advance status: `booked -> checked-in -> in-consultation -> completed` |

---

## Task 3: Richardson Maturity Model Level

**Level Reached: Level 2 (HTTP Verbs + Resource URIs + Status Codes)**

The API exposes resource-oriented endpoints (`/api/v1/doctors`, `/api/v1/appointments/:id/cancel`) using distinct HTTP methods (`GET`, `POST`, `PATCH`) rather than tunneling actions through a single POST endpoint. It also returns semantically accurate HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`), while stopping short of Level 3 since responses do not embed HATEOAS hypermedia links.

---

## Task 2: Lazy Loading Bundle Size Comparison

Measured with `npm run build` (`vite build`) before and after applying `React.lazy` + `Suspense` to `DoctorPanel`:

| Build Configuration | Main JS Bundle (`dist/assets/index-*.js`) | Gzip Size | Lazy Chunk (`DoctorPanel`) |
| :--- | :--- | :--- | :--- |
| Before lazy loading (static import) | `180.29 kB` (`index-DIsYq9da.js`) | `58.26 kB` | None (bundled in main JS) |
| After lazy loading (`React.lazy` + `Suspense`) | `179.92 kB` (`index-s4m8nx_w.js`) | `58.41 kB` | `1.85 kB` (`DoctorPanel-DjxHi6M3.js`, gzip `0.91 kB`) |

---

## Task 5(b): `GET /api/v1/doctors` Cache Response-Time Measurements

Measured across 3 `MISS` requests (initial fetch and after cache invalidation via `PATCH /api/v1/doctors/:id`) and 3 `HIT` requests (served from `node-cache`):

| Request # | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
| :--- | :--- | :--- |
| Request 1 | `17.14 ms` | `8.86 ms` |
| Request 2 | `11.45 ms` | `9.26 ms` |
| Request 3 | `11.87 ms` | `7.60 ms` |
| **Average** | **`13.49 ms`** | **`8.57 ms`** |

*(Note: On the Express server logger, handler execution dropped from `5.47 ms` average on `MISS` to `0.80 ms` average on `HIT`.)*

**Interpretation:** Cached `HIT` responses are significantly faster than `MISS` responses because `node-cache` returns the serialized doctor list directly from RAM, completely bypassing the MongoDB query and network round-trip.

---

## Task 5(d): Scaling Analysis (3 Instances Behind a Load Balancer)

Running 3 Express instances behind a load balancer breaks in-process state and violates **stateless service design**:
1. **`node-cache`:** Each instance holds an isolated memory cache, so invalidating `doctors:all` on Instance A leaves stale data on Instances B and C; replace `node-cache` with a shared external **Redis** cache.
2. **`EventEmitter`:** Events emitted in-process only run on the instance handling the request and are lost if that process restarts; replace it with an external message queue such as **BullMQ (Redis)** or **RabbitMQ** for durable background workers.
3. **Slot-clash check:** Concurrent `POST /appointments` requests on two different instances can both pass `findOne()` before either inserts, causing double booking; enforce a **MongoDB partial unique index** on `{ doctorId: 1, date: 1, timeSlot: 1 }` where `status: { $ne: 'cancelled' }` (or a distributed lock) so the database atomically rejects the second write.
