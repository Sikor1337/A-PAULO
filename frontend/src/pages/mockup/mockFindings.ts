/**
 * Findings of the UI layout review, shown as numbered annotations on the mock-up.
 * Full write-up: docs/technical/frontend/ui-layout-review.md (keep both in sync).
 */
export interface Finding {
  n: number;
  area: string;
  title: string;
  now: string;
  proposal: string;
  priority: 'P0' | 'P1' | 'P2';
}

export const findings: Finding[] = [
  {
    n: 1,
    area: 'Menu boczne',
    title: 'Menu pogrupowane według zadań, nie „działów systemu”',
    now: 'Sekcje ZARZĄDZANIE / OPERACJE / ADMIN mieszają różne rzeczy: „Zgłoś błąd” i „Ankieta odejścia” (akcje osobiste) stoją obok Zadań i Działów, a Kalendarz PAP i Wydarzenia to dwie osobne pozycje. Ikony to emoji i pojedyncze litery (BO, R, K, A). Pozycje to <div role="button">, więc nie da się otworzyć ich w nowej karcie i brakuje aria-current.',
    proposal: 'Cztery sekcje wg tego, co użytkownik chce zrobić: Ludzie i opieka, Nabór, Organizacja, Administracja. Jeden zestaw ikon SVG. Prawdziwe linki (NavLink). Akcje osobiste przenieść do menu użytkownika.',
    priority: 'P1',
  },
  {
    n: 2,
    area: 'Pasek górny',
    title: 'Stały pasek górny: gdzie jestem, szukaj, pomoc, konto',
    now: 'Na desktopie nie ma paska górnego. Konto, Przewodnik i Wyloguj ukryte są w stopce menu, a menu zamyka się dopiero po zjechaniu myszą (mouseleave) — nie działa na dotyku i jest kłopotliwe z klawiatury. Na telefonie pasek nie pokazuje tytułu ekranu.',
    proposal: 'Pasek z okruszkami (gdzie jestem), globalną wyszukiwarką (Ctrl/⌘+K), pomocą i menu konta (Moje konto, Przewodnik, Zgłoś błąd, Ankieta odejścia, Wyloguj).',
    priority: 'P1',
  },
  {
    n: 3,
    area: 'Nagłówek strony',
    title: 'Jeden wzorzec nagłówka na wszystkich ekranach',
    now: 'Każda strona składa własny nagłówek: emoji + H1 WIELKIMI LITERAMI, raz z opisem, raz bez. Przycisk „+ Dodaj” jest zielony (#10b981 / emerald-500) albo indigo, raz z lewej, raz z prawej. Import/Eksport CSV stoją obok przycisku głównego jako równorzędne.',
    proposal: 'Komponent PageHeader: okruszki, H1 zwykłą wielkością liter, jedno zdanie opisu / licznik, jedna akcja główna po prawej, reszta w menu „Więcej”.',
    priority: 'P0',
  },
  {
    n: 4,
    area: 'Filtry',
    title: 'Pasek narzędzi: szukaj + dwa filtry, reszta w „Filtry”',
    now: 'Listy mają 3–7 kontrolek w jednym rzędzie (Karty BO: 7 kolumn siatki). Brak informacji, które filtry są aktywne, a „Wyczyść” jest tylko w Kartach BO. Filtry nie są w adresie URL (poza Zadaniami), więc nie da się wysłać linku do widoku.',
    proposal: 'Wyszukiwarka + 1–2 najczęstsze filtry widoczne, reszta w popoverze „Filtry”. Aktywne filtry jako usuwalne chipy + „Wyczyść”. Stan filtrów w adresie URL.',
    priority: 'P1',
  },
  {
    n: 5,
    area: 'Tabela',
    title: 'Cały wiersz klika się w szczegóły; akcje w panelu',
    now: 'Szczegóły otwiera tylko klik w wybrane komórki (onClick per kolumna). W wierszu stoją ikony ✏️ i 🗑️ bez etykiet dostępnościowych, tuż obok siebie — łatwo pomylić edycję z usunięciem.',
    proposal: 'Wiersz klikalny w całości (i dostępny z klawiatury). Edycja i usuwanie w panelu szczegółów, usuwanie oddzielone i z potwierdzeniem. Status jako badge, nie zwykły tekst.',
    priority: 'P1',
  },
  {
    n: 6,
    area: 'Szczegóły i edycja',
    title: 'Panel boczny zamiast kaskady modali',
    now: 'Podgląd → „Edytuj” zamyka jeden modal i otwiera drugi; „Historia” to trzeci modal z własnym kodem (bez Esc, bez zamykania tłem, klasy dark: bez trybu ciemnego). FormModal nie ma „×”, DetailModal ma. Modal nie przechwytuje fokusu klawiatury.',
    proposal: 'Panel boczny (drawer) z zakładkami Szczegóły / Historia / Karty BO i edycją w miejscu. Modale tylko do krótkich formularzy i potwierdzeń. HistoryButton oparty na wspólnym Modal; focus trap i aria-labelledby we wspólnym Modal.',
    priority: 'P1',
  },
  {
    n: 7,
    area: 'Pulpit',
    title: 'Pulpit jako „co wymaga mojej uwagi”',
    now: 'Trzy liczniki (Podopieczni, Wolontariusze, Grupy) bez kontekstu i bez trendu; powitanie używa adresu e-mail; użytkownik bez uprawnienia widzi „0” zamiast ukrytego kafelka. Brak odpowiedzi na pytanie „co mam dziś zrobić?”.',
    proposal: 'Kolejka „Wymaga uwagi” (nowe zgłoszenia, podopieczni bez wolontariusza, braki kart BO, zadania z terminem), kafelki KPI prowadzące do przefiltrowanych list, najbliższe wydarzenia i moje zadania. Kafelki wg uprawnień.',
    priority: 'P2',
  },
  {
    n: 8,
    area: 'Grupy',
    title: 'Grupy: lista po lewej, szczegóły po prawej',
    now: 'Jeden ekran (1230 linii) w trzech trybach: podgląd, edycja i Karty BO — przełączanych przyciskami w nagłówku. Grupę wybiera się z rozwijanej listy w nagłówku obok H1. Karty BO są dostępne w dwóch miejscach (widok grupy i osobna strona).',
    proposal: 'Układ master–detail: lista grup (kolor, przewodnik, liczność) po lewej, szczegóły po prawej z zakładkami Przypisania | Karty BO. Edycja w miejscu z paskiem „Zapisz / Anuluj”. Na telefonie: lista → szczegóły z przyciskiem „Wstecz”.',
    priority: 'P2',
  },
  {
    n: 9,
    area: 'Rekrutacja',
    title: 'Jeden poziom zakładek zgodny z procesem',
    now: 'Trzy poziomy nawigacji pod sobą: (Ankiety | Wdrażanie) → (Wolontariusze | Podopieczni | Odejścia) → (Edycja | Odpowiedzi). Etykiety z numeracją „3.1 Wdrażanie”, „3.2 Wdrożeni”. Konfiguracja ankiet i codzienna praca z kandydatami leżą w tym samym menu.',
    proposal: 'Zakładki odpowiadające etapom: Zgłoszenia → Wdrażanie → Wdrożeni → Odrzuceni (z licznikami). Edytor i odpowiedzi ankiet jako osobne „Ankiety” w menu przy nagłówku — to konfiguracja, nie codzienna praca.',
    priority: 'P2',
  },
  {
    n: 10,
    area: 'Kalendarz',
    title: 'Jeden „Kalendarz” z widokami',
    now: 'Dwie pozycje w menu: „Kalendarz PAP” (iframe Google) i „Wydarzenia” (własny kalendarz). Nagłówek wydarzeń ma dwa rzędy kontrolek, w tym trzy selecty filtrów widoczne cały czas.',
    proposal: 'Jedna pozycja „Kalendarz” z przełącznikiem widoków Miesiąc | Lista | Google. Filtry w popoverze, „Subskrybuj .ics” w menu „Więcej”.',
    priority: 'P2',
  },
  {
    n: 11,
    area: 'Telefon',
    title: 'Dolny pasek nawigacji + pełnoekranowy panel',
    now: 'Tabele schodzą do kart i modale do arkusza od dołu — to dobre i warto zachować. Brakuje szybkiej nawigacji: każda zmiana ekranu wymaga otwarcia szuflady menu.',
    proposal: 'Dolny pasek z 4 najczęstszymi miejscami + „Więcej”. Panel szczegółów na całą wysokość. Cele dotykowe min. 44 px.',
    priority: 'P2',
  },
  {
    n: 12,
    area: 'Wygląd i dostępność',
    title: 'Tokeny, kontrast i skala typografii',
    now: 'Ciemna ramka + biała karta wewnątrz (podwójny kontener marnuje 24–48 px szerokości). 58 miejsc z tekstem 10 px; szary gray-400 na bieli ma kontrast ok. 2,5:1 (norma WCAG AA: 4,5:1). Przyciski główne w czterech odcieniach (#10b981, emerald-500, indigo-600, blue-600). Globalne `input { color: … !important }`.',
    proposal: 'Tokeny kolorów w @theme (jedna barwa akcji). Treść na pełną szerokość jasnego tła, bez karty w ramce. Minimalny tekst 12 px, etykiety gray-600. Focus-visible na wszystkich elementach.',
    priority: 'P0',
  },
];
