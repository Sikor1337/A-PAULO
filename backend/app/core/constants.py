"""Application-wide constants."""

from typing import Final, Literal, get_args

MEGABYTE: Final = 1024 * 1024

ATTACHMENT_MAX_SIZE_BYTES: Final = 10 * MEGABYTE
BO_CARD_ARCHIVE_MEMORY_THRESHOLD_BYTES: Final = 16 * 1024 * 1024
BO_CARD_ARCHIVE_MAX_UNCOMPRESSED_BYTES: Final = 1024 * 1024 * 1024
BO_CARD_ARCHIVE_MAX_FILES: Final = 5000
BO_CARD_ARCHIVE_TIME_BUDGET_SECONDS: Final = 120
ATTACHMENT_ALLOWED_EXTENSIONS: Final = frozenset(
    {".pdf", ".jpg", ".jpeg", ".png", ".webp", ".heic", ".heif"}
)
ATTACHMENT_ALLOWED_CONTENT_TYPES: Final = frozenset(
    {
        "application/pdf",
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/heic",
        "image/heif",
    }
)
ATTACHMENT_FALLBACK_CONTENT_TYPES: Final = frozenset({"", "application/octet-stream"})
ATTACHMENT_SUPPORTED_FILES_MESSAGE: Final = (
    "Supported files: PDF, JPG, PNG, WEBP, HEIC, HEIF"
)
BUG_REPORT_MAX_FILE_BYTES: Final = 10 * MEGABYTE
BUG_REPORT_ALLOWED_EXTENSIONS: Final = ATTACHMENT_ALLOWED_EXTENSIONS | frozenset(
    {".txt", ".log", ".zip"}
)
BUG_REPORT_CONTEXT: Final = "bug_reports"
BO_CARD_CONTEXT: Final = "bo_card"
VOLUNTEER_PHOTO_CONTEXT: Final = "volunteer_photos"
VOLUNTEER_PHOTO_MAX_BYTES: Final = 5 * MEGABYTE
# Closed list: no SVG (scriptable), no HEIC/HEIF (not displayed by most browsers).
VOLUNTEER_PHOTO_CONTENT_TYPES_BY_EXTENSION: Final = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
}
VOLUNTEER_PHOTO_ALLOWED_EXTENSIONS: Final = frozenset(
    VOLUNTEER_PHOTO_CONTENT_TYPES_BY_EXTENSION
)
VOLUNTEER_PHOTO_ALLOWED_CONTENT_TYPES: Final = frozenset(
    VOLUNTEER_PHOTO_CONTENT_TYPES_BY_EXTENSION.values()
)
VOLUNTEER_PHOTO_FALLBACK_CONTENT_TYPE: Final = "application/octet-stream"
VOLUNTEER_PHOTO_SUPPORTED_FILES_MESSAGE: Final = (
    "Dozwolone formaty zdjęcia: JPG, PNG, WEBP"
)
VOLUNTEER_PHOTO_EMPTY_MESSAGE: Final = "Plik zdjęcia jest pusty"
VOLUNTEER_PHOTO_TOO_LARGE_MESSAGE: Final = (
    f"Zdjęcie jest zbyt duże (maksymalnie {VOLUNTEER_PHOTO_MAX_BYTES // MEGABYTE} MB)"
)
BO_CARD_PERIOD_PATTERN: Final = r"^\d{4}-(0[1-9]|1[0-2])$"

BOCardSortKey = Literal[
    "created_at",
    "updated_at",
    "period",
    "display_name",
    "group_name",
    "beneficiary_name",
    "volunteer_name",
    "size_bytes",
]
SortDirection = Literal["asc", "desc"]
BO_CARD_SORT_KEYS: Final = frozenset(get_args(BOCardSortKey))
