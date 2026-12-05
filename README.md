# Cyra

A self-hosted movie library and streaming server. Cyra scans a folder of video
files, matches them to movies on TMDB, and streams them to the browser, with
per-user accounts and watched state.

- **Server:** NestJS, TypeORM and SQLite (project root, `src/`)
- **Web app:** React, Vite, React Router, TanStack Query, Tailwind CSS,
  shadcn/ui and Video.js (`web/`)

In production the server also serves the web app, so there is only one thing
to run and one address to open.

<p align="center">
  <img src="docs/images/cyra-1.png" alt="Cyra library" width="900">
</p>

## Screenshots

<table>
  <tr>
    <td><img src="docs/images/cyra-2.png" alt="Cyra screenshot 2"></td>
    <td><img src="docs/images/cyra-3.png" alt="Cyra screenshot 3"></td>
  </tr>
  <tr>
    <td><img src="docs/images/cyra-4.png" alt="Cyra screenshot 4"></td>
    <td><img src="docs/images/cyra-5.png" alt="Cyra screenshot 5"></td>
  </tr>
</table>

## Quick start with Docker

You need [Docker](https://docs.docker.com/get-docker/) with Compose, a folder
of movie files, and a free [TMDB](https://www.themoviedb.org/settings/api)
account for an **API Read Access Token**.

1. Make a folder for Cyra and download the compose file and settings template
   into it:

   ```bash
   mkdir cyra && cd cyra
   curl -fsSL -o compose.yaml https://raw.githubusercontent.com/itsabubeker/cyra/main/compose.yaml
   curl -fsSL -o .env https://raw.githubusercontent.com/itsabubeker/cyra/main/.env.example
   ```

   On Windows PowerShell, use `curl.exe` instead of `curl`, or download the
   two files from GitHub by hand (save `.env.example` as `.env`).

2. Edit `.env` and fill in the three required values:

   ```env
   MEDIA_PATH=/srv/movies
   TMDB_API_KEY=your-tmdb-read-access-token
   JWT_SECRET=a-long-random-string
   ```

   - `MEDIA_PATH`: your movie folder on this machine (`E:/Movies` with Docker
     Desktop on Windows).
   - `TMDB_API_KEY`: the long **API Read Access Token**, not the short API key.
   - `JWT_SECRET`: any long random string, e.g. the output of
     `openssl rand -hex 48`.

3. Start it:

   ```bash
   docker compose up -d
   ```

Open **http://localhost:3000** and continue with [First run](#first-run).
Your movie folder is mounted read-only; the database lives in the `cyra-data`
volume.

**Updating:** run `docker compose pull && docker compose up -d`. The server
backs up the database and migrates it on startup (see
[Database migrations](#database-migrations)). To stay on one release line, set
`CYRA_VERSION=0.1` in `.env`.

**Remote access:** put Cyra behind a reverse proxy with HTTPS (Caddy, Traefik,
nginx) before exposing it to the internet. Stream URLs carry the login token
(see [Things to know](#things-to-know)).

## Run from source

Use this to develop Cyra, or to run it without Docker. You need
[Node.js](https://nodejs.org) 22 or newer (includes npm), a TMDB API Read
Access Token and a folder of movie files.

To build the Docker image from your checkout instead, run
`docker compose -f compose.yaml -f compose.build.yaml up -d --build`.

### 1. Install

The server and the web app each have their own dependencies, so install both:

```bash
npm install
npm --prefix web install
```

### 2. Configure

Create a `.env` file in the project root:

```env
MEDIA_DIR=E:\Movies
TMDB_API_KEY=your-tmdb-read-access-token
JWT_SECRET=a-long-random-string
```

| Variable       | Required | Description                                                   |
| -------------- | -------- | ------------------------------------------------------------- |
| `MEDIA_DIR`    | yes      | Folder that holds your video files, e.g. `E:\Movies`          |
| `TMDB_API_KEY` | yes      | TMDB **API Read Access Token** (the long v4 "Bearer" token)   |
| `JWT_SECRET`   | yes      | Long random string used to sign login tokens                  |
| `DB_PATH`      | no       | SQLite file, defaults to `data/media.db` (created on startup) |
| `PORT`         | no       | HTTP port, defaults to `3000`                                 |

To generate a `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### 3. Run

#### For everyday use (production)

Build everything once, then start the server:

```bash
npm run build
npm run start:prod
```

Open **http://localhost:3000**. Run `npm run build` again after pulling new
changes.

#### While developing

Use two terminals. The server restarts when you change `src/`, and the web app
reloads instantly when you change `web/src/`:

```bash
# terminal 1: API on http://localhost:3000
npm run start:dev

# terminal 2: web app on http://localhost:5173
npm run dev:web
```

Open **http://localhost:5173**. Vite forwards every `/api` request to the
server on port 3000, so both must be running.

## First run

1. Open the app. On a fresh install it asks you to **create the admin
   account**. This screen only appears while no users exist.
2. You land in an empty library. Click **Scan media folder** to index your
   movie folder (`MEDIA_PATH` in Docker, `MEDIA_DIR` from source).
3. Then click **Match to TMDB** (the library and the Admin dashboard both
   offer it). Movies appear in the library when matching finishes.
4. Open **Admin → Review** for files TMDB couldn't place with confidence, and
   pick the right movie in one click or search TMDB yourself.
5. Add accounts for other people under **Admin → Users**. There is no invite
   email, so share their password with them yourself.

## Scripts

Run these from the project root.

| Command                                                        | What it does                                                    |
| -------------------------------------------------------------- | --------------------------------------------------------------- |
| `npm run start:dev`                                            | Starts the API in watch mode                                    |
| `npm run dev:web`                                              | Starts the web app dev server (Vite) on port 5173               |
| `npm run build`                                                | Builds the web app into `web/dist`, then the server into `dist` |
| `npm run start:prod`                                           | Runs the built server, which also serves the built web app      |
| `npm test`                                                     | Server unit tests                                               |
| `npm run test:e2e`                                             | Server end-to-end tests (in-memory database)                    |
| `npm run lint`                                                 | Lints the server code                                           |
| `npm run typecheck`                                            | Type-checks the server and its tests                            |
| `npm run gen:api`                                              | Regenerates the web app's API types from `docs/openapi.json`    |
| `npm run migration:generate -- src/database/migrations/<Name>` | Writes a migration for your entity changes                      |
| `npm run migration:show` / `migration:revert`                  | Lists migrations / undoes the last one                          |

Inside `web/`: `npm run typecheck` checks types and `npm run format` formats
the web code with Prettier.

## Project layout

```
src/                  NestJS server, one folder per module (auth, movies, files, ...)
test/                 Server end-to-end tests
docs/openapi.json     Frozen API contract the web app is built against
web/src/
  api/                Fetch client, error type and generated API types
  app/                Providers, query client and the route tree
  components/ui/      shadcn/ui components, styled for Cyra
  components/shared/  Reusable pieces: poster, empty/error states, form fields...
  components/layout/  Top nav, phone tab bar, page shell
  features/           One folder per area: auth, movies, player, account, files, admin
  hooks/, lib/        Small generic hooks and helpers (formatting, TMDB images...)
  styles/index.css    Design tokens (colours, fonts) and Tailwind setup
```

## API

The API is served under `/api/v1`. Interactive docs are at
`http://localhost:3000/docs`.

[`docs/openapi.json`](docs/openapi.json) is the frozen API description the web
app is built against. Change it on purpose, not by accident: after an API
change, start the server, regenerate it, then regenerate the web app's types:

```bash
curl http://localhost:3000/docs-json -o docs/openapi.json
npm run gen:api
```

## Database migrations

The server applies any pending migrations every time it starts, so upgrading
is just installing the new version and restarting. Your library, accounts and
watch history are kept.

Before it changes a database that holds data, the server saves a full copy
next to it, e.g. `data/media.db.backup-2026-11-30T10-39-39-247Z` (in Docker,
inside the `cyra-data` volume). To undo an upgrade, stop the server, replace
`media.db` with the backup and run the previous version. Delete old backups
whenever you like. A migration that fails is rolled back, so the database is
left as it was and the server refuses to start until it's fixed.
`npm run migration:run` does not make a backup.

To change the schema, edit the entity, then generate a migration against your
local database (it must already be up to date) and register it:

```bash
npm run migration:generate -- src/database/migrations/AddMovieGenres
```

1. Read the generated SQL. SQLite can't alter a column in place, so TypeORM
   often copies the table into a new one; check that no data is dropped.
2. Add the new class to the end of `migrations` in
   [`src/database/database.config.ts`](src/database/database.config.ts).
3. Run `npm run test:e2e`, which builds a fresh database from every migration.

Never edit a migration that has been released: write a new one instead.

## Troubleshooting

- **"Can't reach your Cyra server"**: the API isn't running. In development,
  start `npm run start:dev` as well as `npm run dev:web`.
- **"Not Found" at http://localhost:3000**: the web app hasn't been built.
  Run `npm run build`.
- **A movie won't play / "Open in an external player"**: either the browser
  can't decode that file (see below), or the file isn't reachable. Check that
  `MEDIA_PATH` (Docker) or `MEDIA_DIR` (from source) points at a folder that
  exists (an unplugged external drive causes this).
- **Movies have no backdrop or description**: those details are saved when a
  movie is first matched. Movies matched before details were added don't have
  them yet.
- **Signed out unexpectedly**: logins last 7 days, and changing your password
  signs out every device.

## Things to know

- **Stream URLs carry your login token.** `<video>` tags cannot send an
  `Authorization` header, so `GET /files/:id/stream` also accepts
  `?token=<accessToken>`. Anyone with that URL can stream as you until the
  token expires (7 days) or you change your password. Don't share it.
- **Changing your password signs you out everywhere**, including the session
  that made the change. Every existing token stops working, so log in again.
- **Background jobs live in memory.** Only one scan or match runs at a time
  (a second one gets `409`). Restarting the server forgets the current job;
  the files and matches it already saved stay in the database.
- **Not every file plays in a browser.** MP4, M4V and WebM play everywhere;
  MKV and MOV depend on the browser and codecs; AVI, WMV, FLV, MPEG and TS
  are listed and streamed but need an external player such as VLC. The app
  offers a copy-link and download option for those.
- **Upgrades back up the database automatically** whenever they change it.
  See [Database migrations](#database-migrations) for how to restore one.

## License

[MIT](LICENSE)
