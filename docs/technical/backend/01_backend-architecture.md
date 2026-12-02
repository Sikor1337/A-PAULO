---
id: backend-architecture
status: current
last_reviewed: 2026-12-02
type: reference
scope: backend/app
---

# Architektura backendu

**Architektura warstwowa zorganizowana jako modularny monolit** (FastAPI, SQLAlchemy sync,
PostgreSQL). Kod dzieli się na cztery warstwy poziome **API → Services → Repositories →
Infrastructure**; każda ma jedno zadanie i zależy wyłącznie od warstwy bezpośrednio niżej.
`core/` i błędy są przekrojowe — mogą być importowane na każdym poziomie. Wybrano warstwy zamiast
Clean Architecture: prosty, poziomy podział odpowiedzialności, łatwy do zrozumienia i identyczny
we wszystkich modułach.

```mermaid
flowchart TB
    API --> Services --> Repositories --> Infrastructure
    API -.-> Core
    Services -.-> Core
    Repositories -.-> Core
```

## Zasady (obowiązujące)

1. **Kierunek zależności.**

   | Warstwa | Może importować |
   |---|---|
   | API | Services własnego modułu, Core |
   | Services | Repositories własnego modułu, Services innych modułów, Core |
   | Repositories | Infrastructure, Core |
   | Infrastructure | Core |

2. **Zakaz przeskakiwania warstw:** `API → Repositories`, `API → Infrastructure`,
   `Services → Infrastructure` są błędem.
3. **Cross-module wyłącznie przez warstwę serwisów** (np. `PermissionService` z `security`).
   Import repozytorium lub logiki cudzego modułu jest niedozwolony. Dopuszczalne: użycie cudzego
   modelu jako typu lub relacji FK (np. `User` w `api/` i serwisach, modele `pi` w modelach
   `recruitment`/`departments`). *Znane odstępstwa do usunięcia:* `attachments` → `pi.repositories`,
   `security` → `core_data.repositories`, repozytoria `attachments`/`recruitment`/`tasks`/`departments`
   zapytujące modele `pi` (i inne cudze) bezpośrednio.
4. **Brak zależności cyklicznych.** Gdy dwa serwisy się potrzebują: wydziel wspólną logikę do `core/`
   lub osobnego modułu, albo zrewiduj podział (może powinny być jednym modułem).
5. **Logika biznesowa tylko w `services/`.** Nie trafia do `api/`, `repositories/` ani `schemas/`.
6. **Autoryzacja egzekwowana na backendzie** (`require_permission`), niezależnie od frontendu.

## Odpowiedzialność warstw

| Warstwa | Robi | Nie robi |
|---|---|---|
| `api/` | endpointy, walidacja wejścia (Pydantic), kody HTTP, kontrola uprawnień, delegacja do serwisu | logiki biznesowej; importu repozytoriów i modeli ORM |
| `services/` | logika biznesowa i przypadki użycia, orkiestracja wielu repozytoriów w jednej operacji, zapis audytu | typów HTTP (`Request`, `Response`); zapytań SQL |
| `repositories/` | odczyt/zapis danych; zwracają encje ORM | logiki biznesowej; importu `api/` i `services/` |
| `schemas/` | walidacja i kształt danych wejścia/wyjścia (Pydantic) | logiki biznesowej |
| `models/` | modele ORM mapowane na tabele | logiki |

Nazewnictwo schematów: `<Zasób>CreateRequest`, `<Zasób>UpdateRequest`, `<Zasób>Response`.
Serwisy rzucają klasy z `core/errors.py` bezpośrednio; własne wyjątki modułu, jeśli powstaną, mają po nich dziedziczyć.

## Wstrzykiwanie zależności (`dependencies.py` modułu)

Łańcuch: `API → Depends(get_<zasób>_service) → Service → Repository → Session (get_db z core)`.

```python
def get_group_repository(session: Session = Depends(get_db)) -> GroupRepository:
    return GroupRepository(session)

def get_group_service(repo: GroupRepository = Depends(get_group_repository)) -> GroupService:
    return GroupService(repo)
```

- `api/` deklaruje `Depends()` na serwisach, `require_permission(...)` i (w endpointach `/audit`)
  `AuditReaderPort` — nigdy na repozytorium ani sesji DB.
- Serwisy nie używają `Depends()`; zależności dostają przez `__init__`.
- Sesję DB dostają tylko repozytoria.

## Struktura

```text
backend/app/
├─ main.py                 # routery pod /api/v1, handlery błędów
├─ core/                   # config, errors, dependencies (get_db), audit (porty), uploads, walidacja
├─ infrastructure/
│  ├─ sql/                 # fabryka sesji, SQLRepository, models_registry.py
│  └─ storage/             # magazyn załączników: kontrakt + adapter Neon Object Storage (S3, [ADR-0009](../../decisions/adr/0009-neon-object-storage-dla-zalacznikow.md))
└─ modules/<moduł>/{api,services,repositories,models,schemas,tests}/ + dependencies.py
```

`core/` i `infrastructure/` nie zawierają logiki biznesowej. Moduły: `core_data` (użytkownicy i dane
słownikowe współdzielone przez inne moduły), `security` (uwierzytelnianie, grupy, permissions),
`pi` (podopieczni, wolontariusze, grupy, karty BO), `recruitment`, `departments`, `tasks`,
`calendar`, `attachments`, `audit`, `bug_reports`.

**`security`** jest modułem przekrojowym: inne moduły chronią endpointy przez
`require_permission(KOD)` / `require_any_permission(...)` z `security/dependencies.py`, a logikę
uprawnień czerpią z `PermissionService` — zob. [03_permissions.md](03_permissions.md).

**Nowy model ORM musi być zaimportowany w `infrastructure/sql/models_registry.py`**, inaczej
`alembic revision --autogenerate` go pominie. Migracje tylko przez autogenerate.

## Błędy

Serwis rzuca wyjątek z `core/errors.py`, globalny handler (`register_error_handlers`) zamienia go na
odpowiedź HTTP — `api/` nie obsługuje wyjątków ręcznie.

| Wyjątek | HTTP |
|---|---|
| `BadRequestError` | 400 |
| `AuthenticationError` | 401 |
| `PermissionError` | 403 |
| `NotFoundError` | 404 |
| `ConflictError` | 409 |
| `ValidationException` / błąd Pydantic | 422 |
| nieobsłużony | 500 `{"detail": "Internal server error"}` |

Ciało odpowiedzi: `{"detail": "<komunikat>"}` (dla 422 lista błędów pól).

## Audyt i transakcje

Serwis zapisuje zmianę i wpis audytu w tej samej sesji, jednym `commit()`; sesja blokuje commit
bez wpisu audytu (`skip_audit=True` tylko jawnie, dla miejsc jeszcze nieobjętych audytem).
Szczegóły: [04_audit_module.md](04_audit_module.md).

## Testy

`pytest -q` w `backend/`, SQLite in-memory (`conftest.py`); testy modułu w `modules/<moduł>/tests/`.

| Poziom | Co | Izolacja |
|---|---|---|
| Unit | logika serwisów | podstawione repozytoria |
| Integration | endpointy przez `TestClient` + baza testowa | z nagłówkami autoryzacji; sprawdzany kod i kształt odpowiedzi |

Nowe uprawnienie = test pozytywny i test `403`.

Endpointy list i zapisy po wielu wierszach mają test stałej liczby zapytań (`test_query_counts.py`:
licznik `before_cursor_execute` na połączeniu testu, bez `SET LOCAL` i savepointów). Pętle z
zapytaniem na wiersz zastępuj zapytaniami zbiorczymi (`IN`, `enrich_many`) w repozytorium.

## Pula połączeń i kompresja

- Silnik PostgreSQL ma jawną pulę: `pool_size=10`, `max_overflow=10`, `pool_recycle=1800`,
  `pool_timeout=30` (`infrastructure/sql/factory.py`; dla SQLite bez tych opcji). Sync endpointy
  (ADR-0001) działają na wątkach Starlette, więc pula ogranicza liczbę połączeń do bazy; wartości
  trzeba zgodzić z limitem połączeń hosta (pooler Neon/Supabase).
- `JsonGZipMiddleware` (`core/compression.py`, próg 1 KB) kompresuje wyłącznie `application/json`.
  Autoryzacja idzie nagłówkiem `Authorization` (bez ciasteczek, CORS bez `credentials`), więc ryzyko
  BREACH dla odpowiedzi JSON jest praktycznie nieistotne.
