import { useState } from 'react';

/** Teks panjang (mis. keterangan 500 karakter) tampil satu baris dulu, bisa dibuka untuk dibaca semua. */
export function TeksRingkas({ teks, batas = 90 }: { teks: string; batas?: number }) {
  const [buka, setBuka] = useState(false);
  const panjang = teks.length > batas;
  return (
    <div className={`teks-ringkas ${panjang && !buka ? 'tutup' : ''}`}>
      <p title={panjang && !buka ? teks : undefined}>{teks}</p>
      {panjang && (
        <button type="button" className="tombol-teks" onClick={() => setBuka(!buka)} aria-expanded={buka}>
          {buka ? 'Tutup' : 'Selengkapnya'}
        </button>
      )}
    </div>
  );
}
