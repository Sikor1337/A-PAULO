---
id: adr-0002-groups-and-permission-catalog
status: Accepted
last_reviewed: 2026-11-29
type: decision
scope: backend/modules/security
---

# Autoryzacja opiera się na grupach i stałym katalogu permissions

Dostęp do endpointu wynika wyłącznie z permissions przypisanych grupom użytkownika. Status konta
(`new_volunteer`, `regular`, `admin`) nie daje żadnych uprawnień. Szczegóły:
[03_permissions.md](../../technical/backend/03_permissions.md). Powiązana decyzja biznesowa: BDR-0001.

## Kontekst
Zasięg uprawnień ma być konfigurowalny przez administratora bez zmiany kodu, a dostęp nie może
zależeć od pojedynczego pola na koncie.

## Decyzja
Katalog permissions (`CAN_VIEW_*`, `CAN_MANAGE_*`) jest stały w kodzie, a grupy są konfigurowalne;
efektywne prawa to suma praw wszystkich grup użytkownika. Pełny dostęp wynika z członkostwa w
systemowej grupie `Admin`, a nie ze statusu `admin`. Grup systemowych nie można zmieniać, a
ostatniego użytkownika nie można usunąć z `Admin` (ochrona przed lockoutem). Kontrola dostępu jest
zawsze po stronie backendu.

## Rozpatrywane alternatywy
Sztywne role zaszyte w kodzie — odrzucone na rzecz konfigurowalności (BDR-0001).

## Konsekwencje
- Ułatwia: administrator zmienia zakres dostępu bez wdrożenia.
- Utrudnia: nowa akcja wymaga nowego permission, migracji i testu `403`. Model nie obejmuje
  zakresu danych (np. „tylko moja grupa"); kontrola dotyczy akcji, nie wierszy.

## Notatki
Decyzja retroaktywna.
