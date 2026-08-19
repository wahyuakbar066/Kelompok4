import './globals.css';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import ChatBot from '../components/ChatBot';

export const metadata = {
  title: {
    default: 'Rasa Sulsel — Resep Makanan Khas Sulawesi Selatan',
    template: '%s - Rasa Sulsel',
  },
  description:
    'Kumpulan resep makanan khas Sulawesi Selatan: Coto Makassar, Sop Konro, Pisang Epe, Kapurung, Barongko, dan puluhan resep lainnya lengkap dengan bahan, langkah, gizi, dan video.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body className="flex min-h-screen flex-col">
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
        <ChatBot />
      </body>
    </html>
  );
}
