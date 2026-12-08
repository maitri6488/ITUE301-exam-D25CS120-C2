# MediSlot Clinic Appointment Booking System

ITUE301 Advanced Web Development Frameworks · Set B · D25DCS165 · Batch C

MediSlot lets patients book clinic or video visits, filter their appointments, and cancel visits that are still booked. Doctor accounts can advance the visit status and change doctor availability through the API.

## Run locally

Use Node.js 22.12+ and MongoDB 8.x. Start MongoDB Community locally or create an Atlas database and allow your current IP. Compass can connect to the same URI to inspect the `User`, `Doctor`, and `Appointment` collections.

In the first PowerShell terminal:

```powershell
cd backend
npm.cmd ci
Copy-Item .env.example .env
```

Set `MONGO_URI` and a long random `JWT_SECRET` in `backend/.env`. The example URI targets a local MongoDB instance on port 27017. You can optionally set `SEED_DOCTOR_EMAIL` and `SEED_DOCTOR_PASSWORD` in the same file before seeding to create a doctor login directly in MongoDB through the seed script. Public registration always creates a patient.

```powershell
npm.cmd run seed
npm.cmd start
```

The backend can also start with `node server.js` from the backend directory. In a separate terminal:

```powershell
cd frontend
npm.cmd ci
Copy-Item .env.example .env
npm.cmd run dev
```

Use the local URL printed by Vite. If you change the backend port, update `VITE_API_URL` in `frontend/.env` before starting or building the frontend. Use `npm.cmd run build` followed by `npm.cmd run preview` to check the production bundle.

## Task 2 · Bundle measurements

Vite 7.3.8, production builds on the same workstation.

| Doctor Panel loading | Main JavaScript | Gzip |
| --- | ---: | ---: |
| Eager, before adding lazy loading | 276.20 kB | 88.01 kB |
| Lazy, with React.lazy and Suspense | 276.46 kB | 88.28 kB |

The lazy build emitted `DoctorPanel-CAxG3oDl.js` at 1.12 kB (0.58 kB gzip). The small panel moved to its own request while the main bundle increased by 0.26 kB because of lazy-loading overhead and the loading fallback.

## Task 3 · REST API

The API reaches **Richardson Maturity Model Level 2** through resource paths, HTTP verbs, and meaningful HTTP response codes.  
Clients discover the available operations from this documentation. Responses contain no hypermedia controls.

All paths below are relative to `/api/v1`. For protected routes, send `Authorization: Bearer <token>`.

| Method | Path | Access | Body |
| --- | --- | --- | --- |
| POST | /auth/register | Public | name, email, password, phone |
| POST | /auth/login | Public | email, password |
| GET | /doctors | Public | |
| PATCH | /doctors/:id | Doctor | Toggles current availability |
| POST | /appointments | Patient | doctorId, date, timeSlot, visitType |
| GET | /appointments/my | Patient | |
| PATCH | /appointments/:id/cancel | Booking owner | |
| PATCH | /appointments/:id/status | Doctor | status |

Use a `YYYY-MM-DD` date and a listed half-hour slot between 09:00 and 12:30. The booking response includes an `appointmentNo` and the saved document. Status and cancellation routes use the MongoDB document `_id`. The status sequence is booked → checked-in → in-consultation → completed.

## Task 5 · Cache and reminder measurements

Postman's Newman runner recorded three cold/warm pairs on loopback. Each pair followed a doctor availability toggle, with the next two requests returning `X-Cache: MISS` and `X-Cache: HIT`.

| Trial | MISS | HIT |
| --- | ---: | ---: |
| 1 | 27 ms | 3 ms |
| 2 | 5 ms | 5 ms |
| 3 | 2 ms | 3 ms |
| Mean | 11.33 ms | 3.67 ms |

The cache HIT averaged 7.67 ms faster than MISS in this local run.

The API saved the booking and finished its HTTP 201 response before the simulated two-second reminder completed. The listener logs start and completion timestamps; the request logger records the response time.

### Three instances behind a load balancer

- Each process has its own cache. A doctor update invalidates one instance's key, so the others may serve stale results for up to 60 seconds. Use a shared Redis cache and coordinated invalidation.
- An in-process event travels only within the emitting instance and vanishes on crash or restart. Use a durable queue and idempotent workers that identify reminders by appointment number.
- A read-before-write check alone can race across instances. The partial unique MongoDB index already arbitrates simultaneous inserts and frees cancelled slots. Keep the index and translate duplicate-slot errors into HTTP 409.
- Shared storage, caching and messaging let any instance handle a request without relying on that instance's memory.

## Report

See [D25DCS165_SetB_Report.pdf](D25DCS165_SetB_Report.pdf) for the measured run, screenshots and evidence. Submit the PDF plus the public repository URL and final commit SHA in the faculty form.

To reproduce the API evidence in Postman Desktop, import [the collection](MediSlot.postman_collection.json). Set patient and doctor credentials and a future date in local collection variables. Choose a free slot and run the requests in order. Repeat the toggle request to restore the test doctor’s availability.
