import { useMemo } from 'react';
import {
  DEFAULT_IDENTITY,
  resolvePageContent,
  shortenLocation,
  type PageId,
  type SiteIdentity,
} from '@/src/config/pageContent';
import { useDataStoreOptional } from '@/src/hooks/useDataStore';

/** Nama, lokasi, dan deskripsi organisasi dari Pengaturan Umum (dengan cadangan bawaan). */
export function useSiteIdentity(): SiteIdentity {
  const settings = useDataStoreOptional()?.settings ?? null;
  return useMemo(() => {
    const location = settings?.location?.trim() || DEFAULT_IDENTITY.location;
    return {
      name: settings?.organizationName?.trim() || DEFAULT_IDENTITY.name,
      shortName: settings?.shortName?.trim() || DEFAULT_IDENTITY.shortName,
      location,
      locationShort: settings?.location?.trim() ? shortenLocation(location) : DEFAULT_IDENTITY.locationShort,
      description: settings?.supportingDescription?.trim() || DEFAULT_IDENTITY.description,
    };
  }, [settings]);
}

const EMPTY: Record<string, Record<string, unknown>> = {};

/** Konten siap tampil untuk satu halaman publik. */
export function usePageContent(pageId: PageId): Record<string, string> {
  // Toleran di luar DataProvider (mis. komponen yang diuji terpisah): pakai isi bawaan.
  const pageContents = useDataStoreOptional()?.pageContents ?? EMPTY;
  const identity = useSiteIdentity();
  const stored = pageContents[pageId];
  return useMemo(() => resolvePageContent(pageId, stored, identity), [pageId, stored, identity]);
}
