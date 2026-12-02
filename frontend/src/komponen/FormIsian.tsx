import { useState } from 'react';
import { hariIni } from '../api';
import { Isian } from '../konfigurasi';
import { Ikon } from './Ikon';

interface Props {
  isian: Isian[];
  nilai: Record<string, string>;
  galat: Record<string, string>;
  ubah: (nama: string, nilai: string) => void;
  /** Isian Ya/Tidak yang dikunci (tidak bisa diganti). */
  kunci?: Record<string, boolean>;
}

/**
 * Menampilkan daftar isian dari definisi konfigurasi.
 * Tidak ada teks bantuan di bawah isian: contoh pengisian ada di placeholder.
 * Isian yang salah diberi garis merah dan pesan singkat tepat di bawahnya (FSD 6.1).
 */
export function FormIsian({ isian, nilai, galat, ubah, kunci = {} }: Props) {
  return (
    <div className="grid-isian">
      {isian.map((f) => {
        const salah = galat[f.nama];
        const idPesan = salah ? `salah-${f.nama}` : undefined;
        const kelompokPilihan = f.tipe === 'yatidak' || f.tipe === 'time';
        const Pembungkus = kelompokPilihan ? 'div' : 'label';
        return (
          <Pembungkus
            key={f.nama}
            className={`isian ${salah ? 'salah' : ''} ${f.tipe === 'textarea' ? 'lebar' : ''}`}
            {...(kelompokPilihan ? { role: 'group', 'aria-labelledby': `label-${f.nama}` } : {})}
          >
            <span className="label" id={`label-${f.nama}`}>
              {f.label}
              {f.wajib && (
                <span className="wajib" aria-hidden="true">
                  {' '}
                  *
                </span>
              )}
              {f.satuan && f.tipe !== 'number' && <small> ({f.satuan})</small>}
            </span>
            <Masukan
              f={f}
              nilai={nilai[f.nama] ?? ''}
              ubah={(v) => ubah(f.nama, v)}
              salah={!!salah}
              idPesan={idPesan}
              terkunci={!!kunci[f.nama]}
            />
            {salah && (
              <span className="pesan-salah" id={idPesan}>
                {salah}
              </span>
            )}
            {f.tipe === 'textarea' && f.maks && (
              <span className="penghitung" aria-live="polite">
                {(nilai[f.nama] ?? '').length}/{f.maks}
              </span>
            )}
          </Pembungkus>
        );
      })}
    </div>
  );
}

/**
 * Placeholder generik dari label: "Masukkan nama", "Masukkan NIK", "Pilih jenis kelamin", "Tulis catatan edukasi".
 * Sengaja tidak memakai contoh data agar tidak tampak seperti data warga sungguhan.
 */
export function tempatIsi(f: Isian): string {
  const label = f.label.replace(/\s*\([^)]*\)/g, '').trim();
  const [kata, ...sisa] = label.split(' ');
  // Huruf awal dikecilkan hanya untuk kata biasa ("Nama" -> "nama"); singkatan tetap ("NIK", "LILA", "No. KK").
  const biasa = /^[A-Z][a-z]+[a-z/-]*$/.test(kata) && kata !== 'No.';
  const teks = [biasa ? kata.charAt(0).toLowerCase() + kata.slice(1) : kata, ...sisa].join(' ');
  if (f.tipe === 'number') return 'Masukkan angka'; // label sudah menyebut ukurannya; satuan ada di kanan kolom
  if (f.tipe === 'select') return `Pilih ${teks}`;
  if (f.tipe === 'textarea') return `Tulis ${teks}`;
  return `Masukkan ${teks}`;
}

interface PropsMasukan {
  f: Isian;
  nilai: string;
  ubah: (v: string) => void;
  salah: boolean;
  idPesan?: string;
  terkunci: boolean;
}

function Masukan({ f, nilai, ubah, salah, idPesan, terkunci }: PropsMasukan) {
  const aria = { 'aria-invalid': salah || undefined, 'aria-describedby': idPesan, 'aria-required': f.wajib || undefined };
  switch (f.tipe) {
    case 'select': {
      const opsi = f.opsi ?? f.pilihan!.map((p) => ({ nilai: p, label: p }));
      return (
        <select
          name={f.nama}
          value={nilai}
          onChange={(e) => ubah(e.target.value)}
          className={nilai === '' ? 'kosong' : ''}
          {...aria}
        >
          <option value="">{tempatIsi(f)}</option>
          {opsi.map((o) => (
            <option key={o.nilai} value={o.nilai}>
              {o.label}
            </option>
          ))}
        </select>
      );
    }
    case 'yatidak':
      // Radio biasa (bulatan + teks), sengaja lebih sederhana dari menu pil agar tidak dikira menu.
      return (
        <span className={`pilihan-radio ${terkunci ? 'terkunci' : ''}`}>
          {(['ya', 'tidak'] as const).map((v) => (
            <label key={v} className={nilai === v ? 'dipilih' : ''}>
              <input
                type="radio"
                name={f.nama}
                value={v}
                checked={nilai === v}
                disabled={terkunci && nilai !== v}
                onChange={() => ubah(v)}
              />
              <span className="bulatan" aria-hidden="true" />
              {v === 'ya' ? 'Ya' : 'Tidak'}
              {terkunci && nilai === v && <Ikon nama="kunci" ukuran={14} />}
            </label>
          ))}
        </span>
      );
    case 'textarea':
      return (
        <textarea
          name={f.nama}
          value={nilai}
          maxLength={f.maks}
          rows={3}
          placeholder={tempatIsi(f)}
          onChange={(e) => ubah(e.target.value)}
          {...aria}
        />
      );
    case 'date':
      return (
        <input
          type="date"
          name={f.nama}
          value={nilai}
          max={f.bolehMendatang ? undefined : hariIni()}
          min={f.bolehMendatang ? hariIni() : undefined}
          onChange={(e) => ubah(e.target.value)}
          {...aria}
        />
      );
    case 'number':
      return (
        <span className="isian-satuan">
          <input
            type="number"
            inputMode="decimal"
            name={f.nama}
            value={nilai}
            step={f.langkah ?? 'any'}
            min="0"
            placeholder={tempatIsi(f)}
            onChange={(e) => ubah(e.target.value)}
            {...aria}
          />
          {f.satuan && <span className="satuan">{f.satuan}</span>}
        </span>
      );
    case 'password':
      return <InputSandi f={f} nilai={nilai} ubah={ubah} aria={aria} />;
    case 'time':
      return <InputJam nama={f.nama} nilai={nilai} ubah={ubah} salah={salah} idPesan={idPesan} />;
    default:
      return (
        <input
          type="text"
          name={f.nama}
          value={nilai}
          maxLength={f.maks}
          placeholder={tempatIsi(f)}
          onChange={(e) => ubah(e.target.value)}
          {...aria}
        />
      );
  }
}

const JAM = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MENIT = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'));

/**
 * Jam dalam format 24 jam (HH:MM). Input type="time" bawaan browser mengikuti setelan perangkat
 * sehingga bisa tampil AM/PM; dua pilihan ini selalu 24 jam.
 */
function InputJam({
  nama,
  nilai,
  ubah,
  salah,
  idPesan,
}: {
  nama: string;
  nilai: string;
  ubah: (v: string) => void;
  salah: boolean;
  idPesan?: string;
}) {
  const [j, m] = nilai ? nilai.slice(0, 5).split(':') : ['', ''];
  const menit = m && !MENIT.includes(m) ? [...MENIT, m].sort() : MENIT;
  const gabung = (jam: string, mnt: string) => ubah(jam ? `${jam}:${mnt || '00'}` : '');
  return (
    <span className="isian-jam">
      <select
        aria-label="Jam"
        name={`${nama}_jam`}
        value={j ?? ''}
        onChange={(e) => gabung(e.target.value, m ?? '')}
        className={!j ? 'kosong' : ''}
        aria-invalid={salah || undefined}
        aria-describedby={idPesan}
      >
        <option value="">Jam</option>
        {JAM.map((x) => (
          <option key={x} value={x}>
            {x}
          </option>
        ))}
      </select>
      <span aria-hidden="true">:</span>
      <select
        aria-label="Menit"
        name={`${nama}_menit`}
        value={m ?? ''}
        onChange={(e) => gabung(j || '00', e.target.value)}
        className={!m ? 'kosong' : ''}
        aria-invalid={salah || undefined}
        aria-describedby={idPesan}
      >
        <option value="">Menit</option>
        {menit.map((x) => (
          <option key={x} value={x}>
            {x}
          </option>
        ))}
      </select>
    </span>
  );
}

/** Password dengan tombol lihat/sembunyikan (ikon mata di dalam kolom). Tidak di-trim saat dikirim. */
function InputSandi({
  f,
  nilai,
  ubah,
  aria,
}: {
  f: Isian;
  nilai: string;
  ubah: (v: string) => void;
  aria: Record<string, unknown>;
}) {
  const [lihat, setLihat] = useState(false);
  return (
    <span className="isian-sandi">
      <input
        type={lihat ? 'text' : 'password'}
        name={f.nama}
        value={nilai}
        autoComplete="new-password"
        placeholder={tempatIsi(f)}
        onChange={(e) => ubah(e.target.value)}
        {...aria}
      />
      <button
        type="button"
        onClick={() => setLihat(!lihat)}
        aria-label={lihat ? 'Sembunyikan password' : 'Tampilkan password'}
        aria-pressed={lihat}
      >
        <Ikon nama={lihat ? 'mata-tutup' : 'mata'} ukuran={20} />
      </button>
    </span>
  );
}
