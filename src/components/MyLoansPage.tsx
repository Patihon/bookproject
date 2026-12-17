import { AlertCircle, BookOpen, CalendarClock, Clock3, RotateCcw, WalletCards } from 'lucide-react';
import { useState } from 'react';
import { t } from '../i18n';
import { getFine } from '../services/libraryStore';
import type { Language, LibraryData, Loan, Page } from '../types';

interface MyLoansPageProps {
  data: LibraryData;
  memberId: string;
  language: Language;
  page: Page;
  onReturn: (loan: Loan) => void;
}

const dateLabel = (date: string, language: Language) =>
  new Intl.DateTimeFormat(language === 'th' ? 'th-TH' : 'en-US', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${date}T00:00:00`));

export function MyLoansPage({ data, memberId, language, page, onReturn }: MyLoansPageProps) {
  const [filter, setFilter] = useState<'all' | 'active' | 'returned'>(
    page === 'history' ? 'returned' : 'active',
  );
  const loans = [...data.loans].filter((loan) => loan.memberId === memberId)
    .filter((loan) => filter === 'all' || (filter === 'active' ? !loan.returnedAt : !!loan.returnedAt))
    .sort((a, b) => b.borrowedAt.localeCompare(a.borrowedAt));
  const outstanding = data.loans.filter((loan) => loan.memberId === memberId).reduce((sum, loan) => sum + getFine(loan), 0);

  return <div className="page-content">
    <div className="page-heading"><div><div className="eyebrow">{t(language, 'user')}</div><h1>{page === 'history' ? t(language, 'history') : t(language, 'myLoans')}</h1><p>{language === 'th' ? 'ติดตามหนังสือที่ยืม กำหนดคืน และค่าปรับของคุณ' : 'Keep track of your borrowed books, due dates and fines'}</p></div></div>
    <div className="loan-overview">
      <div className="loan-overview-card"><span className="circ-stat-icon blue-soft"><BookOpen size={19} /></span><div><strong>{data.loans.filter((loan) => loan.memberId === memberId && !loan.returnedAt).length}</strong><span>{t(language, 'onLoan')}</span></div></div>
      <div className="loan-overview-card"><span className={`circ-stat-icon ${outstanding ? 'red-soft' : 'green-soft'}`}><WalletCards size={19} /></span><div><strong>฿{outstanding.toLocaleString()}</strong><span>{t(language, 'totalFine')}</span></div></div>
    </div>
    <section className="panel data-panel">
      <div className="panel-toolbar"><div><h2>{language === 'th' ? 'รายการของฉัน' : 'My borrowing activity'}</h2><p>{loans.length} {language === 'th' ? 'รายการ' : 'records'}</p></div>
        <div className="segmented-control">{(['active', 'returned', 'all'] as const).map((value) => <button key={value} className={filter === value ? 'selected' : ''} onClick={() => setFilter(value)}>{value === 'active' ? t(language, 'onLoan') : value === 'returned' ? t(language, 'returned') : t(language, 'all')}</button>)}</div>
      </div>
      {loans.length ? <div className="my-loan-list">{loans.map((loan, index) => {
        const book = data.books.find((item) => item.id === loan.bookId);
        const fine = getFine(loan);
        return <article className="my-loan-card" key={loan.id}>
          <div className={`book-art loan-art art-${index % 5}`}>{book?.cover ? <img src={book.cover} alt="" /> : <><BookOpen size={24} /><strong>{book?.title}</strong></>}</div>
          <div className="my-loan-info"><span className="category-chip">{book?.category}</span><h3>{book?.title ?? '—'}</h3><p>{book?.author}</p><div className="loan-dates"><span><CalendarClock size={14} />{t(language, 'borrowDate')}: {dateLabel(loan.borrowedAt, language)}</span><span className={fine ? 'overdue-text' : ''}><Clock3 size={14} />{loan.returnedAt ? `${t(language, 'returnDate')}: ${dateLabel(loan.returnedAt, language)}` : `${t(language, 'dueDate')}: ${dateLabel(loan.dueAt, language)}`}</span></div></div>
          <div className="my-loan-end"><span className={`status-pill ${loan.returnedAt ? 'status-returned' : fine ? 'status-overdue' : 'status-active'}`}>{loan.returnedAt ? t(language, 'returned') : fine ? t(language, 'overdue') : t(language, 'onLoan')}</span>{fine > 0 && <span className="fine-amount"><AlertCircle size={14} /> ฿{fine.toLocaleString()}</span>}{!loan.returnedAt && <button className="button button-return" onClick={() => onReturn(loan)}><RotateCcw size={14} />{t(language, 'return')}</button>}</div>
        </article>;
      })}</div> : <div className="empty-state"><span className="empty-icon"><BookOpen size={24} /></span><h3>{t(language, 'noLoans')}</h3><p>{language === 'th' ? 'ค้นหาหนังสือที่น่าสนใจแล้วเริ่มอ่านได้เลย' : 'Explore the catalog to find your next read'}</p></div>}
    </section>
  </div>;
}
