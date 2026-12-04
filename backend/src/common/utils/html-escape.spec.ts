import { describe, expect, it } from 'vitest';
import { escapeHtml } from './html-escape';

describe('escapeHtml', () => {
  it('escapes HTML syntax characters to prevent tag or attribute injection', () => {
    expect(escapeHtml('<script>alert("xss")</script>')).toBe(
      '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;',
    );
    expect(escapeHtml("O'Reilly & Co")).toBe('O&#39;Reilly &amp; Co');
  });

  it('leaves plain text and safe URLs unchanged except query delimiters', () => {
    expect(escapeHtml('Ada Lovelace')).toBe('Ada Lovelace');
    expect(escapeHtml('https://portal.example.test/employer/approve/abc?a=1&b=2')).toBe(
      'https://portal.example.test/employer/approve/abc?a=1&amp;b=2',
    );
  });
});
