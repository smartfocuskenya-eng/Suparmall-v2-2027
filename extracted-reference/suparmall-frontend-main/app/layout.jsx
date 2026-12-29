import './globals.css';
import './custom.css';
import AppProviders from '@/components/AppProviders';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import IconSprite from '@/components/IconSprite';
import Toast from '@/components/Toast';

export const viewport = {
  width: 'device-width',
  initialScale: 1,
};

export const metadata = {
  title: {
    default: 'Suparmall — Shop. Book. Hire. All in One Place.',
    template: '%s · Suparmall',
  },
  description:
    "Kenya's unified marketplace: six clear marketplaces, guest access without an account, Bookings with six booking types, and a working prototype with simulated payments.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=Baloo+2:wght@700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <IconSprite />
        <AppProviders>
          <Header />
          <main>{children}</main>
          <Footer />
          <Toast />
        </AppProviders>
      </body>
    </html>
  );
}
