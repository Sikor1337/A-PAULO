---
id: bdr-0003-in-place-editing-and-need-to-know
status: Accepted
last_reviewed: 2026-11-29
type: decision
scope: business/ux-access
---

# Dane edytuje się w tabelach bez przeklikiwania, a wolontariusz widzi tylko to, co potrzebuje

Dwie zasady produktowe: szybka edycja in-place w widokach tabelarycznych oraz dostęp „need to
know" dla wolontariusza. Pierwsza jest zasadą UX; druga jest przyjęta, ale **niezrealizowana
w kodzie**. Źródło: [wymagania biznesowe](../../business/01_wymagania_biznesowe.md).

## Kontekst
Koordynatorzy pracują na dużych listach i oczekują szybkości arkusza. Dane podopiecznych są
wrażliwe, więc wolontariusz nie powinien widzieć całej bazy.

## Decyzja
- **Edycja in-place:** tam, gdzie to możliwe, dane edytuje się bezpośrednio w tabeli (klik →
  edycja → zapis), bez wchodzenia w szczegóły rekordu. Cel: efektywność zarządzania danymi.
- **Need to know:** wolontariusz widzi tylko przypisanych podopiecznych i dane niezbędne do
  zadania; nie ma dostępu do listy wszystkich podopiecznych ani wolontariuszy. Analogicznie
  przewodnik widzi swoją grupę.

## Rozpatrywane alternatywy
Brak udokumentowanej alternatywy.

## Konsekwencje
- Stan w kodzie: backend nie filtruje wyników po grupie ani przypisaniu. Kontrola dotyczy
  wyłącznie akcji (permissions, zob. ADR-0002), więc każdy z uprawnieniem odczytu widzi
  wszystkie rekordy.
- Edycja in-place wymaga walidacji po stronie backendu przy każdym zapisie z tabeli.

## Notatki
Powiązane: BDR-0001, ADR-0002.
