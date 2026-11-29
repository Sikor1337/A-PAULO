---
id: backend-recruitment
status: current
last_reviewed: 2026-11-29
type: reference
scope: backend/modules/recruitment
---

# Moduł `recruitment` — rekrutacja i odejścia

## Dostęp do ankiety

### Dwa niezależne sposoby rejestracji

- Zwykła rejestracja w aplikacji tworzy konto ze statusem `regular` i prowadzi
  użytkownika do panelu. Konto otrzymuje domyślną grupę systemową przez
  mechanizm grup (patrz [permissions](03_permissions.md)), więc jego dostęp nadal wynika wyłącznie z permissions grupy.
- Rejestracja rozpoczęta przez link rekrutacyjny przekazuje do backendu token i
  tworzy konto ze statusem `new_volunteer`. Takie konto musi wypełnić ankietę.

Frontend zapamiętuje kontekst linku w `sessionStorage` podczas przejścia przez
rejestrację i logowanie. Nie kieruje kont `regular` ani `admin` do ankiety, a
token nie przechodzi przypadkowo do późniejszej sesji innej osoby.

### Stały link

Link ma postać `/recrutation/<token>`. Token jest stabilnym HMAC wyliczanym z
backendowego `SECRET_KEY`, dzięki czemu nie trzeba przechowywać go w bazie ani
ujawniać struktury endpointów w publicznym adresie. Token używa wyłącznie znaków
bezpiecznych dla URL. Zmiana `SECRET_KEY` celowo unieważnia poprzedni link.

Backend zwraca ścieżkę uprawnionym użytkownikom przez
`GET /api/v1/recruitment/access-link`. Pobranie i wysłanie ankiety wymaga tokenu
w nagłówku `X-Recruitment-Token` oraz konta `new_volunteer`.

## Spotkania wdrożeniowe

Po przeniesieniu zgłoszenia do etapu `ONBOARDING` backend tworzy cztery
wymagane spotkania: `CHARISM`, `COMMUNITY`, `ADMINISTRATION` oraz `ACTIVITY`.
Obecność jest zapisywana przez
`PUT /api/v1/recruitment/submissions/{id}/onboarding-meetings/{type}`.
Zaznaczenie ustawia bieżący czas po stronie serwera, a odznaczenie usuwa datę
obecności. Promocja przez endpoint `accept` jest możliwa dopiero wtedy, gdy
wszystkie cztery spotkania mają zapisaną obecność; reguła jest egzekwowana
na backendzie niezależnie od stanu interfejsu.

## Ankiety odejścia wolontariuszy

Mechanizm znajduje się w module backendowym `recruitment`, ale jest rozdzielony
od rekrutacji kandydatów na osobne pliki `departures.py`, `departure.py`,
`departure_constants.py` i `departure_dependencies.py` w odpowiednich warstwach.

### Przepływ

1. Wolontariusz otrzymuje informację, żeby przed odejściem zalogować się do
   platformy i otworzyć pozycję `Ankieta odejścia`.
2. Samodzielnie wypełnia dynamiczną ankietę i ją wysyła. Może później edytować
   ten sam zapis; nie może utworzyć drugiej ankiety.
3. Backend ustala profil wolontariusza na podstawie zaakceptowanego zgłoszenia
   rekrutacyjnego, a dla starszych kont na podstawie zgodnego adresu e-mail.
   Identyfikator wolontariusza nie pochodzi z danych wysyłanych przez przeglądarkę.
4. Backend zapisuje migawkę pytań i odpowiedzi. Późniejsze zmiany formularza nie
   zmieniają pytań zapisanych w istniejącej ankiecie.
5. Pracownicy konfigurują pytania i oglądają przesłane ankiety w zakładce
   `Rekrutacja → Odejścia`. Nie mogą wypełniać ankiety za wolontariusza. Admin
   ręcznie zmienia status wolontariusza na `Były`, gdy domyka jego odejście.

Na jednego wolontariusza przypada jedna ankieta odejścia. Relacja używa
`ON DELETE RESTRICT`, żeby usunięcie wolontariusza nie skasowało dokumentacji
odejścia. Pytania można edytować zbiorczo; pola systemowe zachowują swój typ,
wymagalność i aktywność.

### Endpointy

- `GET/PUT /api/v1/recruitment/departures/fields`
- `GET /api/v1/recruitment/departures`
- `GET /api/v1/recruitment/departures/{id}`
- `GET /api/v1/recruitment/departures/me`
- `POST /api/v1/recruitment/departures/me`
- `PUT /api/v1/recruitment/departures/me`

Odczyt administracyjny pól i ankiet wymaga `CAN_VIEW_RECRUITMENT`, a zmiana
pytań `CAN_MANAGE_RECRUITMENT`. Endpointy `/me` wymagają zalogowanego konta i
zawsze działają wyłącznie na przypisanym do niego wolontariuszu.
