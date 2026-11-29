---
id: bdr-0002-bo-cards-workflow
status: Accepted
last_reviewed: 2026-11-29
type: decision
scope: business/bo-cards
---

# Karty BO przechodzą obieg: dodanie, weryfikacja, zatwierdzenie lub odrzucenie z powodem

Papierowe karty pracy są cyfryzowane jako zdjęcia i przechodzą przez statusy. Decyzja jest
przyjęta, ale **niezrealizowana w kodzie**. Pełny opis i tabela uprawnień:
[wymagania biznesowe, sekcja 2.2](../../business/01_wymagania_biznesowe.md).

## Kontekst
Organizacja dziś zbiera papierowe karty pracy. Koordynator musi widzieć, które karty czekają na
weryfikację, i móc je zatwierdzić lub odrzucić.

## Decyzja
- Wolontariusz lub lider dodaje zdjęcie karty za wybrany miesiąc i rok. Karta dostaje status
  „Oczekująca".
- Koordynator zatwierdza kartę albo odrzuca ją z obowiązkowym powodem (komentarzem).
- Kartę można usunąć przed akceptacją (wolontariusz, koordynator).
- Podgląd: wolontariusz swoje karty, przewodnik karty swojej grupy, koordynator wszystkie.

## Rozpatrywane alternatywy
Brak udokumentowanej alternatywy.

## Konsekwencje
- Stan w kodzie: upload, okres (`period`), komentarz, podgląd, usuwanie i pobranie ZIP istnieją
  w module `attachments`. Brak statusu karty, zatwierdzania i odrzucania z powodem.
- Do zrobienia: pole statusu, akcje zatwierdzenia i odrzucenia, permission dla koordynatora oraz
  rozstrzygnięcie, jak uprawnienia z tabeli wymagań mapują się na grupy (BDR-0001).

## Notatki
Karty są dostępne dla wszystkich podopiecznych, niezależnie od flagi „Objęty BO” (zob. [BDR-0004](./0004-decyzje-z-review-ignacy.md)); obieg opisany wyżej pozostaje bez zmian.

Status `Accepted, not implemented` należy rozumieć jako: decyzja biznesowa przyjęta, realizacja
w planie.
