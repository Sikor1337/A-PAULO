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
