# Sai University Campus Lost & Found Portal

A responsive full-stack portal for reporting campus lost and found items, searching listings, submitting claims, and reviewing claims as an administrator.

## Technology

- Frontend: semantic HTML, CSS, vanilla JavaScript, Fetch API
- Backend: Node.js 20+, Express, REST API
- Database: MongoDB Atlas or local MongoDB with Mongoose
- Authentication: bcrypt password hashes and JWT in an HttpOnly cookie
- Deployment: one Render web service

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

Import postman/Campus-Lost-Found.postman_collection.json. Set baseUrl, adminEmail, and adminPassword in a local Postman environment. The ordered collection covers registration, validation, unauthenticated access, search, report creation and update, claims, authorization, dashboards, and cleanup.

Do not put real credentials in the shared collection or commit a local Postman environment containing secrets.

## MongoDB Atlas and Render

1. Create an Atlas cluster and a database user. Add an Atlas network access rule that permits the Render service to connect. For a student demo, a broad rule may be necessary; restrict it when possible.
2. Copy the Atlas connection URI and use the sai_lost_found database. Keep its password private and URL-encode special characters in the password.
3. Push this project to GitHub with render.yaml at the repository root.
4. In Render, create a Blueprint from the repository. It builds with npm ci, starts with npm start, and checks /api/health.
5. Set the Render environment variables MONGODB_URI and ADMIN_PASSWORD. The blueprint generates JWT_SECRET; it also sets the administrator email and name.
6. Run npm run seed once against the Atlas URI to create the administrator and sample reports. The seed operation preserves existing reports and claims.
7. Verify the deployed service health endpoint and run the Postman collection with the deployed URL.

Never commit database URIs, passwords, API keys, .env, or production data. The optional item image field stores a URL; it does not upload image files. Render's local disk is not permanent storage.

## Project contents

- public/: frontend assets served by Express
- src/routes/: authentication, reports, claims, dashboards
- src/models/: user, item, and claim schemas
- src/seed.js: repeatable sample data seeding
- postman/: API collection
- render.yaml: Render Blueprint
