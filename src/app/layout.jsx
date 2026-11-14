import './globals.css';
import { Manrope, Sora } from 'next/font/google';
const manrope = Manrope({ subsets: ['latin'], variable: '--font-manrope' });
const sora = Sora({ subsets: ['latin'], variable: '--font-sora' });
export const metadata = {
  title: 'Millboard — Dealer Management',
  description: 'Dealer management and business operations',
};
export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${manrope.variable} ${sora.variable} bg-[#f5f5f7] dark:bg-[#111217] text-[#202126] dark:text-[#f3f3f5]`}
      >
        {children}
      </body>
    </html>
  );
}
