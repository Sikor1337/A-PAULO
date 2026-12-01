---
id: adr-0006-versioned-information-history
status: Accepted
last_reviewed: 2026-11-29
type: decision
scope: backend/modules/pi
---

# Pola informacji mają wersjonowaną historię w osobnej tabeli, obok audytu

Zmiana pola „bieżące informacje” podopiecznego albo „informacje o wolontariuszu” na przypisaniu
zapisuje poprzednią wartość w tabeli `pi_info_history_entries`. Audyt ([ADR-0003](./0003-audyt-append-only-w-tej-samej-transakcji.md))
działa bez zmian i nadal zapisuje każdą zmianę.

## Kontekst
Dotychczas „historia” była wolnym tekstem edytowanym ręcznie, a ślad zmian istniał tylko w audycie,
którego format (`old`/`new` w słowniku zmian) jest trudny do czytania jako lista poprzednich
wartości. Koordynatorzy potrzebują prostej listy: poprzednia wartość, data, autor.

## Decyzja
- Pola: `Beneficiary.current_info` (bieżące informacje o podopiecznym) i
  `BeneficiaryAssignment.volunteer_info` (informacje o wolontariuszu przy podopiecznym).
  Wcześniejsze kolumny `beneficiaries.history` i `beneficiary_assignments.additional_info` są
  wycofane: dane zostały skopiowane migracją, kolumny zostają w bazie do późniejszej migracji
  usuwającej, a API ich nie zwraca. Wejścia przypisań przyjmują alias `additional_info`.
- Tabela `pi_info_history_entries`: `field`, `beneficiary_id`, `volunteer_id` (puste dla
  podopiecznego), `previous_value`, `created_at`, `author_id`, `author_display_name`. Wpis powstaje
  tylko gdy wartość się zmieniła i poprzednia nie była pusta. Tabela jest append-only na poziomie
  aplikacji (brak endpointów zmiany i usuwania; bez triggera w bazie). Wpisy znikają kaskadowo (`ON DELETE CASCADE`) z
  usuniętym podopiecznym lub wolontariuszem, co jest zamierzone (usunięcie osoby usuwa jej historię);
  wpisy audytu pozostają. Endpointy `POST`/`PATCH /beneficiaries` zwracają `current_info` także
  użytkownikowi z samym `CAN_MANAGE_BENEFICIARIES`, jak wcześniej pole `history`.
- Historia przypisania jest kluczowana parą (`beneficiary_id`, `volunteer_id`), nie `assignment.id`,
  bo zapis grupy usuwa i odtwarza przypisania.
- Wpis historii i wpis audytu trafiają do tej samej sesji i jednego `commit()`. Nowe pola wchodzą do
  `*_audit_state`; w przeciwnym razie zmiana byłaby no-op bez audytu.
- Odczyt: `GET /beneficiaries/{id}/info-history` (`CAN_VIEW_BENEFICIARIES`) i
  `GET /assignments/info-history?beneficiary=&volunteer=` (`CAN_VIEW_PI_GROUPS`). Bez nowych
  permissions ([ADR-0002](./0002-autoryzacja-grupy-i-katalog-permissions.md)). Frontend scala wpisy
  historii z audytem i pokazuje je pogrupowane według pola (wersje pola, nie jeden strumień zdarzeń).
- `current_info` w widoku grupy: odpowiedź API ma `null` bez `CAN_VIEW_BENEFICIARIES`, a wartość z
  zapisu grupy jest ignorowana bez `CAN_MANAGE_BENEFICIARIES`. Maskowanie dotyczy tylko odpowiedzi;
  serwis pracuje na danych pełnych, żeby audyt i historia były kompletne. `GET /groups/{id}/audit`
  usuwa klucze `current_info` oraz `informacje o podopiecznym (...)` ze zmian bez
  `CAN_VIEW_BENEFICIARIES`. Filtr jest listą zablokowanych kluczy: inne pola podopiecznego w audycie
  grupy (adres, telefon, opis) pozostają widoczne.
- Migracje: wymagana jest jedna migracja danych dopisana do wygenerowanej (`UPDATE` kopiujące
  `history` do `current_info` i `additional_info` do `volunteer_info`). Test migracji produkcyjnych
  dopuszcza migrację bazową oraz inkrementalne; w żadnej nie wolno `INSERT INTO` ani `bulk_insert`,
  `UPDATE` jest dozwolony.
- Numer identyfikacyjny podopiecznego to istniejące `Beneficiary.id`.
- Przyjęcie wolontariusza ze zgłoszenia rekrutacyjnego (także ponowne) ustawia status „Nowy”.

## Rozpatrywane alternatywy
- Przemianowanie kolumn: autogenerate wygenerowałby usunięcie i dodanie, czyli utratę danych.
- Historia kluczowana `assignment.id`: wpisy traciłyby powiązanie przy każdym zapisie grupy.
- Scalanie audytu i historii po stronie backendu: wymagałoby zmiany `AuditReaderPort` i granic modułów.

## Konsekwencje
- Ułatwia: czytelna lista poprzednich wartości, atomowość z audytem.
- Utrudnia: dwa źródła historii w jednym modalu; wycofane kolumny czekają na osobną migrację.
- Need-to-know ([BDR-0003](../bdr/0003-edycja-in-place-i-need-to-know.md)) pozostaje niezrealizowane:
  endpointy historii pokazują dane każdemu z odpowiednim uprawnieniem odczytu. Retencja i RODO dla
  wpisów historii nie są opisane.

## Notatki
Powiązane: [BDR-0004](../bdr/0004-decyzje-z-review-ignacy.md).
