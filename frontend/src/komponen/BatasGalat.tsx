import { Component, ErrorInfo, ReactNode } from 'react';
import { Ikon, LatarBentuk, Merek } from './Ikon';

interface Props {
  children: ReactNode;
}
interface State {
  rusak: boolean;
}

/**
 * Penangkap galat tampilan (React error boundary). Bila satu halaman gagal digambar,
 * pengguna melihat pesan dan tombol muat ulang, bukan layar putih kosong.
 * Error boundary di React hanya bisa dibuat sebagai class component.
 */
export class BatasGalat extends Component<Props, State> {
  override state: State = { rusak: false };

  static getDerivedStateFromError(): State {
    return { rusak: true };
  }

  override componentDidCatch(galat: Error, info: ErrorInfo): void {
    // Detail teknis hanya untuk pengembang (konsol browser), tidak ditampilkan ke pengguna
    console.error('Galat tampilan', galat, info.componentStack);
  }

  override render(): ReactNode {
    if (!this.state.rusak) return this.props.children;
    return (
      <div className="login">
        <LatarBentuk />
        <div className="kartu-login kaca" role="alert">
          <div className="merek">
            <Merek />
          </div>
          <div className="judul">
            <h1>Halaman gagal ditampilkan</h1>
            <p className="sub">Terjadi kesalahan pada tampilan. Data yang sudah tersimpan tidak terpengaruh.</p>
          </div>
          <div className="baris-tombol">
            <button className="tombol" onClick={() => window.location.reload()}>
              <Ikon nama="muat-ulang" ukuran={16} />
              Muat ulang halaman
            </button>
            <a className="tombol garis" href="/beranda">
              Ke beranda
            </a>
          </div>
        </div>
      </div>
    );
  }
}
