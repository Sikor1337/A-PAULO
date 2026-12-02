---
id: frontend-architecture
status: current
last_reviewed: 2026-12-02
type: reference
scope: frontend/src
---

# Architektura Frontendu

## Stan serwerowy i cache

- React Query obsługuje dane pobierane z backendu.
- Aplikacja używa jednej instancji `QueryClient` z
  `frontend/src/lib/queryClient.ts`.
- Komponenty i store nie powinny tworzyć dodatkowych globalnych klientów.
- Domyślny `staleTime` to 60 s (`DEFAULT_STALE_TIME_MS`): powrót na ekran w tym oknie nie wysyła
  ponownego żądania, a mutacje odświeżają dane przez `invalidateQueries`. Mutacja zasobu musi
  unieważnić także zasoby, których pola od niej zależą (np. zapis grupy lub podopiecznego unieważnia
  też `volunteers`, bo `assigned_*` i `led_group` wynikają z grup i przypisań). Wyjątek od domyślnego
  okna ustawia się per zapytanie.
- Strony (poza `LoginPage`, `RegisterPage` i `DashboardPage`) są ładowane leniwie (`React.lazy`).
  `components/RouteBoundary` owija je w `Suspense` w dwóch wariantach: `public` (ciemny, neutralny
  ekran bez nawigacji — strony publiczne i `/recruitment-required`) oraz `app` (`PageShell` ze
  statusem ładowania, tylko pod `ProtectedRoute` dla `regular`/`admin`). `vite.config.ts` wydziela
  `react`, `router` i `query` do osobnych chunków; początkowy JS to suma plików linkowanych z
  `dist/index.html`.

## Cykl sesji użytkownika

- `useAuthStore.logout()` jest wspólnym punktem ręcznego i automatycznego
  wylogowania.
- Logout usuwa tokeny, profil użytkownika, cały Query Cache i aktywne komunikaty
  o uruchamianiu backendu.
- Każde rozpoczęcie lub zakończenie sesji zwiększa rewizję sesji. Odpowiedź z
  rozpoczętego wcześniej odświeżania tokenu nie może zapisać tokenów do nowej
  lub zakończonej sesji.
- Nowe ścieżki wylogowania muszą wywoływać akcję store zamiast samodzielnie
  usuwać wybrane klucze z `localStorage`.

## Obsługa zimnego startu backendu

- Wszystkie klienty Axios komunikujące się z backendem używają interceptorów z
  `frontend/src/lib/backendWakeup.ts`.
- Po pięciu sekundach oczekiwania na pierwsze dane odpowiedzi pokazywany jest
  globalny popup informujący o zimnym starcie Rendera.
- Czas jest liczony od wysłania żądania, również dla multipart uploadu i jego
  zapytania CORS preflight. To ważne, ponieważ uśpiony Render może zatrzymać
  preflight przed rozpoczęciem wysyłania pliku.
- Pierwszy odebrany fragment odpowiedzi zamyka popup; czas pobierania całego
  pliku nie jest traktowany jako uruchamianie serwera.
- Przy wielu równoległych wolnych requestach popup znika dopiero po odpowiedzi
  ostatniego z nich.

## Responsywność i dostępność

- Globalny popup musi mieścić się na małych ekranach bez poziomego przewijania.
- Komunikat korzysta z `role="status"` i `aria-live="polite"`, aby był ogłaszany
  przez technologie asystujące bez przejmowania fokusu.

### Układ

Widoki mają działać bez poziomego przewijania strony na telefonie i zachować gęsty układ na desktopie.
Decyzja i reguła doboru okna: [ADR-0007](../../decisions/adr/0007-uklad-ui-shell-tokeny-i-dobor-okna.md).

- Widoki chronione używają `PageShell`, cienkiego wrappera nad `AppShell`: pasek górny z
  okruszkami (desktop) lub tytułem (telefon) i `AccountMenu` (Moje konto, Przewodnik, Zgłoś błąd,
  Wyloguj — tylko przez `useAuthStore.logout()`), `Sidebar` i dolny `BottomNav`
  na telefonie. Pozycje menu i okruszki pochodzą z `components/layout/navConfig.ts` i są filtrowane
  uprawnieniami (`useMyPermissions`); linki to `NavLink` z `aria-current="page"`.
- Nagłówek strony: `PageHeader` (jedna akcja główna, reszta w menu „Więcej”). Tokeny kolorów i
  typografii są w `@theme` w `index.css`; akcja główna to indigo-600, najmniejszy tekst 12 px.
- Listy: `FilterBar` (wyszukiwarka, segmented, popover „Filtry”, chipy) i `useUrlFilters` (stan w
  query string, wartości spoza listy dozwolonych wracają do domyślnych). Podopieczni i
  Wolontariusze otwierają szczegóły w `Drawer` (zakładki Szczegóły | Historia); edycja podopiecznego w `FormPanel` (`BeneficiaryFormPanel`: panel boczny, zakładki Dane podstawowe | Notatki, przypięta stopka; nie wysyła pola `group`), wolontariusza w `FormPanel` (`VolunteerFormPanel`, te same zakładki). Grupy używają `DetailModal` do podglądu osoby.
- Listy CRUD używają `DataTable`: od breakpointu `md` tabela z sticky nagłówkiem i klikalnym
  wierszem (`onRowClick`, Enter/Spacja), poniżej karty. Kolumna może mieć `mobileLabel` lub
  `hideOnMobile` oraz `mobileRole` (`title`, `badge`, `line`): gdy któraś widoczna na telefonie
  kolumna ma rolę `title`, karta jest kompaktowa (tytuł u góry po lewej, `badge` po prawej, pod
  spodem linie `line` bez etykiet, kolumna `actions` w stopce); kolumny bez roli nie są wtedy
  pokazywane. Bez roli `title` karta zostaje układem z etykietami pól.
- `FilterBar` może pokazać menu „Kolumny” (prop `columns`: opcje i `onToggle`): checkbox na
  kolumnę, kolumny zablokowane są nieaktywne, Esc zamyka menu i zwraca fokus na przycisk. Stan
  zapewnia `useColumnVisibility(storageKey, columns, lockedIds)`: ukryte kolumny trzyma w
  `localStorage` pod kluczem `columns:<storageKey>`, pierwsza kolumna i `actions` są zawsze
  widoczne, a niedostępny lub uszkodzony zapis nie przerywa renderu (widoczność trwa wtedy do
  opuszczenia widoku). To preferencja UI bez danych osobowych, więc klucz `columns:*` nie jest czyszczony
  przy wylogowaniu.
- `Modal` ma focus trap, `aria-labelledby`, powrót fokusu i blokadę przewijania (hook
  `useDialogBehavior`; Esc obsługuje tylko najwyższe okno).
- Zdjęcie wolontariusza: komponent `Avatar` (`components/ui`) pokazuje zdjęcie albo inicjały
  (brak zdjęcia, ładowanie, błąd pobrania, np. 403 bez `CAN_VIEW_VOLUNTEERS`). Plik jest serwowany
  przez backend za uwierzytelnieniem, więc `useVolunteerPhoto` pobiera go blobem przez `apiClient`
  (Bearer, odświeżanie tokenu) i udostępnia jako object URL (`useObjectUrl` zwalnia go przy zmianie i
  odmontowaniu); klucz zapytania zawiera `photo_updated_at`, więc zmiana zdjęcia odświeża widok.
  Zdjęcie jest w szufladzie szczegółów i w formularzu (nie na liście). Formularz zbiera zmianę
  (wybór pliku, „Usuń zdjęcie”) i wysyła ją dopiero przy „Zapisz zmiany”; zdjęcie dodaje się tylko
  do istniejącego wolontariusza, a akcje są widoczne z `CAN_MANAGE_VOLUNTEERS`.
- Grupy: master-detail (`GroupList`, `GroupAssignments`, `GroupBoMatrix`, `GroupEditBar`); zakładka
  Karty BO linkuje do `/bo-cards?group=ID`.
- Kalendarz: `/calendar` (Miesiąc | Lista | Kalendarz Google); formularz wydarzenia na stronach
  `/calendar/events/new` i `/calendar/events/:id/edit` (wymagają `CAN_MANAGE_EVENTS`). Zakładka
  Google i siatka „Miesiąc” skalują się do wysokości okna ([ADR-0008](../../decisions/adr/0008-osadzony-kalendarz-google-parametry-i-wysokosc.md)).
- Formularze i filtry schodzą do jednej kolumny na małych ekranach; pola i przyciski mają
  wysokość co najmniej ok. `40px`.

## Kolory, kolumny grup i sortowanie

- Kolory statusów podopiecznych i wolontariuszy to stałe mapy w `lib/statusColors.ts` (każdy status
  inny kolor w obrębie mapy). Kolor grupy pochodzi z API (`color`), a paleta wyboru jest w
  `lib/groupColors.ts` i musi odpowiadać `GROUP_COLOR_PALETTE` w backendzie.
- `GroupsPage` ma wspólną kolejność kolumn w `features/groups/groupTableColumns.ts`: Podopieczny,
  Bieżące informacje, Wolontariusz, Informacje o wolontariuszu. Do API trafia `current_info` tylko dla
  zmienionych wierszy.
- Lista podopiecznych (`BeneficiariesPage`) jest stronicowana, sortowana i przeszukiwana po stronie
  serwera (`GET /beneficiaries/page`, hook `useBeneficiaryPage`, stan tabeli w
  `useServerTableControls`, wyszukiwanie z debounce 300 ms, strony po 50 w `Pagination`). Domyślnie
  OBECNY na górze, potem nazwisko. Zmiana wyszukiwania, sortu lub filtra wraca na pierwszą stronę;
  poprzednia strona zostaje widoczna do czasu załadowania następnej. „Eksport CSV” pobiera wszystkie
  strony z tymi samymi filtrami (`beneficiaryService.getAllPages`). Pozostałe ekrany (Grupy) używają
  pełnej listy `GET /beneficiaries?limit=1000`, a Pulpit liczby z `total`. `DataTable` pokazuje
  komunikat błędu z przyciskiem ponowienia (`isError`, `onRetry`).
- Okno „Historia” (`HistoryDialog` na `Modal`, treść w `HistoryPanel`) jest podzielone na pola (`features/audit`):
  `historyModel.ts` składa audyt i wpisy historii informacji w listę wersji na pole (audyt ma pierwszeństwo, gdy
  oba źródła opisują to samo pole), `historyLabels.ts` mapuje klucze na polskie etykiety i grupy, a
  `HistoryFields.tsx` pokazuje wersje wybranego pola od najnowszej (bez przełącznika kolejności). Lista pól
  (po lewej, w szufladach `layout="stacked"` jako rząd przycisków) jest zawsze widoczna (także przy jednym polu), bez osobnego nagłówka.
  Wersja to sama wartość pola i jedna linia: data, autor; pierwsza wersja to wartość sprzed pierwszej zmiany
  (z poprzedniej wartości audytu). Widok
  toleruje niedostępność jednego źródła.

## Moduł ankiet

- Wspólne elementy ankiet znajdują się w `frontend/src/features/surveys` i nie
  zależą od API rekrutacji ani odejść.
- `SurveyFieldBuilder` odpowiada za roboczą edycję, kolejność i aktywność pól,
  a `SurveyFieldModal` za konfigurację jednego pytania.
- `SurveyResponses` zapewnia jednolitą listę, wyszukiwanie i podgląd pełnych
  odpowiedzi. Moduły biznesowe mapują swoje dane do jego neutralnego kontraktu.
- Nowe ankiety powinny składać te komponenty z własnymi hookami i serwisami,
  zamiast kopiować ekrany rekrutacji.
- Nawigacja rekrutacji rozdziela proces (`Ankiety`, `Wdrażanie`), rodzaj ankiety
  oraz widok (`Edycja`, `Odpowiedzi`). Stare adresy pozostają przekierowaniami.

## Testowanie

- Logout należy testować zarówno bezpośrednio w store, jak i przez automatyczną
  ścieżkę błędu autoryzacji.
- Interceptory wolnych requestów należy testować na instancji Axios z kontrolowaną
  odpowiedzią, w tym dla pierwszego bajtu i multipart uploadu.
- Przed mergem wymagane są: `npm test`, `npm run lint` i `npm run build`.
