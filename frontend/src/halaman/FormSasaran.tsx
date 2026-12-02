import { FormEvent, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, GagalApi } from '../api';
import { ChipSasaran, RingkasSasaran } from '../komponen/ChipSasaran';
import { FormIsian } from '../komponen/FormIsian';
import { Layout } from '../komponen/Layout';
import { FokusIsianSalah, Pesan } from '../komponen/Pesan';
import { Memuat } from '../komponen/Status';
import { HUBUNGAN_AWAL, ISIAN_ALAMAT_KK, ISIAN_IDENTITAS, keBody, Kelompok, keNilai, LABEL_KELOMPOK } from '../konfigurasi';

/** SCR-04 / SCR-08 / SCR-12: form data identitas (tambah dan ubah). */
export function FormSasaran() {
  const { kelompok, id } = useParams() as { kelompok: Kelompok; id?: string };
  const isian = ISIAN_IDENTITAS[kelompok];
  const navigasi = useNavigate();
  const [nilai, setNilai] = useState<Record<string, string>>(id ? {} : { hubungan_keluarga: HUBUNGAN_AWAL[kelompok] });
  /** Data lama (mode ubah): nama dan umur untuk judul halaman. */
  const [asli, setAsli] = useState<(RingkasSasaran & { nama?: string }) | null>(null);
  const [galat, setGalat] = useState<GagalApi | null>(null);
  const [proses, setProses] = useState(false);
  /** Mode ubah: form baru ditampilkan setelah data lama selesai dimuat, agar tidak tersimpan kosong. */
  const [memuat, setMemuat] = useState(Boolean(id));
  const [galatMuat, setGalatMuat] = useState<GagalApi | null>(null);

  useEffect(() => {
    if (!id) return;
    api<Record<string, unknown>>('GET', `/${kelompok}/${id}`)
      .then(({ data }) => {
        setAsli(data as RingkasSasaran & { nama?: string });
        setNilai(keNilai([...isian, ...ISIAN_ALAMAT_KK], data));
      })
      .catch((e) => setGalatMuat(e as GagalApi))
      .finally(() => setMemuat(false));
  }, [kelompok, id, isian]);

  async function simpan(e: FormEvent) {
    e.preventDefault();
    setProses(true);
    setGalat(null);
    try {
      const body = keBody([...isian, ...ISIAN_ALAMAT_KK], nilai);
      const { data } = id
        ? await api<{ id: string }>('PATCH', `/${kelompok}/${id}`, body)
        : await api<{ id: string }>('POST', `/${kelompok}`, body);
      navigasi(`/${kelompok}/${data.id}`, { state: { pesan: id ? 'Data berhasil diperbarui.' : 'Data berhasil disimpan.' } });
    } catch (err) {
      setGalat(err as GagalApi); // EF-5: isian form dipertahankan
    } finally {
      setProses(false);
    }
  }

  const ubah = (n: string, v: string) => setNilai({ ...nilai, [n]: v });
  const tujuanBatal = id ? `/${kelompok}/${id}` : '/cari';
  const kembali = { ke: tujuanBatal, label: id ? 'Kembali ke data sasaran' : 'Kembali ke pencarian' };
  const judulTambah = `Tambah Data ${LABEL_KELOMPOK[kelompok]}`;

  if (memuat || galatMuat)
    return (
      <Layout judul={id ? 'Ubah Data' : judulTambah} kembali={kembali}>
        {memuat ? <Memuat teks="Memuat data lama…" /> : <Pesan galat={galatMuat} />}
      </Layout>
    );

  return (
    <Layout
      judul={id ? (asli?.nama ?? 'Ubah Data') : judulTambah}
      overline={id ? `Ubah data ${LABEL_KELOMPOK[kelompok].toLowerCase()}` : undefined}
      chip={id && asli ? <ChipSasaran kelompok={kelompok} s={asli} /> : undefined}
      kembali={kembali}
    >
      <form className="kartu" onSubmit={simpan} noValidate>
        <Pesan galat={galat} />
        <div className="form-bagian">
          <h2>Identitas</h2>
          <FormIsian isian={isian} nilai={nilai} galat={galat?.perIsian ?? {}} ubah={ubah} />
        </div>
        <div className="form-bagian">
          <div className="teks">
            <h2>Alamat kartu keluarga</h2>
            <p className="sub">
              {id
                ? 'Hanya dipakai bila No. KK diganti ke KK yang belum terdaftar.'
                : 'Isi bila No. KK belum terdaftar. Bila sudah, alamat diambil dari KK tersebut.'}
            </p>
          </div>
          <FormIsian isian={ISIAN_ALAMAT_KK} nilai={nilai} galat={galat?.perIsian ?? {}} ubah={ubah} />
        </div>
        <div className="aksi-form">
          <FokusIsianSalah galat={galat} />
          <button className={`tombol ${proses ? 'memuat' : ''}`} disabled={proses}>
            {proses && <span className="putar" aria-hidden="true" />}
            {proses ? 'Menyimpan…' : 'Simpan'}
          </button>
          <button type="button" className="tombol garis" onClick={() => navigasi(tujuanBatal)}>
            Batal
          </button>
        </div>
      </form>
    </Layout>
  );
}
