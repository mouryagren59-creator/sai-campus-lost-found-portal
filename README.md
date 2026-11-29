# CampusFind — Sai University Lost & Found

CampusFind is a responsive full-stack portal for the Sai University community to report lost and found items, search listings, submit claims, and review claims as an administrator.

## Technology

- Frontend: semantic HTML, CSS, vanilla JavaScript, Fetch API
- Backend: Node.js 20+, Express, REST API
- Database: MongoDB Atlas or local MongoDB with Mongoose
- Authentication: bcrypt password hashes and JWT in an HttpOnly cookie
- Deployment: one Render web service

## Live deployment

- Website and API: https://sai-campus-lost-found.onrender.com
- Public source: https://github.com/mouryagren59-creator/sai-campus-lost-found-portal
- Render deploys the `main` branch on the free Singapore web service.

## Requirements

- Node.js 20 or newer and npm
- MongoDB Community Server for local work, or a MongoDB Atlas cluster
- Postman or Newman for API checks

MongoDB Compass is a database client; it does not run a MongoDB server by itself.

## Run locally (PowerShell)

From the project folder, install dependencies and copy the example environment file:

    npm install
    Copy-Item .env.example .env

Edit .env before seeding. Use your local MongoDB URI, set a unique JWT_SECRET, and set an ADMIN_PASSWORD with at least 12 characters. Do not commit .env.

    MONGODB_URI=mongodb://127.0.0.1:27017/sai_lost_found
    JWT_SECRET=your-unique-random-secret
    ADMIN_EMAIL=admin@saiuniversity.edu
    ADMIN_PASSWORD=your-own-strong-password

Seed the administrator and 12 sample campus reports, then start Express:

    npm run seed
    npm start

Open http://localhost:5000. Use the Express server for the complete application. VS Code Go Live serves static files and does not provide the /api backend.

The seed script is safe to run again: it updates the same sample reports and preserves user-created reports and claims.

## Search and filters

The listing API supports keyword, category, location, building, report type, status, and date order.

    GET /api/items?q=card&building=Main%20Block&sort=newest
    GET /api/items?location=Reading%20Hall&category=Books&sort=oldest

The frontend combines the search, category, location, building, type, and date filters.

## API

All API endpoints use the /api prefix.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | /api/health | Public | Health check |
| POST | /api/auth/register | Public | Register a student account |
| POST | /api/auth/login | Public | Log in |
| POST | /api/auth/logout | Public | Log out |
| GET | /api/auth/me | User | Current account |
| GET | /api/items | Public | Search and browse reports |
| GET | /api/items/:id | Public | Report details |
| POST | /api/items | User | Create a report |
| PATCH | /api/items/:id | Owner/Admin | Update a report |
| DELETE | /api/items/:id | Owner/Admin | Delete a report |
| POST | /api/claims | User | Submit a claim |
| GET | /api/claims/mine | User | View own claims |
| GET | /api/claims | Admin | List all claims |
| PATCH | /api/claims/:id/review | Admin | Approve or reject a claim |
| GET | /api/dashboard/mine | User | Own reports and claims |
| GET | /api/dashboard/admin | Admin | Portal statistics |

Passwords are hashed. The server assigns new accounts the user role; role values from request bodies are ignored.

## Postman / Newman

Import postman/Campus-Lost-Found.postman_collection.json. Set `baseUrl`, `adminEmail`, and `adminPassword` in a local Postman environment. The collection covers validation, unauthenticated access, search, report creation and update, claims, authorization, and dashboards. It deletes the generated report and its claims; the two synthetic test accounts remain in the database.

To run the same collection with Newman, copy `postman/postman-environment.example.json` to `postman/local.environment.json`, set the admin password, then run:

    npx --yes newman run postman/Campus-Lost-Found.postman_collection.json --environment postman/local.environment.json

Do not put real credentials in the shared collection or commit a local Postman environment containing secrets.

## MongoDB Atlas and Render

This project is connected to a free Atlas M0 cluster in Singapore and a free Render web service in Singapore. Render auto-deploys pushes to `main`. The Atlas access list allows this laptop and Render's shared Singapore outbound ranges; if Render's ranges change, update the Atlas access list from the service's **Connect → Outbound** details.

The production Render service keeps `MONGODB_URI`, `JWT_SECRET`, and `ADMIN_PASSWORD` in its environment settings. The configured administrator email is `admin@saiuniversity.edu`. Keep the password and database URI private. The Atlas database is seeded with 12 sample reports, and the seed operation preserves user-created reports and claims.

Never commit database URIs, passwords, API keys, .env, or production data. The optional item image field stores a URL; it does not upload image files. Render's local disk is not permanent storage.

## Project contents

- public/: frontend assets served by Express
- src/routes/: authentication, reports, claims, dashboards
- src/models/: user, item, and claim schemas
- src/seed.js: repeatable sample data seeding
- postman/: API collection
- render.yaml: Render Blueprint
