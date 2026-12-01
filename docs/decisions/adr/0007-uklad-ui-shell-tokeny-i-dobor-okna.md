---
id: adr-0007-ui-shell-tokens-dialog-choice
status: Accepted
last_reviewed: 2026-11-30
type: decision
scope: frontend/src
---

# Wspólny układ UI: AppShell, tokeny kolorów i reguła doboru okna

Aplikacja ma jeden układ widoków chronionych (panel boczny, pasek górny, treść), jedną barwę akcji
głównej i jedną regułę wyboru formy okna. Opis działania: [frontend-architecture.md](../../technical/frontend/frontend-architecture.md);
przegląd, z którego wynika decyzja: [ui-layout-review.md](../../technical/frontend/ui-layout-review.md).

## Kontekst
Strony miały własne nagłówki, trzy barwy przycisku głównego, tekst poniżej 12 px, modale bez
pułapki fokusu oraz dwa osobne wpisy menu dla kalendarza. Szczegóły podopiecznego i wolontariusza
otwierały się w modalu bez adresu URL, a filtry listy nie przetrwały odświeżenia.

## Decyzja
- `PageShell` zachowuje nazwę i API, a jego treść to `AppShell`: jasne tło, pasek górny z
  okruszkami i menu konta, `Sidebar` z `navConfig`, dolny pasek `BottomNav` na telefonie.
- Tokeny w `@theme` (`index.css`) definiują barwę akcji i kolory semantyczne; komponenty na razie
  używają klas `indigo-600/700` bezpośrednio. Najmniejszy tekst to 12 px, `:focus-visible` jest
  globalny, brak `!important`.
- Nagłówek strony to `PageHeader`: jedna akcja główna, akcje drugorzędne w menu „Więcej”.
- Filtry list: `FilterBar` + `useUrlFilters` (query string z listą dozwolonych wartości).
- Reguła doboru okna:
  - szczegóły i historia rekordu: `Drawer` (panel boczny, na telefonie pełny ekran); wyjątek: Grupy
    podglądają podopiecznego/wolontariusza w `DetailModal`;
  - krótka edycja lub tworzenie: `FormModal` na wspólnym `Modal` (focus trap, `aria-labelledby`,
    powrót fokusu, blokada przewijania, Esc zamyka tylko górne okno);
  - potwierdzenia i komunikaty: `AppDialogProvider`;
  - edycja rekordu z więcej niż ok. 5 polami, który ma `Drawer` ze szczegółami (podopieczny, wolontariusz): `FormPanel`
    (panel boczny w kształcie `Drawer`, przypięty nagłówek i stopka z „Zapisz zmiany”, zakładki (Dane podstawowe | Notatki;
    wszystkie pola zamontowane, nieaktywna zakładka tylko ukryta); zastępuje szufladę szczegółów na czas edycji, a po zapisie lub zamknięciu szuflada wraca
    na ekran;
  - długi formularz (np. wydarzenie kalendarza): osobna strona z własnym adresem URL;
  - potwierdzenie sukcesu: komunikat `role="status"`.
- Kalendarz to jedna trasa `/calendar` (Miesiąc, Lista, Kalendarz Google); `/pap-calendar` i
  `/events` przekierowują w obrębie tego samego `ProtectedRoute CAN_VIEW_EVENTS`.

## Rozpatrywane alternatywy
- Przemianowanie `PageShell` na `AppShell` we wszystkich importach: odrzucone (20 importów i testy
  mockujące moduł), zostaje wrapper.
- Jasne tło `body`: odrzucone, bo strony publiczne polegają na ciemnym tle; jasne tło daje `AppShell`.
- Drawer także dla Działów i Zadań: odłożone (te strony nie mają dziś widoku szczegółów).

## Konsekwencje
- Ułatwia: spójny wygląd, nawigacja klawiaturą, linki do przefiltrowanych list.
- Utrudnia: nowy ekran musi używać `PageHeader`, `navConfig` i tokenów; test `designRules.test.ts`
  pilnuje zakazanych klas.
- Bez zmian: [ADR-0006](./0006-wersjonowana-historia-informacji.md) (historia nadal scala audyt z
  `info-history`) i [ADR-0004](./0004-wlasny-feed-icalendar.md) (feed `.ics`, modal subskrypcji).
