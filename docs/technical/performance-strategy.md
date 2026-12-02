---
id: performance-strategy
status: current
last_reviewed: 2026-12-02
type: reference
scope: backend/app, frontend/src
---

# Strategia wydajności i UX

Priorytetyzowana lista usprawnień z pomiarami przed i po. Pomiary są lokalne (nie produkcja):
backend `uvicorn` na `127.0.0.1:8000`, osobny schemat zdalnej bazy PostgreSQL (ok. 20 ms na
zapytanie) z 1510 podopiecznymi i 610 wolontariuszami. Czas i liczbę zapytań SQL mierzono
jednorazowym skryptem (`TestClient` z licznikiem `before_cursor_execute`, bez `SET LOCAL
search_path`, mediana z 5), który po pomiarach usunięto. Dalej: `npm run build` (rozmiar),
Lighthouse z chrome-devtools (dostępność, najlepsze praktyki). Stała liczba zapytań jest
pilnowana testami `test_query_counts.py`.

## Pomiary

### Endpointy (mediana z 5, `TestClient`, bez `SET LOCAL search_path`)

| Endpoint | Czas przed | Zapytania przed | Czas po | Zapytania po |
|---|---|---|---|---|
| `GET /beneficiaries?limit=1000` | 20 339 ms | 863 | 369 ms | 5 |
| `GET /volunteers?limit=200` | 24 744 ms | 1039 | 391 ms | 9 |
| `GET /beneficiaries/page?limit=50` | nie istniał | — | 247 ms | 5 |
| `GET /groups` | 200 ms | 4 | 223 ms | 4 |
| `GET /groups/{id}` | 447 ms | 7 | 478 ms | 7 |
| `GET /attachments/bo-cards` | 200 ms | 4 | 227 ms | 4 |
| `GET /departments` | 246 ms | 5 | 250 ms | 5 |
| `GET /calendar/events` | 227 ms | 4 | 206 ms | 4 |
| `GET /security/me/permissions` | 219 ms | 4 | 208 ms | 4 |
| `GET /auth/user` | 131 ms | 1 | 121 ms | 1 |

Różnice w endpointach bez zmian mieszczą się w szumie pomiaru. Zapis przypisań grupy (`PATCH
/groups/{id}`): test `test_query_counts.py` — przed zmianą 74 zapytania na zapis 20 przypisań
wobec 23 dla 3, po zmianie liczba odczytów nie zależy od liczby przypisań.

### Rozmiar odpowiedzi (GZip, `Accept-Encoding: gzip`)

| Endpoint | Bez kompresji | GZip |
|---|---|---|
| `GET /beneficiaries?limit=1000` | 381 137 B | 14 421 B |
| `GET /volunteers?limit=200` | 133 560 B | 7 125 B |

### Frontend

| Metryka | Przed | Po |
|---|---|---|
| Początkowy JS (suma plików z `dist/index.html`) | 707 760 B (jeden plik) | ok. 448 KB (wejściowy chunk 276 KB + `router` + `query`), −37% |
| Lighthouse Accessibility: logowanie | 98 | 98 |
| Lighthouse Accessibility: Podopieczni / Wolontariusze / Grupy | nie mierzono przed zmianami (pomiar od razu po wdrożeniu) | 95 / 100 / 100 |
| Lighthouse Best Practices (wszystkie) | — | 100 |
| Poziomy scroll przy wąskim oknie | brak | brak (Chrome ma minimalną szerokość okna ok. 628 px) |

Lighthouse w chrome-devtools nie raportuje kategorii Performance, więc czasy ładowania nie są
zmierzone; ocenę opieramy na rozmiarze początkowego JS. Raporty: `lighthouse-*` w katalogu zadania.

## Usprawnienia (wpływ, koszt, ryzyko, status)

| # | Usprawnienie | Wpływ | Koszt | Ryzyko | Status |
|---|---|---|---|---|---|
| 1 | Zapytania zbiorcze zamiast N+1: `VolunteerRepository.enrich_many`, `BeneficiaryRepository.group_labels`, `GroupRepository.get_beneficiaries` i `replace_assignments` | bardzo wysoki (−98% czasu, −99% zapytań na listach) | średni | niskie (testy charakteryzujące audyt, ADR-0003) | wdrożone |
| 2 | `GET /beneficiaries/page` (paginacja, sort, szukanie po stronie serwera) i lista podopiecznych na jej podstawie | wysoki (50 wierszy zamiast 1000) | średni | średnie (nowy kontrakt; stary endpoint bez zmian) | wdrożone |
| 3 | Lazy routes + `manualChunks` | wysoki dla pierwszego ładowania (−37% JS) | niski | niskie | wdrożone |
| 4 | `staleTime` 60 s + uzupełnione unieważnianie (`volunteers`) | średni (brak powtórnych GET przy powrocie na ekran) | niski | niskie (stare dane do 60 s, mutacje unieważniają) | wdrożone |
| 5 | GZip tylko dla JSON > 1 KB | wysoki dla dużych list (−96% bajtów) | niski | niskie | wdrożone |
| 6 | Jawna pula połączeń (10 + 10, recykling 1800 s) | średni (przewidywalność) | niski | niskie; wartości do zestrojenia z limitem hosta | wdrożone (wartości startowe) |
| 7 | Zdjęcia: `Cache-Control: private, no-cache`, ETag, `304` | średni (brak transferu pliku przy ponownym odczycie) | niski | niskie (autoryzacja przed `304`) | wdrożone |
| 8 | Stan błędu i ponowienia w `DataTable`, fallback ładowania tras | średni (UX) | niski | niskie | wdrożone |
| 9 | Kontrast kolumn „BO” i adres/telefon na liście podopiecznych | niski (a11y) | niski | niskie | wdrożone |
| 10 | Indeksy trigramowe `pg_trgm` (GIN) dla `ILIKE '%x%'` na podopiecznych i wolontariuszach | średni przy wzroście danych | średni (rozszerzenie na wspólnej bazie) | średnie | odłożone (decyzja właściciela: bez `pg_trgm`) |
| 11 | Cache uprawnień (2 zapytania na request: użytkownik i uprawnienia) | niski–średni | średni | wysokie (nieaktualne uprawnienia) | odłożone |
| 12 | Pobieranie zdjęć tylko dla widocznych awatarów (IntersectionObserver) | niski | średni | niskie | odłożone |
| 13 | `total` i stronicowanie dla wolontariuszy i grup; Pulpit nadal pobiera pełne listy do `.length` | średni | średni | średnie (zmiana kontraktu) | odłożone |
| 14 | Zasady dostępności tabel: `td-has-header` (nagłówki wierszy), `landmark-one-main` na logowaniu, `label-content-name-mismatch` przy „+ Nowa grupa” | niski | niski | niskie | odłożone |
| 15 | Zbiorczy `replace_assignments` odrzuca/łączy zdublowane wiersze tego samego podopiecznego w jednym zapisie grupy (dziś zdublowana para wolontariusz–podopieczny dałaby `500` zamiast ostatniego wiersza) | niski | niski | niskie (frontend nie wysyła duplikatów) | odłożone |
| 16 | `bo-card-overview` (zawiera nazwę grupy) nie jest unieważniane przez mutacje grup i podopiecznych; do 60 s może pokazywać stare dane | niski | niski | niskie | odłożone |
| 17 | Zmniejszenie `skip` po usunięciu ostatniego wiersza ostatniej strony listy podopiecznych (pusta strona z etykietą „51–50”) | niski | niski | niskie | odłożone |
| 18 | Pomiar Performance (LCP/TBT) na buildzie produkcyjnym | informacja | niski | brak | odłożone (poza zakresem: pomiary produkcji) |

## Zasady i wyjaśnienia

- **Odświeżanie danych.** `staleTime` 60 s dotyczy zapytań bez własnego ustawienia; `my-permissions`
  ma własne 60 s i unieważnienie po zmianie grup. Zasoby zależne od innych unieważniamy razem
  (grupy i podopieczni → wolontariusze).
- **Zdjęcia a `no-cache`.** „Drugi odczyt z cache” oznacza warunkowe żądanie `If-None-Match`, na które
  backend odpowiada `304` bez transferu pliku i bez otwierania storage; żądanie i autoryzacja nadal się
  odbywają (świadomy kompromis ze względów bezpieczeństwa). W obrębie sesji ponowne pobranie blokuje `staleTime:
  Infinity` w `useVolunteerPhoto`. `Vary: Authorization` oznacza, że cache przeglądarki jest
  kluczowany wartością nagłówka, więc po odświeżeniu access tokenu pierwszy odczyt jest pełnym `200`.
- **Sortowanie nazwisk.** Baza ma kolację `C.UTF-8`; sort po `lower()` ostatniego wyrazu nazwy
  porządkuje znaki diakrytyczne bajtowo, a nie jak `Intl.Collator('pl')`. Kolejność może się różnić
  od dawnej sortowanej po stronie przeglądarki.
- **GZip a BREACH.** Token jest w nagłówku `Authorization`, brak ciasteczek i `credentials` w CORS, więc
  ryzyko BREACH dla JSON jest praktycznie nieistotne; kompresja tylko > 1 KB.
- **Pula.** Wartości startowe; po zmianie hostingu dopasuj do limitu połączeń poolera (z
  `SET LOCAL search_path` potrzebny jest pooler transakcyjny).

## Macierz unieważniania (zasób → klucze odświeżane po mutacji)

| Zasób | Klucze |
|---|---|
| podopieczni (`useBeneficiaries`) | `beneficiaries` (w tym `page`), `groups`, `group-detail`, `volunteers`, `audit-history`, `info-history` |
| grupy (`useGroups`) | `groups`, `beneficiaries`, `group-detail`, `volunteers` |
| wolontariusze (`useVolunteers`) | `volunteers`, `groups`, `group-detail`, `departments` |
| funkcje (`useFunctions`) | `functions`, `volunteers` |
| zdjęcie wolontariusza | `volunteers` |
| import CSV | klucz importowanego zasobu |
