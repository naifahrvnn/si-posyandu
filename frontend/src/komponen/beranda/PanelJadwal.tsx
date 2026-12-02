import { FormEvent, useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { api, bagianTanggal, formatTanggalPanjang, GagalApi } from '../../api';
import { Isian, keBody, keNilai } from '../../konfigurasi';
import { FormIsian } from '../FormIsian';
import { Ikon } from '../Ikon';
import { Badge, FokusIsianSalah, Pesan } from '../Pesan';
import { Kosong, Memuat } from '../Status';
import { TeksRingkas } from '../TeksRingkas';

export interface Jadwal {
  id: string;
  nama_kegiatan: string;
  jenis_kegiatan: string;
  tanggal_pelaksanaan: string;
  jam_mulai: string | null;
  jam_selesai: string | null;
  lokasi: string;
  keterangan: string | null;
  penanggung_jawab: string | null;
}

/** Isian form jadwal kegiatan (tabel jadwal_kegiatan). Jam selalu format 24 jam. */
const ISIAN_JADWAL: Isian[] = [
  { nama: 'nama_kegiatan', label: 'Nama kegiatan', tipe: 'text', wajib: true, maks: 150, contoh: 'Balita RW 02 - Desember' },
  {
    nama: 'jenis_kegiatan',
    label: 'Jenis kegiatan',
    tipe: 'select',
    wajib: true,
    pilihan: ['Posyandu', 'Penyuluhan Kesehatan', 'Imunisasi/Pemeriksaan', 'Distribusi Vitamin'],
    contoh: 'Posyandu',
  },
  { nama: 'tanggal_pelaksanaan', label: 'Tanggal', tipe: 'date', wajib: true, bolehMendatang: true, contoh: '10/12/2026' },
  { nama: 'jam_mulai', label: 'Jam mulai', tipe: 'time', wajib: true, contoh: '08:00' },
  { nama: 'jam_selesai', label: 'Jam selesai', tipe: 'time', wajib: true, contoh: '11:00' },
  { nama: 'lokasi', label: 'Lokasi', tipe: 'text', wajib: true, maks: 150, contoh: 'Balai RW 02' },
  { nama: 'keterangan', label: 'Keterangan', tipe: 'textarea', maks: 500, contoh: 'Membawa Buku KIA dan KMS' },
];

/** "08:00" -> "08.00" (penulisan jam bahasa Indonesia). */
export const titikJam = (j: string) => j.slice(0, 5).replace(':', '.');
function jam(j: Jadwal): string | null {
  return j.jam_mulai && j.jam_selesai ? `${titikJam(j.jam_mulai)}–${titikJam(j.jam_selesai)} WIB` : null;
}

/**
 * Panel jadwal kegiatan di beranda: daftar jadwal mendatang, tambah dan ubah (Kader dan Koordinator),
 * hapus hanya Koordinator. Galat ditampilkan di panel; daftar tetap tampil.
 */
export function PanelJadwal({ koordinator }: { koordinator: boolean }) {
  const [jadwal, setJadwal] = useState<Jadwal[] | null>(null);
  const [galatMuat, setGalatMuat] = useState<GagalApi | null>(null);
  const [form, setForm] = useState<{ id: string | null } | null>(null);
  const [nilai, setNilai] = useState<Record<string, string>>({});
  const [galat, setGalat] = useState<GagalApi | null>(null);
  const [galatHapus, setGalatHapus] = useState<GagalApi | null>(null);
  const [konfirmasiHapus, setKonfirmasiHapus] = useState<string | null>(null);
  const [proses, setProses] = useState(false);

  const muatJadwal = useCallback(async () => {
    try {
      setJadwal((await api<Jadwal[]>('GET', '/jadwal')).data);
      setGalatMuat(null);
    } catch (err) {
      setGalatMuat(err as GagalApi);
    }
  }, []);

  useEffect(() => {
    void muatJadwal();
  }, [muatJadwal]);

  function bukaForm(j?: Jadwal) {
    setGalat(null);
    setGalatHapus(null);
    setKonfirmasiHapus(null);
    setForm({ id: j?.id ?? null });
    setNilai(j ? keNilai(ISIAN_JADWAL, j as unknown as Record<string, unknown>) : {});
  }

  async function simpan(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    setProses(true);
    setGalat(null);
    try {
      const body = keBody(ISIAN_JADWAL, nilai);
      const { message } = form.id ? await api('PATCH', `/jadwal/${form.id}`, body) : await api('POST', '/jadwal', body);
      toast.success(message);
      setForm(null);
      await muatJadwal();
    } catch (err) {
      setGalat(err as GagalApi);
    } finally {
      setProses(false);
    }
  }

  async function hapus(id: string) {
    setProses(true);
    setGalatHapus(null);
    try {
      const { message } = await api('DELETE', `/jadwal/${id}`);
      toast.success(message);
      await muatJadwal();
    } catch (err) {
      setGalatHapus(err as GagalApi); // mis. ERR-DATA-06: jadwal sudah dipakai pemeriksaan
    } finally {
      setKonfirmasiHapus(null);
      setProses(false);
    }
  }

  return (
    <section className="kartu" aria-labelledby="judul-jadwal">
      <div className="kartu-kepala">
        <div className="teks">
          <h2 id="judul-jadwal">Jadwal kegiatan yang akan datang</h2>
          {jadwal && <span className="sub">{jadwal.length === 0 ? 'Belum ada kegiatan' : `${jadwal.length} kegiatan`}</span>}
        </div>
        {!form && (
          <button className="tombol garis" onClick={() => bukaForm()}>
            <Ikon nama="tambah" ukuran={16} tebal={2.4} />
            Tambah jadwal
          </button>
        )}
      </div>

      {form && (
        <form onSubmit={simpan} className="form-jadwal" noValidate>
          <h3>{form.id ? 'Ubah jadwal' : 'Jadwal baru'}</h3>
          <Pesan galat={galat} />
          <FormIsian
            isian={ISIAN_JADWAL}
            nilai={nilai}
            galat={galat?.perIsian ?? {}}
            ubah={(n, v) => setNilai({ ...nilai, [n]: v })}
          />
          <FokusIsianSalah galat={galat} />
          <div className="baris-tombol">
            <button className={`tombol ${proses ? 'memuat' : ''}`} disabled={proses}>
              {proses && <span className="putar" aria-hidden="true" />}
              {proses ? 'Menyimpan…' : 'Simpan jadwal'}
            </button>
            <button type="button" className="tombol garis" onClick={() => setForm(null)}>
              Batal
            </button>
          </div>
        </form>
      )}

      <Pesan galat={galatHapus} />
      {galatMuat && <Pesan galat={galatMuat} />}
      {!jadwal && !galatMuat && <Memuat teks="Memuat jadwal kegiatan…" />}
      {jadwal && jadwal.length === 0 && !form && (
        <Kosong judul="Belum ada jadwal kegiatan">Tambahkan lewat tombol "Tambah jadwal".</Kosong>
      )}

      {jadwal && jadwal.length > 0 && (
        <div className="daftar-jadwal">
          {jadwal.map((j) => {
            const t = bagianTanggal(j.tanggal_pelaksanaan);
            const waktu = jam(j);
            return (
              <article className="baris-jadwal" key={j.id}>
                <div className="tanggal-blok" aria-label={formatTanggalPanjang(j.tanggal_pelaksanaan)}>
                  <strong>{t.tgl}</strong>
                  <small>{t.bln}</small>
                </div>
                <div className="jadwal-isi">
                  <div className="jadwal-judul">
                    {j.nama_kegiatan}
                    <Badge teks={j.jenis_kegiatan} warna="biru" kecil />
                  </div>
                  <div className="meta">
                    <span>
                      <Ikon nama="kalender" ukuran={16} />
                      {t.hari}
                    </span>
                    {waktu && (
                      <span>
                        <Ikon nama="jam" ukuran={16} />
                        {waktu}
                      </span>
                    )}
                    <span>
                      <Ikon nama="lokasi" ukuran={16} />
                      {j.lokasi}
                    </span>
                    {j.penanggung_jawab && (
                      <span>
                        <Ikon nama="orang" ukuran={16} />
                        {j.penanggung_jawab}
                      </span>
                    )}
                  </div>
                  {j.keterangan && <TeksRingkas teks={j.keterangan} />}
                </div>
                <div className="jadwal-aksi">
                  {koordinator && konfirmasiHapus === j.id ? (
                    <span className="konfirmasi-hapus">
                      Hapus jadwal ini?
                      <button className="tombol kecil bahaya" disabled={proses} onClick={() => hapus(j.id)}>
                        Ya, hapus
                      </button>
                      <button className="tombol kecil garis" onClick={() => setKonfirmasiHapus(null)}>
                        Batal
                      </button>
                    </span>
                  ) : (
                    <>
                      <button className="tombol kecil garis" onClick={() => bukaForm(j)} disabled={!!form}>
                        <Ikon nama="ubah" ukuran={14} />
                        Ubah
                      </button>
                      {koordinator && (
                        <button className="tombol kecil garis bahaya" onClick={() => setKonfirmasiHapus(j.id)} disabled={!!form}>
                          <Ikon nama="hapus" ukuran={14} />
                          Hapus
                        </button>
                      )}
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
