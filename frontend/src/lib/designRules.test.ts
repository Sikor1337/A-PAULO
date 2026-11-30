import { describe, expect, it } from 'vitest';

const sources = import.meta.glob('/src/**/*.{ts,tsx,css}', {
  query: '?raw',
  eager: true,
  import: 'default',
}) as Record<string, string>;

const productionFiles = Object.entries(sources).filter(([path]) => !/\.test\.(ts|tsx)$/.test(path));

const FORBIDDEN = [
  /text-\[(9|10|11)px\]/,
  /#10b981/i,
  /bg-emerald-[5-9]00/,
  /bg-blue-[5-9]00/,
  /bg-\[#6366f1\]/,
];

const findOffenders = (pattern: RegExp) =>
  productionFiles.filter(([, content]) => pattern.test(content)).map(([path]) => path);

describe('design rules', () => {
  it('test_no_tiny_text_important_or_legacy_primary_colors', () => {
    for (const pattern of FORBIDDEN) {
      expect({ pattern: String(pattern), files: findOffenders(pattern) }).toEqual({ pattern: String(pattern), files: [] });
    }
    const css = sources['/src/index.css'] ?? '';
    expect(css).not.toContain('!important');
  });

  it('test_form_controls_keep_dark_text_color_rule', () => {
    const css = sources['/src/index.css'] ?? '';
    expect(css).toMatch(/@layer base\s*\{[^}]*input,\s*select,\s*textarea\s*\{[^}]*color:\s*#1a202c/s);
  });

  it('test_no_ui_mockup_references_in_src', () => {
    expect(Object.keys(sources).filter((path) => path.includes('/pages/mockup/'))).toEqual([]);
    expect(sources['/src/App.tsx'] ?? '').not.toContain('ui-mockup');
  });
});
