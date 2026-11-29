---
id: adr-0003-append-only-audit-same-transaction
status: Accepted
last_reviewed: 2026-11-29
type: decision
scope: backend/modules/audit
---

# Audyt jest append-only i zapisywany w tej samej transakcji co zmiana

Zmiana danych i wpis audytu trafiają do bazy jednym `commit()`. Sesja odmawia commitu bez wpisu
audytu, chyba że jawnie podano `skip_audit=True`. Szczegóły: [04_audit_module.md](../../technical/backend/04_audit_module.md).

## Kontekst
Aplikacja przechowuje dane osób potrzebujących pomocy; musi być jasne, kto i co zmienił. Audyt
zapisywany osobno mógłby się rozjechać ze zmianą.

## Decyzja
Wpis audytu w tej samej sesji i transakcji co zmiana, a `AuditAwareSession` blokuje commit
bez wpisu. Historia jest tylko dopisywana, nigdy zmieniana. `skip_audit=True` jest zarezerwowane
dla miejsc jeszcze nieobjętych audytem.

## Rozpatrywane alternatywy
Brak udokumentowanej alternatywy (decyzja retroaktywna).

## Konsekwencje
- Ułatwia: zmiana i jej ślad są atomowe; pominięcie audytu wychodzi w testach jako błąd.
- Utrudnia: każdy nowy zapis wymaga obsługi audytu; `skip_audit` osłabia gwarancję tam, gdzie użyte.

## Notatki
Decyzja retroaktywna.
