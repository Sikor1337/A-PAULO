---
id: bdr-0004-review-decisions
status: Accepted
last_reviewed: 2026-11-29
type: decision
scope: business/beneficiaries-volunteers-groups
---

# Decyzje z review: karty BO dla wszystkich, gotowość i status „Nowy”, kolory, sortowanie, układ grup

Zbiór decyzji biznesowych z przeglądu aplikacji z właścicielem produktu.

## Kontekst
Przegląd wykazał rozbieżności między tym, jak koordynatorzy pracują z listami i grupami, a tym,
co pokazuje aplikacja: ograniczenie kart BO do podopiecznych z flagą BO, brak numeru, brak
rozróżnienia nowych wolontariuszy, jedna kolumna informacji w widoku grupy.

## Decyzja
- **Karty BO** można dodawać i oglądać dla każdego podopiecznego. Flaga „Objęty BO” jest tylko
  informacją (kolumna, filtr, formularz, import CSV).
- **Historia informacji:** zmiana „bieżących informacji” podopiecznego lub „informacji o
  wolontariuszu” zachowuje poprzednią wartość z datą i autorem ([ADR-0006](../adr/0006-wersjonowana-historia-informacji.md)).
- **Widok grupy:** kolumny w kolejności Podopieczny, Bieżące informacje, Wolontariusz, Informacje o
  wolontariuszu; edycja w tabeli ([BDR-0003](./0003-edycja-in-place-i-need-to-know.md)).
- **Sortowanie podopiecznych:** domyślnie status OBECNY na górze, reszta według nazwiska; nagłówek
  kolumny zmienia sortowanie.
- **Kolory:** grupa ma kolor wybierany z palety, widoczny w kolumnie grupy na liście podopiecznych;
  statusy podopiecznych i wolontariuszy mają stałe, różne kolory.
- **Numer podopiecznego** to jego identyfikator w systemie, widoczny na liście i w szczegółach.
- **Gotowość wolontariusza** (brak / gotowy na podopiecznego / nie chce podopiecznego); kolumna
  „Podopieczny” na liście wolontariuszy pokazuje przypisanych podopiecznych, a gdy ich brak,
  znacznik gotowości.
- **Status „Nowy”** jest domyślny dla nowo tworzonych wolontariuszy (formularz, import, przyjęcie
  ze zgłoszenia, także ponowne); zmiana na „Aktywny” jest ręczna. Istniejący wolontariusze bez
  zmian. Status nie zależy od statusu konta użytkownika.

## Rozpatrywane alternatywy
- Utrzymanie warunku BO dla kart: odrzucone przez właściciela produktu.
- Ustawienie flagi BO wszystkim podopiecznym: odrzucone, flaga ma pozostać informacją.

## Konsekwencje
- Zmieniona sekcja 2.2 [wymagań biznesowych](../../business/01_wymagania_biznesowe.md).
- Obieg kart BO ([BDR-0002](./0002-obieg-kart-bo.md)) pozostaje bez zmian i niezrealizowany.

## Notatki
Brak.
