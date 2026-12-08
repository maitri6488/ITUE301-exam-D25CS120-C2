import { Link, useLocation } from 'react-router-dom';
import { Activity, LogOut } from 'lucide-react';
import { useAuth } from '../AuthContext';

export default function NavBar() {
  const { user, role, logout } = useAuth();
  const { pathname } = useLocation();
  const links = role === 'doctor' ? [['/doctor', 'Doctor panel']] : [['/book', 'Book a visit'], ['/my-appointments', 'My appointments']];
  return <header className="topbar"><div className="shell nav">
    <Link to={user ? links[0][0] : '/'} className="brand"><span className="logo"><Activity size={21} /></span>MediSlot<span className="brand-dot">.</span></Link>
    {user && <><nav aria-label="Main navigation">{links.map(([path, label]) => <Link key={path} to={path} aria-current={pathname === path ? 'page' : undefined}>{label}</Link>)}</nav>
      <button className="quiet logout" onClick={logout}><LogOut size={17} /> Sign out</button></>}
  </div></header>;
}
