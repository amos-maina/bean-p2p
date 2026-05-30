import { useEffect, useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { MobileSend } from '../components/MobileSend';
import { DesktopSend } from '../components/DesktopSend';

export function Send() {
  const { selectedContact, amount } = useAppContext();
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  if (isMobile) {
    return <MobileSend />;
  }

  return <DesktopSend />;
}
