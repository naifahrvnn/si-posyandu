import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { angka, api, formatTanggal, GagalApi } from '../api';
import { Deret, Grafik, GrafikKms } from '../komponen/Grafik';
import { Ikon } from '../komponen/Ikon';
import { Layout } from '../komponen/Layout';
import { ChipSasaran } from '../komponen/ChipSasaran';
import { Badge, Pesan, Warna } from '../komponen/Pesan';
import { Kosong, Memuat } from '../komponen/Status';
import { Kelompok } from '../konfigurasi';
import { adalahKoordinator } from '../sesi';

/** Nilai satu kolom dari API: teks, angka, ya/tidak, atau kosong. */
type Nilai = string | number | boolean | null | undefined;
/** Satu baris data; kolomnya dibaca dinamis sesuai kelompok (lihat KOLOM dan GRAFIK). */
type Baris = { [kolom: string]: Nilai };
interface IsianRingkas {
  status_rujukan: boolean;
  nama_faskes?: string | null;
}
type PemeriksaanRiwayat = Baris & { id: string; tanggal_periksa: string; isian?: IsianRingkas | null };
interface Riwayat {
  sasaran: Baris;
  pemeriksaan_terakhir: PemeriksaanRiwayat | null;
  pemeriksaan: PemeriksaanRiwayat[];
  layanan: Baris[];
}

/** Jumlah riwayat yang ditampilkan sebelum tombol "Lihat semua". */
const JUMLAH_RIWAYAT_AWAL = 3;
/** Angka untuk grafik; selain angka dianggap kosong. */
const keAngka = (v: Nilai): number | null =>
  typeof v === 'number' ? v : v === null || v === undefined || v === '' ? null : Number(v);

/** Kolom tabel riwayat per kelompok (SCR-06, SCR-10, SCR-14). [kunci, judul, jenis] */
type Jenis = 'angka' | 'kategori' | 'teks';
const KOLOM: Record<Kelompok, [string, string, Jenis][]> = {
  balita: [
    ['berat_badan', 'BB (kg)', 'angka'],
    ['tinggi_panjang_badan', 'TB/PB (cm)', 'angka'],
    ['lila', 'LILA (cm)', 'angka'],
    ['lika', 'LIKA (cm)', 'angka'],
    ['status_berat_badan_label', 'Status BB', 'kategori'],
    ['kategori_stunting', 'Status TB/U', 'kategori'],
  ],
  ibu: [
    ['berat_badan', 'BB (kg)', 'angka'],
    ['lila', 'LILA (cm)', 'angka'],
    ['tekanan_darah', 'TD (mmHg)', 'teks'],
    ['usia_kehamilan_minggu', 'Usia hamil (mgg)', 'angka'],
    ['hb', 'Hb (g/dL)', 'angka'],
    ['status_kek', 'KEK', 'kategori'],
  ],
  lansia: [
    ['berat_badan', 'BB (kg)', 'angka'],
    ['imt', 'IMT', 'angka'],
    ['tekanan_darah', 'TD (mmHg)', 'teks'],
    ['gula_darah', 'Gula darah', 'angka'],
    ['kategori_imt', 'Kategori IMT', 'kategori'],
    ['skor_puma', 'Skor PUMA', 'angka'],
  ],
};
const GRAFIK: Record<Kelompok, [string, string, string][]> = {
  balita: [
    ['berat_badan', 'Berat badan', 'kg'],
    ['tinggi_panjang_badan', 'Tinggi/panjang badan', 'cm'],
    ['lila', 'LILA', 'cm'],
    ['lika', 'Lingkar kepala', 'cm'],
  ],
  ibu: [
    ['berat_badan', 'Berat badan', 'kg'],
    ['lila', 'LILA', 'cm'],
    ['tekanan_darah_sistolik', 'Tekanan darah sistolik', 'mmHg'],
  ],
  lansia: [
    ['berat_badan', 'Berat badan', 'kg'],
    ['imt', 'IMT', 'kg/m²'],
    ['tekanan_darah_sistolik', 'Tekanan darah sistolik', 'mmHg'],
    ['gula_darah', 'Gula darah', 'mg/dL'],
  ],
};

/**
 * Baris hasil pemeriksaan terakhir: label + arti singkatnya di kiri, chip warna di kanan.
 * Arti singkat membantu orang awam membaca singkatan (TB/U, BB/U, dan seterusnya).
 */
function Hasil({ label, arti, teks, warna }: { label: string; arti?: string; teks: Nilai; warna?: Warna }) {
  return (
    <>
      <dt>
        {label}
        {arti && <span className="arti">{arti}</span>}
      </dt>
      <dd>
        <Badge teks={teks} warna={warna} kecil />
      </dd>
    </>
  );
}

/** Warna status berat badan: T (tidak naik) kuning, B (pertama kali ditimbang) ungu, N (naik) hijau. */
const warnaStatusBb = (kode: Nilai): Warna => (kode === 'T' ? 'kuning' : kode === 'B' ? 'ungu' : 'hijau');

/** SCR-06 / SCR-10 / SCR-14: hasil dan riwayat sasaran. */
export function DetailSasaran() {
  const { kelompok, id } = useParams() as { kelompok: Kelompok; id: string };
  const lokasi = useLocation();
  const navigasi = useNavigate();
  const [data, setData] = useState<Riwayat | null>(null);
  const [galat, setGalat] = useState<GagalApi | null>(null);
  const [semua, setSemua] = useState(false);
  const [konfirmasi, setKonfirmasi] = useState(false);
  const [menghapus, setMenghapus] = useState(false);
  const [mulaiNol, setMulaiNol] = useState(true);
  const state = lokasi.state as { pesan?: string; cari?: string } | null;
  const asalCari = state?.cari;

  useEffect(() => {
    if (state?.pesan) {
      toast.success(state.pesan, { id: 'pesan-simpan' });
      navigasi(lokasi.pathname, { replace: true, state: asalCari ? { cari: asalCari } : null }); // pesan tidak muncul lagi saat dimuat ulang
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    api<Riwayat>('GET', `/${kelompok}/${id}/riwayat`)
      .then(({ data }) => setData(data))
      .catch((e) => setGalat(e));
  }, [kelompok, id]);

  async function hapus() {
    setMenghapus(true);
    try {
      const { message } = await api('DELETE', `/${kelompok}/${id}`);
      toast.success(message || 'Data berhasil dihapus.');
      navigasi('/cari', { replace: true });
    } catch (e) {
      setGalat(e as GagalApi);
      setKonfirmasi(false);
    } finally {
      setMenghapus(false);
    }
  }

  const kembali = {
    ke: asalCari ? `/cari?${asalCari}` : '/cari',
    label: asalCari ? 'Kembali ke hasil pencarian' : 'Cari sasaran lain',
  };

  if (galat && !data) {
    return (
      <Layout judul="Data Sasaran" kembali={kembali}>
        <Pesan galat={galat} />
      </Layout>
    );
  }
  if (!data) {
    return (
      <Layout kembali={kembali}>
        <Memuat teks="Memuat data dan riwayat sasaran…" />
      </Layout>
    );
  }

  const s = data.sasaran;
  const akhir = data.pemeriksaan_terakhir;
  const urutLama = [...data.pemeriksaan].reverse();
  const tampil = semua ? data.pemeriksaan : data.pemeriksaan.slice(0, JUMLAH_RIWAYAT_AWAL);
  const nilaiKolom = (p: Baris, k: string, jenis: Jenis): string => {
    if (k === 'tekanan_darah')
      return p.tekanan_darah_sistolik == null ? '—' : `${p.tekanan_darah_sistolik}/${p.tekanan_darah_diastolik ?? '—'}`;
    if (jenis === 'angka') return p[k] == null ? '—' : angka(p[k]);
    return p[k] == null ? '—' : String(p[k]);
  };
  const rujukanTerakhir = akhir?.isian?.status_rujukan ? (akhir.isian.nama_faskes ?? undefined) : undefined;

  return (
    <Layout
      kembali={kembali}
      judul={String(s.nama ?? 'Data Sasaran')}
      chip={<ChipSasaran kelompok={kelompok} s={s} />}
      aksi={
        <>
          <Link to={`/${kelompok}/${id}/ubah`} className="tombol garis">
            <Ikon nama="ubah" ukuran={16} />
            Ubah data
          </Link>
          <Link to={`/${kelompok}/${id}/pemeriksaan`} className="tombol">
            <Ikon nama="tambah" ukuran={16} tebal={2.4} />
            Tambah pemeriksaan
          </Link>
        </>
      }
    >
      <Pesan galat={galat} />
      <div className="dua-kolom">
        <section className="kartu" aria-labelledby="judul-terakhir">
          <div className="kartu-kepala">
            <h2 id="judul-terakhir">Pemeriksaan terakhir</h2>
            {akhir && <span className="sub">{formatTanggal(akhir.tanggal_periksa)}</span>}
          </div>
          {!akhir ? (
            <Kosong judul="Belum ada pemeriksaan">Mulai dengan tombol "Tambah pemeriksaan".</Kosong>
          ) : (
            <>
              {kelompok === 'balita' && akhir.perlu_dirujuk && (
                <div className="pesan gagal" role="status">
                  <Ikon nama="peringatan" ukuran={20} />
                  <div>
                    <strong>Wajib dirujuk</strong>
                    BB/U di luar garis merah–oranye KMS
                    {rujukanTerakhir ? ` · ${rujukanTerakhir}` : ' · faskes tujuan belum dicatat'}
                  </div>
                </div>
              )}
              {kelompok === 'lansia' && akhir.perlu_rujuk_puma && (
                <div className="pesan gagal" role="status">
                  <Ikon nama="peringatan" ukuran={20} />
                  <div>
                    <strong>Dasar rujuk PUMA</strong>
                    Skor PUMA {akhir.skor_puma}
                  </div>
                </div>
              )}
              <dl className="daftar-nilai">
                {kelompok === 'balita' && (
                  <>
                    <Hasil
                      label="Status berat badan"
                      arti="Dibanding penimbangan sebelumnya"
                      teks={akhir.status_berat_badan_label}
                      warna={warnaStatusBb(akhir.status_berat_badan)}
                    />
                    <Hasil label="Status TB/U" arti="Tinggi/panjang badan menurut umur" teks={akhir.kategori_stunting} />
                    <Hasil
                      label="Status gizi BB/U"
                      arti="Berat badan menurut umur · dasar rujukan KMS"
                      teks={akhir.kategori_bbu}
                    />
                    <Hasil
                      label="Status gizi BB/PB-TB"
                      arti="Berat badan menurut tinggi/panjang badan"
                      teks={akhir.kategori_bb_tb}
                    />
                    <Hasil label="LILA" arti="Lingkar lengan atas" teks={akhir.kategori_lila} />
                    <Hasil label="Lingkar kepala" arti="Lingkar kepala menurut umur (LK/U)" teks={akhir.kategori_lika} />
                  </>
                )}
                {kelompok === 'ibu' && (
                  <>
                    <Hasil label="Status KEK" arti="Kurang energi kronis, dari LILA" teks={akhir.status_kek} />
                    {akhir.hb !== null && <Hasil label="Status anemia" arti="Dari kadar Hb" teks={akhir.status_anemia} />}
                    {akhir.bb_sesuai_kurva_kia != null && (
                      <Hasil
                        label="BB sesuai kurva KIA"
                        arti="Kenaikan berat selama hamil"
                        teks={akhir.bb_sesuai_kurva_kia ? 'Ya' : 'Tidak'}
                        warna={akhir.bb_sesuai_kurva_kia ? 'hijau' : 'merah'}
                      />
                    )}
                    {akhir.td_sesuai_kurva_kia != null && (
                      <Hasil
                        label="TD sesuai kurva KIA"
                        arti="Tekanan darah selama hamil"
                        teks={akhir.td_sesuai_kurva_kia ? 'Ya' : 'Tidak'}
                        warna={akhir.td_sesuai_kurva_kia ? 'hijau' : 'merah'}
                      />
                    )}
                  </>
                )}
                {kelompok === 'lansia' && (
                  <>
                    <Hasil
                      label={`IMT ${angka(akhir.imt)}`}
                      arti="Indeks massa tubuh (berat dibanding tinggi)"
                      teks={akhir.kategori_imt}
                    />
                    <Hasil
                      label="Tekanan darah"
                      arti={`${akhir.tekanan_darah_sistolik ?? '—'}/${akhir.tekanan_darah_diastolik ?? '—'} mmHg`}
                      teks={akhir.kategori_tekanan_darah}
                    />
                    <Hasil
                      label="Gula darah"
                      arti={`${angka(akhir.gula_darah)} mg/dL, sewaktu`}
                      teks={akhir.kategori_gula_darah}
                    />
                    <Hasil
                      label="Skor PUMA"
                      arti="Skrining paru untuk perokok 40 tahun ke atas"
                      teks={akhir.skor_puma === null ? 'Tidak dihitung' : String(akhir.skor_puma)}
                      warna={akhir.skor_puma === null ? 'abu' : akhir.perlu_rujuk_puma ? 'merah' : 'hijau'}
                    />
                  </>
                )}
              </dl>
              <div className="legenda-status" aria-label="Arti warna">
                <span>
                  <i className="hijau" />
                  Normal
                </span>
                <span>
                  <i className="kuning" />
                  Perlu dipantau
                </span>
                <span>
                  <i className="merah" />
                  Perlu perhatian
                </span>
                <span>
                  <i className="ungu" />
                  Data pertama
                </span>
                <span>
                  <i className="abu" />
                  Belum bisa dinilai
                </span>
              </div>
              <div className="kaki-kartu">
                <span className="catatan">Alat bantu pemantauan, bukan diagnosis.</span>
                <Link to={`/${kelompok}/${id}/pemeriksaan/${akhir.id}/pendukung`} className="tombol garis">
                  <Ikon nama="catatan" ukuran={16} />
                  {kelompok === 'lansia' ? 'Isi isian pendukung' : 'Catat layanan & isian pendukung'}
                </Link>
              </div>
            </>
          )}
        </section>

        <section className="kartu" aria-labelledby="judul-identitas">
          <div className="kartu-kepala">
            <h2 id="judul-identitas">Identitas</h2>
            {adalahKoordinator() && (
              <button className="tombol kecil garis bahaya" onClick={() => setKonfirmasi(true)}>
                <Ikon nama="hapus" ukuran={16} />
                Hapus data
              </button>
            )}
          </div>
          <dl className="daftar-nilai identitas">
            <dt>No. KK</dt>
            <dd>
              {s.no_kk} <span className="sel-sub">{s.hubungan_keluarga}</span>
            </dd>
            <dt>NIK</dt>
            <dd className="angka">{s.nik}</dd>
            <dt>Tanggal lahir</dt>
            <dd>{formatTanggal(s.tanggal_lahir)}</dd>
            {s.jenis_kelamin && kelompok !== 'ibu' && (
              <>
                <dt>Jenis kelamin</dt>
                <dd>{s.jenis_kelamin}</dd>
              </>
            )}
            {kelompok === 'balita' && (
              <>
                <dt>Orang tua</dt>
                <dd>{s.nama_orang_tua}</dd>
                <dt>Saat lahir</dt>
                <dd>
                  {angka(s.berat_lahir)} kg · {angka(s.panjang_lahir)} cm
                </dd>
              </>
            )}
            {kelompok === 'ibu' && (
              <>
                <dt>Suami</dt>
                <dd>{s.nama_suami}</dd>
                <dt>Kehamilan ke-</dt>
                <dd>{s.kehamilan_ke ?? '—'}</dd>
              </>
            )}
            {kelompok === 'lansia' && (
              <>
                <dt>Status perkawinan</dt>
                <dd>{s.status_perkawinan ?? '—'}</dd>
              </>
            )}
            <dt>Pekerjaan</dt>
            <dd>{s.pekerjaan ?? '—'}</dd>
            <dt>Alamat</dt>
            <dd>{[s.alamat, s.dusun_rt_rw, s.desa, s.kecamatan].filter(Boolean).join(', ') || '—'}</dd>
            <dt>Kontak</dt>
            <dd>{s.kontak ?? '—'}</dd>
          </dl>
        </section>
      </div>

      {data.pemeriksaan.length > 0 && (
        <section className="kartu" aria-labelledby="judul-grafik">
          <div className="kartu-kepala">
            <div className="teks">
              <h2 id="judul-grafik">Grafik pertumbuhan</h2>
              {kelompok === 'balita' && <span className="sub">Titik di luar garis merah–oranye berarti wajib dirujuk.</span>}
            </div>
            <div className="pil-segmen" role="group" aria-label="Skala sumbu grafik">
              <button type="button" aria-pressed={mulaiNol} onClick={() => setMulaiNol(true)}>
                Mulai dari 0
              </button>
              <button type="button" aria-pressed={!mulaiNol} onClick={() => setMulaiNol(false)}>
                Perbesar
              </button>
            </div>
          </div>
          {kelompok === 'balita' && typeof s.jenis_kelamin === 'string' && typeof s.tanggal_lahir === 'string' && (
            <GrafikKms
              jenisKelamin={s.jenis_kelamin}
              tanggalLahir={s.tanggal_lahir}
              titik={urutLama.map((p) => ({ tanggal: p.tanggal_periksa, bb: keAngka(p.berat_badan) }))}
              mulaiNol={mulaiNol}
              nama={String(s.nama)}
            />
          )}
          <div className="grafik-grid">
            {GRAFIK[kelompok].map(([k, label, satuan]) => {
              const deret: Deret = { label, satuan, titik: urutLama.map((p) => ({ x: p.tanggal_periksa, y: keAngka(p[k]) })) };
              return <Grafik key={k} deret={deret} mulaiNol={mulaiNol} />;
            })}
          </div>
        </section>
      )}

      <section className="kartu" aria-labelledby="judul-riwayat">
        <div className="kartu-kepala">
          <div className="teks">
            <h2 id="judul-riwayat">Riwayat pemeriksaan</h2>
            {data.pemeriksaan.length > 0 && <span className="sub">{data.pemeriksaan.length} pemeriksaan</span>}
          </div>
          {data.pemeriksaan.length > JUMLAH_RIWAYAT_AWAL && (
            <button className="tombol kecil garis" onClick={() => setSemua(!semua)} aria-expanded={semua}>
              {semua ? `Tampilkan ${JUMLAH_RIWAYAT_AWAL} terakhir` : `Lihat semua (${data.pemeriksaan.length})`}
            </button>
          )}
        </div>
        {data.pemeriksaan.length === 0 ? (
          <Kosong judul="Belum ada data untuk ditampilkan" />
        ) : (
          <div className="gulir">
            <table className="tabel">
              <thead>
                <tr>
                  <th>Tanggal</th>
                  {KOLOM[kelompok].map(([, l, j]) => (
                    <th key={l} className={j === 'angka' ? 'kanan' : ''}>
                      {l}
                    </th>
                  ))}
                  <th>Rujukan</th>
                </tr>
              </thead>
              <tbody>
                {tampil.map((p) => (
                  <tr key={p.id}>
                    <td className="nowrap">{formatTanggal(p.tanggal_periksa)}</td>
                    {KOLOM[kelompok].map(([k, , j]) => (
                      <td key={k} className={j === 'angka' ? 'kanan angka' : ''}>
                        {j === 'kategori' && p[k] ? (
                          <Badge
                            teks={p[k]}
                            warna={k === 'status_berat_badan_label' ? warnaStatusBb(p.status_berat_badan) : undefined}
                            kecil
                          />
                        ) : (
                          nilaiKolom(p, k, j)
                        )}
                      </td>
                    ))}
                    <td>
                      {p.isian ? (
                        p.isian.status_rujukan ? (
                          <span>{p.isian.nama_faskes ?? 'Dirujuk'}</span>
                        ) : (
                          'Tidak'
                        )
                      ) : kelompok === 'balita' && p.perlu_dirujuk ? (
                        <Badge teks="Belum dicatat" warna="merah" kecil />
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {kelompok !== 'lansia' && (
        <section className="kartu" aria-labelledby="judul-layanan">
          <h2 id="judul-layanan">Riwayat layanan</h2>
          {data.layanan.length === 0 ? (
            <Kosong judul="Belum ada layanan yang dicatat" />
          ) : (
            <div className="gulir">
              <table className="tabel">
                <thead>
                  <tr>
                    <th>Tanggal</th>
                    <th>Jenis</th>
                    <th>Detail</th>
                  </tr>
                </thead>
                <tbody>
                  {data.layanan.map((l) => (
                    <tr key={String(l.id)}>
                      <td className="nowrap">{formatTanggal(l.tanggal_layanan)}</td>
                      <td>
                        <Badge teks={l.jenis_layanan} warna="biru" kecil />
                      </td>
                      <td>
                        {[
                          l.jumlah_tablet && `${l.jumlah_tablet} tablet`,
                          l.konsumsi_harian !== null &&
                            l.konsumsi_harian !== undefined &&
                            (l.konsumsi_harian ? 'diminum setiap hari' : 'tidak setiap hari'),
                          l.komposisi_mt,
                          l.porsi_mt,
                          l.keterangan,
                        ]
                          .filter(Boolean)
                          .join(', ') || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {konfirmasi && adalahKoordinator() && (
        <div
          className="lapisan"
          role="dialog"
          aria-modal="true"
          aria-labelledby="judul-hapus"
          onClick={(e) => e.target === e.currentTarget && setKonfirmasi(false)}
        >
          <div className="kartu dialog">
            <h2 id="judul-hapus">Hapus data {String(s.nama)}?</h2>
            <p className="sub" style={{ color: 'var(--redup)' }}>
              Data sasaran beserta riwayat pemeriksaan, layanan, dan isian pendukung akan dihapus.
            </p>
            <div className="baris-tombol">
              <button className={`tombol bahaya ${menghapus ? 'memuat' : ''}`} onClick={hapus} disabled={menghapus} autoFocus>
                {menghapus && <span className="putar" aria-hidden="true" />}
                Ya, hapus
              </button>
              <button className="tombol garis" onClick={() => setKonfirmasi(false)}>
                Tidak
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
