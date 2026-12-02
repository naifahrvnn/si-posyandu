import '@fontsource-variable/plus-jakarta-sans';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'sonner';
import { App } from './App';
import { BatasGalat } from './komponen/BatasGalat';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BatasGalat>
      <BrowserRouter>
        <App />
        {/* Notifikasi singkat setelah simpan/hapus (Sonner: menumpuk rapi dan bisa digeser untuk ditutup). */}
        <Toaster
          position="top-center"
          offset={88}
          toastOptions={{
            style: {
              fontFamily: 'inherit',
              borderRadius: 16,
              border: '1px solid #cfe2d8',
              background: '#ffffff',
              color: '#15211c',
              boxShadow: '0 16px 40px rgba(15,46,37,0.12)',
            },
          }}
        />
      </BrowserRouter>
    </BatasGalat>
  </StrictMode>,
);
