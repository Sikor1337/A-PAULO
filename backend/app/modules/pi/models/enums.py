"""Status enums for PI domain models — single source of allowed values."""

from enum import StrEnum


class VolunteerStatus(StrEnum):
    NOWY = "Nowy"
    AKTYWNY = "Aktywny"
    BYLY = "Były"


class BeneficiaryStatus(StrEnum):
    OBECNY = "OBECNY"
    ZMARLY = "ZMARŁY"
    BYLY = "BYŁY"
    DPS_ZOL = "DPS_ZOL"


class VolunteerReadiness(StrEnum):
    BRAK = "BRAK"
    GOTOWY = "GOTOWY"
    NIE_CHCE = "NIE_CHCE"
