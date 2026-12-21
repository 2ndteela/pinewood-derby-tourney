# Pinewood Derby Tourney

Runs a pinewood derby on one laptop: race control in one browser window, results on the TV
(HDMI) in another. Data is kept in a local SQLite file. Design: [docs/architecture.md](docs/architecture.md).

| Folder | What |
| --- | --- |
| `client/` | React + Vite app |
| `server/Derby.Api` | ASP.NET Core API, EF Core + SQLite (`db/derby.db`), serves the built client |
| `server/Derby.Engine` | Tournament rules: round robin, bracket, Swiss. Pure functions, no I/O |
| `server/Derby.Engine.Tests` | Checks the engine against races recorded from the original JS engine |

## Run

```sh
npm run setup   # once: installs client + server dependencies
npm run dev     # API on 127.0.0.1:5000 (dotnet watch) + client on http://127.0.0.1:5173 (Vite, proxies /api)
npm start       # race day: builds the client into the server, then one server on http://127.0.0.1:5000
npm test        # engine tests
```

Ctrl+C stops everything.

## Engine fixtures

Fixtures in `server/Derby.Engine.Tests/Fixtures` come from the JS engine in `client/src/tournament`.
Regenerate them with `node server/Derby.Engine.Tests/Oracle/generate-fixtures.mjs`.

## Database migrations

```sh
cd server
dotnet tool restore
dotnet ef migrations add <Name> --project Derby.Api
```

The server applies migrations on startup.
