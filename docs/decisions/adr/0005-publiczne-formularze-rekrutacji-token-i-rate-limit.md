---
id: adr-0005-public-recruitment-forms-token-rate-limit
status: Accepted
last_reviewed: 2026-11-29
type: decision
scope: backend/modules/recruitment
---

# Publiczne formularze rekrutacji są chronione tokenem i limitem żądań, bez JWT

Kandydaci wypełniają formularze bez konta. Endpointy publiczne wymagają tokenu w nagłówku
`X-Recruitment-Token` i podlegają limitowi żądań. Opis: [06_recruitment_module.md](../../technical/backend/06_recruitment_module.md).

## Kontekst
Rekrutacja ma być otwarta dla osób spoza systemu, ale publiczny endpoint nie może być otwarty na
nadużycia.

## Decyzja
Zamiast kont tymczasowych: token rekrutacyjny w nagłówku i rate limit (429 z `Retry-After`).
Każdy nowy endpoint publiczny musi mieć taki sam token i opis w kontrakcie REST.

## Rozpatrywane alternatywy
Brak udokumentowanej alternatywy (decyzja retroaktywna).

## Konsekwencje
- Ułatwia: kandydat nie zakłada konta.
- Utrudnia: limit żądań działa w pamięci procesu, więc nie jest współdzielony między workerami;
  przy większej liczbie workerów realny limit rośnie.

## Notatki
Decyzja retroaktywna.
