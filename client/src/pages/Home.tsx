import { useEffect, useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { MobileHome } from '../components/MobileHome';
import { DesktopHome } from '../components/DesktopHome';

export function Home() {
  const { user, loadTransactions } = useAppContext();
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  useEffect(() => {
  loadTransactions();
}, []);

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  if (isMobile) {
    return <MobileHome />;
  }

  return <DesktopHome />;
}
