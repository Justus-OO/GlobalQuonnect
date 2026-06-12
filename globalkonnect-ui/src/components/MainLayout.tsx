import { Outlet } from 'react-router-dom';
import Header from './Header';
import Sidebar from './Sidebar';
import Footer from './Footer';

export default function MainLayout() {
  return (
    <div className="flex flex-col min-h-screen bg-gray-50/50">
      {/* Top sticky navigation */}
      <Header />
      
      {/* Main workspace area */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left side navigation */}
        <Sidebar />
        
        {/* Right side content area */}
        <main className="flex-1 flex flex-col min-w-0 overflow-y-auto relative">
          <div className="p-6 flex-1 max-w-7xl mx-auto w-full">
            {/* The current page content (Dashboard, Profile, etc.) renders exactly here */}
            <Outlet /> 
          </div>
          
          {/* Footer sticks to the bottom of the content area */}
          <Footer />
        </main>
      </div>
    </div>
  );
}