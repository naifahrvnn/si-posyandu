import { FormEvent, useEffect, useState } from 'react';
import { Ikon } from './Ikon';

interface Props {
  halaman: number;
  totalHalaman: number;
  /** Teks di kiri, mis. "Menampilkan 1–20 dari 57 aktivitas". */
  keterangan?: string;
  pindah: (halaman: number) => void;
  label: string;
}

/**
 * Navigasi halaman: pertama, sebelumnya, "Halaman [ketik] dari N", berikutnya, terakhir.
 * Nomor halaman bisa diketik langsung; angka di luar 1..N disesuaikan ke batas terdekat.
 */
export function Paginasi({ halaman, totalHalaman, keterangan, pindah, label }: Props) {
  const total = Math.max(1, totalHalaman);
  const [ketik, setKetik] = useState(String(halaman));
  useEffect(() => setKetik(String(halaman)), [halaman]);

  function pergi(e?: FormEvent) {
    e?.preventDefault();
    const n = Math.round(Number(ketik));
    if (!Number.isFinite(n) || ketik.trim() === '') return setKetik(String(halaman));
    const tujuan = Math.min(total, Math.max(1, n));
    setKetik(String(tujuan));
    if (tujuan !== halaman) pindah(tujuan);
  }

  const awal = halaman <= 1;
  const akhir = halaman >= total;
  return (
    <nav className="paginasi" aria-label={label}>
      {keterangan && <span className="catatan">{keterangan}</span>}
      <div className="paginasi-kendali">
        <button
          type="button"
          className="tombol-bulat"
          disabled={awal}
          onClick={() => pindah(1)}
          aria-label="Halaman pertama"
          title="Halaman pertama"
        >
          <Ikon nama="pertama" ukuran={18} />
        </button>
        <button
          type="button"
          className="tombol-bulat"
          disabled={awal}
          onClick={() => pindah(halaman - 1)}
          aria-label="Halaman sebelumnya"
          title="Sebelumnya"
        >
          <Ikon nama="kiri" ukuran={18} />
        </button>
        <form className="ke-halaman" onSubmit={pergi} noValidate>
          <label htmlFor="ke-halaman">Halaman</label>
          <input
            id="ke-halaman"
            type="number"
            inputMode="numeric"
            min={1}
            max={total}
            value={ketik}
            onChange={(e) => setKetik(e.target.value)}
            onBlur={() => pergi()}
            aria-describedby="jumlah-halaman"
          />
          <span id="jumlah-halaman">dari {total}</span>
        </form>
        <button
          type="button"
          className="tombol-bulat"
          disabled={akhir}
          onClick={() => pindah(halaman + 1)}
          aria-label="Halaman berikutnya"
          title="Berikutnya"
        >
          <Ikon nama="kanan" ukuran={18} />
        </button>
        <button
          type="button"
          className="tombol-bulat"
          disabled={akhir}
          onClick={() => pindah(total)}
          aria-label="Halaman terakhir"
          title="Halaman terakhir"
        >
          <Ikon nama="terakhir" ukuran={18} />
        </button>
      </div>
    </nav>
  );
}
