/*
 * Uji end-to-end tampilan (browser sungguhan, Chromium lewat Playwright).
 * Syarat: database baru dari db/01 s.d. 04, backend menyala (port 3000), frontend menyala (npm.cmd run dev).
 * Persiapan sekali: npx.cmd playwright install chromium
 * Jalankan: npm.cmd run test:e2e
 * Semua data uji adalah data dummy.
 */
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { chromium } from 'playwright';

const BASE = process.env.FRONTEND_URL ?? 'http://localhost:5173';
const PASSWORD = 'Posyandu#2026';
let browser;

before(async () => {
  browser = await chromium.launch();
  // Pemanasan: Vite menyiapkan modul saat halaman pertama dibuka, jadi beri waktu lebih lama
  const page = await browser.newPage();
  await page.goto(`${BASE}/login`, { timeout: 60_000 });
  await page.locator('form button[type=submit]').waitFor({ timeout: 60_000 });
  await page.close();
});
after(async () => {
  await browser?.close();
});

/** Halaman baru yang sudah login sebagai username tertentu. */
async function masuk(username, password = PASSWORD) {
  const page = await browser.newPage();
  await page.goto(`${BASE}/login`);
  await page.fill('input[autocomplete=username]', username);
  await page.fill('input[type=password]', password);
  await page.click('form button[type=submit]');
  return page;
}

/** Menu utama ada di menu pil header (desktop); Ganti Password ada di menu avatar. */
async function teksMenu(page) {
  await page.locator('.kepala .nav-pil a').first().waitFor();
  return page.locator('.kepala .nav-pil a').allTextContents();
}

async function adaGantiPassword(page) {
  await page.click('.tombol-akun');
  return (await page.locator('.popover-akun a', { hasText: 'Ganti Password' }).count()) === 1;
}

describe('Login dan beranda (FSD-2.1, SCR-02)', () => {
  test('login gagal menampilkan judul singkat dan pesan (kode di atribut data-kode)', async () => {
    const page = await masuk('kaderEndah02', 'salah-sekali');
    const pesan = page.locator('.pesan.gagal');
    await pesan.waitFor();
    const teks = await pesan.innerText();
    assert.match(teks, /Gagal masuk/);
    assert.match(teks, /Username atau password tidak valid\./);
    assert.equal(await pesan.getAttribute('data-kode'), 'ERR-AUTH-02');
    await page.close();
  });

  test('Kader: menu Beranda, Cari, Rekapitulasi + Ganti Password, tanpa Kelola Akun dan Log Aktivitas', async () => {
    const page = await masuk('kaderEndah02');
    await page.waitForURL('**/beranda');
    await page.locator('.hero h1').waitFor();
    assert.deepEqual(await teksMenu(page), ['Beranda', 'Cari Sasaran', 'Rekapitulasi']);
    assert.equal(await page.locator('nav a', { hasText: 'Kelola Akun' }).count(), 0);
    assert.ok(await adaGantiPassword(page));
    await page.close();
  });

  test('Kader membuka /admin/akun langsung: kembali ke beranda dengan pesan ERR-AUTH-03', async () => {
    const page = await masuk('kaderEndah02');
    await page.waitForURL('**/beranda');
    await page.goto(`${BASE}/admin/akun`);
    await page.waitForURL('**/beranda');
    const pesan = page.locator('.pesan.gagal', { hasText: 'tidak memiliki izin' });
    await pesan.waitFor();
    assert.equal(await pesan.count(), 1);
    await page.close();
  });

  test('Koordinator: menu berisi Kelola Akun dan Log Aktivitas + Ganti Password', async () => {
    const page = await masuk('kaderNovita01');
    await page.waitForURL('**/beranda');
    await page.locator('.hero h1').waitFor();
    assert.deepEqual(await teksMenu(page), ['Beranda', 'Cari Sasaran', 'Rekapitulasi', 'Kelola Akun', 'Log Aktivitas']);
    assert.ok(await adaGantiPassword(page));
    await page.close();
  });
});

describe('Ganti Password (FSD-2.3, SCR-17)', () => {
  test('password kurang dari 8 karakter: pesan ERR-VAL-07 tampil di bawah isian', async () => {
    const page = await masuk('kaderEndah02');
    await page.waitForURL('**/beranda');
    await page.goto(`${BASE}/akun/password`);
    await page.fill('input[name=password_baru]', 'abc');
    await page.click('button:has-text("Simpan")');
    // Galat isian hanya tampil merah di bawah isiannya (tanpa kotak merah di atas form)
    const pesanIsian = page.locator('.isian.salah .pesan-salah');
    await pesanIsian.waitFor();
    assert.match(await pesanIsian.innerText(), /Password baru minimal 8 karakter/);
    assert.equal(await page.locator('.pesan.gagal').count(), 0);
    await page.close();
  });
});

describe('Kelola Akun (FSD-2.4, SCR-18)', () => {
  const username = `kaderE2e${Date.now().toString().slice(-5)}`;

  test('isian wajib kosong: isian ditandai merah dengan pesan di bawahnya', async () => {
    const page = await masuk('kaderNovita01');
    await page.waitForURL('**/beranda');
    await page.goto(`${BASE}/admin/akun`);
    await page.click('button:has-text("Tambah Akun")');
    await page.click('text=Petugas baru');
    await page.click('form button:has-text("Simpan")');
    await page.locator('.isian.salah').first().waitFor();
    assert.ok((await page.locator('.isian.salah').count()) >= 4);
    assert.match(await page.locator('.isian.salah .pesan-salah').first().innerText(), /Bagian ini wajib diisi/);
    await page.close();
  });

  test('tambah akun petugas baru, lalu nonaktifkan lewat dialog konfirmasi', async () => {
    const page = await masuk('kaderNovita01');
    await page.waitForURL('**/beranda');
    await page.goto(`${BASE}/admin/akun`);
    await page.click('button:has-text("Tambah Akun")');
    await page.click('text=Petugas baru');
    await page.fill('input[name=nama]', 'Ibu Uji Tampilan');
    await page.selectOption('select[name=jenis_kelamin]', 'Perempuan');
    await page.fill('input[name=jabatan_kader]', 'Kader');
    await page.fill('input[name=username]', username);
    await page.fill('input[name=password_awal]', 'AwalUji#2026');
    await page.click('form button:has-text("Simpan")');
    await page.getByText('Akun berhasil dibuat.').waitFor(); // notifikasi (toast)
    const baris = page.locator('tr', { hasText: username });
    assert.match(await baris.innerText(), /Kader\s+Aktif/);

    await baris.locator('button:has-text("Nonaktifkan")').click();
    await page.locator('[role=dialog]').waitFor();
    await page.click('button:has-text("Ya, nonaktifkan")');
    await page.getByText('Akun berhasil dinonaktifkan.').waitFor(); // notifikasi (toast)
    assert.match(await baris.innerText(), /Nonaktif/);
    await page.close();
  });

  test('akun sendiri tidak punya tombol Nonaktifkan', async () => {
    const page = await masuk('kaderNovita01');
    await page.waitForURL('**/beranda');
    await page.goto(`${BASE}/admin/akun`);
    const sendiri = page.locator('tr', { hasText: '(akun Anda)' });
    await sendiri.waitFor();
    assert.equal(await sendiri.locator('button:has-text("Nonaktifkan")').count(), 0);
    await page.close();
  });
});

describe('Kuesioner PUMA (FSD-2.21)', () => {
  test('lansia >= 40 tahun yang merokok: 4 pertanyaan muncul dan skor dihitung di layar', async () => {
    const page = await masuk('kaderEndah02');
    await page.waitForURL('**/beranda');
    // Karto Susilo: laki-laki, lahir 1950 (data dummy 04_seed.sql)
    await page.goto(`${BASE}/lansia/C0000000-0000-0000-0000-000000000404/pemeriksaan`);
    await page.locator('input[name=merokok][value=ya]').check();
    await page.locator('text=Kuesioner PUMA').waitFor();
    assert.equal(await page.locator('[name^=puma_gejala_][value=ya]').count(), 4);
    await page.fill('input[name=rokok_per_hari]', '20');
    await page.fill('input[name=lama_merokok_tahun]', '35');
    await page.locator('input[name=puma_gejala_1][value=ya]').check();
    await page.locator('input[name=puma_gejala_2][value=ya]').check();
    // L 1 + umur > 60 2 + pack years 35 (> 30) 2 + 2 gejala = 7
    const pratinjau = await page.locator('p', { hasText: 'Perkiraan skor PUMA' }).innerText();
    assert.match(pratinjau, /Pack years: 35/);
    assert.match(pratinjau, /Perkiraan skor PUMA: 7/);
    assert.match(pratinjau, /dirujuk ke FKTP/);
    await page.close();
  });
});

describe('Log Aktivitas (FSD-2.5, SCR-19)', () => {
  test('filter jenis memuat "Akses Ditolak" dan KPI menampilkan kartu Akses Ditolak', async () => {
    const page = await masuk('kaderNovita01');
    await page.waitForURL('**/beranda');
    await page.goto(`${BASE}/admin/log`);
    await page.locator('.kpi-label', { hasText: 'Akses Ditolak' }).waitFor();
    const pilihan = await page.locator('select option').allTextContents();
    assert.ok(pilihan.includes('Akses Ditolak'));
    await page.close();
  });
});

describe('Penanganan galat di tampilan (server mati, koneksi putus, respons bukan JSON)', () => {
  /** Masuk lalu buka halaman Cari; permintaan pencarian dicegat untuk mensimulasikan gangguan. */
  async function cariDenganGangguan(gangguan) {
    const page = await masuk('kaderEndah02');
    await page.waitForURL('**/beranda');
    await page.goto(`${BASE}/cari`);
    await page.route('**/api/v1/sasaran?*', gangguan);
    await page.fill('input[placeholder="Masukkan nama sasaran"]', 'ra');
    await page.click('button:has-text("Cari")');
    const pesan = page.locator('.pesan.gagal');
    await pesan.waitFor();
    const teks = `${await pesan.innerText()}\nkode=${await pesan.getAttribute('data-kode')}`;
    await page.close();
    return teks;
  }

  test('koneksi terputus: ERR-SYS-02, judul "Koneksi terputus", tanpa detail teknis', async () => {
    const teks = await cariDenganGangguan((route) => route.abort('internetdisconnected'));
    assert.match(teks, /Koneksi terputus dan data belum tersimpan/);
    assert.match(teks, /kode=ERR-SYS-02/);
  });

  test('server mengirim halaman error HTML (500): ERR-SYS-01, pesan tidak teknis', async () => {
    const teks = await cariDenganGangguan((route) =>
      route.fulfill({
        status: 500,
        contentType: 'text/html',
        body: '<h1>Internal Server Error</h1><pre>at Kueri.pilih (Kueri.ts:42)</pre>',
      }),
    );
    assert.match(teks, /Layanan tidak tersedia/);
    assert.match(teks, /kode=ERR-SYS-01/);
    assert.doesNotMatch(teks, /Kueri\.ts|Internal Server Error/);
  });

  test('basis data mati (503 dari backend): pesan katalog ERR-SYS-01 tampil', async () => {
    const teks = await cariDenganGangguan((route) =>
      route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'error',
          data: null,
          message: 'Layanan tidak tersedia. Silakan coba lagi.',
          errors: [{ code: 'ERR-SYS-01', field: null, message: 'Layanan tidak tersedia. Silakan coba lagi.' }],
        }),
      }),
    );
    assert.match(teks, /Layanan tidak tersedia/);
    assert.match(teks, /Server sedang bermasalah/);
  });
});
