import { BookOpen, CalendarDays, Check, ChevronDown, Clock3, RotateCcw, Search, UserRound, X } from 'lucide-react';
import { useMemo, useState, type FocusEvent, type FormEvent, type ReactNode } from 'react';
import { t } from '../i18n';
import { availableCopies, getFine } from '../services/libraryStore';
import type { Language, LibraryData, Loan } from '../types';
import { Modal } from './Modal';

interface CirculationPageProps {
  data: LibraryData;
  language: Language;
  onCreate: (bookId: string, memberId: string, dueAt: string) => void;
  onReturn: (loan: Loan) => void;
}

const today = () => new Date().toISOString().slice(0, 10);
const twoWeeks = () => { const date = new Date(); date.setDate(date.getDate() + 14); return date.toISOString().slice(0, 10); };

export function CirculationPage({ data, language, onCreate, onReturn }: CirculationPageProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'borrowed' | 'returned'>('all');
  const [showForm, setShowForm] = useState(false);
  const [bookId, setBookId] = useState('');
  const [memberId, setMemberId] = useState('');
  const [dueAt, setDueAt] = useState(twoWeeks());
  const bookOptions = useMemo(() => data.books
    .filter((book) => availableCopies(book, data.loans) > 0)
    .map((book) => ({ id: book.id, label: book.title, detail: `${book.author} · ${availableCopies(book, data.loans)} ${t(language, 'available')}` })), [data.books, data.loans, language]);
  const memberOptions = useMemo(() => data.members
    .filter((member) => member.role === 'user')
    .map((member) => ({ id: member.id, label: member.name, detail: `${member.memberCode} · ${member.email}` })), [data.members]);

  const loans = useMemo(() => [...data.loans]
    .filter((loan) => filter === 'all' || (filter === 'borrowed' ? !loan.returnedAt : !!loan.returnedAt))
    .filter((loan) => {
      const book = data.books.find((item) => item.id === loan.bookId);
      const member = data.members.find((item) => item.id === loan.memberId);
      return `${book?.title ?? ''} ${book?.author ?? ''} ${member?.name ?? ''} ${member?.memberCode ?? ''}`.toLowerCase().includes(query.toLowerCase());
    })
    .sort((a, b) => b.borrowedAt.localeCompare(a.borrowedAt)), [data.books, data.loans, data.members, filter, query]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onCreate(bookId, memberId, dueAt);
    setShowForm(false);
    setBookId('');
    setMemberId('');
    setDueAt(twoWeeks());
  };

  return <div className="page-content">
    <div className="page-heading"><div><div className="eyebrow">{t(language, 'admin')}</div><h1>{t(language, 'circulation')}</h1><p>{language === 'th' ? 'ติดตามการยืม คืน และค่าปรับของสมาชิก' : 'Track member loans, returns and overdue fines'}</p></div><button className="button button-primary" onClick={() => setShowForm(true)}><BookOpen size={17} />{t(language, 'addLoan')}</button></div>
    <div className="circulation-stats">
      <div className="circulation-stat"><span className="circ-stat-icon blue-soft"><BookOpen size={18} /></span><div><strong>{data.loans.filter((loan) => !loan.returnedAt).length}</strong><span>{t(language, 'borrowedBooks')}</span></div></div>
      <div className="circulation-stat"><span className="circ-stat-icon red-soft"><Clock3 size={18} /></span><div><strong>{data.loans.filter((loan) => !loan.returnedAt && getFine(loan) > 0).length}</strong><span>{t(language, 'overdueBooks')}</span></div></div>
      <div className="circulation-stat"><span className="circ-stat-icon green-soft"><Check size={18} /></span><div><strong>{data.loans.filter((loan) => loan.returnedAt).length}</strong><span>{t(language, 'recentReturns')}</span></div></div>
    </div>
    <section className="panel data-panel">
      <div className="panel-toolbar"><div><h2>{language === 'th' ? 'รายการยืม-คืนทั้งหมด' : 'All transactions'}</h2><p>{loans.length} {language === 'th' ? 'รายการ' : 'records'}</p></div><div className="toolbar-controls">
        <label className="search-field compact-search"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={language === 'th' ? 'ค้นหาหนังสือหรือสมาชิก' : 'Search books or members'} /></label>
        <label className="filter-select"><select value={filter} onChange={(event) => setFilter(event.target.value as typeof filter)}><option value="all">{t(language, 'all')}</option><option value="borrowed">{t(language, 'onLoan')}</option><option value="returned">{t(language, 'returned')}</option></select><ChevronDown size={15} /></label>
      </div></div>
      {loans.length ? <div className="table-scroll"><table className="transactions-table"><thead><tr><th>{t(language, 'bookDetails')}</th><th>{t(language, 'member')}</th><th>{t(language, 'borrowDate')}</th><th>{t(language, 'dueDate')}</th><th>{t(language, 'status')}</th><th>{t(language, 'fine')}</th><th>{t(language, 'actions')}</th></tr></thead><tbody>
        {loans.map((loan) => {
          const book = data.books.find((item) => item.id === loan.bookId);
          const member = data.members.find((item) => item.id === loan.memberId);
          const fine = getFine(loan);
          return <tr key={loan.id}>
            <td><div className="table-book"><span className="table-book-icon"><BookOpen size={15} /></span><div className="table-book-copy"><strong>{book?.title ?? '—'}</strong><span>{book?.author}</span></div></div></td>
            <td><div className="member-cell"><span className="avatar tiny-avatar">{member?.name.charAt(0) ?? '?'}</span><div><strong>{member?.name ?? '—'}</strong><span>{member?.memberCode}</span></div></div></td>
            <td>{new Intl.DateTimeFormat(language === 'th' ? 'th-TH' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${loan.borrowedAt}T00:00:00`))}</td>
            <td>{new Intl.DateTimeFormat(language === 'th' ? 'th-TH' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${loan.dueAt}T00:00:00`))}</td>
            <td><span className={`status-pill ${loan.returnedAt ? 'status-returned' : fine ? 'status-overdue' : 'status-active'}`}>{loan.returnedAt ? t(language, 'returned') : fine ? t(language, 'overdue') : t(language, 'onLoan')}</span></td>
            <td><span className={fine ? 'fine-amount' : 'fine-zero'}>{fine ? `฿${fine.toLocaleString()}` : '—'}</span></td>
            <td>{loan.returnedAt ? <span className="returned-date">{t(language, 'returnDate')} {loan.returnedAt}</span> : <button className="button button-return" onClick={() => onReturn(loan)}><RotateCcw size={14} />{t(language, 'return')}</button>}</td>
          </tr>;
        })}
      </tbody></table></div> : <div className="empty-compact"><span className="empty-icon"><BookOpen size={20} /></span><p>{t(language, 'noResults')}</p></div>}
    </section>
    {showForm && <Modal title={t(language, 'addLoan')} onClose={() => setShowForm(false)}>
      <form className="form-grid single-form" onSubmit={submit}>
        <SearchableSelect label={t(language, 'selectBook')} placeholder={t(language, 'searchPlaceholder')} icon={<BookOpen size={16} />} options={bookOptions} value={bookId} onChange={setBookId} emptyMessage={language === 'th' ? 'ไม่พบหนังสือที่พร้อมให้ยืม' : 'No available books found'} />
        <SearchableSelect label={t(language, 'selectMember')} placeholder={t(language, 'searchMembers')} icon={<UserRound size={16} />} options={memberOptions} value={memberId} onChange={setMemberId} emptyMessage={t(language, 'noResults')} />
        <label className="form-field"><span>{t(language, 'borrowDate')}</span><div className="input-icon"><CalendarDays size={16} /><input type="date" value={today()} readOnly /></div></label>
        <label className="form-field"><span>{t(language, 'dueDate')} *</span><div className="input-icon"><CalendarDays size={16} /><input required type="date" min={twoWeeks()} value={dueAt} onChange={(event) => setDueAt(event.target.value)} /></div></label>
        <p className="form-hint">{language === 'th' ? `ค่าปรับเมื่อเกินกำหนด ${'฿'}${5} ${t(language, 'perDay')}` : `Late return fee: ฿5 per day`}</p>
        <div className="modal-actions form-full"><button type="button" className="button button-outline" onClick={() => setShowForm(false)}>{t(language, 'cancel')}</button><button className="button button-primary" type="submit"><BookOpen size={16} />{t(language, 'borrow')}</button></div>
      </form>
    </Modal>}
  </div>;
}

interface SearchOption { id: string; label: string; detail: string }

function SearchableSelect({ label, placeholder, icon, options, value, onChange, emptyMessage }: {
  label: string;
  placeholder: string;
  icon: ReactNode;
  options: SearchOption[];
  value: string;
  onChange: (value: string) => void;
  emptyMessage: string;
}) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const selected = options.find((option) => option.id === value);
  const filtered = options.filter((option) => `${option.label} ${option.detail}`.toLowerCase().includes(query.toLowerCase()));
  const blur = (_event: FocusEvent<HTMLInputElement>) => window.setTimeout(() => setOpen(false), 120);

  return <div className="form-field">
    <span>{label} *</span>
    <div className="searchable-select">
      <div className="searchable-input">{icon}<input required value={editing ? query : selected?.label ?? ''} placeholder={placeholder} onFocus={() => { setEditing(true); setQuery(''); setOpen(true); onChange(''); }} onClick={() => { if (!open) { setEditing(true); setQuery(''); setOpen(true); onChange(''); } }} onBlur={blur} onChange={(event) => { setQuery(event.target.value); setOpen(true); onChange(''); }} /><button type="button" className="search-clear" aria-label="Clear selection" onMouseDown={(event) => event.preventDefault()} onClick={() => { setQuery(''); setEditing(true); setOpen(true); onChange(''); }}><X size={14} /></button></div>
      {open && <div className="searchable-options">{filtered.length ? filtered.slice(0, 7).map((option) => <button type="button" key={option.id} className="searchable-option" onMouseDown={(event) => event.preventDefault()} onClick={() => { onChange(option.id); setQuery(option.label); setEditing(false); setOpen(false); }}><span>{option.label}</span><small>{option.detail}</small></button>) : <div className="searchable-empty">{emptyMessage}</div>}</div>}
    </div>
  </div>;
}
