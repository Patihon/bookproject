import { BookMarked, BookOpen, ChartNoAxesCombined, Clock3, LayoutDashboard, LibraryBig, LogOut, UsersRound, X } from 'lucide-react';
import type { AuthUser, Language, Page, Role } from '../types';
import { t } from '../i18n';

interface SidebarProps {
  user: AuthUser;
  language: Language;
  page: Page;
  open: boolean;
  onNavigate: (page: Page) => void;
  onClose: () => void;
  onLogout: () => void;
}

const adminItems = [
  { page: 'dashboard' as const, icon: LayoutDashboard, key: 'dashboard' as const },
  { page: 'books' as const, icon: BookOpen, key: 'books' as const },
  { page: 'circulation' as const, icon: BookMarked, key: 'circulation' as const },
  { page: 'members' as const, icon: UsersRound, key: 'members' as const },
];

const userItems = [
  { page: 'dashboard' as const, icon: LayoutDashboard, key: 'dashboard' as const },
  { page: 'books' as const, icon: LibraryBig, key: 'books' as const },
  { page: 'my-loans' as const, icon: BookMarked, key: 'myLoans' as const },
  { page: 'history' as const, icon: Clock3, key: 'history' as const },
];

export function Sidebar({ user, language, page, open, onNavigate, onClose, onLogout }: SidebarProps) {
  const items = user.role === ('admin' satisfies Role) ? adminItems : userItems;
  return (
    <>
      <div className={`sidebar-scrim ${open ? 'visible' : ''}`} onClick={onClose} />
      <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
        <div className="brand-row">
          <span className="brand-mark"><LibraryBig size={20} /></span>
          <span className="brand-name">{t(language, 'app')}<small>{t(language, 'tagline')}</small></span>
          <button className="icon-button sidebar-close" aria-label="Close menu" onClick={onClose}><X size={19} /></button>
        </div>
        <div className="sidebar-section-label">{user.role === 'admin' ? t(language, 'admin') : t(language, 'user')}</div>
        <nav className="side-nav">
          {items.map(({ page: target, icon: Icon, key }) => (
            <button key={target} className={`nav-item ${page === target ? 'active' : ''}`} onClick={() => onNavigate(target)}>
              <Icon size={18} strokeWidth={1.8} /><span>{t(language, key)}</span>
              {target === 'circulation' && <span className="nav-dot" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="profile-card">
            <div className="avatar">{user.name.trim().charAt(0).toUpperCase()}</div>
            <div className="profile-info"><strong>{user.name}</strong><span>{t(language, user.role)}</span></div>
          </div>
          <button className="nav-item logout-item" onClick={onLogout}><LogOut size={18} /><span>{t(language, 'logout')}</span></button>
          <div className="sidebar-footnote"><ChartNoAxesCombined size={14} /> Book Orbit Library</div>
        </div>
      </aside>
    </>
  );
}
