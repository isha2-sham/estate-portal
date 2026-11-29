# NestFinder – Real Estate Property Listing Portal (MERN)

React (Vite) frontend + Node.js/Express REST API + **MongoDB** (Mongoose).

```
estate-portal/
├─ src/                 React app (pages, components, API client, hooks, context)
├─ server/              Express API + MongoDB models, seed data and tests
├─ docker-compose.yml   Local MongoDB
└─ vite.config.js       Proxies /api to the server in development
```

## 1. Prerequisites
* **Node.js 18.11 or newer** (`node -v`)
* **MongoDB**, either:
  * **Docker** (easiest): `docker compose up -d` in this folder, or
  * **MongoDB Atlas** (free cloud): create a cluster and copy its `mongodb+srv://...` connection string into `server/.env`, or
  * MongoDB Community Server installed locally.

## 2. First-time setup
```bash
npm run install:all          # installs the frontend and the server
docker compose up -d         # starts MongoDB (skip if you use Atlas or a local install)
cp server/.env.example server/.env     # optional for local Docker; required for Atlas
npm run seed                 # loads 4 agents, 18 properties and 71 reviews into MongoDB
```

## 3. Run it
```bash
npm run dev:all              # frontend on http://localhost:5173 and API on http://localhost:5000
```
Or use two terminals: `npm run server` and `npm run dev`.
Open **http://localhost:5173**. Health check: http://localhost:5000/api/health

> If you change `vite.config.js` or `.env`, restart the dev servers.

## 4. What is stored in MongoDB
| Collection | Contents |
|---|---|
| `properties` | Listings (price, BHK, area, location, amenities, images, agent, rating …) |
| `agents` | Agent profiles |
| `reviews` | Property reviews (one per visitor per property) |
| `favorites` | Saved properties and personal notes, per visitor |
| `inquiries` | Inquiries, site-visit bookings and callback requests, per visitor |
| `activities` | Browsing events (views, searches, filters, tours, compares, shortlists) |
| `subscribers` | Newsletter e-mails |
| `counters` | Next numeric property id |

**Visitors.** There is no login. The browser creates a random id once (`nf_visitor` in localStorage) and sends it as the
`x-visitor-id` header, so each browser has its own saved homes, inquiries and history in the database.
The compare list is a temporary UI choice and stays in the browser.

## 5. API reference (`/api`)
| Method & path | Purpose |
|---|---|
| `GET /health` | Server and database status |
| `GET /meta` | Cities, localities, categories, counts and totals for filters and the home page |
| `GET /properties` | Search, filter, sort, paginate. Query: `listingType, type, category, location, q, bhk, bath, minPrice, maxPrice, minArea, maxArea, furnishing, availability, featured, ids, sort, page, limit` |
| `GET /properties/:id` | One property with agent, plus similar properties |
| `GET /properties/:id/slots?date=YYYY-MM-DD` | Site-visit slots already booked |
| `GET` / `POST /properties/:id/reviews` | List and add reviews (updates the running rating) |
| `GET /favorites` · `PUT` / `DELETE /favorites/:propertyId` · `PATCH` (note) · `DELETE /favorites` | Saved properties |
| `GET` / `POST /inquiries` · `PATCH /inquiries/:id` (cancel) · `DELETE /inquiries/:id` | Inquiries, visits, callbacks |
| `POST /activity` · `GET /activity` · `DELETE /activity` | Behaviour events |
| `GET /insights` | Buyer-behaviour analysis and personalised recommendations |
| `POST /subscribers` | Newsletter signup |
| `POST /properties`, `PATCH` / `DELETE /properties/:id` | **Admin only** (header `x-admin-key`) |

Rules enforced by the server: input validation (Zod), Indian mobile/e-mail checks, one review per visitor, a site-visit slot can only
be held by one visitor at a time (409 if taken), booking again replaces your earlier visit for that property, rate limiting, Helmet and CORS.

### Admin example
```bash
curl -X POST http://localhost:5000/api/properties \
  -H "Content-Type: application/json" -H "x-admin-key: change-me-admin-key" \
  -d '{"title":"2 BHK flat in Indore","type":"Residential","category":"Apartment","listingType":"Buy",
       "price":4500000,"bhk":2,"bathrooms":2,"area":900,"location":"Indore","locality":"Vijay Nagar",
       "agent":"<agent _id from MongoDB>","images":["https://picsum.photos/seed/x/900/600"]}'
```
Set a strong `ADMIN_API_KEY` in `server/.env`.

## 6. Environment variables (`server/.env`)
| Name | Default | Meaning |
|---|---|---|
| `PORT` | `5000` | API port |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/nestfinder` | MongoDB connection string |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Allowed frontend origin(s), comma separated |
| `ADMIN_API_KEY` | `change-me-admin-key` | Key for the admin endpoints |

Frontend (optional, `.env` in the project root): `VITE_API_URL=https://your-api.example.com/api` when the API is hosted separately.

## 7. Tests
```bash
npm run test:server          # 17 API tests against a separate "nestfinder_test" database
```

## 8. Production
```bash
npm run build                                   # builds the React app into /dist
NODE_ENV=production npm --prefix server start   # the API also serves the built app on its own port
```

## 9. Troubleshooting
* **"Could not connect to MongoDB" / ECONNREFUSED** – MongoDB is not running. Run `docker compose up -d`, or fix `MONGODB_URI`.
* **Site shows "Cannot reach the server"** – start the API (`npm run server`) and refresh.
* **Pages are empty** – run `npm run seed`.
* **Port 5000 in use** – change `PORT` in `server/.env` and the proxy target in `vite.config.js`.
