
import React, { useState, useEffect, useRef } from 'react';
import { type Student, type NotificationItem, View, AdminProfile } from '../types';

const BellIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9zm-4.27 13a2 2 0 01-3.46 0" />
    </svg>
);

const MenuIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
    </svg>
);

interface TopBarProps {
  title: string;
  onMenuClick: () => void;
  notifications: NotificationItem[];
  setActiveView: (view: View) => void;
  setStudentToView: (student: Student) => void;
  adminProfile: AdminProfile;
  onLogout: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ title, onMenuClick, notifications, setActiveView, setStudentToView, adminProfile, onLogout }) => {
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const userDropdownRef = useRef<HTMLDivElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);
  
  const [animateBell, setAnimateBell] = useState(false);


  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userDropdownRef.current && !userDropdownRef.current.contains(event.target as Node)) {
        setIsUserDropdownOpen(false);
      }
      if (notificationsRef.current && !notificationsRef.current.contains(event.target as Node)) {
        setIsNotificationsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const justLoggedIn = sessionStorage.getItem('justLoggedIn');

    if (title === View.Dashboard && justLoggedIn === 'true') {
      sessionStorage.removeItem('justLoggedIn');
      
      if (notifications.length > 0) {
        const timer = setTimeout(() => {
          try {
            const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
            const now = audioContext.currentTime;
            const volume = 0.2;

            const osc1 = audioContext.createOscillator();
            const gain1 = audioContext.createGain();
            osc1.type = 'sine';
            osc1.frequency.setValueAtTime(987.77, now);
            gain1.gain.setValueAtTime(volume, now);
            gain1.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);
            osc1.connect(gain1);
            gain1.connect(audioContext.destination);
            osc1.start(now);
            osc1.stop(now + 1.8);

            const osc2 = audioContext.createOscillator();
            const gain2 = audioContext.createGain();
            osc2.type = 'sine';
            osc2.frequency.setValueAtTime(783.99, now + 0.3);
            gain2.gain.setValueAtTime(volume, now + 0.3);
            gain2.gain.exponentialRampToValueAtTime(0.0001, now + 2.0);
            osc2.connect(gain2);
            gain2.connect(audioContext.destination);
            osc2.start(now + 0.3);
            osc2.stop(now + 2.0);
          } catch (e) {
            console.error("Could not play notification sound", e);
          }
          
          setAnimateBell(true);
          setTimeout(() => setAnimateBell(false), 1500);

        }, 5000);

        return () => clearTimeout(timer);
      }
    }
  }, [title, notifications]);

  const handleViewStudent = (student: Student) => {
    setStudentToView(student);
    setActiveView(View.ViewStudent);
    setIsNotificationsOpen(false);
  };

  return (
    <>
      <style>{`
        @keyframes bell-shake {
          0% { transform: rotate(0); } 15% { transform: rotate(5deg); } 30% { transform: rotate(-5deg); }
          45% { transform: rotate(4deg); } 60% { transform: rotate(-4deg); } 75% { transform: rotate(2deg); }
          85% { transform: rotate(-2deg); } 92% { transform: rotate(1deg); } 100% { transform: rotate(0); }
        }
        .bell-shake-animation {
          animation: bell-shake 1.5s both;
        }
      `}</style>
      
      <header className="bg-surface border-b border-border-color p-4 h-16 flex items-center justify-between z-20 shrink-0">
        <div className="flex items-center gap-4">
          <button onClick={onMenuClick} className="lg:hidden p-2 -ml-2 text-white" aria-label="Open sidebar">
              <MenuIcon />
          </button>
          <h1 className="text-2xl font-bold text-white">{title}</h1>
        </div>

        <div className="flex items-center space-x-6">
          <div className="relative" ref={notificationsRef}>
            <button onClick={() => setIsNotificationsOpen(!isNotificationsOpen)} className={`relative ${animateBell ? 'bell-shake-animation' : ''}`} aria-label="Notifications">
              <BellIcon />
              {notifications.length > 0 && <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-surface"></span>}
            </button>
            {isNotificationsOpen && (
              <div className="absolute right-0 mt-4 w-80 bg-surface rounded-md shadow-lg border border-border-color z-30">
                  <div className="p-3 font-bold border-b border-border-color text-white">Notifications</div>
                  {notifications.length > 0 ? (
                      <ul className="py-1 max-h-80 overflow-y-auto">
                          {notifications.map(({ student, message }) => (
                              <li key={student.id} className="flex items-center justify-between px-4 py-2 hover:bg-primary/10">
                                  <div>
                                      <p className="font-bold text-sm text-white">{student.firstName} {student.lastName}</p>
                                      <p className="text-xs text-slate-400">{message}</p>
                                  </div>
                                  <button onClick={() => handleViewStudent(student)} className="text-primary hover:brightness-125 text-2xl" title="View Student">
                                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                                          <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                          <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                      </svg>
                                  </button>
                              </li>
                          ))}
                      </ul>
                  ) : (
                      <p className="p-4 text-sm text-slate-400">No new notifications.</p>
                  )}
              </div>
            )}
          </div>

          <div className="relative" ref={userDropdownRef}>
            <button onClick={() => setIsUserDropdownOpen(!isUserDropdownOpen)} aria-label="Open user menu">
              <img src={adminProfile.avatar} alt="Admin" className="w-10 h-10 rounded-full object-cover border-2 border-primary" />
            </button>
            {isUserDropdownOpen && (
              <div className="absolute right-0 mt-4 w-48 bg-surface rounded-md shadow-lg border border-border-color py-1 z-30">
                <ul>
                  <li>
                    <a href="#" onClick={(e) => { e.preventDefault(); setActiveView(View.Settings); setIsUserDropdownOpen(false);}} className="block px-4 py-2 text-sm text-white hover:bg-primary/10">View Profile</a>
                  </li>
                  <li>
                    <a href="#" onClick={(e) => { e.preventDefault(); onLogout(); }} className="block px-4 py-2 text-sm text-white hover:bg-primary/10">Logout</a>
                  </li>
                </ul>
              </div>
            )}
          </div>
        </div>
      </header>
    </>
  );
};