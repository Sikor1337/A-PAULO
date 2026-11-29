---
id: knowledge-map
title: Mapa wiedzy — punkt wejścia do dokumentacji
status: current
type: reference
scope: docs/knowledge-map
last_reviewed: 2026-11-29
---

# Mapa wiedzy — A-PAULO

Jedyny punkt wejścia do `docs/`. Zanim czegokolwiek szukasz, zacznij tutaj. Dokumenty opisują
**stan systemu**; przy sprzeczności z kodem wygrywa kod, a sprzeczność jest defektem docs.

Pliki mają front-matter: `id`, `status` (`current` / `archived`), `type`, `scope`,
`last_reviewed` (wyjątki: wymagania biznesowe i plan hostingu — treść celowo bez zmian, bez front-matter). Zmieniasz zachowanie opisane w dokumencie → zaktualizuj dokument i `last_reviewed`.

## Od czego zacząć

| Zadanie | Czytaj |
|---|---|
| Pierwszy kontakt | [wymagania biznesowe](./business/01_wymagania_biznesowe.md) → [architektura backendu](./technical/backend/01_backend-architecture.md) |
| Zmiana w backendzie | architektura backendu → dokument modułu (niżej) |
| Nowy/zmieniony endpoint | [kontrakt REST](./technical/backend/02_rest-api-contract.md) → [permissions](./technical/backend/03_permissions.md) |
| Zmiana we frontendzie | [architektura frontendu](./technical/frontend/frontend-architecture.md) |

## Biznes

| Dokument | Zakres |
|---|---|
| [wymagania biznesowe](./business/01_wymagania_biznesowe.md) | funkcje MVP / v1.0.0 / plan v2.0.0, role, obieg Kart BO |

## Backend (`backend/app/`)

| Dokument | Zakres |
|---|---|
| [architektura](./technical/backend/01_backend-architecture.md) | warstwy, zakazy zależności, błędy, testy |
| [kontrakt REST](./technical/backend/02_rest-api-contract.md) | konwencje URL, odpowiedzi, błędy, paginacja |
| [permissions](./technical/backend/03_permissions.md) | `modules/security` — grupy, katalog uprawnień, jak dodać permission |
| [audit](./technical/backend/04_audit_module.md) | `modules/audit` — append-only historia zmian |
| [calendar](./technical/backend/05_calendar_module.md) | `modules/calendar` — wydarzenia, feed iCalendar |
| [recruitment](./technical/backend/06_recruitment_module.md) | `modules/recruitment` — dostęp do ankiety, wdrożenie, ankiety odejścia |

## Frontend (`frontend/src/`)

| Dokument | Zakres |
|---|---|
| [architektura](./technical/frontend/frontend-architecture.md) | stan serwerowy, sesja, zimny start backendu, responsywność, ankiety |

## Archiwum (`archive/`)

Spike'i i plany z już podjętymi decyzjami — kontekst historyczny, **nie opis stanu**.

| Dokument | O czym |
|---|---|
| [plan hostingu](./archive/hosting-plan.md) | porównanie opcji hostingu backendu, frontendu i bazy |
| [spike Google Calendar](./archive/google-calendar-spike.md) | analiza integracji; wynik: własny feed iCalendar |
| [spike e-mail](./archive/email-spike.md) | wybór dostawcy e-maili transakcyjnych |

## Czego tu nie ma

- Słownika domeny (`CONTEXT.md`) i rejestru decyzji (ADR) — jeszcze nie istnieją.
- Dokumentów modułów `pi`, `core_data`, `departments`, `tasks`, `attachments`, `bug_reports`.
- Runbooków wdrożeniowych (stan hostingu: tylko w archiwum).
