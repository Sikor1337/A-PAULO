"""The backend icon catalog and the frontend icon map must list the same ids."""

import re
from pathlib import Path

from app.modules.departments.catalog import (
    DEPARTMENT_ICON_IDS,
    LEGACY_EMOJI_TO_ICON,
)

FEATURE_DIR = (
    Path(__file__).resolve().parents[5]
    / "frontend"
    / "src"
    / "features"
    / "departments"
)
ICONS_FILE = FEATURE_DIR / "departmentIcons.ts"


def test_icon_ids_match_frontend_icon_map() -> None:
    source = ICONS_FILE.read_text(encoding="utf-8")
    block = source.split("DEPARTMENT_ICONS", 1)[1].split("};", 1)[0]
    frontend_ids = set(re.findall(r"^\s*'?([a-z][a-z-]*)'?\s*:", block, re.MULTILINE))
    assert frontend_ids == set(DEPARTMENT_ICON_IDS)


def test_icon_ids_fit_the_column_and_legacy_map_targets_exist() -> None:
    assert all(len(icon) <= 16 for icon in DEPARTMENT_ICON_IDS)
    assert len(set(DEPARTMENT_ICON_IDS)) == len(DEPARTMENT_ICON_IDS)
    assert set(LEGACY_EMOJI_TO_ICON.values()) <= set(DEPARTMENT_ICON_IDS)
