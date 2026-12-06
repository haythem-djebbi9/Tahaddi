import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/** Every new screen (page or menu tab) opens at the top; links with #anchor scroll themselves. */
export function ScrollToTop() {
  const { pathname, search, hash } = useLocation();
  const tab = new URLSearchParams(search).get('tab');
  useEffect(() => { if (!hash) window.scrollTo(0, 0); }, [pathname, tab]);
  return null;
}
