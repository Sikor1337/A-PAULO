---
id: adr-0004-own-icalendar-feed
status: Accepted
last_reviewed: 2026-11-29
type: decision
scope: backend/modules/calendar
---

# Kalendarz udostępniamy własnym feedem iCalendar zamiast integracją z Google Calendar

Wydarzenia są dostępne jako feed `.ics` pod adresem z tokenem, który użytkownicy subskrybują w
swoim kalendarzu. Opis: [05_calendar_module.md](../../technical/backend/05_calendar_module.md);
analiza: [spike Google Calendar](../../archive/google-calendar-spike.md).

## Kontekst
Użytkownicy chcą widzieć wydarzenia w swoich kalendarzach. Integracja z Google Calendar wymaga
kont, uprawnień OAuth i utrzymania synchronizacji.

## Decyzja
Własny feed iCalendar: jednokierunkowy, bez OAuth i bez zależności od konkretnego dostawcy
kalendarza. Feed jest chroniony tokenem w URL, a nie JWT (zob. [02_rest-api-contract.md](../../technical/backend/02_rest-api-contract.md)).

## Rozpatrywane alternatywy
Integracja z Google Calendar API — przeanalizowana w spike'u i odrzucona
(szczegóły w [archiwalnym spike'u](../../archive/google-calendar-spike.md)).

## Konsekwencje
- Ułatwia: działa z każdym klientem kalendarza, brak synchronizacji dwukierunkowej do utrzymania.
- Utrudnia: kalendarz użytkownika odświeża się według własnego harmonogramu klienta; token w URL
  jest sekretem, który wymaga ochrony.

## Notatki
Decyzja oparta na spike'u, spisana po fakcie.
