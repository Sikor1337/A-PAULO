"""Closed catalogs for department tools and icons.

The icon identifiers mirror ``frontend/src/features/departments/departmentIcons.ts``;
``test_department_catalog_sync`` keeps both lists equal. Each identifier fits the
``departments.icon`` column (16 characters).
"""

DEPARTMENT_TOOL_TASKS = "tasks"
DEPARTMENT_TOOL_INVENTORY = "inventory"

# Single source of truth for department tools: the frontend reads this list through
# ``GET /departments/tools``, so a new tool only needs an entry here (plus its own UI).
DEPARTMENT_TOOLS: tuple[tuple[str, str], ...] = (
    (DEPARTMENT_TOOL_TASKS, "Zadania"),
    (DEPARTMENT_TOOL_INVENTORY, "Magazyn"),
)

DEPARTMENT_TOOL_KEYS: tuple[str, ...] = tuple(key for key, _label in DEPARTMENT_TOOLS)

DEPARTMENT_ICON_IDS: tuple[str, ...] = (
    "folder",
    "handshake",
    "hammer",
    "sparkles",
    "dumbbell",
    "wallet",
    "party-popper",
    "book-open",
    "smartphone",
    "house",
    "music",
    "utensils",
    "banknote",
    "heart",
    "users",
    "truck",
    "package",
    "wrench",
    "camera",
    "calendar",
    "megaphone",
)

LEGACY_EMOJI_TO_ICON: dict[str, str] = {
    "🤝": "handshake",
    "🔨": "hammer",
    "🧹": "sparkles",
    "💪": "dumbbell",
    "💰": "wallet",
    "🎉": "party-popper",
    "📚": "book-open",
    "📱": "smartphone",
    "🏠": "house",
    "🎵": "music",
    "🍽️": "utensils",
    "🍽": "utensils",
    "💵": "banknote",
}
