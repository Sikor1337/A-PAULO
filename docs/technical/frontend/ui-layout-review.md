---
id: frontend-ui-layout-review
status: current
last_reviewed: 2026-11-30
type: review
scope: frontend/src (układ ekranów, nawigacja, okna dialogowe)
---

# Review układu UI frontendu (okna, nawigacja, ekrany)

Dokument ma charakter **review i propozycji** — opisuje stan z dnia przeglądu oraz rekomendowany układ docelowy.
Nic z sekcji „Propozycja” nie jest jeszcze wdrożone; to decyzja właściciela produktu. Stan systemu opisuje
[architektura frontendu](./frontend-architecture.md).

Klikalna makieta propozycji: trasa **`/ui-mockup`** (`frontend/src/pages/mockup/`). Dane są przykładowe, makieta
nie woła API i nie wymaga logowania. Po podjęciu decyzji o układzie należy ją usunąć razem z trasą w `App.tsx`.

## 1. Zakres i metoda

Przejrzano kod wszystkich ekranów i wspólnych komponentów układu: `App.tsx`, `components/Sidebar.tsx`,
`components/layout/PageShell.tsx`, `components/ui/*` (`Modal`, `FormModal`, `DetailModal`, `DataTable`, `form`),
strony w `pages/` (w tym `GroupsPage`, `RecruitmentLayout`, `EventsPage`, `DashboardPage`, `SettingsPage`)
oraz `features/*` (modale, `HistoryButton`, przewodnik). Oceniono je względem:

- 10 heurystyk użyteczności Nielsena (spójność, rozpoznawanie zamiast przypominania, widoczność stanu systemu);
- rekomendacji Nielsen Norman Group dot. okien modalnych i niemodalnych (kiedy modal, kiedy panel / osobna strona);
- WCAG 2.2 AA: kontrast tekstu 4,5:1 (1.4.3), rozmiar celu dotykowego (2.5.8), widoczny fokus (2.4.7), nazwa/rola/wartość (4.1.2);
- wzorca WAI-ARIA APG „Dialog (Modal)” — fokus uwięziony w oknie, `aria-labelledby`, powrót fokusu;
- zasad Material Design 3 dot. nawigacji (dolny pasek dla 3–5 miejsc na małych ekranach, boczne menu na dużych);
- prawa Hicka i Millera — mniej równorzędnych opcji naraz, grupowanie według zadań.

Review nie obejmuje ekranów publicznych (logowanie, rejestracja, ankiety kandydatów) poza uwagami ogólnymi.

## 2. Co już działa dobrze (zachować)

| Element | Dlaczego warto zachować |
|---|---|
| `DataTable`: tabela od `md`, karty z etykietami poniżej | Poprawny wzorzec responsywny; unika poziomego przewijania na telefonie. |
| `Modal` jako arkusz od dołu na telefonie | Zgodne z konwencją mobilną; kciuk sięga zamknięcia i akcji. |
| Menu filtrowane uprawnieniami (`Sidebar`, `ProtectedRoute`) | Użytkownik nie widzi tego, do czego nie ma dostępu. |
| `useUnsavedChanges` w `FormModal`, `AppDialogProvider` zamiast `alert/confirm` | Ochrona przed utratą danych, spójne potwierdzenia i komunikaty. |
| Pola i przyciski o wysokości ≥ 40 px, formularze do jednej kolumny | Zgodne z WCAG 2.5.8 i dobrą praktyką mobilną. |
| Wspólne kolory statusów i grup w jednym miejscu (`lib/statusColors.ts`, `lib/groupColors.ts`) | Spójne znaczenie koloru; zostaje w propozycji. |
| Przewodnik w aplikacji (`GuideModal`) i historia zmian | Rzadko spotykane w aplikacjach tej skali; wymaga tylko lepszego dojścia. |

## 3. Wnioski i rekomendacje

Numeracja odpowiada numerom adnotacji w makiecie. Priorytet: **P0** — szybka poprawka o dużym wpływie,
**P1** — wspólny komponent układu, **P2** — przebudowa ekranu.

### 1. Menu boczne (P1)

**Dziś.** `Sidebar.tsx:29-51` dzieli menu na ZARZĄDZANIE / OPERACJE / ADMIN. Podział nie odpowiada zadaniom
użytkownika: „Zgłoś błąd” i „Ankieta odejścia” (akcje osobiste) stoją obok Zadań i Działów; „Kalendarz PAP”
i „Wydarzenia” to dwie sąsiednie pozycje o niemal tym samym znaczeniu; „Rekrutacja” i „Karty BO” są w sekcji
ogólnej. Ikony to mieszanka emoji i pojedynczych liter (`BO`, `R`, `K`, `A`) — niespójna i nieczytelna dla
czytników ekranu. Pozycje są `<div role="button">` (`Sidebar.tsx:125`), więc nie można ich otworzyć w nowej
karcie, brak `aria-current`.

**Propozycja.** Cztery sekcje według zadań: *Ludzie i opieka* (Podopieczni, Wolontariusze, Grupy, Karty BO),
*Nabór* (Rekrutacja), *Organizacja* (Kalendarz, Działy, Zadania), *Administracja* (Ustawienia); Pulpit osobno
na górze. Jeden zestaw ikon SVG, `NavLink`, `aria-current="page"`, liczniki „wymaga uwagi” przy Rekrutacji
i Zadaniach. Akcje osobiste → menu konta (pkt 2).

### 2. Pasek górny (P1)

**Dziś.** Na desktopie nie ma paska górnego. Konto, Przewodnik i Wyloguj są w stopce menu, a rozwinięte menu
zamyka się przez `onMouseLeave` (`Sidebar.tsx:172`) — nie działa na dotyku i utrudnia obsługę klawiaturą.
Mobilny nagłówek (`PageShell.tsx:31`) nie pokazuje tytułu ekranu ani konta.

**Propozycja.** Stały pasek: okruszki „gdzie jestem” (desktop) lub tytuł (telefon), globalna wyszukiwarka
(`Ctrl/⌘+K`: ekrany, osoby, grupy), pomoc, menu konta (Moje konto, Przewodnik, Zgłoś błąd, Ankieta odejścia,
Wyloguj) zamykane kliknięciem poza nim i `Esc`.

### 3. Nagłówek strony (P0)

**Dziś.** Każda strona buduje własny nagłówek: emoji + H1 wielkimi literami (`text-xl uppercase`), raz z opisem
(Ustawienia, Rekrutacja), raz bez (Podopieczni, Zadania). Przycisk „+ Dodaj” ma cztery warianty koloru
(`#10b981`, `emerald-500`, `indigo-600`, `blue-600` w `FormModal`). Import i Eksport CSV są równorzędne z
akcją główną (`BeneficiariesPage.tsx:84-104`).

**Propozycja.** Komponent `PageHeader`: H1 zwykłą wielkością liter, jedno zdanie opisu lub licznik
(„112 obecnych · 128 wszystkich”), **jedna** akcja główna po prawej, akcje drugorzędne w menu „Więcej”.
Bez emoji. To najtańsza zmiana, która od razu ujednolica wszystkie ekrany.

### 4. Filtry i wyszukiwanie (P1)

**Dziś.** Listy mają 3–7 kontrolek w jednym rzędzie (Karty BO: siatka 7 kolumn, `BOCardsPage.tsx:210`).
Użytkownik nie widzi, które filtry są aktywne; „Wyczyść” istnieje tylko w Kartach BO. Poza Zadaniami filtry
nie są w adresie URL, więc nie da się wysłać linku do przefiltrowanego widoku (np. „podopieczni bez BO”).

**Propozycja.** Wyszukiwarka + 1–2 najczęstsze filtry, reszta w popoverze „Filtry”. Aktywne filtry jako
usuwalne chipy + „Wyczyść filtry”. Szybki przełącznik statusu (segmented: Obecni / Pozostali / Wszyscy) jako filtr widoczny na stałe. Stan filtrów w query string (`useSearchParams`) — dzięki temu kafelki
Pulpitu mogą linkować do gotowych widoków.

### 5. Tabele (P1)

**Dziś.** Szczegóły otwiera tylko klik w wybrane komórki (`DataTable.tsx` — `onClick` per kolumna). W wierszu
stoją obok siebie ikony ✏️ i 🗑️ bez etykiet dostępnościowych (`beneficiaryColumns.tsx:84`); mała odległość
sprzyja pomyłce edycja/usunięcie. Status to tekst, nie odznaka.

**Propozycja.** Cały wiersz klikalny i dostępny z klawiatury (`tabIndex`, `Enter`) → panel boczny (pkt 6).
Edycja i usuwanie w panelu, usuwanie oddzielone od edycji i potwierdzane. Status jako badge (kolor + tekst,
nie sam kolor). Nagłówek tabeli sticky.

### 6. Szczegóły, edycja, historia (P1)

**Dziś.** „Podgląd → Edytuj” to dwa modale pod rząd: pierwszy zamyka się, drugi otwiera
(`BeneficiariesPage.tsx:164`). „Historia” to trzeci modal napisany osobno w `HistoryButton.tsx`: bez
zamykania `Esc`, bez zamykania tłem, z klasami `dark:`, choć aplikacja nie ma trybu ciemnego. `FormModal`
nie ma przycisku „×”, a `DetailModal` ma. Wspólny `Modal.tsx` nie przechwytuje fokusu, nie ustawia
`aria-labelledby` ani nie blokuje przewijania tła.

**Propozycja — reguła doboru okna:**

| Sytuacja | Wzorzec |
|---|---|
| Podgląd rekordu + edycja + historia | **Panel boczny** (drawer) z zakładkami Szczegóły / Historia / Karty BO; edycja w miejscu z paskiem „Zapisz / Anuluj”; na telefonie pełny ekran |
| Krótki formularz (≤ 6 pól: nowa grupa, nowy dział) | **Modal** (`FormModal`) |
| Potwierdzenie destrukcyjne | `AppDialogProvider` (jak dziś), przycisk „Usuń” wyraźnie czerwony, „Anuluj” jako domyślny fokus |
| Długi formularz lub kreator (wydarzenie, zadanie z checklistą, ankieta) | **Osobna strona** z adresem URL i przyciskiem „Wstecz” |
| Komunikat o wyniku | Toast (jak dziś) |

Dodatkowo: `HistoryButton` oprzeć na wspólnym `Modal`; do `Modal` dodać focus trap, `aria-labelledby`,
przywrócenie fokusu i blokadę przewijania tła (wzorzec APG).

### 7. Pulpit (P2)

**Dziś.** Trzy kafelki z licznikami (Podopieczni, Wolontariusze, Grupy), powitanie adresem e-mail
(`DashboardPage.tsx:23`), a użytkownik bez uprawnienia do danego modułu widzi `0` zamiast ukrytego kafelka
(przy braku uprawnień zapytanie najpewniej kończy się błędem → `undefined` → `|| 0`; do potwierdzenia na koncie z ograniczonymi uprawnieniami). Pulpit nie odpowiada na pytanie „co mam dziś zrobić?”.

**Propozycja.** Układ „wymaga uwagi → liczby → harmonogram”: (a) kolejka *Wymaga uwagi* (nowe zgłoszenia
kandydatów, podopieczni bez wolontariusza, braki kart BO za okres, zadania z terminem) z jednym przyciskiem
działania na wiersz; (b) kafelki KPI z kontekstem (zmiana, postęp) linkujące do przefiltrowanych list;
(c) najbliższe wydarzenia i moje zadania. Kafelki i wiersze wg uprawnień, powitanie imieniem.
*Uwaga wykonawcza:* kolejka wymaga agregatów po stronie API (dziś Pulpit liczy `length` pełnych list) —
najlepiej jeden endpoint `GET /api/v1/dashboard/summary` filtrowany uprawnieniami; wymaga aktualizacji
`02_rest-api-contract.md` i `03_permissions.md`.

### 8. Grupy (P2)

**Dziś.** `GroupsPage.tsx` (1230 linii) to jeden ekran w trzech trybach — podgląd, edycja, Karty BO —
przełączanych przyciskami w nagłówku. Grupę wybiera się z rozwijanej listy obok H1; „Nowa grupa” i „Anuluj”
dzielą to samo miejsce. Karty BO są dostępne w dwóch miejscach (widok grupy oraz `/bo-cards`) i mają
osobne implementacje.

**Propozycja.** Układ *master–detail*: po lewej lista grup (kolor, przewodnik, liczność), po prawej szczegóły
z zakładkami *Przypisania* | *Karty BO*. Edycja w miejscu z lepkim paskiem „Tryb edycji — Zapisz / Anuluj”.
Zakładka Karty BO pokazuje macierz miesięcy i link „Otwórz archiwum kart BO tej grupy” do `/bo-cards?group=ID`
— jedna implementacja zamiast dwóch. Na telefonie: lista → szczegóły z przyciskiem „Wszystkie grupy”.
Przy okazji rozbić plik na `GroupList`, `GroupAssignments`, `GroupBoMatrix`, `GroupEditBar`.

### 9. Rekrutacja (P2)

**Dziś.** Trzy poziomy nawigacji jeden pod drugim (`RecruitmentLayout.tsx`): *Ankiety | Wdrażanie* →
*Wolontariusze | Podopieczni | Odejścia* → *Edycja | Odpowiedzi*, a w widoku wdrażania jeszcze czwarty rząd
przycisków z numeracją „3.1 Wdrażanie / 3.2 Wdrożeni / 3.3 Odrzuceni” (`RecruitmentOnboardingPage.tsx:11`).
Konfiguracja ankiet (rzadka) i codzienna praca z kandydatami (częsta) leżą w tym samym menu.

**Propozycja.** Jeden rząd zakładek zgodny z procesem, z licznikami: *Zgłoszenia → Wdrażanie → Wdrożeni →
Odrzuceni*. Ankiety (edytor i odpowiedzi trzech rodzajów) jako menu „Ankiety” w nagłówku strony — to
konfiguracja. Adresy URL i przekierowania wstecz zachować (patrz `App.tsx`). Przycisk „Wdroż” nieaktywny z
wyjaśnieniem (`title`), dopóki kandydat nie ma 4 spotkań.

### 10. Kalendarz (P2)

**Dziś.** Dwie pozycje menu: „Kalendarz PAP” (iframe Google, `PapCalendarPage.tsx`) i „Wydarzenia” (własny
kalendarz z dwoma rzędami kontrolek i trzema stale widocznymi selectami).

**Propozycja.** Jedna pozycja „Kalendarz” z przełącznikiem widoków *Miesiąc | Lista | Kalendarz Google*,
filtry w popoverze (chipy aktywnych), „Subskrybuj .ics” w menu „Więcej”. Stare adresy przekierować.
Na telefonie domyślnie widok *Lista* (siatka miesiąca jest tam za ciasna).

### 11. Telefon (P2)

**Dziś.** Dobre: karty zamiast tabel, arkusze od dołu. Brakuje szybkiej nawigacji — każda zmiana ekranu
wymaga otwarcia szuflady.

**Propozycja.** Dolny pasek z 4 najczęstszymi miejscami (Pulpit, Podopieczni, Grupy, Kalendarz) + „Więcej”
(otwiera pełne menu). Panel szczegółów na całą wysokość. Cele dotykowe ≥ 44 px dla elementów nawigacji.

### 12. Wygląd, kontrast, tokeny (P0)

**Dziś.**
- Ciemna ramka `#1e2330` + biała karta w środku (`PageShell.tsx:12`) = podwójny kontener, który zabiera
  24–48 px szerokości tabelom; na telefonie dodatkowo 12 px marginesu.
- 58 miejsc z tekstem `text-[10px]`, w tym etykiety pól w `text-gray-400` na bieli: kontrast ok. **2,5:1**
  (WCAG AA wymaga 4,5:1). Tak samo przyciski „Anuluj” i „Zamknij” w modalach.
- Przyciski główne w czterech odcieniach; akcje edycji w `#6366f1`, usuwanie `#ef4444` — kolory
  wpisane na sztywno w klasach, bez tokenów.
- Globalne `input, select, textarea { color: #1a202c !important }` w `index.css:32`.
- Fokus klawiatury zależy od przeglądarki (brak spójnego `focus-visible`).

**Propozycja.** Tokeny w `@theme` Tailwinda (jedna barwa akcji, kolory semantyczne: sukces / ostrzeżenie /
błąd); treść na pełnej szerokości jasnego tła bez karty-w-ramce; najmniejszy tekst 12 px; etykiety
`text-slate-600` lub ciemniej; jednolity `focus-visible:outline`. Dokumentacja tokenów w
`frontend-architecture.md` po wdrożeniu.

## 4. Rekomendowany układ docelowy

```
┌───────────────┬────────────────────────────────────────────────────────┐
│ A-PAULO       │ Ludzie i opieka › Podopieczni     [Szukaj… Ctrl K] (AK)▾│  ← pasek górny (2)
│               ├────────────────────────────────────────────────────────┤
│ Pulpit        │ Podopieczni                     [Więcej ▾] [+ Dodaj]   │  ← PageHeader (3)
│ LUDZIE        │ 112 obecnych · 128 wszystkich                          │
│  Podopieczni ●│ [Szukaj…] [Grupa ▾] [BO ▾]  Obecni | Pozostali | Wszyscy│  ← pasek filtrów (4)
│  Wolontariusze│ ┌──────────────────────────────────┬─────────────────┐ │
│  Grupy        │ │ tabela — wiersz klikalny (5)     │ panel boczny (6)│ │
│  Karty BO     │ │                                  │ Szczegóły|Hist. │ │
│ NABÓR         │ │                                  │ [⋯]    [Edytuj] │ │
│  Rekrutacja ② │ └──────────────────────────────────┴─────────────────┘ │
│ ORGANIZACJA   │                                                        │
│  Kalendarz    │                                                        │
│  Działy       │                                                        │
│  Zadania ②    │                                                        │
│ ADMINISTRACJA │                                                        │
│  Ustawienia   │                                                        │
└───────────────┴────────────────────────────────────────────────────────┘
```

Telefon: pasek górny z tytułem ekranu, treść na pełną szerokość, dolny pasek (Pulpit · Podopieczni · Grupy ·
Kalendarz · Więcej), panel szczegółów na cały ekran.

### Nowe wspólne komponenty

| Komponent | Odpowiada za | Zastępuje |
|---|---|---|
| `AppShell` (zamiast `PageShell`) | pasek górny, menu, obszar treści bez karty-w-ramce | `PageShell` + stopka w `Sidebar` |
| `PageHeader` | tytuł, opis, akcja główna, menu „Więcej” | ręcznie składane nagłówki w każdej stronie |
| `FilterBar` + `FilterChips` | wyszukiwanie, filtry, aktywne filtry, synchronizacja z URL | powielone `<select>` w stronach |
| `Drawer` | panel boczny na desktopie / pełny ekran na telefonie, focus trap | `DetailModal`, część `FormModal`, `HistoryButton` |
| `Badge` | status (tekst + kolor) | kolorowy tekst w `statusColors` |
| `CommandPalette` (opcjonalnie) | `Ctrl+K` — przejście do ekranu / osoby | — |

## 5. Plan wdrożenia (kolejność od największego zysku do kosztu)

| Etap | Zakres | Ryzyko | Wysiłek |
|---|---|---|---|
| **0 (P0)** | Tokeny kolorów i skala typografii; kontrast etykiet i przycisków „Anuluj”; usunięcie `!important` z `index.css`; `focus-visible`; `PageHeader` i jeden kolor akcji głównej | niskie, same klasy | S |
| **1 (P1)** | `Modal`: focus trap + `aria-labelledby`; `HistoryButton` na `Modal`; `NavLink` w `Sidebar`; ikony SVG; nowy podział sekcji menu; scalenie „Kalendarz PAP” i „Wydarzenia” w menu | niskie; testy `ProtectedRoute`/`Sidebar` | M |
| **2 (P1)** | `AppShell` z paskiem górnym i menu konta; `FilterBar` + chipy + URL; `Drawer` dla Podopiecznych i Wolontariuszy (kopiowany potem na Działy/Zadania) | średnie — dotyka każdej strony | M–L |
| **3 (P2)** | Rekrutacja (jeden poziom zakładek); Grupy master–detail; Kalendarz z widokami; Pulpit „wymaga uwagi” (+ endpoint agregujący) | średnie; Pulpit wymaga zmian w API i docs | L |
| **4 (P2)** | Dolny pasek na telefonie; `CommandPalette` | niskie | S–M |

Każdy etap powinien kończyć się `npm test`, `npm run lint` i `npm run build` oraz aktualizacją
`frontend-architecture.md` (sekcja „Układ”). Zmiany kontraktu API (Pulpit) wymagają aktualizacji
`02_rest-api-contract.md` i `03_permissions.md`.

## 6. Ograniczenia tego review

- Oparte na lekturze kodu i makiecie; nie przeprowadzono testów z użytkownikami. Priorytety P1/P2 warto
  zweryfikować na 3–5 koordynatorach (zadania: „znajdź podopiecznego bez wolontariusza”, „przyjmij kandydata
  do wdrażania”, „sprawdź braki kart BO”).
- Brak danych o częstości użycia ekranów, więc kolejność pozycji menu jest oparta na typowym przepływie pracy
  koordynatora, nie na analityce.
- Makieta nie obejmuje ekranów: Wolontariusze, Karty BO, Działy, Zadania, Ustawienia, Moje konto, Zgłoszenia
  błędów — mają dostać ten sam szablon (nagłówek → filtry → lista → panel).
- Liczba „58 miejsc z `text-[10px]`” to liczba linii w `frontend/src` (`grep`), nie przeliczenie elementów.
