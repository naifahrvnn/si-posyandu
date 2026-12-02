import { FormEvent, useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { api, formatTanggal, GagalApi } from '../api';
import { FormIsian } from '../komponen/FormIsian';
import { Ikon } from '../komponen/Ikon';
import { Layout } from '../komponen/Layout';
import { Badge, FokusIsianSalah, Kotak, Pesan } from '../komponen/Pesan';
import { Kosong, Memuat } from '../komponen/Status';
import { Isian, ISIAN_AKUN_KADER_TERDAFTAR, ISIAN_AKUN_PETUGAS_BARU, ISIAN_UBAH_AKUN, keBody, keNilai } from '../konfigurasi';

interface Akun {
  id: string;
  nama: string;
  username: string;
  peran: 'User (Kader)' | 'Super User';
  label_peran: string;
  status_akun: 'Aktif' | 'Nonaktif';
  jabatan_kader: string | null;
  last_login: string | null;
  akun_saya: boolean;
}

interface KaderTanpaAkun {
  petugas_id: string;
  nama: string;
  jenis_kelamin: string;
  jabatan_kader: string;
}

type Sumber = 'kader_terdaftar' | 'petugas_baru';
type ModeForm = { jenis: 'tambah' } | { jenis: 'ubah'; akun: Akun } | null;

const SUMBER: { nilai: Sumber; judul: string; sub: string }[] = [
  { nilai: 'kader_terdaftar', judul: 'Kader yang sudah terdaftar', sub: 'Pilih dari data petugas yang belum punya akun' },
  { nilai: 'petugas_baru', judul: 'Petugas baru', sub: 'Isi data petugas sekaligus membuat akunnya' },
];

function waktu(t: string | null): string {
  return t ? `${formatTanggal(t)}, ${t.slice(11, 16).replace(':', '.')}` : 'Belum pernah';
}

function inisial(nama: string): string {
  const kata = nama
    .replace(/^(Ibu|Bapak|Bu|Pak)\s+/i, '')
    .split(/\s+/)
    .filter(Boolean);
  return (
    kata
      .slice(0, 2)
      .map((k) => k[0])
      .join('') || '?'
  ).toUpperCase();
}

/**
 * SCR-18 Kelola Akun (FSD-2.4), khusus Koordinator (Super User).
 * Tambah akun (dari kader terdaftar atau petugas baru), ubah data akun (AF-1), nonaktifkan/aktifkan (AF-2).
 * Akun tidak dihapus permanen (BR-06). Akun sendiri tidak bisa dinonaktifkan (ERR-DATA-05).
 */
export function KelolaAkun() {
  /** null = belum dimuat (tampilkan tanda memuat). */
  const [daftar, setDaftar] = useState<Akun[] | null>(null);
  const [galatMuat, setGalatMuat] = useState<GagalApi | null>(null);
  const [mode, setMode] = useState<ModeForm>(null);
  const [sumber, setSumber] = useState<Sumber>('petugas_baru');
  const [kaderTanpaAkun, setKaderTanpaAkun] = useState<KaderTanpaAkun[]>([]);
  const [nilai, setNilai] = useState<Record<string, string>>({});
  const [galat, setGalat] = useState<GagalApi | null>(null);
  const [galatStatus, setGalatStatus] = useState<GagalApi | null>(null);
  const [konfirmasi, setKonfirmasi] = useState<Akun | null>(null);
  const [proses, setProses] = useState(false);

  const muat = useCallback(async () => {
    try {
      setDaftar((await api<Akun[]>('GET', '/akun')).data);
      setGalatMuat(null);
    } catch (err) {
      setGalatMuat(err as GagalApi);
    }
  }, []);

  useEffect(() => {
    void muat();
  }, [muat]);

  /** Isian form sesuai mode; pilihan kader diambil dari API. */
  function isianForm(): Isian[] {
    if (mode?.jenis === 'ubah') return ISIAN_UBAH_AKUN;
    if (sumber === 'petugas_baru') return ISIAN_AKUN_PETUGAS_BARU;
    const pilihKader: Isian = {
      nama: 'petugas_id',
      label: 'Kader',
      tipe: 'select',
      wajib: true,
      opsi: kaderTanpaAkun.map((k) => ({ nilai: k.petugas_id, label: `${k.nama} (${k.jabatan_kader})` })),
      petunjuk: 'Hanya kader yang belum memiliki akun',
      contoh: kaderTanpaAkun[0]?.nama ?? 'Ibu Siti',
    };
    return [pilihKader, ...ISIAN_AKUN_KADER_TERDAFTAR];
  }

  async function bukaTambah() {
    setGalat(null);
    setGalatStatus(null);
    setNilai({});
    try {
      const { data } = await api<KaderTanpaAkun[]>('GET', '/akun/kader-tanpa-akun');
      setKaderTanpaAkun(data);
      setSumber(data.length > 0 ? 'kader_terdaftar' : 'petugas_baru');
    } catch (err) {
      setGalat(err as GagalApi);
    }
    setMode({ jenis: 'tambah' });
  }

  function bukaUbah(akun: Akun) {
    setGalat(null);
    setGalatStatus(null);
    setNilai(keNilai(ISIAN_UBAH_AKUN, akun as unknown as Record<string, unknown>));
    setMode({ jenis: 'ubah', akun });
    requestAnimationFrame(() => document.getElementById('form-akun')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }

  function gantiSumber(baru: Sumber) {
    setSumber(baru);
    setGalat(null);
    setNilai({}); // isian sumber lain tidak terbawa
  }

  function tutupForm() {
    setMode(null);
    setGalat(null);
  }

  async function simpan(e: FormEvent) {
    e.preventDefault();
    if (!mode) return;
    setProses(true);
    setGalat(null);
    try {
      const body = keBody(isianForm(), nilai);
      const { message } =
        mode.jenis === 'tambah'
          ? await api('POST', '/akun', { sumber, ...body })
          : await api('PATCH', `/akun/${mode.akun.id}`, body);
      toast.success(message);
      setMode(null);
      await muat();
    } catch (err) {
      setGalat(err as GagalApi); // AF-3: perbaiki isian lalu simpan ulang
    } finally {
      setProses(false);
    }
  }

  async function ubahStatus(akun: Akun, status: 'Aktif' | 'Nonaktif') {
    setProses(true);
    setGalatStatus(null);
    try {
      const { message } = await api('PATCH', `/akun/${akun.id}/status`, { status_akun: status });
      toast.success(message);
      setKonfirmasi(null);
      await muat();
    } catch (err) {
      setGalatStatus(err as GagalApi);
      setKonfirmasi(null);
    } finally {
      setProses(false);
    }
  }

  const isian = isianForm();
  const aktif = daftar?.filter((a) => a.status_akun === 'Aktif').length ?? 0;
  const kaderHabis = mode?.jenis === 'tambah' && sumber === 'kader_terdaftar' && kaderTanpaAkun.length === 0;

  /** Tombol aksi satu akun (dipakai di tabel desktop dan kartu HP). */
  const aksi = (a: Akun) => (
    <>
      <button className="tombol kecil garis" onClick={() => bukaUbah(a)} disabled={proses}>
        <Ikon nama="ubah" ukuran={14} />
        Ubah
      </button>
      {a.status_akun === 'Aktif' ? (
        !a.akun_saya && (
          <button className="tombol kecil garis bahaya" onClick={() => setKonfirmasi(a)} disabled={proses}>
            Nonaktifkan
          </button>
        )
      ) : (
        <button className="tombol kecil" onClick={() => ubahStatus(a, 'Aktif')} disabled={proses}>
          Aktifkan
        </button>
      )}
    </>
  );

  return (
    <Layout
      judul="Kelola Akun"
      sub="Tambah akun kader, ubah data akun, atau nonaktifkan akun. Akun tidak dihapus permanen."
      aksi={
        !mode && (
          <button className="tombol" onClick={bukaTambah}>
            <Ikon nama="tambah" ukuran={16} tebal={2.4} />
            Tambah Akun
          </button>
        )
      }
    >
      <Pesan galat={galatMuat} />
      <Pesan galat={galatStatus} />

      {mode && (
        <form id="form-akun" className="kartu form-akun" onSubmit={simpan} noValidate>
          <div className="kartu-kepala">
            <div className="teks">
              <h2>{mode.jenis === 'tambah' ? 'Tambah akun' : 'Ubah data akun'}</h2>
              <span className="sub">
                {mode.jenis === 'tambah'
                  ? 'Akun baru langsung aktif. Sampaikan password awal ke pemilik akun, lalu minta diganti.'
                  : `${mode.akun.nama} · ${mode.akun.username}`}
              </span>
            </div>
          </div>

          {mode.jenis === 'tambah' && (
            <div className="isian" role="radiogroup" aria-labelledby="label-sumber">
              <span className="label" id="label-sumber">
                Sumber data petugas
              </span>
              <div className="pilih-sumber">
                {SUMBER.map((p) => (
                  <label key={p.nilai} className={sumber === p.nilai ? 'dipilih' : ''}>
                    <input type="radio" name="sumber" checked={sumber === p.nilai} onChange={() => gantiSumber(p.nilai)} />
                    <span className="bulatan" aria-hidden="true" />
                    <span className="teks">
                      <strong>{p.judul}</strong>
                      <small>{p.sub}</small>
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}
          {kaderHabis && (
            <Kotak jenis="info">Semua kader sudah memiliki akun. Pilih Petugas baru untuk mendaftarkan kader baru.</Kotak>
          )}

          <Pesan galat={galat} />
          {!kaderHabis && (
            <FormIsian
              isian={isian}
              nilai={nilai}
              galat={galat?.perIsian ?? {}}
              ubah={(n, v) => setNilai({ ...nilai, [n]: v })}
            />
          )}
          <div className="aksi-form">
            <FokusIsianSalah galat={galat} />
            <button className={`tombol ${proses ? 'memuat' : ''}`} disabled={proses || kaderHabis}>
              {proses && <span className="putar" aria-hidden="true" />}
              {proses ? 'Menyimpan…' : 'Simpan'}
            </button>
            <button type="button" className="tombol garis" onClick={tutupForm}>
              Batal
            </button>
          </div>
        </form>
      )}

      <section className="kartu" aria-labelledby="judul-daftar-akun">
        <div className="kartu-kepala">
          <div className="teks">
            <h2 id="judul-daftar-akun">Daftar akun</h2>
            {daftar && (
              <span className="sub">
                {daftar.length} akun · {aktif} aktif · {daftar.length - aktif} nonaktif. Akun nonaktif tidak bisa login sampai
                diaktifkan kembali.
              </span>
            )}
          </div>
        </div>

        {!daftar && !galatMuat && <Memuat teks="Memuat daftar akun…" />}
        {daftar && daftar.length === 0 && <Kosong judul="Belum ada akun">Tambahkan lewat tombol "Tambah Akun".</Kosong>}
        {daftar && daftar.length > 0 && (
          <>
            {/* HP: kartu per akun agar tidak perlu menggeser tabel */}
            <ul className="daftar-akun-kartu">
              {daftar.map((a) => (
                <li key={a.id} className={a.status_akun === 'Nonaktif' ? 'nonaktif' : ''}>
                  <span className={`avatar kecil ${a.peran === 'Super User' ? 'koordinator' : ''}`} aria-hidden="true">
                    {inisial(a.nama)}
                  </span>
                  <div className="akun-teks">
                    <strong>
                      {a.nama} {a.akun_saya && <span className="tanda-saya">(akun Anda)</span>}
                    </strong>
                    <small>
                      {a.username} · login terakhir {waktu(a.last_login)}
                    </small>
                    <span className="chip-baris">
                      <Badge teks={a.label_peran} warna={a.peran === 'Super User' ? 'biru' : 'hijau'} kecil />
                      <Badge teks={a.status_akun} warna={a.status_akun === 'Aktif' ? 'hijau' : 'abu'} kecil />
                    </span>
                  </div>
                  <div className="baris-tombol">{aksi(a)}</div>
                </li>
              ))}
            </ul>
            <div className="gulir tabel-akun">
              <table className="tabel">
                <thead>
                  <tr>
                    <th>Nama</th>
                    <th>Username/NIK</th>
                    <th>Peran</th>
                    <th>Status</th>
                    <th>Login terakhir</th>
                    <th className="kanan">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {daftar.map((a) => (
                    <tr key={a.id} className={a.status_akun === 'Nonaktif' ? 'baris-nonaktif' : undefined}>
                      <td>
                        <span className="sel-akun">
                          <span className={`avatar kecil ${a.peran === 'Super User' ? 'koordinator' : ''}`} aria-hidden="true">
                            {inisial(a.nama)}
                          </span>
                          <span>
                            <strong>{a.nama}</strong> {a.akun_saya && <span className="tanda-saya">(akun Anda)</span>}
                            {a.jabatan_kader && <span className="sel-sub">{a.jabatan_kader}</span>}
                          </span>
                        </span>
                      </td>
                      <td>{a.username}</td>
                      <td>
                        <Badge teks={a.label_peran} warna={a.peran === 'Super User' ? 'biru' : 'hijau'} kecil />
                      </td>
                      <td>
                        <Badge teks={a.status_akun} warna={a.status_akun === 'Aktif' ? 'hijau' : 'abu'} kecil />
                      </td>
                      <td className="nowrap">{waktu(a.last_login)}</td>
                      <td>
                        <div className="aksi-baris">{aksi(a)}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {/* SCR-18 ⑥: konfirmasi sebelum menonaktifkan akun */}
      {konfirmasi && (
        <div
          className="lapisan"
          role="dialog"
          aria-modal="true"
          aria-labelledby="judul-konfirmasi"
          onClick={(e) => e.target === e.currentTarget && setKonfirmasi(null)}
        >
          <div className="kartu dialog">
            <h2 id="judul-konfirmasi">Nonaktifkan akun {konfirmasi.username}?</h2>
            <p className="sub-dialog">
              {konfirmasi.nama} tidak bisa login dan sesi yang sedang berjalan langsung berakhir. Data dan riwayat aktivitasnya
              tetap tersimpan, dan akun bisa diaktifkan kembali kapan saja.
            </p>
            <div className="baris-tombol">
              <button
                className={`tombol bahaya ${proses ? 'memuat' : ''}`}
                onClick={() => ubahStatus(konfirmasi, 'Nonaktif')}
                disabled={proses}
                autoFocus
              >
                {proses && <span className="putar" aria-hidden="true" />}
                Ya, nonaktifkan
              </button>
              <button className="tombol garis" onClick={() => setKonfirmasi(null)}>
                Batal
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
