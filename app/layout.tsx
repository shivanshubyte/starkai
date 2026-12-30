import type { Metadata } from 'next';
import { Archivo, Red_Hat_Mono } from 'next/font/google';
import './globals.css';

const archivo = Archivo({ variable: '--font-text', subsets: ['latin'], axes: ['wdth'] });
const mono = Red_Hat_Mono({ variable: '--font-mono', subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'StarkAI: catch what your AI leaks',
  openGraph: { title: 'StarkAI: catch what your AI leaks', description: 'Drop in a file. Card numbers, IDs and passwords are found, blacked out and checked against the rules in India, the UK and the US. Nothing is uploaded.', type: 'website' },
  twitter: { card: 'summary_large_image' },
  description: 'A compliance audit for AI prompts, chats and logs. Finds card numbers, IDs and passwords, blacks them out, and writes an audit record for India, the UK and the US.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${archivo.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
