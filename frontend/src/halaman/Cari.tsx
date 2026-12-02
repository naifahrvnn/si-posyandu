import { FormEvent, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api, formatTanggal, formatUmur, GagalApi } from '../api';
import { Ikon } from '../komponen/Ikon';
import { Layout } from '../komponen/Layout';
import { Badge, Pesan } from '../komponen/Pesan';
import { Kosong, Memuat } from '../komponen/Status';
import { Kelompok, KELOMPOK, LABEL_KELOMPOK } from '../konfigurasi';

interface HasilCari {
  kelompok: Kelompok;
  id: string;
  nama: string;
  nik: string;
  umur: number;
  satuan_umur: string;
  pemeriksaan_terakhir: string | null;
  status_kategori: string | null;
}

const IKON: Record<Kelompok, 'balita' | 'ibu' | 'lansia'> = { balita: 'balita', ibu: 'ibu', lansia: 'lansia' };

/** SCR-03 Pencarian Sasaran (FSD-2.25). Nomor KK tidak dipakai sebagai filter maupun kolom. */
export function Cari() {
  const [param, setParam] = useSearchParams();
  const [nama, setNama] = useState(param.get('nama') ?? '');
  const [kelompok, setKelompok] = useState(param.get('kelompok') ?? '');
  const [hasil, setHasil] = useState<HasilCari[] | null>(null);
  const [galat, setGalat] = useState<GagalApi | null>(null);
  const [tidakAda, setTidakAda] = useState(false);
  const [memuat, setMemuat] = useState(false);
  const [kelompokBaru, setKelompokBaru] = useState<Kelompok>((param.get('kelompok') as Kelompok) || 'balita');
  const navigasi = useNavigate();
  const masukan = useRef<HTMLInputElement>(null);

  async function jalankan(teks: string, k: string) {
    setGalat(null);
    setTidakAda(false);
    setHasil(null);
    setMemuat(true);
    const q: Record<string, string> = {};
    if (teks) q.nama = teks;
    if (k) q.kelompok = k;
    setParam(q, { replace: true });
    try {
      const { data } = await api<HasilCari[]>('GET', `/sasaran?nama=${encodeURIComponent(teks)}`);
      const saring = k ? data.filter((h) => h.kelompok === k) : data;
      setHasil(saring);
      if (saring.length === 0) setTidakAda(true);
    } catch (err) {
      const g = err as GagalApi;
      if (g.status === 404)
        setTidakAda(true); // EF-2: tampilkan pilihan registrasi baru
      else setGalat(g);
    } finally {
      setMemuat(false);
    }
  }

  // Datang dari pencarian cepat di beranda: langsung cari.
  useEffect(() => {
    const awal = param.get('nama');
    if (awal) void jalankan(awal, param.get('kelompok') ?? '');
    else masukan.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function cari(e: FormEvent) {
    e.preventDefault();
    void jalankan(nama.trim(), kelompok);
  }

  const salahNama = galat?.perIsian.nama;
  return (
    <Layout judul="Cari Data Sasaran" sub="Ketik sebagian atau seluruh nama.">
      <form className="kartu kaca kotak-cari" onSubmit={cari} role="search">
        <div className="filter-cari">
          <label className={`isian ${salahNama ? 'salah' : ''}`}>
            <span className="label">Nama sasaran</span>
            <input
              ref={masukan}
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Masukkan nama sasaran"
              aria-invalid={!!salahNama || undefined}
            />
            {salahNama && <span className="pesan-salah">{salahNama}</span>}
          </label>
          <label className="isian">
            <span className="label">Kelompok</span>
            <select value={kelompok} onChange={(e) => setKelompok(e.target.value)}>
              <option value="">Semua kelompok</option>
              {KELOMPOK.map((k) => (
                <option key={k} value={k}>
                  {LABEL_KELOMPOK[k]}
                </option>
              ))}
            </select>
          </label>
          <button className={`tombol ${memuat ? 'memuat' : ''}`} disabled={memuat}>
            {memuat ? <span className="putar" aria-hidden="true" /> : <Ikon nama="cari" ukuran={18} tebal={2.2} />}
            Cari
          </button>
        </div>
      </form>

      {galat && !salahNama && <Pesan galat={galat} />}
      {memuat && <Memuat teks="Mencari data sasaran…" />}

      {hasil && hasil.length > 0 && (
        <section className="kartu" aria-label="Hasil pencarian">
          <div className="kartu-kepala">
            <h2>{hasil.length} sasaran ditemukan</h2>
          </div>
          {/* HP: hasil sebagai kartu agar tidak perlu menggeser tabel ke samping */}
          <ul className="hasil-kartu">
            {hasil.map((h) => (
              <li key={h.kelompok + h.id}>
                <Link to={`/${h.kelompok}/${h.id}`} state={{ cari: param.toString() }}>
                  <span className="ikon-kelompok">
                    <Ikon nama={IKON[h.kelompok]} ukuran={22} tebal={1.8} />
                  </span>
                  <span className="hasil-teks">
                    <strong>{h.nama}</strong>
                    <small>
                      {LABEL_KELOMPOK[h.kelompok]} · {formatUmur(h.umur, h.satuan_umur)}
                    </small>
                    <small>Terakhir diperiksa: {formatTanggal(h.pemeriksaan_terakhir)}</small>
                  </span>
                  {h.status_kategori && <Badge teks={h.status_kategori} kecil />}
                </Link>
              </li>
            ))}
          </ul>
          <div className="gulir hasil-tabel">
            <table className="tabel">
              <thead>
                <tr>
                  <th>Nama</th>
                  <th>Kelompok</th>
                  <th>Umur</th>
                  <th>Pemeriksaan terakhir</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {hasil.map((h) => (
                  <tr key={h.kelompok + h.id}>
                    <td>
                      <Link className="tautan-nama" to={`/${h.kelompok}/${h.id}`} state={{ cari: param.toString() }}>
                        {h.nama}
                      </Link>
                    </td>
                    <td>{LABEL_KELOMPOK[h.kelompok]}</td>
                    <td className="nowrap">{formatUmur(h.umur, h.satuan_umur)}</td>
                    <td className="nowrap">{formatTanggal(h.pemeriksaan_terakhir)}</td>
                    <td>
                      {h.status_kategori ? (
                        <Badge teks={h.status_kategori} kecil />
                      ) : (
                        <span className="catatan">Belum diperiksa</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tidakAda && (
        <section className="kartu" aria-labelledby="judul-registrasi">
          <Kosong judul={`Tidak ada sasaran bernama "${param.get('nama') ?? nama}"`}>
            Daftarkan sebagai sasaran baru bila memang belum terdaftar.
          </Kosong>
          <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
            <legend id="judul-registrasi" className="label" style={{ fontWeight: 700, marginBottom: 12 }}>
              Pilih kelompok sasaran
            </legend>
            <div className="kartu-kelompok-grid">
              {KELOMPOK.map((k) => (
                <label key={k} className={`kartu-kelompok ${kelompokBaru === k ? 'dipilih' : ''}`}>
                  <input type="radio" name="kelompok-baru" checked={kelompokBaru === k} onChange={() => setKelompokBaru(k)} />
                  <span className="ikon-kelompok">
                    <Ikon nama={IKON[k]} ukuran={28} tebal={1.8} />
                  </span>
                  {LABEL_KELOMPOK[k]}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="baris-tombol">
            <button className="tombol" onClick={() => navigasi(`/${kelompokBaru}/baru`)}>
              <Ikon nama="tambah" ukuran={16} tebal={2.4} />
              Registrasi {LABEL_KELOMPOK[kelompokBaru]}
            </button>
          </div>
        </section>
      )}
    </Layout>
  );
}
