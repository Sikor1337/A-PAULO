"""Constants shared across PI schemas and services."""

from typing import Final

# Max phone length accepted from user input (forms and CSV import).
# The volunteers.phone column is wider (30) because recruitment onboarding
# may copy longer candidate numbers.
PHONE_MAX_LENGTH: Final = 20

# Max length of the free-text information fields (current_info, volunteer_info).
MAX_INFO_LENGTH: Final = 5000

# Palette offered for group colours; the API accepts only these values.
GROUP_COLOR_PALETTE: Final[tuple[str, ...]] = (
    "#1d4ed8",
    "#0f766e",
    "#15803d",
    "#a16207",
    "#c2410c",
    "#b91c1c",
    "#be185d",
    "#7e22ce",
    "#475569",
    "#0369a1",
)
