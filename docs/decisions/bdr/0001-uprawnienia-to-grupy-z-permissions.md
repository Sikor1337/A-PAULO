---
id: bdr-0001-permission-groups-instead-of-roles
status: Accepted
last_reviewed: 2026-11-29
type: decision
scope: business/access
---

# Uprawnienia to konfigurowalne grupy z permissions, a nie sztywne role

O dostępie decydują grupy użytkowników z permissions ustawianymi przez administratora. Pięć ról z
wymagań to domyślny zestaw grup, a nie sztywna hierarchia. Techniczna realizacja: ADR-0002.

## Kontekst
Wymagania opisywały pięć ról w liniowej hierarchii (Administrator, Koordynator Działu,
Przewodnik, Lider Zespołu, Wolontariusz). Organizacja potrzebuje zmieniać zakres dostępu bez
udziału programisty, a w praktyce przybywa działów z własnymi potrzebami.

## Decyzja
Role systemowe nie istnieją jako osobny byt. Administrator tworzy grupy i przypisuje im
permissions. Role z [wymagań biznesowych](../../business/01_wymagania_biznesowe.md) są punktem
wyjścia do skonfigurowania takich grup. Administrator sam konfiguruje grupy i ich uprawnienia
w panelu administracyjnym aplikacji (Ustawienia); nie ma osobnego panelu spoza aplikacji.

## Rozpatrywane alternatywy
Sztywne role w liniowej hierarchii z wymagań — zastąpione grupami, bo hierarchia liniowa nie
odzwierciedla organizacji z wieloma działami.

## Konsekwencje
- Ułatwia: dopasowanie dostępu do organizacji bez zmian w kodzie.
- Utrudnia: administrator odpowiada za poprawną konfigurację grup; brak domyślnej hierarchii
  oznacza, że „wyższa rola" nie wynika automatycznie z nazwy grupy.

## Notatki
Powiązane: ADR-0002.
