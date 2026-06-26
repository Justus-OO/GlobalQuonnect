import { Outlet } from 'react-router-dom';
import Header from './Header';
import Sidebar from './Sidebar';
import Footer from './Footer';

export default function MainLayout() {
  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[var(--body-bg)]">
      <Header />

      <div className="flex flex-1 min-h-0 overflow-hidden">
        <Sidebar />

        <main className="flex flex-1 min-w-0 flex-col overflow-y-auto relative">
          <div className="flex-1 w-full p-6">
            <Outlet />
          </div>
          <Footer />
        </main>
      </div>
    </div>
  );
}