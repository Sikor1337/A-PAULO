---
id: backend-recruitment
status: current
last_reviewed: 2026-11-29
type: reference
scope: backend/modules/recruitment
---

# Moduł `recruitment` — rekrutacja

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
