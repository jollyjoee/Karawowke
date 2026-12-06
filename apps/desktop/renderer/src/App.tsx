import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import HomePage from '@/app/page';
import TvPlayerPage from '@/app/player/page';
import MobileRemotePage from '@/app/remote/page';
import { MotionProvider, PAGE_VARIANTS } from '@/components/MotionPrimitives';

export function App() {
  const [pathname, setPathname] = useState<string>(() => window.location.pathname || '/player');

  useEffect(() => {
    const syncPath = () => setPathname(window.location.pathname || '/');
    window.addEventListener('popstate', syncPath);
    return () => window.removeEventListener('popstate', syncPath);
  }, []);

  const routeKey = pathname.startsWith('/remote')
    ? 'remote'
    : pathname.startsWith('/player')
      ? 'player'
      : 'home';

  return (
    <MotionProvider>
      <AnimatePresence mode="wait">
        <motion.div
          key={routeKey}
          variants={PAGE_VARIANTS}
          initial="initial"
          animate="animate"
          exit="exit"
          className="min-h-dvh"
        >
          {routeKey === 'remote' ? (
            <MobileRemotePage />
          ) : routeKey === 'player' ? (
            <TvPlayerPage />
          ) : (
            <HomePage />
          )}
        </motion.div>
      </AnimatePresence>
    </MotionProvider>
  );
}
