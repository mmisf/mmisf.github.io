import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SiteLogo } from '@/src/components/common/SiteLogo';
import { DEFAULT_IDENTITY } from '@/src/config/pageContent';

describe('SiteLogo', () => {
  it('tanpa logo unggahan: memakai logo geometris bawaan + nama singkat', () => {
    const html = renderToStaticMarkup(<SiteLogo withName />);
    expect(html).toContain('<svg');
    expect(html).toContain(DEFAULT_IDENTITY.shortName);
    expect(html).not.toContain('<img');
  });
  it('tanpa withName: hanya logo', () => {
    expect(renderToStaticMarkup(<SiteLogo />)).not.toContain(DEFAULT_IDENTITY.shortName);
  });
});
