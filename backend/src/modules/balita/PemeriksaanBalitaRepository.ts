import { Baris, Parameter } from '../../core/Kueri';
import { PemeriksaanRepository } from '../pemeriksaan/PemeriksaanRepository';
import { PemeriksaanBalita, StatusBeratBadan } from './PemeriksaanBalita';

/** Tabel dbo.pemeriksaan_balita. */
export class PemeriksaanBalitaRepository extends PemeriksaanRepository<PemeriksaanBalita> {
  protected override readonly tabel = 'pemeriksaan_balita';
  protected override readonly kolomId = 'pemeriksaan_balita_id';
  protected override readonly kolomSasaran = 'balita_id';
  protected override readonly kolomData = [
    'berat_badan',
    'tinggi_panjang_badan',
    'lila',
    'lika',
    'status_berat_badan',
    'kategori_stunting',
    'kategori_bbu',
    'kategori_bb_tb',
    'kategori_lila',
    'kategori_lika',
  ];

  /**
   * BR-19: BB pada pemeriksaan terakhir sampai tanggal ini; null bila belum pernah ditimbang.
   * Memakai <= agar pemeriksaan lain pada tanggal yang sama (sudah tersimpan lebih dulu) ikut menjadi
   * pembanding. Query dijalankan sebelum baris baru disimpan.
   */
  async beratSebelumnya(balitaId: string, tanggal: string): Promise<number | null> {
    const b = await this.k.satu(
      `SELECT TOP 1 berat_badan FROM dbo.pemeriksaan_balita
        WHERE balita_id = @id AND tanggal_periksa <= @tgl
        ORDER BY tanggal_periksa DESC, created_at DESC`,
      { id: balitaId, tgl: tanggal },
    );
    return b ? Number(b.berat_badan) : null;
  }

  /**
   * BR-19: status N/T/B semua pemeriksaan satu balita dihitung ulang dari urutan tanggal_periksa lalu created_at.
   * Diperlukan bila pemeriksaan dicatat mundur (tanggalnya lebih awal dari pemeriksaan yang sudah ada),
   * karena pemeriksaan sesudahnya ikut berganti pembanding. Logika sama dengan dbo.sp_hitung_ulang_status_bb.
   */
  async hitungUlangStatusBb(balitaId: string): Promise<number> {
    return this.k.jalankan(
      `WITH urut AS (
         SELECT pemeriksaan_balita_id, berat_badan,
                LAG(berat_badan) OVER (ORDER BY tanggal_periksa, created_at, pemeriksaan_balita_id) AS bb_lalu
           FROM dbo.pemeriksaan_balita
          WHERE balita_id = @id
       )
       UPDATE p
          SET p.status_berat_badan = CASE WHEN u.bb_lalu IS NULL THEN 'B'
                                          WHEN u.berat_badan > u.bb_lalu THEN 'N'
                                          ELSE 'T' END
         FROM dbo.pemeriksaan_balita p
         JOIN urut u ON u.pemeriksaan_balita_id = p.pemeriksaan_balita_id
        WHERE p.status_berat_badan <> CASE WHEN u.bb_lalu IS NULL THEN 'B'
                                           WHEN u.berat_badan > u.bb_lalu THEN 'N'
                                           ELSE 'T' END`,
      { id: balitaId },
    );
  }

  protected override nilaiData(p: PemeriksaanBalita): Parameter {
    const d = p.props;
    return {
      berat_badan: d.beratBadan,
      tinggi_panjang_badan: d.tinggiPanjangBadan,
      lila: d.lila,
      lika: d.lika,
      status_berat_badan: d.statusBeratBadan,
      kategori_stunting: d.kategoriStunting,
      kategori_bbu: d.kategoriBbu,
      kategori_bb_tb: d.kategoriBbTb,
      kategori_lila: d.kategoriLila,
      kategori_lika: d.kategoriLika,
    };
  }

  protected override keEntitas(b: Baris): PemeriksaanBalita {
    return PemeriksaanBalita.pulihkan({
      ...this.dataDasar(b),
      beratBadan: Number(b.berat_badan),
      tinggiPanjangBadan: Number(b.tinggi_panjang_badan),
      lila: Number(b.lila),
      lika: Number(b.lika),
      statusBeratBadan: b.status_berat_badan as StatusBeratBadan,
      kategoriStunting: String(b.kategori_stunting),
      kategoriBbu: String(b.kategori_bbu),
      kategoriBbTb: String(b.kategori_bb_tb),
      kategoriLila: String(b.kategori_lila),
      kategoriLika: String(b.kategori_lika),
    });
  }
}
