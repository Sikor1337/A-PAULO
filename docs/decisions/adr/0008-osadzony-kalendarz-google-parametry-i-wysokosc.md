---
id: adr-0008-embedded-google-calendar
status: Accepted
last_reviewed: 2026-11-30
type: decision
scope: frontend/src/features/calendar
---

# Osadzony Kalendarz Google: parametry embed i układ wysokości

Uzupełnia [ADR-0004](./0004-wlasny-feed-icalendar.md) (kalendarz własny feed, osadzenie Google
jest tylko podglądem) oraz zapis „modal subskrypcji bez zmian” w [ADR-0007](./0007-uklad-ui-shell-tokeny-i-dobor-okna.md).

## Kontekst
Zakładka „Kalendarz Google” na `/calendar` osadza publiczny kalendarz w `iframe`. Domyślny embed
pokazuje ikony drukowania, wyboru kalendarzy i napis strefy, a stała wysokość `iframe` ucinała
dolne tygodnie miesiąca (wrapper ma `overflow-hidden`, a `scrolling="no"` blokowało przewijanie).

## Decyzja
- URL embed (`googleCalendarUrl.ts`) dodaje `showPrint=0`, `showCalendars=0`, `showTz=0`. Parametry
  nie są w oficjalnej dokumentacji Google (opisują je źródła zewnętrzne). Sprawdzone w przeglądarce
  zalogowanej do Google: ukrywają ikonę drukowania, wybór kalendarzy i napis strefy.
- Dla ikony „Prześlij opinię” Google nie udostępnia parametru (brak go w dokumentacji i opisach
  zewnętrznych). Zasłania ją overlay nad `iframe` (`data-testid="google-feedback-cover"`, od
  szerokości `md`), który ma dokładnie kolor tła nagłówka Google (`#f0f4f9`). Tło wrappera ma ten
  sam kolor, więc overlay jest niewidoczny także zanim `iframe` się załaduje i pojawia się razem z
  nim. Ma nieco większy rozmiar niż przycisk ikony w Google (52 × 52 px wobec 48 × 48,
  `right-[134px] top-[2px]`), więc pokrywa też obszar klikalny, a nie nachodzi na przełącznik widoku. Overlay jest kruchy: zależy od położenia ikony w nagłówku Google i od jego koloru, więc
  po zmianie układu przez Google trzeba go skorygować albo usunąć.
- `iframe` ma wysokość wypełniającą okno (`calc(100dvh - 15.5rem)`) z minimum `420px`, więc cały
  miesiąc mieści się w oknie bez przewijania strony; przy niskim oknie Google skraca komórki
  (skrót „+ więcej”). `iframe` jest bez `scrolling="no"`, więc zawartość się przewija zamiast być ucinana.
- Własna siatka „Miesiąc”: wiersze mają wysokość co najmniej `3rem` i skalują się do wysokości
  okna (`calc((100dvh - 22rem) / 6)`), a komórka rośnie, gdy ma więcej wydarzeń.
- `referrerPolicy="no-referrer"` zostaje. Brak `sandbox` na `iframe` jest świadomy: Google
  Calendar wymaga skryptów i formularzy z własnej domeny, a osadzamy tylko publiczny kalendarz.
- Treść modalu subskrypcji jest uproszczona ([BDR-0005](../bdr/0005-decyzje-z-review-uzytkownicy-i-kalendarz.md));
  zasada z ADR-0004 (token w adresie feedu to sekret, bez OAuth) bez zmian.

## Rozpatrywane alternatywy
- Zasłonięcie wszystkich ikon overlayem: odrzucone; overlay tylko dla ikony opinii, bo dla niej nie ma parametru.
- Własny widok zamiast osadzenia: poza zakresem, zob. ADR-0004.

## Konsekwencje
- Jeżeli Google zmieni obsługę parametrów lub układ nagłówka, ikony mogą wrócić albo overlay może się rozjechać; nie wpływa to na działanie kalendarza.
