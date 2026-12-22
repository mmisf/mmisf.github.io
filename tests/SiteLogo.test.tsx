import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SiteLogo } from '@/src/components/common/SiteLogo';
import { DEFAULT_IDENTITY } from '@/src/config/pageContent';

describe('SiteLogo', () => {
  it('tanpa logo unggahan: memakai logo resmi bawaan + nama singkat', () => {
    const html = renderToStaticMarkup(<SiteLogo withName />);
    expect(html).toContain('src="/logo.png"');
    expect(html).toContain(DEFAULT_IDENTITY.shortName);
  });
  it('latar gelap: memakai versi krem', () => {
    expect(renderToStaticMarkup(<SiteLogo variant="light" />)).toContain('src="/logo-light.png"');
  });
  it('tanpa withName: nama tidak tampil, tetapi logo punya teks alternatif untuk pembaca layar', () => {
    const html = renderToStaticMarkup(<SiteLogo />);
    expect(html).not.toContain(`>${DEFAULT_IDENTITY.shortName}<`);
    expect(html).toContain(`alt="${DEFAULT_IDENTITY.name}"`);
  });
});
