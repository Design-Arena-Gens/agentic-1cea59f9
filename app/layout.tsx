import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'CMA Final Paper Analyzer',
  description: 'Analyze past CMA Final papers vs study material with ABC & sure-shot insights',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="container">
          <header className="header">
            <h1>CMA Final Exam Analyzer</h1>
            <p>Upload past papers, study materials, and model paper (Dec 2025) to get prioritized topics.</p>
          </header>
          <main>{children}</main>
          <footer className="footer">Built for fast insights. Deployable on Vercel.</footer>
        </div>
      </body>
    </html>
  );
}
