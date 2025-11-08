/**
 * Root Layout - Application-wide configuration
 */

import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import TestModeInitializer from '@/components/test/TestModeInitializer';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'SwiftRoute Logistics - Plataforma de Entrega',
  description: 'Plataforma de entrega sob demanda com foco em testabilidade avançada para QA',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body className={inter.className}>
        <TestModeInitializer />
        {children}
      </body>
    </html>
  );
}
