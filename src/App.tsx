import { Bell, BookOpen, ChevronDown, Globe2, Menu, Search, Settings2, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { localizeError, t } from './i18n';
import { AuthPage } from './components/AuthPage';
import { BookCatalog, type BookDraft } from './components/BookCatalog';
import { CirculationPage } from './components/CirculationPage';
import { Dashboard } from './components/Dashboard';
import { MembersPage, type MemberDraft } from './components/MembersPage';
import { Modal } from './components/Modal';
import { MyLoansPage } from './components/MyLoansPage';
import { Sidebar } from './components/Sidebar';
import { Toasts, type ToastKind, type ToastMessage } from './components/Toast';
import { getFine, getSession, loadLibraryData, nextMemberCode, requestLoan, returnLoan, saveLibraryData, signIn, signOut, signUp } from './services/libraryStore';
import type { AuthUser, Book, Language, LibraryData, Loan, Member, Page } from './types';
import './styles.css';

function App() {
  const [data, setData] = useState<LibraryData>(() => loadLibraryData());
  const [user, setUser] = useState<AuthUser | null>(() => {
    const saved = getSession();
    return saved && dataHasMember(loadLibraryData(), saved.id) ? saved : null;
  });
  const [page, setPage] = useState<Page>('dashboard');
  const [language, setLanguage] = useState<Language>(() => localStorage.getItem('book-orbit-language') === 'en' ? 'en' : 'th');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [accountOpen, setAccountOpen] = useState(false);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [pendingBook, setPendingBook] = useState<Book | null>(null);
  const [dueDate, setDueDate] = useState(defaultDueDate());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [saving, setSaving] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      saveLibraryData(data);
    } catch (error) {
      console.error('Unable to persist library changes.', error);
      notify(language === 'th' ? 'บันทึกข้อมูลไม่สำเร็จ พื้นที่จัดเก็บอาจเต็ม' : 'Unable to save changes. Browser storage may be full.', 'error');
    }
  }, [data]);

  useEffect(() => {
    localStorage.setItem('book-orbit-language', language);
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  const activeLoans = useMemo(() => data.loans.filter((loan) => !loan.returnedAt), [data.loans]);
  const overdueLoans = useMemo(() => activeLoans.filter((loan) => getFine(loan) > 0), [activeLoans]);
  const visibleOverdueLoans = useMemo(
    () => user?.role === 'admin' ? overdueLoans : overdueLoans.filter((loan) => loan.memberId === user?.id),
    [overdueLoans, user],
  );
  const allowedPages: Page[] = user?.role === 'admin'
    ? ['dashboard', 'books', 'circulation', 'members']
    : ['dashboard', 'books', 'my-loans', 'history'];

  function notify(text: string, kind: ToastKind = 'success') {
    const id = crypto.randomUUID();
    setToasts((items) => [...items, { id, kind, text }]);
    window.setTimeout(() => setToasts((items) => items.filter((item) => item.id !== id)), 4300);
  }

  function navigate(target: Page) {
    if (!user || !allowedPages.includes(target)) {
      notify(language === 'th' ? 'คุณไม่มีสิทธิ์เข้าถึงหน้านี้' : 'You do not have permission to access this page.', 'error');
      return;
    }
    setPage(target);
    setSidebarOpen(false);
    setSearchOpen(false);
    if (target !== 'books') setSearchTerm('');
  }

  function handleSignIn(email: string, password: string): AuthUser {
    const signedIn = signIn(data, email, password);
    setUser(signedIn);
    setPage('dashboard');
    notify(t(language, 'loginSuccess'));
    return signedIn;
  }

  function handleSignUp(name: string, email: string, phone: string, password: string): AuthUser {
    const result = signUp(data, name, email, phone, password);
    setData(result.data);
    setUser(result.user);
    setPage('dashboard');
    notify(t(language, 'signupSuccess'));
    return result.user;
  }

  function handleLogout() {
    signOut();
    setUser(null);
    setPage('dashboard');
    setSidebarOpen(false);
  }

  function saveBook(existing: Book | null, draft: BookDraft): boolean {
    const isbn = draft.isbn.trim().toLowerCase();
    if (data.books.some((book) => book.isbn.toLowerCase() === isbn && book.id !== existing?.id)) {
      notify(language === 'th' ? 'รหัส ISBN นี้มีอยู่ในระบบแล้ว' : 'This ISBN already exists.', 'error');
      return false;
    }
    const activeCount = existing ? activeLoans.filter((loan) => loan.bookId === existing.id).length : 0;
    if (draft.totalCopies < activeCount) {
      notify(language === 'th' ? `จำนวนเล่มต้องไม่น้อยกว่าจำนวนที่กำลังถูกยืม (${activeCount} เล่ม)` : `Total copies cannot be less than the ${activeCount} currently on loan.`, 'error');
      return false;
    }
    const book: Book = { ...draft, id: existing?.id ?? crypto.randomUUID() };
    setData((current) => ({ ...current, books: existing ? current.books.map((item) => item.id === existing.id ? book : item) : [book, ...current.books] }));
    notify(t(language, 'saveSuccess'));
    return true;
  }

  function deleteBook(book: Book) {
    if (activeLoans.some((loan) => loan.bookId === book.id)) {
      notify(t(language, 'deleteBookWithLoans'), 'error');
      return;
    }
    if (!window.confirm(`${t(language, 'deleteConfirm')}\n${book.title}`)) return;
    setData((current) => ({ ...current, books: current.books.filter((item) => item.id !== book.id) }));
    notify(t(language, 'deleteSuccess'));
  }

  function saveMember(existing: Member | null, draft: MemberDraft): boolean {
    const email = draft.email.trim().toLowerCase();
    if (data.members.some((member) => member.email.toLowerCase() === email && member.id !== existing?.id)) {
      notify(language === 'th' ? 'อีเมลนี้ถูกใช้งานแล้ว' : 'This email is already in use.', 'error');
      return false;
    }
    const member: Member = {
      ...draft,
      id: existing?.id ?? crypto.randomUUID(),
      memberCode: existing?.memberCode ?? nextMemberCode(data.members),
    };
    setData((current) => ({ ...current, members: existing ? current.members.map((item) => item.id === existing.id ? member : item) : [member, ...current.members] }));
    if (user?.id === member.id) {
      const updatedUser = { id: member.id, name: member.name, email: member.email, role: member.role };
      setUser(updatedUser);
      localStorage.setItem('book-orbit-session-v1', JSON.stringify(updatedUser));
    }
    notify(t(language, 'saveSuccess'));
    return true;
  }

  function deleteMember(member: Member) {
    if (activeLoans.some((loan) => loan.memberId === member.id)) {
      notify(t(language, 'deleteMemberWithLoans'), 'error');
      return;
    }
    if (!window.confirm(`${t(language, 'deleteConfirm')}\n${member.name}`)) return;
    setData((current) => ({ ...current, members: current.members.filter((item) => item.id !== member.id) }));
    notify(t(language, 'deleteSuccess'));
  }

  function openBorrow(bookId: string) {
    const book = data.books.find((item) => item.id === bookId);
    if (!book) return;
    setPendingBook(book);
    setDueDate(defaultDueDate());
  }

  function confirmBorrow() {
    if (!user || !pendingBook) return;
    try {
      const updated = requestLoan(data, pendingBook.id, user.id, dueDate);
      setData(updated);
      setPendingBook(null);
      notify(t(language, 'borrowSuccess'));
    } catch (error) {
      notify(localizeError(error instanceof Error ? error.message : 'เกิดข้อผิดพลาด', language), 'error');
    }
  }

  function createStaffLoan(bookId: string, memberId: string, date: string) {
    try {
      const updated = requestLoan(data, bookId, memberId, date);
      setData(updated);
      notify(t(language, 'borrowSuccess'));
    } catch (error) {
      notify(localizeError(error instanceof Error ? error.message : 'เกิดข้อผิดพลาด', language), 'error');
    }
  }

  function completeReturn(loan: Loan) {
    try {
      setData((current) => returnLoan(current, loan.id));
      notify(t(language, 'returnSuccess'));
    } catch (error) {
      notify(localizeError(error instanceof Error ? error.message : 'เกิดข้อผิดพลาด', language), 'error');
    }
  }

  const memberLoanCounts = data.members.reduce<Record<string, number>>((result, member) => {
    result[member.id] = activeLoans.filter((loan) => loan.memberId === member.id).length;
    return result;
  }, {});

  if (!user) {
    return <>
      <AuthPage language={language} onLanguageChange={setLanguage} onSignIn={handleSignIn} onSignUp={handleSignUp} onError={(message) => notify(message, 'error')} />
      <Toasts messages={toasts} onDismiss={(id) => setToasts((items) => items.filter((item) => item.id !== id))} />
    </>;
  }

  return <div className="app-shell">
    <Sidebar user={user} language={language} page={page} open={sidebarOpen} onNavigate={navigate} onClose={() => setSidebarOpen(false)} onLogout={handleLogout} />
    <main className="main-area">
      <header className="topbar">
        <div className="topbar-left"><button className="icon-button mobile-menu" aria-label="Open menu" onClick={() => setSidebarOpen(true)}><Menu size={20} /></button><div className="breadcrumb"><span>{t(language, 'app')}</span><b>/</b><strong>{t(language, page === 'my-loans' ? 'myLoans' : page)}</strong></div></div>
        <div className="topbar-actions">
          {searchOpen ? <div role="search" className="top-search expanded-search"><Search size={17} /><input ref={searchRef} aria-label={t(language, 'search')} value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && navigate('books')} placeholder={t(language, 'search')} /><button className="icon-button" aria-label="Close search" onClick={() => { setSearchOpen(false); setSearchTerm(''); }}><X size={16} /></button></div> : <button className="top-search" onClick={() => setSearchOpen(true)}><Search size={17} /><span>{t(language, 'search')}</span><kbd>⌘ K</kbd></button>}
          <div className="topbar-divider" />
          <div className="popover-anchor"><button className={`icon-button notification-button ${noticeOpen ? 'icon-active' : ''}`} aria-label={t(language, 'notifications')} onClick={() => { setNoticeOpen((open) => !open); setAccountOpen(false); }}><Bell size={18} />{visibleOverdueLoans.length > 0 && <i className="notification-badge">{visibleOverdueLoans.length}</i>}</button>
            {noticeOpen && <div className="popover notice-popover"><div className="popover-title"><strong>{t(language, 'notifications')}</strong><span>{visibleOverdueLoans.length}</span></div>{visibleOverdueLoans.length ? visibleOverdueLoans.slice(0, 5).map((loan) => <div className="notice-item" key={loan.id}><span className="notice-icon"><Bell size={15} /></span><div><strong>{data.books.find((book) => book.id === loan.bookId)?.title}</strong><span>{user.role === 'admin' ? `${data.members.find((member) => member.id === loan.memberId)?.name} · ` : ''}฿{getFine(loan)}</span></div></div>) : <div className="popover-empty">{language === 'th' ? 'ไม่มีการแจ้งเตือนใหม่' : 'You are all caught up.'}</div>}<button className="popover-link" onClick={() => { setNoticeOpen(false); navigate(user.role === 'admin' ? 'circulation' : 'my-loans'); }}>{language === 'th' ? 'ตรวจสอบรายการยืม' : 'Review loans'}</button></div>}
          </div>
          <label className="language-control"><Globe2 size={16} /><select value={language} aria-label={t(language, 'language')} onChange={(event) => setLanguage(event.target.value as Language)}><option value="th">TH</option><option value="en">EN</option></select><ChevronDown size={12} /></label>
          <div className="topbar-divider account-divider" />
          <div className="popover-anchor"><button className="top-profile" onClick={() => { setAccountOpen((open) => !open); setNoticeOpen(false); }}><span className="avatar">{user.name.trim().charAt(0).toUpperCase()}</span><span className="top-profile-copy"><strong>{user.name}</strong><small>{t(language, user.role)}</small></span><ChevronDown size={15} /></button>
            {accountOpen && <div className="popover account-popover"><div className="account-popover-heading"><span className="avatar">{user.name.trim().charAt(0).toUpperCase()}</span><div><strong>{user.name}</strong><small>{user.email}</small></div></div><div className="account-role"><Settings2 size={15} />{t(language, user.role)}</div><button className="popover-link logout-link" onClick={() => { setAccountOpen(false); handleLogout(); }}>{t(language, 'logout')}</button></div>}
          </div>
        </div>
      </header>

      <div className="content-scroll" onClick={() => { if (accountOpen) setAccountOpen(false); if (noticeOpen) setNoticeOpen(false); }}>
        {page === 'dashboard' && <Dashboard data={data} user={user} language={language} onNavigate={navigate} onBorrow={openBorrow} />}
        {page === 'books' && <BookCatalog data={data} language={language} isAdmin={user.role === 'admin'} onSave={saveBook} onDelete={deleteBook} onBorrow={openBorrow} notifyError={(message) => notify(message, 'error')} searchTerm={searchTerm} onSearchTermChange={setSearchTerm} />}
        {page === 'circulation' && user.role === 'admin' && <CirculationPage data={data} language={language} onCreate={createStaffLoan} onReturn={completeReturn} />}
        {page === 'members' && user.role === 'admin' && <MembersPage members={data.members} language={language} loanCounts={memberLoanCounts} onSave={saveMember} onDelete={deleteMember} />}
        {(page === 'my-loans' || page === 'history') && user.role === 'user' && <MyLoansPage data={data} memberId={user.id} language={language} page={page} onReturn={completeReturn} />}
      </div>
    </main>
    {pendingBook && <Modal title={t(language, 'borrowNow')} onClose={() => setPendingBook(null)}>
      <div className="borrow-confirm">
        <div className="borrow-book-summary"><span className="table-book-icon"><BookOpen size={18} /></span><div><strong>{pendingBook.title}</strong><span>{pendingBook.author}</span></div></div>
        <p>{language === 'th' ? 'กำหนดวันที่ต้องการคืนหนังสือ' : 'Choose when you plan to return this book.'}</p>
        <label className="form-field"><span>{t(language, 'dueDate')}</span><input type="date" min={defaultDueDate()} value={dueDate} onChange={(event) => setDueDate(event.target.value)} /></label>
        <div className="form-hint">{language === 'th' ? 'ยืมได้สูงสุด 5 เล่ม · ค่าปรับคืนช้า ฿5 ต่อวัน' : 'Up to 5 active loans · Late fee ฿5 per day'}</div>
        <div className="modal-actions"><button className="button button-outline" onClick={() => setPendingBook(null)}>{t(language, 'cancel')}</button><button className="button button-primary" disabled={saving} onClick={() => { setSaving(true); confirmBorrow(); setSaving(false); }}>{t(language, 'borrowNow')}</button></div>
      </div>
    </Modal>}
    <Toasts messages={toasts} onDismiss={(id) => setToasts((items) => items.filter((item) => item.id !== id))} />
  </div>;
}

function dataHasMember(data: LibraryData, memberId: string): boolean {
  return data.members.some((member) => member.id === memberId);
}

function defaultDueDate(): string {
  const date = new Date();
  date.setDate(date.getDate() + 14);
  return date.toISOString().slice(0, 10);
}

export default App;
