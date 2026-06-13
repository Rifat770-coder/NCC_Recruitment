import './globals.css';

export const metadata = {
  title: 'NCC Member Recruitment | NITER Computer Club',
  description: 'Join NITER Computer Club — Apply for membership and be part of our tech community.',
  keywords: 'NCC, NITER Computer Club, recruitment, membership, tech community',
  icons: {
    icon:  '/icon.png',
    apple: '/apple-icon.png',
  },
  openGraph: {
    title: 'NCC Member Recruitment | NITER Computer Club',
    description: 'Join NITER Computer Club — Apply for membership.',
    type: 'website',
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
