
import React from 'react';
import { SIDEBAR_ITEMS } from '../constants';
import { View, AdminProfile } from '../types';

interface SidebarProps {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  activeView: View;
  setView: (view: View) => void;
  isMobile: boolean;
  adminProfile: AdminProfile;
  onLogout: () => void;
}

const Icon: React.FC<{ path: string; className?: string }> = ({ path, className = "h-6 w-6 shrink-0" }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d={path} />
    </svg>
);

const ICONS: { [key in View]: React.ReactNode } = {
    [View.Dashboard]: <Icon path="M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h6v6h-6z" />,
    [View.AddStudent]: <Icon path="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2m8-10a4 4 0 100-8 4 4 0 000 8zM19 8v6m-3-3h6" />,
    [View.ViewStudent]: <Icon path="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2m8-10a4 4 0 100-8 4 4 0 000 8zm6 2a4 4 0 100-8 4 4 0 000 8z" />,
    [View.UpdateStudent]: <Icon path="M12 20h9M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z" />,
    [View.RemovedStudent]: <Icon path="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2m8-10a4 4 0 100-8 4 4 0 000 8zM23 11h-6" />,
    [View.DueFees]: <Icon path="M21 12V7a2 2 0 00-2-2H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-5m-9 1a2 2 0 100-4 2 2 0 000 4z" />,
    [View.ExpiringMembership]: <Icon path="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />,
    [View.PayFees]: <Icon path="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />,
    [View.Receipts]: <Icon path="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />,
    [View.Settings]: <Icon path="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924-1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066 2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065zM15 12a3 3 0 11-6 0 3 3 0 016 0z" />,
};

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, setIsOpen, activeView, setView, isMobile, adminProfile, onLogout }) => {
  const handleItemClick = (view: View) => {
    setView(view);
    if (isMobile) {
      setIsOpen(false);
    }
  };

  const sidebarClasses = `
    fixed top-0 left-0 h-full bg-surface text-white shadow-lg flex flex-col z-40 border-r border-border-color
    transition-all duration-300 ease-in-out
    ${isMobile ? 'w-3/4 sm:w-1/2 transform' : ''}
    ${isMobile && !isOpen ? '-translate-x-full' : 'translate-x-0'}
    ${!isMobile && isOpen ? 'w-[260px]' : ''}
    ${!isMobile && !isOpen ? 'w-20' : ''}
  `;
  
  const backdropClasses = `
    fixed inset-0 bg-black bg-opacity-50 z-30
    transition-opacity duration-300 ease-in-out
    ${isOpen && isMobile ? 'opacity-100' : 'opacity-0 pointer-events-none'}
  `;

  return (
    <>
      <div className={backdropClasses} onClick={() => setIsOpen(false)} />
      <aside className={sidebarClasses}>
        <div className="flex items-center justify-between p-4 border-b border-border-color h-16 shrink-0">
          <h1 className={`font-bold text-2xl text-primary transition-opacity duration-300 ${!isOpen && 'opacity-0'}`}>
            GYM
          </h1>
          <button onClick={() => setIsOpen(!isOpen)} className="p-2 rounded-full hover:bg-white/10 text-primary">
            {isOpen ? <Icon path="M15 19l-7-7 7-7" /> : <Icon path="M9 5l7 7-7 7" />}
          </button>
        </div>
        <nav className="flex-1 py-4 overflow-y-auto">
          <ul>
            {SIDEBAR_ITEMS.map((item) => (
              <li key={item.name} className="px-4 py-1">
                <button
                  onClick={() => handleItemClick(item.name)}
                  className={`w-full flex items-center p-3 rounded-lg transition-colors duration-200 ${
                    activeView === item.name
                      ? 'bg-primary/20 text-primary font-semibold'
                      : 'hover:bg-white/10'
                  }`}
                  title={item.name}
                >
                  <span className="shrink-0">{ICONS[item.name]}</span>
                  <span
                    className={`ml-4 transition-opacity whitespace-nowrap duration-300 ${
                      !isOpen && 'opacity-0'
                    }`}
                  >
                    {item.name}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <div className={`p-4 border-t border-border-color transition-opacity duration-300 ${!isOpen && 'opacity-0 pointer-events-none'}`}>
            <div className="flex items-center space-x-3 mb-4">
                <img src={adminProfile.avatar} alt="Admin" className="w-10 h-10 rounded-full object-cover border-2 border-primary" />
                <div>
                    <p className="font-bold text-sm text-white uppercase">{adminProfile.firstName} {adminProfile.lastName}</p>
                    <p className="text-xs text-slate-400">{adminProfile.role}</p>
                </div>
            </div>
            <button
              onClick={onLogout}
              className="w-full bg-red-500/80 text-white py-2 px-4 rounded-full hover:bg-red-500/100 active:shadow-glow active:shadow-red-500/50 transition-all font-semibold">
                Logout
            </button>
        </div>
      </aside>
    </>
  );
};