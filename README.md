<div align="center">
  <img src=".github/assets/banner.png" alt="SKETCH banner" width="100%" />
</div>

<h1 align="center">SKETCH</h1>

<p align="center"><b>Sketch Cafe, from menu to order.</b></p>

<p align="center">
  <img src="https://img.shields.io/badge/Frontend-HTML%20%2F%20CSS%20%2F%20JS-F7DF1E?logo=javascript&logoColor=20232A" alt="HTML CSS JS" />
  <img src="https://img.shields.io/badge/API-Express%204-000000?logo=express&logoColor=white" alt="Express 4" />
  <img src="https://img.shields.io/badge/Database-MongoDB%20Atlas%20%2F%20JSON-47A248?logo=mongodb&logoColor=white" alt="MongoDB" />
  <img src="https://img.shields.io/badge/Auth-JWT-8A2BE2" alt="JWT" />
</p>

<p align="center">
  <a href="#pages">Pages</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#api">API</a> ·
  <a href="#notes">Notes</a>
</p>

---

A campus cafe web app for **Sketch Cafe by Apollo Sindoori**. A static HTML/CSS/JS front end with 13 pages, and two small Node backends.

## At a glance

| Part | What it is |
|---|---|
| Repo root | Static site: 13 pages, shared CSS, images |
| `server.js` | Express 5 server on port 3000. Saves form posts to JSON files |
| `backend/` | Express 4 API with JWT auth and MongoDB Atlas, or JSON storage |

## Pages

`index.html` / `home.html` (home) · `menu.html` · `cart.html` · `checkout.html` · `order-confirmed.html` · `login.html` · `profile.html` · `orders.html` · `reserve.html` · `contact.html` · `manage.html` (data manager) · `welcome.html` (splash)

Pages call the API through `js/api.js`. Each page has its own script (`menu.js`, `cart.js`, `reserve.js`). `js/cart.js` keeps the cart in the browser and `js/ui.js` holds shared helpers.

## Quick start

### Static site with `server.js`

```bash
npm install          # installs express for the root package.json
node server.js
```

Open http://localhost:3000. This server has three endpoints only:

- `POST /api/reservations`
- `POST /api/contacts`
- `POST /api/orders`

It writes each request to `data/reservations.json`, `data/contacts.json` or `data/orders.json`. There is no login, no menu data and no read endpoint, so pages that need the full API will not work against it.

### Full API in `backend/`

```bash
cd backend
npm install
cp .env.example .env        # then edit .env
npm start                   # node index.js
```

- Default port `5000` (`PORT`).
- Without a valid `MONGODB_URI`, the server still starts and uses JSON files in `backend/data/`.
- With a valid `MONGODB_URI`, it uses MongoDB Atlas through Mongoose.

### Open the front end

`backend/app.js` serves the front end from `../SKETCH`. The backend already sits inside `SKETCH`, so that path resolves to `SKETCH/SKETCH`, which does not exist. Serve the pages from the repo root instead:

```bash
python -m http.server 8080
```

`js/api.js` calls `http://localhost:3000` unless the page is served on port 3000 or 5000. To match that default, start the API on port 3000:

```bash
cd backend && PORT=3000 npm start
```

Then open http://localhost:8080. CORS is open to all origins.

## Configuration

`backend/.env`:

| Name | Use |
|---|---|
| `PORT` | Server port, default 5000 |
| `NODE_ENV` | `development` or `production` |
| `MONGODB_URI` | Atlas string. Blank means JSON files |
| `JWT_SECRET` | Signs login tokens |
| `WEATHER_API_KEY` | OpenWeatherMap key for `/api/weather` |

`.env.example` has a stray `[TEMPLATE]` line at the top. Delete it before you use the file as a real `.env`.

## API

All routes are under `/api`. Auth means a `Bearer <token>` header. Passwords are hashed with `bcryptjs`.

| Route | Method | Auth | Purpose |
|---|---|---|---|
| `/status` | GET | no | Health, database state, route list |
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

## Tests

```bash
cd backend
npm test        # node tests/test-endpoints.js
```

`tests/` also holds manual scripts such as `full_test.js` and `verify_all.js`. They expect a running server.

## Notes

- `middleware/auth.js` falls back to a hardcoded JWT secret when `JWT_SECRET` is not set. Always set `JWT_SECRET` outside local demos.
- The JSON store keeps one file per record type in `backend/data/`. Fine for a demo, not for real traffic.
- The root `package.json` lists only `express`, for `server.js`.
