---
id: adr-0001-backend-architecture-and-stack
status: Accepted
last_reviewed: 2026-11-29
type: decision
scope: backend
---

# Backend to modularny monolit warstwowy na FastAPI, synchronicznym SQLAlchemy i PostgreSQL

Kod dzieli się na moduły biznesowe, a w każdym na warstwy API → Services → Repositories →
Infrastructure; moduły rozmawiają ze sobą tylko przez serwisy. Stos to FastAPI, synchroniczna
sesja SQLAlchemy i PostgreSQL, a migracje powstają wyłącznie przez Alembic autogenerate. Zasady
opisuje [01_backend-architecture.md](../../technical/backend/01_backend-architecture.md).

## Kontekst
Mały zespół, jedna aplikacja, kilka osób i kilkadziesiąt zapytań dziennie. Liczy się prostota:
jednolity podział odpowiedzialności we wszystkich modułach, granice, które nie zamienią monolitu
w splątany kod, i brak narzutu technicznego ponad potrzebę.

## Decyzja
- **Architektura:** jedna aplikacja podzielona na moduły, a w modułach warstwy z jednym kierunkiem
  zależności. Logika biznesowa tylko w `services/`. Wybrano prosty, poziomy podział, który łatwo
  zrozumieć i powtórzyć w każdym module.
- **Granice modułów:** cross-module tylko przez warstwę serwisów (np. `PermissionService` z
  `security`). Dopuszczalne jest użycie cudzego modelu jako typu lub relacji FK (np. `User`).
  Zależności cykliczne są zakazane: wspólną logikę wydziela się do `core/` albo osobnego modułu.
- **Stos:** synchroniczny SQLAlchemy zamiast wariantu asynchronicznego — prostsze repozytoria i
  testy (SQLite in-memory w `conftest.py`), bez narzutu `async` w warstwie danych. PostgreSQL
  jako baza produkcyjna.
- **Migracje:** tylko `alembic revision --autogenerate`, bez ręcznego pisania. Każdy nowy model
  musi być zarejestrowany w `infrastructure/sql/models_registry.py`, jedynym miejscu importu
  modeli. Migracje danych (np. utworzenie grup systemowych) dopisuje się do wygenerowanej
  migracji, zob. [03_permissions.md](../../technical/backend/03_permissions.md).

## Rozpatrywane alternatywy
- Clean Architecture — odrzucona jako zbyt rozbudowana dla skali projektu.
- Ręczne pisanie migracji — odrzucone ze względu na ryzyko rozjazdu modeli i schematu.
- Mikroserwisy, SQLAlchemy async, inna baza — nie rozważane na piśmie (brak udokumentowanej
  alternatywy).

## Konsekwencje
- Ułatwia: jednolita struktura, wdrożenie jednego procesu, jeden punkt wejścia do logiki cudzego
  modułu, proste testy i prosty model transakcji (zob. ADR-0003 o audycie), schemat zgodny z
  modelami.
- Utrudnia: granice modułów są konwencją, a nie wymuszeniem narzędziem. Znane odstępstwa
  (repozytoria `attachments`, `recruitment`, `tasks`, `departments` sięgające po cudze modele)
  są wypisane w dokumencie technicznym jako do usunięcia.
- Utrudnia: przejście na `async` wymagałoby przepisania repozytoriów i zależności; testy działają
  na SQLite, a produkcja na PostgreSQL, więc różnice dialektów mogą przeciekać; zapomniany import
  w rejestrze modeli cicho pomija model i wymaga dyscypliny przy review.

## Notatki
Decyzja retroaktywna — spisana po fakcie z kodu i dokumentacji.
