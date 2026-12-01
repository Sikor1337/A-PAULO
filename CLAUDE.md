# A-PAULO

System do zarządzania wolontariatem, podopiecznymi, grupami oraz obiegiem Kart BO (koordynatorzy
i wolontariusze organizacji pomocowej). Monorepo: `backend/` (FastAPI, PostgreSQL) i
`frontend/` (React, Vite).

## Commands

Backend (`cd backend`, PowerShell): Python zawsze jako `..\.venv\Scripts\python.exe -m <narzędzie>`
(venv leży w `.venv` w katalogu głównym repo, nie w `backend/`).

- Testy: `pytest -q` — PostgreSQL ze `DATABASE_URL`/`TEST_DATABASE_URL`; na wspólnej bazie ustaw `TEST_SCHEMA` (własny schemat, nie `public`/`PRODUCTION_SCHEMA`; przygotuj raz: `alembic -x db_schema=<TEST_SCHEMA> upgrade head`). Każdy test działa w transakcji cofanej na końcu; bez bezpiecznej bazy testy DB są pomijane
- Migracje: `alembic upgrade head`, `alembic revision --autogenerate -m "..."`
- Seed: `scripts.seed_required_data` (wymagane), `scripts.seed_sample_data` (przykładowe)
- `ruff` i `mypy` są skonfigurowane w `pyproject.toml`, ale **nie ma ich w `requirements.txt`**
  — instalacja wymaga zgody

Frontend: skrypty w `frontend/package.json`.

Backend wymaga PostgreSQL i `backend/.env` (`DATABASE_URL`, `SECRET_KEY` są wymagane; wzór w
`backend/.env.example` / `backend/README.md`). Frontend działa bez `.env`; opcjonalnie `VITE_API_URL`.

## Layout

- `backend/app/modules/<moduł>/` — moduły biznesowe, każdy z `api/`, `services/`,
  `repositories/`, `models/`, `schemas/`, `tests/`, `dependencies.py`. Warstwy:
  API → Services → Repositories; logika biznesowa nie trafia do `api/`.
- `backend/app/core/` — config, błędy, walidacja, uploady; `backend/app/infrastructure/sql/` —
  fabryka sesji i rejestr modeli.
- `frontend/src/{pages,components,hooks,services,stores,types}/` — Zustand (stan), TanStack
  Query + Axios (API).

Dokumentacja: zacznij od `docs/00_KNOWLEDGE-MAP.md` (jedyny punkt wejścia). Przed zmianami czytaj
`docs/technical/backend/01_backend-architecture.md`, `docs/technical/backend/02_rest-api-contract.md`,
`docs/technical/backend/03_permissions.md` i `docs/technical/frontend/frontend-architecture.md`.

## Constraints

- **Git:** żadnych `commit`, `push`, `rebase`, `merge`, `reset` bez wyraźnej zgody w rozmowie —
  pytaj za każdym razem.
- **Python:** zawsze przez `.venv` z katalogu głównego repo, nigdy systemowy. Instalacja zależności wymaga zgody.
- **Migracje:** tylko `alembic revision --autogenerate`, nigdy ręcznie. Nowy model musi być
  zarejestrowany w rejestrze modeli (`infrastructure/sql`), inaczej autogenerate go pominie.
- **Sekrety:** nie czytaj ani nie edytuj `.env`; nie wpisuj kluczy/haseł do kodu i docs.
- **ai-tools:** w pierwszej kolejności używaj skilli, agentów i narzędzi z pluginu `ai-tools`
  (np. `ai-tools:code-reviewer`, `ai-tools:explorer`, `ai-tools:test-writer`,
  `ai-tools:api-design`, `ai-tools:database-design`, `ai-tools:react-patterns`); dopiero gdy
  żadne nie pasuje, sięgaj po ogólne odpowiedniki.
- **Docs:** zmiana kontraktu API lub uprawnień = aktualizacja odpowiedniego pliku w `docs/`.
