# Airport System

Full-stack web application for managing aircraft, flight schedules, seat maps and ticket bookings.

- **Student:** Julian Marinov (Жулиян Маринов)
- **Faculty No.:** 2401261078

## Features

- Aircraft fleet management (create, edit, search, filter, delete)
- Public flight schedules with search and sorting
- Interactive cabin seat map
- Ticket booking, check-in, seat change and cancellation
- User profile and "My Tickets" (upcoming, past, cancelled)
- JWT authentication with Guest, User and Admin roles

## Tech Stack

| Layer    | Technologies                                                         |
| -------- | -------------------------------------------------------------------- |
| Backend  | ASP.NET Core Web API, Entity Framework Core (code-first), JWT Bearer |
| Database | PostgreSQL                                                           |
| Frontend | React, TypeScript, Mantine, Vite                                     |
| Testing  | Backend integration tests (`dotnet test`)                            |

## Roles

| Role  | Permissions                                                                    |
| ----- | ------------------------------------------------------------------------------ |
| Guest | Browse public flight schedules, log in, register                               |
| User  | Book tickets, view occupied seats, check in, change seat, cancel, edit profile |
| Admin | Full management of aircraft, flight schedules and tickets                      |

## Configuration

**Backend** (`appsettings.json`, `appsettings.Development.json` or environment variables):

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Host=...;Port=5432;Database=...;Username=...;Password=..."
  },
  "Jwt": { "Key": "<secret>", "Issuer": "<issuer>", "Audience": "<audience>" }
}
```

**Frontend** (`.env` / `.env.local`):

```env
VITE_API_URL=http://localhost:5027
```

## Getting Started

```bash
# Backend (http://localhost:5027)
cd course-work/Implementations/airport-system/<backend-folder>
dotnet restore
dotnet ef database update
dotnet run

# Frontend (http://localhost:5173)
cd course-work/Implementations/airport-system/<frontend-folder>
npm install
npm run dev
```

## Tests

```bash
dotnet test
dotnet test --filter "FullyQualifiedName~<TestClassOrMethod>"
```

## API Overview

Authenticated requests use `Authorization: Bearer <token>`. Endpoints marked (Admin) require the Admin role.

| Area            | Endpoints                                                                                                                                               |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Auth            | `POST /api/Auth/register`, `POST /api/Auth/login`                                                                                                       |
| Profile         | `GET` / `PUT` current user (`fullName`, `profilePicture`, `phoneNumber`, `address`)                                                                     |
| Aircraft        | `GET /api/Aircraft` (pagination, search, `isAirWorthy`, sorting), `GET /{id}`, `POST` (Admin), `PUT`/`PATCH /{id}` (Admin), `DELETE /{id}` (Admin)      |
| Flight Schedule | `GET /api/FlightSchedule` (filter by flight number/airports, sorting), `GET /{id}`, `POST` (Admin), `PUT`/`PATCH /{id}` (Admin), `DELETE /{id}` (Admin) |
| Tickets         | `GET /api/Ticket`, `GET /api/Ticket/occupied-seats?flightScheduleId={id}`, `POST`, `PATCH /{id}` (new seat or check-in), `DELETE /{id}`                 |

## Main Views

- **AuthPage** – sign-in and registration
- **Public Flights** – search, sort, seat selection and booking
- **AircraftsPage** – aircraft table with filters, pagination and CRUD
- **AdminFlightSeatsModal** – read-only cabin occupancy per flight
- **UserProfilePage + MyTicketsSection** – profile editing and ticket management
