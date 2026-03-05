import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'PTO Tracker',
  description: 'Team PTO tracking application',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <nav className="navbar">
          <div className="nav-container">
            <a href="/" className="nav-brand">PTO Tracker</a>
            <div className="nav-links">
              <a href="/">Dashboard</a>
              <a href="/employees">Employees</a>
              <a href="/pto">PTO Records</a>
            </div>
          </div>
        </nav>
        <main className="main-container">
          {children}
        </main>
      </body>
    </html>
  );
}
