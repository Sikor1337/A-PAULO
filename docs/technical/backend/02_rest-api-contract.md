---
id: backend-rest-api-contract
status: current
last_reviewed: 2026-12-02
type: reference
scope: backend/api
---

# Kontrakt REST API

Opisuje to, co API faktycznie robi. Szczegóły endpointów: OpenAPI pod `/docs` uruchomionego backendu.
Zmiana konwencji poniżej = aktualizacja tego pliku.

## Konwencje

- Prefiks `/api/v1`. **Wyjątek:** `/auth/*` (logowanie, rejestracja, odświeżanie tokenu) leży poza
  prefiksem — zachowane dla wstecznej zgodności. Nowa wersja API tylko przy zmianie łamiącej
  (usunięcie/zmiana pola, endpointu lub semantyki); dodanie opcjonalnego pola lub endpointu
  łamiące nie jest.
- Zasoby w liczbie mnogiej, hierarchia zwykle `/{zasób}/{id}/{podzasób}`
  (np. `GET /beneficiaries/{id}/audit`); dla podzasobów-słowników dopuszczalny kolejny `/{klucz}`
  (np. `.../submissions/{id}/onboarding-meetings/{type}`).
- Historia pól informacyjnych to podzasób `/info-history`: `GET /beneficiaries/{id}/info-history`
  (poprzednie wartości `current_info`) i `GET /assignments/info-history?beneficiary=&volunteer=`
  (poprzednie wartości `volunteer_info` pary; klucz to para, nie `assignment.id`). Odpowiedź to
  tablica `{id, field, previous_value, created_at, author_display_name}`, malejąco po dacie;
  `limit` 1–200 (domyślnie 100), `offset`. Szczegóły: ADR-0006.
- `POST`/`PATCH /beneficiaries` przyjmują `group` (id grupy lub `null`). Nieistniejąca grupa → 404.
  Zmiana lub usunięcie grupy (`PATCH`) kasuje przypisania wolontariuszy podopiecznego, jak w widoku Grupy.
- Pola dodane do zasobów `pi`: podopieczny `current_info` (zamiast `history`) i `group_color`;
  przypisanie `volunteer_info` (zamiast `additional_info`, który jest nadal przyjmowany na wejściu
  jako alias); grupa `color` (wartość z palety albo `null`); wolontariusz `readiness`
  (`BRAK`/`GOTOWY`/`NIE_CHCE`), `assigned_beneficiaries` i status `Nowy` (domyślny). Szczegół grupy
  zwraca `current_info` (`null` bez `CAN_VIEW_BENEFICIARIES`) i `assignment_id` przy wolontariuszu.
- Metody: `GET` odczyt, `POST` tworzenie, `PATCH` częściowa edycja, `PUT` podmiana kolekcji lub
  relacji (np. uprawnienia grupy, członkowie grupy, pola ankiety), `DELETE` usunięcie. Akcje poza
  CRUD: `POST /{zasób}/{id}/{akcja}` (np. `POST /calendar/events/{id}/cancel`).
- Pola JSON w `snake_case`, daty ISO 8601, pola nullable zwracane jawnie jako `null`.

## Odpowiedzi

- Pojedynczy zasób: płaski obiekt. Kolekcja: **goła tablica**. Wyjątki zwracające
  `{items, total, skip, limit}`: `GET /attachments/bo-cards` i `GET /beneficiaries/page`.
- `GET /beneficiaries/page` (`CAN_VIEW_BENEFICIARIES`) to lista podopiecznych z paginacją, sortowaniem
  i wyszukiwaniem po stronie serwera; `GET /beneficiaries` nadal zwraca gołą tablicę (bez zmian).
  Parametry: `skip` (≥ 0), `limit` (1–1000, domyślnie 50), `search` (do 100 znaków; podciąg w
  `full_name`, `address`, `phone` oraz w wartości lub etykiecie statusu, bez rozróżniania wielkości
  liter; `%` i `_` są traktowane dosłownie), `group`, `bo_enrolled`, `status`, `exclude_status`,
  `sort_by` (`status` — domyślnie, `full_name`, `address`, `phone`, `group_name`, `bo_enrolled`, `id`),
  `sort_dir` (`asc`/`desc`). Sortowanie `status`: OBECNY najpierw, potem nazwisko (ostatni wyraz
  `full_name`, `lower()` w kolacji bazy — kolejność znaków diakrytycznych zależy od kolacji bazy),
  potem `full_name`; pozostałe kolumny tekstowe sortują się surową wartością w kolacji bazy (wielkość liter i znaki diakrytyczne zależą od kolacji); `id` jest zawsze ostatnim kluczem, więc strony są stabilne. Nieznany `sort_by`,
  `limit` poza zakresem lub zbyt długi `search` → `422`.
- Odpowiedzi JSON większe niż 1 KB są kompresowane GZip (gdy klient wysyła `Accept-Encoding: gzip`);
  obrazy, ZIP i strumienie nie są kompresowane.
- Pliki: `GET /attachments/{id}/content` i `GET /attachments/bo-cards/download` (ZIP) strumieniują
  zawartość z magazynu obiektów przez backend (`CAN_VIEW_ATTACHMENTS`); treść jest `inline`,
  z `X-Content-Type-Options: nosniff`, bez `Range`/`ETag`. Nagłówek ZIP `X-BO-Cards-Included`
  podaje liczbę dołączonych plików; brakujące obiekty są pomijane.
- Paginacja: `skip` (≥ 0) + `limit` (domyślnie 100, maks. 1000). Endpointy `/…/audit`:
  `limit` (maks. 200) + `offset`. Wartość spoza zakresu → `422`.
- Filtry jako parametry zapytania; nazwy zależą od zasobu.
- `DELETE` zwraca `200 {"message": ...}` (moduł `pi`) lub `204` (m.in. `calendar`, `security`);
  nowe endpointy: `204`.

## Błędy

Każdy błąd ma ciało `{"detail": ...}`:

| Kod | Kiedy | `detail` |
|---|---|---|
| 400 | niepoprawna operacja domenowa | tekst |
| 401 | brak/niepoprawny token, błędne dane logowania | tekst |
| 403 | brak permission | tekst |
| 404 | zasób nie istnieje | tekst |
| 409 | konflikt (np. duplikat) | tekst |
| 422 | walidacja Pydantic/FastAPI | lista błędów pól |
| 429 | limit żądań (publiczne formularze rekrutacji), nagłówek `Retry-After` | tekst |
| 502 | magazyn plików odrzucił poświadczenia backendu | tekst |
| 503 | magazyn plików chwilowo niedostępny lub przeciążony | tekst |
| 500 | nieobsłużony wyjątek | `"Internal server error"` |

## Autoryzacja

Domyślnie Bearer JWT, a dostęp do endpointu wynika z permissions grup użytkownika
([03_permissions.md](03_permissions.md)). Frontend nigdy nie zastępuje kontroli backendowej.

**Wyjątki bez JWT** (chronione tokenem):
- publiczne endpointy rekrutacyjne — token w nagłówku `X-Recruitment-Token` + rate limit,
- feed iCalendar `GET /api/v1/calendar-feeds/{token}.ics` — token w URL
  ([05_calendar_module.md](05_calendar_module.md)).

Nowy endpoint publiczny wymaga takiego samego tokenu i opisu tutaj.

## Zmiany kontraktu bez nowej wersji

Wyjątek od zasady wersjonowania: jedynym konsumentem API jest frontend wdrażany razem z backendem,
więc poniższe zmiany łamiące nie wprowadzają nowej wersji ([BDR-0005](../../decisions/bdr/0005-decyzje-z-review-uzytkownicy-i-kalendarz.md)).

- `POST /auth/token` przyjmuje JSON `LoginRequest`; pole `username` zawiera e-mail (uwierzytelnienie
  wyłącznie po e-mailu, błąd `Invalid credentials` jednakowy dla złego e-maila i hasła).
- `POST /auth/register`, `/users` (tworzenie, edycja) i odpowiedzi użytkownika nie mają pola `username`.
- `POST /auth/register` wymaga niepustych `first_name` i `last_name` (po obcięciu spacji); brak → 422.
- `family_phone` podopiecznego jest opcjonalny (UI: „Telefon do rodziny”).
- `AttachmentResponse` nie ma pól `created_by_username` i `updated_by_username`.
- `join_date` wolontariusza jest opcjonalne w tworzeniu i odpowiedzi; w edycji jawne `null` czyści datę,
  brak klucza zostawia ją bez zmian.

## Własny profil wolontariusza

Konto, które nie przeszło rekrutacji (np. koordynator), nie ma rekordu wolontariusza, a powiązanie
konta z wolontariuszem opiera się na e-mailu (bez klucza obcego). Frontend po zalogowaniu pyta o dane
i tworzy profil. Oba endpointy wymagają tylko zalogowanego konta (bez uprawnień `CAN_*_VOLUNTEERS`)
i są zadeklarowane przed `/volunteers/{volunteer_id}`.

- `GET /volunteers/me` — `VolunteerResponse` wolontariusza o e-mailu konta (bez rozróżniania wielkości
  liter) albo `null`.
- `POST /volunteers/me` — body `{full_name, phone?, social_link?}`; e-mail zawsze pochodzi z konta
  (pole z klienta jest ignorowane). Tworzy wolontariusza ze statusem `Aktywny` i `join_date` = teraz,
  audyt `CREATE`. `201` + `VolunteerResponse`; `409`, gdy profil już istnieje; `403` dla konta
  `new_volunteer` (profil powstaje przy akceptacji rekrutacji); `422` dla pustej nazwy.

## Zdjęcie profilowe wolontariusza

Opcjonalne zdjęcie wolontariusza trzymane w Neon Object Storage ([ADR-0009](../../decisions/adr/0009-neon-object-storage-dla-zalacznikow.md)):
bucket jest niepubliczny, a plik trafia do klienta wyłącznie przez backend (bez presigned URL).

- `PUT /volunteers/{volunteer_id}/photo` — multipart, pole `file`; ustawia lub zastępuje zdjęcie.
  Wymaga `CAN_MANAGE_VOLUNTEERS`. Zwraca pełny `VolunteerResponse`. Poprzedni obiekt jest usuwany
  z bucketu po zapisie nowego.
- `GET /volunteers/{volunteer_id}/photo` — strumień pliku (`Content-Type` wynika z rozszerzenia
  klucza, `X-Content-Type-Options: nosniff`, `Content-Disposition: inline`). Wymaga
  `CAN_VIEW_VOLUNTEERS`. Frontend pobiera go jako blob z tokenem. Bez zdjęcia lub dla
  nieistniejącego wolontariusza → `404`; bez uprawnienia → `403`; bez tokena → `401`.
  Odpowiedź ma `Cache-Control: private, no-cache`, `Vary: Authorization` i silny `ETag` wyliczony
  z identyfikatora wolontariusza i `photo_updated_at` (klucz storage nie jest ujawniany). Przeglądarka
  rewaliduje zdjęcie przy każdym odczycie: `If-None-Match` (lista wartości, prefiks `W/` i `*` są
  obsługiwane) z aktualnym ETagiem daje `304` bez treści i bez otwierania obiektu w storage, z tymi
  samymi nagłówkami. Autoryzacja jest sprawdzana przed porównaniem ETagu (`401`/`403` mają
  pierwszeństwo), a po usunięciu zdjęcia stary ETag daje `404`.
- `DELETE /volunteers/{volunteer_id}/photo` — usuwa zdjęcie i obiekt z bucketu; idempotentne
  (bez zdjęcia też `200`). Wymaga `CAN_MANAGE_VOLUNTEERS`. Zwraca `VolunteerResponse`.
- Dozwolone: JPG/JPEG, PNG, WEBP, do 5 MB (`VOLUNTEER_PHOTO_*` w `app/core/constants.py`). Sprawdzane
  są rozszerzenie, `Content-Type` (pusty lub `application/octet-stream` jest dopuszczony) i magic
  bytes. PDF, HEIC/HEIF, SVG, plik pusty, plik większy niż 5 MB lub niezgodna zawartość → `422`
  z polskim `detail`; nic nie trafia do storage ani bazy. Obraz nie jest przetwarzany po stronie backendu.
- `VolunteerResponse` ma pola `has_photo: bool` i `photo_updated_at: datetime | null` (znacznik wersji
  zdjęcia; `null` bez zdjęcia). Klucz storage nie jest ujawniany. `PATCH /volunteers/{id}` nie zmienia zdjęcia.
- Usunięcie wolontariusza usuwa także jego obiekt zdjęcia (błąd storage po zatwierdzeniu transakcji
  jest tylko logowany).
- Zmiany zdjęcia nie są audytowane (`GET /volunteers/{id}/audit` ich nie zawiera). Zgodę na wizerunek
  zbiera organizacja poza systemem; API nie ma pola zgody. Brak nowych uprawnień.

## Działy, magazyn i zadania

**Działy** (`/departments`). Odpowiedzi listy i szczegółu zawierają `tools: list[str]` — klucze
włączonych narzędzi działu. Katalog narzędzi jest zamknięty i zdefiniowany w jednym miejscu
(`DEPARTMENT_TOOLS` w `app/modules/departments/catalog.py`): obecnie `tasks` (zadania), `inventory`
(magazyn). Brak wiersza narzędzia oznacza „wyłączone”, więc nowy dział nie ma żadnego narzędzia.

- `GET /departments/tools` zwraca katalog `[{key, label}]`; formularz działu czyta z niego listę
  narzędzi, więc nowe narzędzie nie wymaga zmian w oknie edycji. Wymaga `CAN_VIEW_DEPARTMENTS`.

- `POST /departments` przyjmuje `tools` (domyślnie `[]`); `PATCH /departments/{id}` — `tools` zastępuje
  cały zbiór włączonych narzędzi, pominięte pole zostawia go bez zmian. Duplikaty są scalane,
  nieznany klucz lub lista dłuższa niż katalog (sprawdzane przed scaleniem) → `422`. Zapis wymaga `CAN_MANAGE_DEPARTMENTS`.
- `icon` to identyfikator ikony z listy `DEPARTMENT_ICON_IDS` (`app/modules/departments/catalog.py`);
  pusty tekst oznacza ikonę domyślną, inna wartość → `422`. W `PATCH` pominięte `icon` zostawia
  zapisaną wartość (także starą, spoza listy).

**Magazyn** (`/departments/{id}/inventory`) i **zadania** (`/tasks`) działają tylko dla działu
z włączonym odpowiednim narzędziem:

- nieistniejący dział → `404`, następnie wyłączone narzędzie → `403` (`detail` po polsku);
- dotyczy listy, tworzenia, edycji i usuwania pozycji magazynu oraz operacji na zadaniu
  i jego checklistach (po `task_id` sprawdzany jest dział zadania; przeniesienie zadania do działu
  bez narzędzia → `403`);
- `GET /tasks?department_id=<nieistniejący>` zwraca `404` (wcześniej `200` z pustą listą);
- `GET /tasks` bez `department_id` zwraca tylko zadania działów z włączonym narzędziem `tasks`;
- dane nie są usuwane przy wyłączeniu narzędzia; po ponownym włączeniu są znów dostępne.

## Operacje długotrwałe

Brak wzorca zadań asynchronicznych — operacje są synchroniczne. Zmiana tej zasady wymaga
opisania kontraktu tutaj.
