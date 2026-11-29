---
id: frontend-architecture
status: current
last_reviewed: 2026-11-29
type: reference
scope: frontend/src
---

# Architektura Frontendu

## Stan serwerowy i cache

- React Query obsługuje dane pobierane z backendu.
- Aplikacja używa jednej instancji `QueryClient` z
  `frontend/src/lib/queryClient.ts`.
- Komponenty i store nie powinny tworzyć dodatkowych globalnych klientów.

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

- Widoki chronione używają `PageShell` (stały panel boczny na desktopie, górny pasek i wysuwane
  menu na mobile; `Sidebar` zamyka drawer po nawigacji).
- Listy CRUD używają `DataTable`: od breakpointu `md` tabela, poniżej karty z etykietami pól.
  Kolumna może mieć `mobileLabel` lub `hideOnMobile`.
- Formularze i filtry schodzą do jednej kolumny na małych ekranach; pola i przyciski mają
  wysokość co najmniej ok. `40px`.
- `GroupsPage` ma osobne prezentacje mobilne (przypisania, karty BO, konfiguracja grupy).

## Kolory, kolumny grup i sortowanie

- Kolory statusów podopiecznych i wolontariuszy to stałe mapy w `lib/statusColors.ts` (każdy status
  inny kolor w obrębie mapy). Kolor grupy pochodzi z API (`color`), a paleta wyboru jest w
  `lib/groupColors.ts` i musi odpowiadać `GROUP_COLOR_PALETTE` w backendzie.
- `GroupsPage` ma wspólną kolejność kolumn w `features/groups/groupTableColumns.ts`: Podopieczny,
  Bieżące informacje, Wolontariusz, Informacje o wolontariuszu. Do API trafia `current_info` tylko dla
  zmienionych wierszy.
- Lista podopiecznych sortuje po stronie frontendu (`features/beneficiaries/beneficiarySort.ts`):
  domyślnie OBECNY na górze, potem ostatni wyraz nazwy; kolumna Nr sortuje liczbowo. Lista jest
  pobierana z `limit=1000`, bo sortowanie wymaga pełnego zbioru.
- Modal „Historia” (`HistoryButton`) scala audyt z wpisami historii informacji i toleruje
  niedostępność jednego źródła.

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
