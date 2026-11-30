import { describe, expect, it } from 'vitest';
import {
  DEFAULT_DEPARTMENT_ICON,
  DEPARTMENT_ICONS,
  DEPARTMENT_ICON_IDS,
  resolveDepartmentIcon,
} from './departmentIcons';

describe('departmentIcons', () => {
  it('has a component for every id', () => {
    expect(DEPARTMENT_ICON_IDS.length).toBeGreaterThan(0);
    for (const id of DEPARTMENT_ICON_IDS) {
      expect(resolveDepartmentIcon(id)).toBe(DEPARTMENT_ICONS[id]);
    }
  });

  it('falls back to the default icon for empty, unknown and legacy values', () => {
    const fallback = DEPARTMENT_ICONS[DEFAULT_DEPARTMENT_ICON];
    expect(resolveDepartmentIcon('')).toBe(fallback);
    expect(resolveDepartmentIcon('nie-ma')).toBe(fallback);
    expect(resolveDepartmentIcon('🔨')).toBe(fallback);
    expect(resolveDepartmentIcon('toString')).toBe(fallback);
  });
});
