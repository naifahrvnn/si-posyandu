import { useEffect, useRef, useState } from 'react';
import { angka, formatTanggal } from '../api';
import kms from '../data/kms-bbu.json';

/** Satu deret data untuk grafik garis. */
export interface Deret {
  label: string;
  satuan: string;
  titik: { x: string; y: number | null }[];
}

/** Pembulatan ke atas/bawah ke kelipatan langkah yang enak dibaca. */
function langkahRapi(rentang: number): number {
  const kasar = rentang / 4;
  const pangkat = Math.pow(10, Math.floor(Math.log10(kasar || 1)));
  const n = kasar / pangkat;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * pangkat;
}

function skalaY(min: number, max: number, mulaiNol: boolean) {
  const bawahData = mulaiNol ? 0 : min;
  const rentang = Math.max(max - bawahData, Math.abs(max) * 0.1, 1);
  const langkah = langkahRapi(rentang);
  const bawah = mulaiNol ? 0 : Math.floor((min - rentang * 0.15) / langkah) * langkah;
  const atas = Math.ceil((max + rentang * 0.1) / langkah) * langkah;
  const garis: number[] = [];
  for (let v = bawah; v <= atas + 1e-9; v += langkah) garis.push(Math.round(v * 100) / 100);
  return { bawah, atas, garis };
}

/**
 * Grafik garis sederhana dari data pemeriksaan tersimpan (BR-30).
 * mulaiNol: sumbu Y dimulai dari 0 agar perubahan tidak terlihat berlebihan; bisa diganti "Perbesar".
 */
export function Grafik({ deret, mulaiNol }: { deret: Deret; mulaiNol: boolean }) {
  const data = deret.titik.filter((t): t is { x: string; y: number } => t.y !== null && t.y !== undefined);
  if (data.length === 0) return null;
  const L = 320;
  const T = 186;
  const p = { kiri: 40, kanan: 14, atas: 14, bawah: 42 };
  const ys = data.map((d) => Number(d.y));
  const { bawah, atas, garis: grid } = skalaY(Math.min(...ys), Math.max(...ys), mulaiNol);
  const x = (i: number) =>
    p.kiri + (data.length === 1 ? (L - p.kiri - p.kanan) / 2 : (i * (L - p.kiri - p.kanan)) / (data.length - 1));
  const y = (v: number) => p.atas + ((atas - v) * (T - p.atas - p.bawah)) / (atas - bawah || 1);
  const jalur = data.map((d, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(Number(d.y)).toFixed(1)}`).join(' ');

  return (
    <figure className="grafik">
      <figcaption>
        {deret.label} <small>({deret.satuan})</small>
      </figcaption>
      <svg
        viewBox={`0 0 ${L} ${T}`}
        role="img"
        aria-label={`Grafik ${deret.label}: ${data.map((d) => `${formatTanggal(d.x)} ${angka(d.y)} ${deret.satuan}`).join(', ')}`}
      >
        {grid.map((g) => (
          <g key={g}>
            <line x1={p.kiri} x2={L - p.kanan} y1={y(g)} y2={y(g)} className="grid" />
            <text x={p.kiri - 6} y={y(g) + 4} className="teks-sumbu" textAnchor="end">
              {angka(g)}
            </text>
          </g>
        ))}
        <path d={jalur} className="garis-data" />
        <text x={(p.kiri + L - p.kanan) / 2} y={T - 4} className="judul-sumbu" textAnchor="middle">
          Tanggal pemeriksaan →
        </text>
        {data.map((d, i) => (
          <g key={i}>
            <circle cx={x(i)} cy={y(Number(d.y))} r={4} className="titik">
              <title>{`${formatTanggal(d.x)}: ${angka(d.y)} ${deret.satuan}`}</title>
            </circle>
            {(i === 0 || i === data.length - 1) && (
              <text
                x={x(i)}
                y={T - 24}
                className="teks-sumbu"
                textAnchor={data.length === 1 ? 'middle' : i === 0 ? 'start' : 'end'}
              >
                {formatTanggal(d.x).replace(/ \d{4}$/, '')}
              </text>
            )}
          </g>
        ))}
      </svg>
      {data.length < 2 && <span className="catatan-grafik">Garis muncul setelah pemeriksaan kedua.</span>}
    </figure>
  );
}

type BarisLms = [number, number, number, number];
const TABEL = (kms as unknown as { 'BB/U': Record<string, BarisLms[]> })['BB/U'];

/** Nilai berat pada z-score tertentu (rumus LMS WHO), sama dengan perhitungan di backend. */
function beratPadaZ(jk: string, umurBulan: number, z: number): number | null {
  const rows = TABEL[jk];
  if (!rows) return null;
  const r = rows.find((b) => b[0] === Math.round(umurBulan));
  if (!r) return null;
  const [, Lm, M, S] = r;
  return M * Math.pow(1 + Lm * S * z, 1 / Lm);
}

/** Umur dalam bulan (pecahan) antara tanggal lahir dan tanggal periksa. */
function umurBulan(lahir: string, periksa: string): number {
  const [y1, m1, d1] = lahir.slice(0, 10).split('-').map(Number);
  const [y2, m2, d2] = periksa.slice(0, 10).split('-').map(Number);
  const penuh = (y2 - y1) * 12 + (m2 - m1) - (d2 < d1 ? 1 : 0);
  const sisaHari = d2 >= d1 ? d2 - d1 : 30 - d1 + d2;
  return penuh + Math.min(sisaHari, 29) / 30;
}

export const GARIS_MERAH = -2;
export const GARIS_ORANYE = 1;

/**
 * Grafik KMS berat badan menurut umur (BB/U) dengan garis merah (-2 SD) dan garis oranye (+1 SD),
 * Permenkes No. 2 Tahun 2020. Titik di luar dua garis itu berwarna merah (wajib dirujuk).
 */
export function GrafikKms({
  jenisKelamin,
  tanggalLahir,
  titik,
  mulaiNol,
  nama,
}: {
  jenisKelamin: string;
  tanggalLahir: string;
  titik: { tanggal: string; bb: number | null }[];
  mulaiNol: boolean;
  nama: string;
}) {
  // Lebar SVG mengikuti lebar kartu agar teks sumbu tidak ikut membesar/mengecil.
  const wadah = useRef<HTMLElement>(null);
  const [lebar, setLebar] = useState(720);
  useEffect(() => {
    const el = wadah.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setLebar(Math.max(300, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const data = titik
    .filter((t): t is { tanggal: string; bb: number } => t.bb !== null && t.bb !== undefined)
    .map((t) => ({ ...t, bb: Number(t.bb), umur: umurBulan(tanggalLahir, t.tanggal) }))
    .filter((t) => t.umur >= 0 && t.umur <= 60);
  if (data.length === 0 || !TABEL[jenisKelamin]) return <figure ref={wadah} className="grafik kms" hidden />;

  const umurMin = Math.min(...data.map((d) => d.umur));
  const umurMax = Math.max(...data.map((d) => d.umur));
  let xa = Math.max(0, Math.floor(umurMin) - 2);
  let xb = Math.min(60, Math.ceil(umurMax) + 2);
  if (xb - xa < 6) {
    xb = Math.min(60, xa + 6);
    xa = Math.max(0, xb - 6);
  }
  const bulan: number[] = [];
  for (let b = xa; b <= xb; b++) bulan.push(b);
  const merah = bulan.map((b) => [b, beratPadaZ(jenisKelamin, b, GARIS_MERAH)!] as const);
  const oranye = bulan.map((b) => [b, beratPadaZ(jenisKelamin, b, GARIS_ORANYE)!] as const);

  const semuaY = [...data.map((d) => d.bb), ...merah.map((m) => m[1]), ...oranye.map((o) => o[1])];
  const { bawah, atas, garis: grid } = skalaY(Math.min(...semuaY), Math.max(...semuaY), mulaiNol);

  const L = lebar;
  const T = lebar < 520 ? 270 : 350;
  const p = { kiri: 60, kanan: 12, atas: 16, bawah: 52 };
  const X = (b: number) => p.kiri + ((b - xa) * (L - p.kiri - p.kanan)) / (xb - xa);
  const Y = (v: number) => p.atas + ((atas - v) * (T - p.atas - p.bawah)) / (atas - bawah || 1);
  const jalur = (pts: readonly (readonly [number, number])[]) =>
    pts.map(([b, v], i) => `${i ? 'L' : 'M'}${X(b).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
  const balik = (pts: readonly (readonly [number, number])[]) =>
    [...pts]
      .reverse()
      .map(([b, v]) => `L${X(b).toFixed(1)},${Y(v).toFixed(1)}`)
      .join(' ');
  const dasar = bulan.map((b) => [b, bawah] as const);
  const puncak = bulan.map((b) => [b, atas] as const);

  const titikData = data.map((d) => {
    const bulanPenuh = Math.floor(d.umur);
    const bm = beratPadaZ(jenisKelamin, bulanPenuh, GARIS_MERAH) ?? 0;
    const bo = beratPadaZ(jenisKelamin, bulanPenuh, GARIS_ORANYE) ?? Infinity;
    return { ...d, luar: d.bb < bm || d.bb > bo };
  });
  const terakhir = titikData[titikData.length - 1];
  const langkahX = Math.max(xb - xa > 24 ? 6 : xb - xa > 12 ? 3 : 2, Math.ceil(((xb - xa) * 56) / (L - p.kiri - p.kanan)));
  const labelX = bulan.filter((b) => (b - xa) % langkahX === 0);

  return (
    <figure className="grafik kms" ref={wadah}>
      <svg
        viewBox={`0 0 ${L} ${T}`}
        role="img"
        aria-label={`Grafik KMS berat badan ${nama}. Terakhir ${angka(terakhir.bb)} kg pada ${formatTanggal(terakhir.tanggal)}${terakhir.luar ? ', di luar garis merah–oranye' : ', di antara garis merah dan oranye'}.`}
      >
        <path d={`${jalur(merah)} ${balik(dasar)} Z`} className="zona-bawah" />
        <path d={`${jalur(oranye)} ${balik(merah)} Z`} className="zona-tengah" />
        <path d={`${jalur(puncak)} ${balik(oranye)} Z`} className="zona-atas" />
        {grid.map((g) => (
          <g key={g}>
            <line x1={p.kiri} x2={L - p.kanan} y1={Y(g)} y2={Y(g)} className="grid" />
            <text x={p.kiri - 8} y={Y(g) + 4} className="teks-sumbu" textAnchor="end">
              {angka(g)}
            </text>
          </g>
        ))}
        {labelX.map((b) => (
          <text key={b} x={X(b)} y={T - p.bawah + 18} className="teks-sumbu" textAnchor="middle">
            {b}
          </text>
        ))}
        <text x={(p.kiri + L - p.kanan) / 2} y={T - 8} className="judul-sumbu" textAnchor="middle">
          Umur anak (bulan) →
        </text>
        <text
          x={-(p.atas + (T - p.atas - p.bawah) / 2)}
          y={16}
          transform="rotate(-90)"
          className="judul-sumbu"
          textAnchor="middle"
        >
          Berat badan (kg) →
        </text>
        {L >= 520 && (
          <>
            <text
              x={L - p.kanan - 8}
              y={Y((bawah + merah[merah.length - 1][1]) / 2) + 4}
              className="label-zona merah"
              textAnchor="end"
            >
              Area merah: berat terlalu rendah, rujuk
            </text>
            <text
              x={L - p.kanan - 8}
              y={Y((merah[merah.length - 1][1] + oranye[oranye.length - 1][1]) / 2) + 4}
              className="label-zona hijau"
              textAnchor="end"
            >
              Area hijau: normal
            </text>
            {atas - oranye[oranye.length - 1][1] > (atas - bawah) * 0.08 && (
              <text
                x={L - p.kanan - 8}
                y={Y((oranye[oranye.length - 1][1] + atas) / 2) + 4}
                className="label-zona kuning"
                textAnchor="end"
              >
                Area kuning: berat berlebih, rujuk
              </text>
            )}
          </>
        )}
        <path d={jalur(merah)} className="garis-merah" />
        <path d={jalur(oranye)} className="garis-oranye" />
        <path d={jalur(titikData.map((d) => [d.umur, d.bb] as const))} className="garis-data" />
        {titikData.map((d, i) => (
          <circle key={i} cx={X(d.umur)} cy={Y(d.bb)} r={5} className={`titik ${d.luar ? 'merah' : ''}`}>
            <title>{`${formatTanggal(d.tanggal)}: ${angka(d.bb)} kg${d.luar ? ' (di luar garis merah–oranye)' : ''}`}</title>
          </circle>
        ))}
        <text
          x={X(terakhir.umur)}
          y={
            Y(terakhir.bb) +
            (terakhir.luar && terakhir.bb < (beratPadaZ(jenisKelamin, Math.floor(terakhir.umur), 0) ?? 0) ? 22 : -12)
          }
          textAnchor="middle"
          fontSize="12"
          fontWeight="700"
          fill={terakhir.luar ? '#b42318' : '#1e5243'}
        >
          {angka(terakhir.bb)} kg
        </text>
      </svg>
      <figcaption className="legenda">
        <span>
          <i style={{ background: '#b42318' }} />
          Garis merah (−2 SD)
        </span>
        <span>
          <i style={{ background: 'none', borderTop: '3px dashed #c26a00', height: 0 }} />
          Garis oranye (+1 SD)
        </span>
        <span>
          <i style={{ background: '#1e5243' }} />
          Berat {nama} (kg)
        </span>
        <span>Cara membaca: titik di area hijau berarti normal; di area merah atau kuning berarti perlu dirujuk.</span>
      </figcaption>
    </figure>
  );
}
