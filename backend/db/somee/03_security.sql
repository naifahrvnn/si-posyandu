/* =====================================================================
   03_security.sql (VERSI SOMEE) — keamanan basis data. Jalankan setelah 02_objects.sql.
   Aman dijalankan ulang (user, role, dan kebijakan diperiksa dulu sebelum dibuat).
   Database dipilih dulu di SSMS (posyandu_db), skrip ini tidak memakai USE.

   Bagian A. Role basis data kelompok: role_super_user dan role_user_kader (GRANT/REVOKE/DENY),
             dipakai skrip uji 05_uji_hak_akses.sql.
   Bagian B. (dihapus di versi Somee) Backend memakai user database dari panel Somee.
   Bagian C. Row-Level Security: DELETE hanya Koordinator (Super User).
   Bagian D. Row-Level Security: tambah/ubah akun hanya Super User; Kader hanya akunnya sendiri.
   Bagian E. Penyesuaian database lama: jenis log 'Ditolak'.
   ===================================================================== */
SET QUOTED_IDENTIFIER ON;
SET ANSI_NULLS ON;
GO

/* ===================== Bagian A. Role basis data kelompok ===================== */
/* Somee tidak mengizinkan CREATE LOGIN, jadi user dibuat WITHOUT LOGIN.
   Cukup untuk uji hak akses dengan EXECUTE AS USER di 05_uji_hak_akses.sql. */
IF USER_ID(N'usr_super_user') IS NULL CREATE USER usr_super_user WITHOUT LOGIN;
IF USER_ID(N'usr_user_kader') IS NULL CREATE USER usr_user_kader WITHOUT LOGIN;
GO

/* ---------- Admin 1: Super Admin / Koordinator ---------- */
IF DATABASE_PRINCIPAL_ID(N'role_super_user') IS NULL CREATE ROLE role_super_user;
GRANT CONTROL ON SCHEMA::dbo TO role_super_user;          -- setara ALL PRIVILEGES pada skema
DENY  UPDATE, DELETE ON dbo.log_aktivitas TO role_super_user; -- log tetap append-only
ALTER ROLE role_super_user ADD MEMBER usr_super_user;
GO

/* ---------- Admin 2: Admin Kader Kesehatan (SELECT, INSERT, UPDATE) ---------- */
IF DATABASE_PRINCIPAL_ID(N'role_user_kader') IS NULL CREATE ROLE role_user_kader;
GRANT SELECT, INSERT, UPDATE ON dbo.kartu_keluarga       TO role_user_kader;
GRANT SELECT, INSERT, UPDATE ON dbo.warga                TO role_user_kader;
GRANT SELECT, INSERT, UPDATE ON dbo.balita               TO role_user_kader;
GRANT SELECT, INSERT, UPDATE ON dbo.ibu                  TO role_user_kader;
GRANT SELECT, INSERT, UPDATE ON dbo.lansia               TO role_user_kader;
GRANT SELECT, INSERT, UPDATE ON dbo.jadwal_kegiatan      TO role_user_kader;
GRANT SELECT, INSERT, UPDATE ON dbo.partisipasi_kegiatan TO role_user_kader;
GRANT SELECT, INSERT, UPDATE ON dbo.pemeriksaan_balita   TO role_user_kader;
GRANT SELECT, INSERT, UPDATE ON dbo.pemeriksaan_ibu      TO role_user_kader;
GRANT SELECT, INSERT, UPDATE ON dbo.pemeriksaan_lansia   TO role_user_kader;
GRANT SELECT, INSERT, UPDATE ON dbo.isian_pendukung      TO role_user_kader;
GRANT SELECT, INSERT, UPDATE ON dbo.layanan              TO role_user_kader;
GRANT SELECT, INSERT         ON dbo.rujukan              TO role_user_kader;  -- validasi oleh Admin 1
GRANT SELECT, INSERT, UPDATE ON dbo.petugas_kegiatan     TO role_user_kader;
GRANT SELECT ON dbo.petugas                  TO role_user_kader;
GRANT SELECT ON dbo.kader                    TO role_user_kader;
GRANT SELECT ON dbo.tenaga_kesehatan         TO role_user_kader;
GRANT SELECT ON dbo.faskes                   TO role_user_kader;
GRANT SELECT ON dbo.master_logistik          TO role_user_kader;
GRANT SELECT ON dbo.aturan_kategori          TO role_user_kader;
GRANT SELECT ON dbo.ref_kategori_penghasilan TO role_user_kader;
GRANT SELECT ON dbo.v_profil_desil_keluarga  TO role_user_kader;
GRANT SELECT (user_id, peran, petugas_id) ON dbo.pengguna TO role_user_kader; -- tabel sistem: tanpa password_hash
GRANT EXECUTE ON dbo.sp_catat_vitamin_bayi   TO role_user_kader;
GRANT EXECUTE ON dbo.fn_hitung_usia_bulan    TO role_user_kader;
GRANT EXECUTE ON dbo.fn_kategori_penghasilan TO role_user_kader;
/* Stok hanya boleh berubah lewat SP (ownership chaining), tidak lewat UPDATE langsung */
REVOKE UPDATE ON dbo.master_logistik FROM role_user_kader;
ALTER ROLE role_user_kader ADD MEMBER usr_user_kader;
GO

/* ===================== Bagian C. RLS: DELETE hanya Koordinator (BLOCK PREDICATE ... BEFORE DELETE) =====================
   Backend mengisi SESSION_CONTEXT('app_peran') di setiap transaksi (Database.transaksi()).
   - Versi Somee: backend dan SSMS memakai user yang sama, jadi pembeda adalah SESSION_CONTEXT.
     Transaksi aplikasi dengan app_peran selain 'Super User' (Kader) -> DELETE ditolak basis data.
   - Koneksi tanpa app_peran (SSMS, skrip uji 05) tidak dibatasi kebijakan ini. */
IF EXISTS (SELECT 1 FROM sys.security_policies WHERE name = N'kebijakan_hapus_koordinator')
    DROP SECURITY POLICY dbo.kebijakan_hapus_koordinator;
GO
CREATE OR ALTER FUNCTION dbo.fn_rls_boleh_hapus()
RETURNS TABLE
WITH SCHEMABINDING
AS
RETURN
    SELECT 1 AS boleh
     WHERE SESSION_CONTEXT(N'app_peran') IS NULL
        OR CAST(SESSION_CONTEXT(N'app_peran') AS VARCHAR(20)) = 'Super User';
GO
CREATE SECURITY POLICY dbo.kebijakan_hapus_koordinator
    ADD BLOCK PREDICATE dbo.fn_rls_boleh_hapus() ON dbo.warga BEFORE DELETE,
    ADD BLOCK PREDICATE dbo.fn_rls_boleh_hapus() ON dbo.kartu_keluarga BEFORE DELETE,
    ADD BLOCK PREDICATE dbo.fn_rls_boleh_hapus() ON dbo.balita BEFORE DELETE,
    ADD BLOCK PREDICATE dbo.fn_rls_boleh_hapus() ON dbo.ibu BEFORE DELETE,
    ADD BLOCK PREDICATE dbo.fn_rls_boleh_hapus() ON dbo.lansia BEFORE DELETE,
    ADD BLOCK PREDICATE dbo.fn_rls_boleh_hapus() ON dbo.pemeriksaan_balita BEFORE DELETE,
    ADD BLOCK PREDICATE dbo.fn_rls_boleh_hapus() ON dbo.pemeriksaan_ibu BEFORE DELETE,
    ADD BLOCK PREDICATE dbo.fn_rls_boleh_hapus() ON dbo.pemeriksaan_lansia BEFORE DELETE,
    ADD BLOCK PREDICATE dbo.fn_rls_boleh_hapus() ON dbo.isian_pendukung BEFORE DELETE,
    ADD BLOCK PREDICATE dbo.fn_rls_boleh_hapus() ON dbo.rujukan BEFORE DELETE,
    ADD BLOCK PREDICATE dbo.fn_rls_boleh_hapus() ON dbo.layanan BEFORE DELETE,
    ADD BLOCK PREDICATE dbo.fn_rls_boleh_hapus() ON dbo.jadwal_kegiatan BEFORE DELETE,
    ADD BLOCK PREDICATE dbo.fn_rls_boleh_hapus() ON dbo.partisipasi_kegiatan BEFORE DELETE,
    ADD BLOCK PREDICATE dbo.fn_rls_boleh_hapus() ON dbo.petugas_kegiatan BEFORE DELETE
    WITH (STATE = ON);
GO

/* ===================== Bagian D. RLS akun =====================
   - pengguna: tambah akun hanya Super User; ubah hanya Super User atau pemilik akun itu sendiri
     (app_user_id = user_id), mis. Ganti Password dan pencatatan last_login saat login.
   - petugas dan kader: tambah/ubah hanya Super User (Tambah Akun dengan petugas baru, ubah nama akun).
   Versi Somee: koneksi tanpa app_peran (SSMS) tidak dibatasi. */
IF EXISTS (SELECT 1 FROM sys.security_policies WHERE name = N'kebijakan_kelola_akun')
    DROP SECURITY POLICY dbo.kebijakan_kelola_akun;
GO
CREATE OR ALTER FUNCTION dbo.fn_rls_boleh_kelola_akun()
RETURNS TABLE
WITH SCHEMABINDING
AS
RETURN
    SELECT 1 AS boleh
     WHERE SESSION_CONTEXT(N'app_peran') IS NULL
        OR CAST(SESSION_CONTEXT(N'app_peran') AS VARCHAR(20)) = 'Super User';
GO
CREATE OR ALTER FUNCTION dbo.fn_rls_boleh_ubah_akun(@user_id UNIQUEIDENTIFIER)
RETURNS TABLE
WITH SCHEMABINDING
AS
RETURN
    SELECT 1 AS boleh
     WHERE SESSION_CONTEXT(N'app_peran') IS NULL
        OR CAST(SESSION_CONTEXT(N'app_peran') AS VARCHAR(20)) = 'Super User'
        OR @user_id = TRY_CAST(CAST(SESSION_CONTEXT(N'app_user_id') AS NVARCHAR(36)) AS UNIQUEIDENTIFIER);
GO
CREATE SECURITY POLICY dbo.kebijakan_kelola_akun
    ADD BLOCK PREDICATE dbo.fn_rls_boleh_kelola_akun() ON dbo.pengguna AFTER INSERT,
    ADD BLOCK PREDICATE dbo.fn_rls_boleh_ubah_akun(user_id) ON dbo.pengguna BEFORE UPDATE,
    ADD BLOCK PREDICATE dbo.fn_rls_boleh_ubah_akun(user_id) ON dbo.pengguna AFTER UPDATE,
    ADD BLOCK PREDICATE dbo.fn_rls_boleh_kelola_akun() ON dbo.petugas AFTER INSERT,
    ADD BLOCK PREDICATE dbo.fn_rls_boleh_kelola_akun() ON dbo.petugas BEFORE UPDATE,
    ADD BLOCK PREDICATE dbo.fn_rls_boleh_kelola_akun() ON dbo.kader AFTER INSERT,
    ADD BLOCK PREDICATE dbo.fn_rls_boleh_kelola_akun() ON dbo.kader BEFORE UPDATE
    WITH (STATE = ON);
GO

/* ===================== Bagian E. Penyesuaian database lama =====================
   Jenis aktivitas 'Ditolak' ("percobaan akses tanpa hak") sudah ada di 01_schema.sql.
   Database yang dibuat sebelum versi ini disesuaikan di sini tanpa menghapus data. */
IF NOT EXISTS (SELECT 1 FROM sys.check_constraints
                WHERE name = N'ck_log_jenis' AND definition LIKE N'%Ditolak%')
BEGIN
    ALTER TABLE dbo.log_aktivitas DROP CONSTRAINT ck_log_jenis;
    ALTER TABLE dbo.log_aktivitas ADD CONSTRAINT ck_log_jenis
        CHECK (jenis_aktivitas IN ('Login','Logout','Input','Edit','Delete','Ditolak'));
END;
GO
