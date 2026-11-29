# Design: Leitner Box & Spaced Repetition

## Server (`feature/leitner`)
- `LeitnerRouting` exposes authenticated endpoints under `/api/v2/leitner` and `/api/leitner` (`GET /cards`, `POST /cards`, `POST /review`, `POST /reminder-time`, `GET /reminder-time`, `GET /stats`, `GET /box-counts`, `DELETE /cards/{cardId}`).
- `LeitnerService` defines `BOX_INTERVAL_DAYS = {1: 1, 2: 3, 3: 7, 4: 14, 5: 30}`, validates `customWord` with `WordInputValidator`, and caches reminder preferences in Redis (`leitner:reminder:`).
