"""Static content of the demo data set: who and what the demo contains.

Kept apart from the loading logic in ``seed_sample_data`` so the story told by
the data can be reviewed and edited without reading code. Indices into
``VOLUNTEERS`` / ``BENEFICIARIES`` are 0-based.
"""

from datetime import date

from app.modules.departments.catalog import (
    DEPARTMENT_TOOL_INVENTORY,
    DEPARTMENT_TOOL_TASKS,
)

COORDINATOR_EMAIL = "demo.coordinator@example.com"
ACCEPTED_EMAIL = "demo.accepted@example.com"

# (full name, status, readiness, join date, notes). The first ten take part in
# the A-D groups; the last three show a volunteer who is a user account, one
# who has just been accepted from recruitment and a former volunteer.
VOLUNTEERS: tuple[tuple[str, str, str, date, str], ...] = (
    ("Jan Wolontariusz", "Aktywny", "GOTOWY", date(2024, 2, 6), "Przewodnik grupy A."),
    (
        "Maria Wolontariuszka",
        "Aktywny",
        "GOTOWY",
        date(2024, 3, 7),
        "Przewodniczka grupy B.",
    ),
    ("Piotr Pomocny", "Aktywny", "BRAK", date(2024, 4, 8), "Przewodnik grupy C."),
    (
        "Anna Zaangażowana",
        "Aktywny",
        "GOTOWY",
        date(2024, 5, 9),
        "Przewodniczka grupy D.",
    ),
    (
        "Tomasz Wspierający",
        "Aktywny",
        "BRAK",
        date(2024, 6, 10),
        "Zawsze dostępny w weekendy.",
    ),
    (
        "Katarzyna Aktywna",
        "Aktywny",
        "NIE_CHCE",
        date(2024, 7, 11),
        "Chwilowo tylko wsparcie logistyczne.",
    ),
    (
        "Michał Serdeczny",
        "Aktywny",
        "GOTOWY",
        date(2024, 8, 12),
        "Chętnie podejmuje nowych podopiecznych.",
    ),
    (
        "Joanna Pomocna",
        "Aktywny",
        "BRAK",
        date(2024, 9, 13),
        "Wolontariuszka od remontów.",
    ),
    (
        "Paweł Wolontariusz",
        "Nowy",
        "BRAK",
        date(2026, 10, 14),
        "Dołączył niedawno, w trakcie wdrażania.",
    ),
    (
        "Ewa Wspierająca",
        "Nowy",
        "GOTOWY",
        date(2026, 11, 3),
        "Gotowa na pierwszego podopiecznego.",
    ),
    (
        "Krzysztof Koordynator",
        "Aktywny",
        "GOTOWY",
        date(2023, 9, 1),
        "Konto demonstracyjne koordynatora.",
    ),
    (
        "Magdalena Przyjęta",
        "Nowy",
        "BRAK",
        date(2026, 11, 25),
        "Przyjęta z rekrutacji, jeszcze bez podopiecznych.",
    ),
    ("Zbigniew Dawny", "Były", "NIE_CHCE", date(2022, 1, 17), "Zakończył współpracę."),
)
VOLUNTEER_EMAILS = {
    "Krzysztof Koordynator": COORDINATOR_EMAIL,
    "Magdalena Przyjęta": ACCEPTED_EMAIL,
}
GROUPED_VOLUNTEER_COUNT = 10

# Manually assigned functions; the system functions (Przewodnik, Lider
# Podopiecznego) are derived from groups and assignments.
MANUAL_FUNCTIONS: tuple[tuple[str, bool], ...] = (
    ("Kierowca", True),
    ("Fotograf", True),
    ("Koordynator zbiórek", True),
    ("Opiekun medyczny", True),
    ("Tłumacz migowy (nieaktywna)", False),
)
# volunteer index (0-based) -> manual function names
FUNCTION_ASSIGNMENTS: dict[int, tuple[str, ...]] = {
    0: ("Kierowca",),
    1: ("Opiekun medyczny",),
    4: ("Kierowca", "Koordynator zbiórek"),
    6: ("Fotograf",),
    10: ("Koordynator zbiórek",),
}

# (name, address, status, bo_enrolled, current_info). The last entry is the
# beneficiary created from a public application and has no group yet.
BENEFICIARIES: tuple[tuple[str, str, str, bool, str], ...] = (
    (
        "Zofia Przykładowa",
        "ul. Przykładowa 1, Warszawa",
        "OBECNY",
        False,
        "Dobrze się czuje, odwiedziny raz w tygodniu.",
    ),
    (
        "Piotr Testowy",
        "ul. Przykładowa 2, Warszawa",
        "OBECNY",
        True,
        "Potrzebuje pomocy z zakupami i wizyty u lekarza.",
    ),
    (
        "Helena Nowak",
        "ul. Przykładowa 3, Warszawa",
        "OBECNY",
        False,
        "Lubi rozmowy i krzyżówki; telefon najlepiej przed 18:00.",
    ),
    (
        "Stanisław Kowalski",
        "ul. Przykładowa 4, Warszawa",
        "OBECNY",
        True,
        "Po operacji biodra, porusza się o kulach.",
    ),
    (
        "Krystyna Wiśniewska",
        "ul. Przykładowa 5, Warszawa",
        "OBECNY",
        False,
        "Mieszka sama, rodzina za granicą.",
    ),
    (
        "Andrzej Wójcik",
        "ul. Przykładowa 6, Warszawa",
        "OBECNY",
        True,
        "Wymaga drobnych napraw w mieszkaniu.",
    ),
    (
        "Barbara Kamińska",
        "ul. Przykładowa 7, Warszawa",
        "OBECNY",
        False,
        "Chętnie uczestniczy w spotkaniach klubu seniora.",
    ),
    (
        "Józef Lewandowski",
        "ul. Przykładowa 8, Warszawa",
        "OBECNY",
        True,
        "Słabo słyszy — rozmowy twarzą w twarz.",
    ),
    (
        "Teresa Zielińska",
        "ul. Przykładowa 9, Warszawa",
        "ZMARŁY",
        False,
        "Zmarła; rodzina poproszona o kontakt w sprawie pamiątek.",
    ),
    (
        "Henryk Szymański",
        "ul. Przykładowa 10, Warszawa",
        "BYŁY",
        False,
        "Przeprowadził się do rodziny poza Warszawę.",
    ),
    (
        "Irena Dąbrowska",
        "ul. Przykładowa 11, Warszawa",
        "DPS_ZOL",
        True,
        "Przebywa w ZOL; odwiedziny w niedziele.",
    ),
    (
        "Wacław Mazur",
        "ul. Zgłoszona 12, Warszawa",
        "OBECNY",
        False,
        "Utworzony ze zgłoszenia — czeka na przypisanie do grupy.",
    ),
)
UNGROUPED_BENEFICIARY_INDEX = len(BENEFICIARIES) - 1
INACTIVE_BENEFICIARY_STATUSES = {"ZMARŁY", "BYŁY"}

# beneficiary index (0-based) -> previous values of current_info, oldest first
CURRENT_INFO_HISTORY: dict[int, tuple[str, ...]] = {
    0: ("Pierwszy kontakt: prosi o zakupy raz w tygodniu.",),
    1: (
        "Zgłoszony przez sąsiadkę, potrzebuje wsparcia.",
        "Potrzebuje pomocy z zakupami.",
    ),
    3: ("Przed operacją chodził samodzielnie.",),
}
# beneficiary index (0-based) -> previous values of the main volunteer's note
VOLUNTEER_INFO_HISTORY: dict[int, tuple[str, ...]] = {
    1: ("Pierwsza wizyta umówiona na środę.",),
    5: ("Kontakt telefoniczny co drugi dzień.",),
}

VOLUNTEER_INFO_NOTES = (
    "Główny kontakt z danych demonstracyjnych.",
    "Odwiedziny w czwartki po południu.",
    "Zakupy i drobne sprawy urzędowe.",
    "Kontakt telefoniczny, gdy brakuje czasu na wizytę.",
)
SECONDARY_VOLUNTEER_NOTE = "Zastępstwo przy nieobecności głównego wolontariusza."

# (system_key, tools enabled)
DEPARTMENT_TOOLS_SETUP: dict[str, tuple[str, ...]] = {
    "INDIVIDUAL_HELP": (DEPARTMENT_TOOL_TASKS,),
    "RENOVATIONS": (DEPARTMENT_TOOL_TASKS, DEPARTMENT_TOOL_INVENTORY),
    "CLEANING": (DEPARTMENT_TOOL_TASKS, DEPARTMENT_TOOL_INVENTORY),
    "SENIOR_FESTIVAL": (DEPARTMENT_TOOL_TASKS,),
    "MEDIA": (DEPARTMENT_TOOL_TASKS,),
    "GASTRONOMY": (DEPARTMENT_TOOL_INVENTORY,),
}
# system_key -> (active member indices, pending member indices) into VOLUNTEERS
DEPARTMENT_MEMBERS: dict[str, tuple[tuple[int, ...], tuple[int, ...]]] = {
    "INDIVIDUAL_HELP": ((0, 1, 6, 10), (9,)),
    "RENOVATIONS": ((7, 4, 5), (8,)),
    "CLEANING": ((2, 3, 5, 7), ()),
    "SENIOR_FESTIVAL": ((1, 3, 6, 10), (11,)),
    "MEDIA": ((6, 9), ()),
    "GASTRONOMY": ((2, 4), (9,)),
    "TRAINING": ((0, 10), ()),
}
ARCHIVED_DEPARTMENT = (
    "Zespół kolędowy (archiwum)",
    "music",
    "Dział zakończył działalność — zachowany, aby pokazać archiwizację.",
)

# (department system_key, item name, location, borrower index or None, days ago)
INVENTORY: tuple[tuple[str, str, str, int | None, int], ...] = (
    ("CLEANING", "Odkurzacz przemysłowy", "Magazyn, półka A1", None, 0),
    ("CLEANING", "Mop parowy", "Magazyn, półka A2", 2, 9),
    ("CLEANING", "Komplet środków czystości", "Magazyn, szafka B", None, 0),
    ("RENOVATIONS", "Wiertarka udarowa", "Garaż, regał 1", 7, 21),
    ("RENOVATIONS", "Drabina aluminiowa 3 m", "Garaż, ściana lewa", None, 0),
    ("RENOVATIONS", "Zestaw wkrętaków", "Garaż, regał 2", 4, 3),
    ("GASTRONOMY", "Termosy na gorące napoje (10 szt.)", "Kuchnia parafialna", None, 0),
    ("GASTRONOMY", "Zestaw kuchenny na festyn", "Kuchnia parafialna", 2, 14),
)
