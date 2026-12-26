import { Outlet } from 'react-router-dom';
import { Navbar } from '@/src/components/layout/Navbar';
import { Footer } from '@/src/components/layout/Footer';
import { useDataStore } from '@/src/hooks/useDataStore';

export function PublicLayout() {
  const { siteContentReady } = useDataStore();

  // Kunjungan pertama (belum ada cache): tunggu konten situs sebentar (maks. 4 detik)
  // agar logo, gambar, dan teks bawaan tidak tampil lalu berganti.
  if (!siteContentReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F1E8]" aria-busy="true">
        <div className="w-10 h-10 rounded-full border-2 border-[#CEC4AF] border-t-[#174D38] animate-spin" />
        <span className="sr-only">Memuat situs...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F1E8] print:bg-white text-[#292D29]">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
