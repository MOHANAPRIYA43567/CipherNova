import { useEffect, useState } from 'react';
import { toast } from 'sonner';

export default function ScreenshotPrevention() {
  const [blurred, setBlurred] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'PrintScreen') {
        e.preventDefault();
        toast.error('⚠️ Screenshots are disabled for security reasons', { duration: 3000 });
      }
      if (e.metaKey && e.shiftKey && ['3', '4', '5'].includes(e.key)) {
        e.preventDefault();
        toast.error('⚠️ Screenshots are disabled for security reasons', { duration: 3000 });
      }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        toast.error('⚠️ Screenshots are disabled for security reasons', { duration: 3000 });
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        document.body.style.filter = 'blur(30px)';
        setBlurred(true);
      } else {
        // Keep blur briefly on return to catch screenshot tools
        setTimeout(() => {
          document.body.style.filter = '';
          setBlurred(false);
          toast.warning('🔒 Content protection active — screen capture is monitored', { duration: 2000 });
        }, 500);
      }
    };

    // Mobile: detect multi-touch (often used with power+volume screenshot combos)
    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length >= 3) {
        document.body.style.filter = 'blur(30px)';
        setBlurred(true);
        toast.error('⚠️ Screenshot attempt detected', { duration: 3000 });
        setTimeout(() => {
          document.body.style.filter = '';
          setBlurred(false);
        }, 2000);
      }
    };

    // iOS/Android: blur on pagehide (triggered before screenshot on some devices)
    const handlePageHide = () => {
      document.body.style.filter = 'blur(30px)';
    };
    const handlePageShow = () => {
      setTimeout(() => {
        document.body.style.filter = '';
      }, 300);
    };

    // Blur on window blur (app switcher, screenshot tools)
    const handleWindowBlur = () => {
      document.body.style.filter = 'blur(30px)';
      setBlurred(true);
    };
    const handleWindowFocus = () => {
      setTimeout(() => {
        document.body.style.filter = '';
        setBlurred(false);
      }, 300);
    };

    document.addEventListener('keydown', handleKeyDown, { capture: true });
    document.addEventListener('keyup', (e) => {
      if (e.key === 'PrintScreen') {
        navigator.clipboard.writeText('').catch(() => {});
        toast.error('⚠️ Screenshot attempt blocked — clipboard cleared', { duration: 3000 });
      }
    }, { capture: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('pageshow', handlePageShow);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('focus', handleWindowFocus);

    // Prevent context menu (long-press save on mobile)
    const preventContext = (e: Event) => {
      e.preventDefault();
      return false;
    };
    document.addEventListener('contextmenu', preventContext);

    return () => {
      document.removeEventListener('keydown', handleKeyDown, { capture: true });
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('pageshow', handlePageShow);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('focus', handleWindowFocus);
      document.removeEventListener('contextmenu', preventContext);
      document.body.style.filter = '';
    };
  }, []);

  return null;
}
