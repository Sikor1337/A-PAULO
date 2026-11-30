---
id: bdr-0005-review-decisions-users-calendar
status: Accepted
last_reviewed: 2026-11-30
type: decision
scope: business/users-volunteers-calendar
---

# Decyzje z review: bez nazwy użytkownika, opcjonalna data przystąpienia, prostszy kalendarz

Zbiór decyzji biznesowych z przeglądu aplikacji z właścicielem produktu (wzorzec: [BDR-0004](./0004-decyzje-z-review-ignacy.md)).

## Kontekst
E-mail jest już loginem (frontend loguje wyłącznie e-mailem, wymagania biznesowe mówią „e-mail i
hasło”), a osobna „nazwa użytkownika” była dodatkowym polem bez znaczenia dla użytkownika. Data
przystąpienia wolontariusza była wymagana, choć nie zawsze jest znana. Kalendarz pokazywał
techniczne słownictwo i opcje, których użytkownicy nie potrzebują.

## Decyzja
- **Nazwa użytkownika znika z systemu.** Konto identyfikuje e-mail: rejestracja, formularz
  użytkownika, profil, lista w Ustawieniach (kolumna „Login” usunięta; wyszukiwanie i eksport po
  e-mailu). Dawny sam login przestaje działać. Wartości nazw użytkowników są trwale usuwane.
- **Logowanie:** `POST /auth/token` przyjmuje JSON `LoginRequest`; pole `username` zachowuje nazwę
  i zawiera e-mail. Komunikat błędu jest jednakowy dla złego e-maila i hasła.
- **Załączniki:** znika zapisana nazwa autora (`created_by_username`, `updated_by_username`).
  Identyfikatory autora zostają. Utrata dotychczasowego śladu nazwy autora jest świadoma.
- **Fallback nazwy kandydata w rekrutacji:** imię i nazwisko, a w ostateczności e-mail.
- **Data przystąpienia wolontariusza jest opcjonalna** i można ją wyczyścić. Import CSV z pustą
  datą zapisuje brak daty. Przyjęcie kandydata z rekrutacji nadal ustawia datę.
- **Strefa czasowa wydarzenia** nie jest wybierana w UI (domyślnie Europe/Warsaw); szczegóły
  wydarzenia jej nie pokazują.
- **Subskrypcja kalendarza:** menu „Subskrybuj kalendarz”; modal bez żargonu (jedno zdanie
  „po co”, trzy kroki, zdanie o prywatności linku z informacją, że nowy adres wyłącza stary, ale
  nie usuwa danych już pobranych).
- **Kalendarz Google:** bez ikon drukowania, wyboru kalendarzy i strefy; ikona „Prześlij opinię” jest zasłonięta (Google nie daje parametru). Zakładka i widok miesiąca skalują się do wysokości okna
  ([ADR-0008](../adr/0008-osadzony-kalendarz-google-parametry-i-wysokosc.md)).

## Konsekwencje
- **Wyjątek od wersjonowania kontraktu** ([02_rest-api-contract.md](../../technical/backend/02_rest-api-contract.md)):
  usunięcie `username` z `/auth/register`, `/users` i `AttachmentResponse` oraz opcjonalne
  `join_date` są zmianami łamiącymi bez nowej wersji API, bo jedynym konsumentem jest frontend
  wdrażany razem z backendem.
- **Migracja jest jedna i destrukcyjna.** Downgrade odtwarza tylko strukturę: dodanie
  `users.username` jako NOT NULL zawiedzie na niepustej tabeli, a powrót `join_date` do NOT NULL —
  gdy istnieje wolontariusz bez daty. Przed `alembic upgrade head` na środowisku z danymi
  obowiązuje `pg_dump`.
- **Warunek wdrożenia:** logowanie porównuje e-mail po `strip().lower()`, więc przed wdrożeniem
  trzeba sprawdzić i naprawić zapisane e-maile:
  - nieznormalizowane: `SELECT id, email FROM users WHERE email <> lower(trim(email));`
  - duplikaty po normalizacji: `SELECT lower(trim(email)), count(*) FROM users GROUP BY 1 HAVING count(*) > 1;`
- Starsze wpisy audytu z kluczem `username` zostają bez zmian (audyt jest append-only,
  [ADR-0003](../adr/0003-audyt-append-only-w-tej-samej-transakcji.md)).

## Rozpatrywane alternatywy
- Pozostawienie nazwy użytkownika jako opcjonalnej: odrzucone, e-mail wystarcza.
- Zmiana nazwy pola `username` w `/auth/token` na `email`: odrzucona, to zmiana kontraktu bez zysku.
- Usunięcie kolumny strefy czasowej z bazy i API: odrzucone, zmiana dotyczy tylko UI.
