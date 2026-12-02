import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AppError } from '../../src/core/errors/AppError';
import { IsianPendukung } from '../../src/modules/layanan/IsianPendukung';
import { IsianPendukungValidator } from '../../src/modules/layanan/IsianPendukungValidator';
import { LayananValidator } from '../../src/modules/layanan/LayananValidator';

function kode(fn: () => unknown): string[] {
  try {
    fn();
  } catch (e) {
    assert.ok(e instanceof AppError);
    return e.details.map((d) => `${d.field}:${d.code}`).sort();
  }
  return [];
}

test('Isian pendukung: default Tidak; tujuan rujukan wajib bila rujuk (ERR-VAL-06); catatan maks 500 (ERR-VAL-08)', () => {
  const isian = IsianPendukung.buat({}, 'p1').toJSON();
  assert.equal(isian.tbc_batuk, false);
  assert.equal(isian.status_rujukan, false);
  assert.deepEqual(
    kode(() => new IsianPendukungValidator().validasi({ status_rujukan: true, catatan_edukasi: 'x'.repeat(501) })),
    ['alasan_rujukan:ERR-VAL-01', 'catatan_edukasi:ERR-VAL-08', 'faskes_id:ERR-VAL-06'],
  );
  const v = new LayananValidator('balita');
  assert.deepEqual(
    kode(() => v.validasi({ layanan: [{ jenis_layanan: 'TTD', tanggal_layanan: '2026-01-01' }] })),
    [
      'layanan.0.jenis_layanan:ERR-VAL-01', // TTD hanya untuk ibu (BR-27)
    ],
  );
  assert.deepEqual(
    kode(() => v.validasi({ layanan: [] })),
    ['layanan:ERR-VAL-01'],
  ); // minimal satu layanan
});
