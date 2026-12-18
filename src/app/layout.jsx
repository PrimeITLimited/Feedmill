import './globals.css';
import Feedback from '../components/ui/Feedback';
import { Anaheim } from 'next/font/google';
const anaheim = Anaheim({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-sans' });
export const metadata = {
  title: 'Millboard — Dealer Management',
  description: 'Dealer management and business operations',
};
export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${anaheim.variable} bg-canvas text-foreground`}
      >
        {children}
        <Feedback/>
      </body>
    </html>
  );
}
