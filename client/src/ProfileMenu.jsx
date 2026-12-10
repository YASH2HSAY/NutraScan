import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from './AuthContext';
import ThemeToggle from './ThemeToggle';

export default function ProfileMenu() {
  const { email, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);                       // the whole menu, to detect outside clicks

  // Close when you click elsewhere or press Escape
  useEffect(() => {
    function onClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    function onKey(e) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {                                 // cleanup: remove the listeners
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const close = () => setOpen(false);

  return (
    <div className="menu" ref={ref}>
      <button className="avatar" onClick={() => setOpen(!open)}
              aria-label="Account menu" aria-expanded={open}>
        {email ? email[0].toUpperCase() : '?'}
      </button>
      {open && (
        <div className="menu-panel">
          <div className="menu-email">{email}</div>
          <Link to="/profile" onClick={close}>My health</Link>
          <Link to="/history" onClick={close}>History</Link>
          <div className="menu-row"><span>Theme</span><ThemeToggle /></div>
          <button className="menu-out" onClick={() => { close(); logout(); }}>Log out</button>
        </div>
      )}
    </div>
  );
}