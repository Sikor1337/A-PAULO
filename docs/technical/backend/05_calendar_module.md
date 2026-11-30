---
id: backend-calendar
status: current
last_reviewed: 2026-11-30
type: reference
scope: backend/modules/calendar
---

# Moduł `calendar` — wydarzenia i iCalendar

## Architektura backendu

Moduł znajduje się w `backend/app/modules/calendar/` i zachowuje standardowy
podział `api → services → repositories → models`. PostgreSQL jest źródłem
prawdy. Google Calendar jest wyłącznie jednokierunkowym odbiorcą feedu.

Główne tabele:

- `calendar_events` — treść, termin, strefa, cały dzień, RRULE, widoczność,
  autor, stabilny UID, SEQUENCE i daty audytowe;
- `calendar_feed_tokens` — jeden aktywny token na użytkownika, zapisany tylko
  jako SHA-256;
- `calendar_audit` — utworzenie, edycja, anulowanie, usunięcie wydarzenia oraz
  wygenerowanie/unieważnienie tokenu.

Odczyt wymaga `CAN_VIEW_EVENTS`, a zmiany `CAN_MANAGE_EVENTS`. Widoczność
`admins` oznacza użytkowników z `CAN_MANAGE_EVENTS`, nie sztywną rolę. Backend
egzekwuje permissions niezależnie od frontendu.

## API

- `GET/POST /api/v1/calendar/events`
- `GET/PATCH/DELETE /api/v1/calendar/events/{id}`
- `POST /api/v1/calendar/events/{id}/cancel`
- `GET /api/v1/calendar/events/{id}.ics`
- `GET/POST/DELETE /api/v1/calendar/feed-token`
- `GET /api/v1/calendar-feeds/{token}.ics` — publiczny technicznie, chroniony
  sekretnym tokenem

Feed ma `text/calendar; charset=utf-8`, `Cache-Control: private, no-store`,
stabilne UID, DTSTAMP, SEQUENCE, RRULE i `STATUS:CANCELLED`. Daty godzinowe są
publikowane w UTC, co zachowuje jednoznaczność przy zmianach czasu; wydarzenia
całodniowe używają `VALUE=DATE`.

Feed nie publikuje opisu ani danych domenowych — tylko tytuł, termin,
lokalizację i dane techniczne. Tytuły i lokalizacje nie mogą zawierać danych
wrażliwych. Filtr `uvicorn.access` maskuje token w logach. Na produkcji należy
ustawić `ENVIRONMENT=production`; wtedy endpoint feedu odrzuca żądania HTTP.
Render musi przekazywać prawidłowy nagłówek protokołu proxy.

Jawny adres jest zwracany tylko podczas generowania. Rotacja zastępuje hash i
natychmiast unieważnia stary URL. Nie da się odtworzyć utraconego adresu bez
wygenerowania nowego. Odebranie właścicielowi tokenu `CAN_VIEW_EVENTS` również
natychmiast blokuje feed. Backend odrzuca daty bez jawnej strefy czasowej oraz
reguły RRULE zawierające niepoprawną składnię lub dodatkowe linie iCalendar.

## Frontend

Trasa `/calendar` ma trzy widoki: własny kalendarz miesięczny, listę i zakładkę „Kalendarz Google”
([ADR-0008](../../decisions/adr/0008-osadzony-kalendarz-google-parametry-i-wysokosc.md)).
Pole strefy czasowej nie jest wybierane w UI; backend zapisuje domyślną `Europe/Warsaw`.
Obsługuje filtrowanie po statusie i widoczności, sortowanie po początku,
szczegóły, CRUD, anulowanie,
wydarzenia całodniowe i podstawowe reguły cykliczne. Akcje modyfikujące są
widoczne tylko z `CAN_MANAGE_EVENTS`.

Pozycja menu „Subskrybuj kalendarz” otwiera modal, który generuje i kopiuje prywatny link.
Tekst jest bez żargonu (bez „.ics”, „feed”, „token” poza samym linkiem): jedno zdanie, po co jest
subskrypcja, trzy krótkie kroki oraz informacja, że link jest prywatny, a nowy adres wyłącza stary,
ale nie usuwa danych już pobranych.

## Rozwój

Synchronizacja dwukierunkowa i OAuth Google pozostają poza etapem pierwszym.
Jeżeli zostaną dodane, nie powinny zmieniać zasady, że A-PAULO jest źródłem
prawdy, dopóki produkt nie zdefiniuje jawnej polityki konfliktów.
