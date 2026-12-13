# SKETCH — Sketch Cafe

A campus cafe web app for "Sketch Cafe by Apollo Sindoori". The repo has a static
HTML/CSS/JS frontend and two small Node backends.

| Part | What it is |
| --- | --- |
| Repo root | Static site: 13 pages, shared CSS, images |
| `server.js` | Simple Express 5 server on port 3000. Saves form posts to JSON files |
| `backend/` | Full Express 4 API with JWT auth and MongoDB Atlas, or JSON storage |

## Pages

`index.html` and `home.html` (home), `menu.html`, `cart.html`, `checkout.html`,
`order-confirmed.html`, `login.html`, `profile.html`, `orders.html`, `reserve.html`,
`contact.html`, `manage.html` (data manager) and `welcome.html` (splash).

The pages call the API through `js/api.js`. Each page has its own script in
`js/`, for example `menu.js`, `cart.js` and `reserve.js`. `js/cart.js` keeps the
cart in the browser and `js/ui.js` holds shared UI helpers.

## Run the static site with `server.js`

```bash
npm install          # installs express for the root package.json
node server.js
```

Open http://localhost:3000. This server only has three endpoints:

- `POST /api/reservations`
- `POST /api/contacts`
- `POST /api/orders`

It writes each request to `data/reservations.json`, `data/contacts.json` or
`data/orders.json`. There is no login, no menu data and no read endpoint, so the
pages that need the full API will not work against it.

## Run the full API in `backend/`

```bash
cd backend
npm install
cp .env.example .env        # then edit .env
npm start                   # node index.js
```

- Default port: `5000` (`PORT`).
- Without a valid `MONGODB_URI`, the server still starts and uses JSON files in
  `backend/data/`.
- With a valid `MONGODB_URI`, it uses MongoDB Atlas through Mongoose.

Environment variables (`backend/.env`):

| Name | Use |
| --- | --- |
| `PORT` | Server port, default 5000 |
| `NODE_ENV` | `development` or `production` |
| `MONGODB_URI` | Atlas connection string. Leave blank to use JSON files |
| `JWT_SECRET` | Signs the login tokens |
| `WEATHER_API_KEY` | OpenWeatherMap key for `/api/weather` |

The file `.env.example` has a stray `[TEMPLATE]` line at the top. Delete that line
before you use the file as a real `.env`.

### Open the frontend

`backend/app.js` tries to serve the frontend from `../SKETCH`, but the backend
already sits inside `SKETCH`, so that path points to `SKETCH/SKETCH`, which does
not exist. Serve the pages from the repo root instead:

```bash
python -m http.server 8080
```

`js/api.js` sends requests to `http://localhost:3000` unless the page is served
on port 3000 or 5000. To match that default, start the API on port 3000:

```bash
cd backend && PORT=3000 npm start
```

Then open http://localhost:8080. CORS is open to all origins.

## API routes

All routes are under `/api`.

| Route | Method | Auth | Purpose |
| --- | --- | --- | --- |
| `/status` | GET | no | Health, database state and route list |
| `/auth/register` | POST | no | Create an account |
| `/auth/login` | POST | no | Log in, returns a JWT |
| `/auth/logout` | POST | yes | Log out |
| `/auth/me` | GET | yes | Current user |
| `/users/profile` | GET, PUT | yes | Read or change your profile |
| `/menu` | GET | no | Menu catalog |
| `/orders` | POST | yes | Place an order |
| `/orders/my-orders` | GET | yes | Your orders |
| `/orders` | GET | staff or admin | All orders |
| `/orders/:id` | GET, PUT, PATCH, DELETE | yes | One order (owner or staff) |
| `/reservations` | GET, POST | no | Table reservations |
| `/reservations/:id` | GET, PUT, DELETE | no | One reservation |
| `/contact` | GET, POST | no | Contact messages |
| `/contact/:id` | DELETE | no | Delete a message |
| `/json/submissions` | GET, POST | no | Local JSON submissions |
| `/json/submissions/:id` | DELETE | no | Delete a submission |
| `/coupons/apply` | POST | no | Apply a coupon code |
| `/weather` | GET | no | Weather for the cafe area |

Auth means a `Bearer <token>` header. Passwords are hashed with `bcryptjs`.

## Tests

```bash
cd backend
npm test        # node tests/test-endpoints.js
```

`tests/` also holds manual scripts such as `full_test.js` and `verify_all.js`.
They expect a running server.

## Notes

- `middleware/auth.js` falls back to a hardcoded JWT secret when `JWT_SECRET` is
  not set. Always set `JWT_SECRET` outside local demos.
- The JSON store keeps one file per record type in `backend/data/`. It is fine for
  a demo, not for real traffic.
- The root `package.json` only lists `express`. It is used by `server.js`.
