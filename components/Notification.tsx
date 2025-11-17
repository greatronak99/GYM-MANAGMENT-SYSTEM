import React, { useEffect, useState } from 'react';

interface NotificationProps {
  message: string;
  show: boolean;
  onClose: () => void;
  type: 'success' | 'error';
}

export const Notification: React.FC<NotificationProps> = ({ message, show, type, onClose }) => {
  const [isRendered, setIsRendered] = useState(false);
  
  useEffect(() => {
    if (show) {
      setIsRendered(true);
      const duration = type === 'success' ? 3000 : 2000;
      const timer = setTimeout(() => {
        onClose();
      }, duration);
      return () => clearTimeout(timer);
    } else {
      const fadeOutTimer = setTimeout(() => {
        setIsRendered(false);
      }, 300);
      return () => clearTimeout(fadeOutTimer);
    }
  }, [show, onClose, type]);

  if (!isRendered) return null;

  const bgColor = type === 'success' ? 'bg-green-600' : 'bg-red-600';

  return (
    <div
      aria-live="assertive"
      className={`fixed bottom-5 right-5 z-[100] px-6 py-3 rounded-lg shadow-xl text-white font-semibold ${bgColor} transition-all duration-300 ease-in-out
        ${show ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}
      `}
    >
      {message}
    </div>
  );
};
