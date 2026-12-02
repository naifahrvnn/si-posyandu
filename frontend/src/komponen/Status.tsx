import { ReactNode } from 'react';
import { Ikon } from './Ikon';

/** Tanda sedang memuat. role="status" agar pembaca layar ikut mengumumkan. */
export function Memuat({ teks = 'Memuat data…' }: { teks?: string }) {
  return (
    <div className="status-muat" role="status" aria-live="polite">
      <span className="putar" aria-hidden="true" />
      {teks}
    </div>
  );
}

/** Keadaan kosong (ERR-DATA-04 dan sejenisnya): menjelaskan bahwa data memang belum ada, bukan galat. */
export function Kosong({ judul, children }: { judul: string; children?: ReactNode }) {
  return (
    <div className="kosong">
      <span className="ikon-kosong">
        <Ikon nama="kosong" ukuran={24} />
      </span>
      <strong>{judul}</strong>
      {children}
    </div>
  );
}
