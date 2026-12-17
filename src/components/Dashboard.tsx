import { Activity, ArrowDownRight, ArrowUpRight, BookCopy, BookOpen, CalendarDays, Clock3, Library, UsersRound } from 'lucide-react';
import { useMemo } from 'react';
import { t } from '../i18n';
import { availableCopies, getFine } from '../services/libraryStore';
import type { AuthUser, Language, LibraryData, Page } from '../types';

interface DashboardProps {
  data: LibraryData;
  user: AuthUser;
  language: Language;
  onNavigate: (page: Page) => void;
  onBorrow: (bookId: string) => void;
}

const formatDate = (value: string, language: Language) =>
  new Intl.DateTimeFormat(language === 'th' ? 'th-TH' : 'en-US', { day: 'numeric', month: 'short' }).format(new Date(`${value}T00:00:00`));

export function Dashboard({ data, user, language, onNavigate, onBorrow }: DashboardProps) {
  const activeLoans = data.loans.filter((loan) => !loan.returnedAt);
  const overdueLoans = activeLoans.filter((loan) => getFine(loan) > 0);
  const totalCopies = data.books.reduce((sum, book) => sum + book.totalCopies, 0);
  const availableCount = data.books.reduce((sum, book) => sum + availableCopies(book, data.loans), 0);
  const myLoans = activeLoans.filter((loan) => loan.memberId === user.id);
  const myFine = data.loans.filter((loan) => loan.memberId === user.id).reduce((sum, loan) => sum + getFine(loan), 0);

  const chartData = useMemo(() => Array.from({ length: 6 }, (_, index) => {
    const date = new Date();
    date.setMonth(date.getMonth() - (5 - index));
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    const monthName = new Intl.DateTimeFormat(language === 'th' ? 'th-TH' : 'en-US', { month: 'short' }).format(date);
    return {
      month: monthName,
      loans: data.loans.filter((loan) => loan.borrowedAt.slice(0, 7) === monthKey).length,
    };
  }), [data.loans, language]);
  const chartMax = Math.max(4, ...chartData.map((item) => item.loans));

  const stats = user.role === 'admin'
    ? [
      { title: t(language, 'totalBooks'), value: totalCopies, suffix: t(language, 'booksCount'), icon: Library, color: 'blue', foot: `${data.books.length} ${language === 'th' ? 'รายการชื่อหนังสือ' : 'titles'}` },
      { title: t(language, 'borrowedBooks'), value: activeLoans.length, suffix: t(language, 'booksCount'), icon: BookCopy, color: 'violet', foot: `${totalCopies - availableCount} ${language === 'th' ? 'เล่มที่ถูกยืม' : 'copies checked out'}` },
      { title: t(language, 'availableBooks'), value: availableCount, suffix: t(language, 'booksCount'), icon: BookOpen, color: 'green', foot: `${Math.round(totalCopies ? availableCount / totalCopies * 100 : 0)}% ${language === 'th' ? 'ของคลังหนังสือ' : 'of collection'}` },
      { title: t(language, 'totalMembers'), value: data.members.filter((member) => member.role === 'user').length, suffix: language === 'th' ? 'คน' : 'people', icon: UsersRound, color: 'amber', foot: `${overdueLoans.length} ${language === 'th' ? 'รายการเกินกำหนด' : 'overdue loans'}` },
    ]
    : [
      { title: t(language, 'myLoans'), value: myLoans.length, suffix: language === 'th' ? 'เล่ม' : 'books', icon: BookCopy, color: 'blue', foot: `${language === 'th' ? 'ยืมได้อีก' : 'can borrow'} ${Math.max(0, 5 - myLoans.length)} ${language === 'th' ? 'เล่ม' : 'more'}` },
      { title: t(language, 'availableBooks'), value: availableCount, suffix: t(language, 'booksCount'), icon: BookOpen, color: 'green', foot: language === 'th' ? 'พร้อมให้คุณค้นหา' : 'ready to discover' },
      { title: t(language, 'overdueBooks'), value: overdueLoans.filter((loan) => loan.memberId === user.id).length, suffix: language === 'th' ? 'รายการ' : 'loans', icon: Clock3, color: 'rose', foot: `${t(language, 'totalFine')} ฿${myFine.toLocaleString()}` },
      { title: t(language, 'totalBooks'), value: totalCopies, suffix: t(language, 'booksCount'), icon: Library, color: 'violet', foot: `${data.books.length} ${language === 'th' ? 'ชื่อหนังสือให้เลือก' : 'titles to explore'}` },
    ];

  const latestLoans = [...data.loans].sort((a, b) => b.borrowedAt.localeCompare(a.borrowedAt)).slice(0, 5);
  const latestReturns = data.loans.filter((loan) => loan.returnedAt).sort((a, b) => (b.returnedAt ?? '').localeCompare(a.returnedAt ?? '')).slice(0, 4);
  const getBook = (id: string) => data.books.find((book) => book.id === id);
  const getMember = (id: string) => data.members.find((member) => member.id === id);

  return (
    <div className="page-content dashboard-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">{new Intl.DateTimeFormat(language === 'th' ? 'th-TH' : 'en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }).format(new Date())}</div>
          <h1>{t(language, 'welcome')}, {user.name.split(' ')[0]} <span className="wave">✦</span></h1>
          <p>{t(language, 'dashboardSub')}</p>
        </div>
        <button className="button button-primary" onClick={() => onNavigate(user.role === 'admin' ? 'circulation' : 'books')}>
          <BookOpen size={17} /> {user.role === 'admin' ? t(language, 'addLoan') : t(language, 'catalog')}
        </button>
      </div>

      <div className="stats-grid">
        {stats.map(({ title, value, suffix, icon: Icon, color, foot }, index) => (
          <article className={`stat-card stat-${color}`} key={title}>
            <div className="stat-top"><span className="stat-icon"><Icon size={19} /></span><span className="stat-trend">{index % 2 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}{language === 'th' ? 'อัปเดตวันนี้' : 'Updated today'}</span></div>
            <div className="stat-value">{value.toLocaleString()} <span>{suffix}</span></div>
            <div className="stat-title">{title}</div>
            <div className="stat-foot">{foot}</div>
          </article>
        ))}
      </div>

      <div className="dashboard-grid">
        <section className="panel chart-panel">
          <div className="section-heading">
            <div><h2>{t(language, 'monthlyLoans')}</h2><p>{language === 'th' ? 'ภาพรวมการยืมในช่วง 6 เดือนที่ผ่านมา' : 'Borrowing activity over the past 6 months'}</p></div>
            <span className="heading-icon"><Activity size={18} /></span>
          </div>
          <div className="chart-area" role="img" aria-label={t(language, 'monthlyLoans')}>
            <div className="chart-ylabels"><span>{chartMax}</span><span>{Math.round(chartMax * .75)}</span><span>{Math.round(chartMax * .5)}</span><span>{Math.round(chartMax * .25)}</span><span>0</span></div>
            <div className="bar-graph">
              <div className="chart-grid-lines"><i /><i /><i /><i /><i /></div>
              <div className="bar-columns">{chartData.map((item) => <div className="bar-column" key={item.month}>
                <div className="bar-track"><span className="bar-fill" title={`${item.loans} ${t(language, 'borrowedBooks')}`} style={{ height: `${item.loans ? Math.max(4, item.loans / chartMax * 100) : 0}%` }} /></div>
                <small>{item.month}</small>
              </div>)}</div>
            </div>
          </div>
          <div className="chart-foot"><span><i className="legend-dot" />{t(language, 'borrowedBooks')}</span><span>{language === 'th' ? 'แสดงข้อมูลจากประวัติการยืม' : 'Based on loan history'}</span></div>
        </section>

        <section className="panel popular-panel">
          <div className="section-heading">
            <div><h2>{user.role === 'admin' ? t(language, 'overdueBooks') : t(language, 'myLoans')}</h2><p>{user.role === 'admin' ? t(language, 'overdueNotice') : t(language, 'dueSoon')}</p></div>
            <span className="heading-icon"><Clock3 size={18} /></span>
          </div>
          {(user.role === 'admin' ? overdueLoans : myLoans).length === 0 ? (
            <div className="empty-compact"><span className="empty-icon"><CalendarDays size={20} /></span><p>{user.role === 'admin' ? t(language, 'noOverdue') : t(language, 'noLoans')}</p></div>
          ) : (
            <div className="compact-list">
              {(user.role === 'admin' ? overdueLoans : myLoans).slice(0, 5).map((loan) => {
                const book = getBook(loan.bookId);
                const member = getMember(loan.memberId);
                return <div className="compact-row" key={loan.id}>
                  <div className="mini-cover" style={{ '--cover-hue': `${(book?.title.length ?? 30) * 13 % 360}` } as React.CSSProperties}><BookOpen size={17} /></div>
                  <div className="compact-main"><strong>{book?.title ?? '—'}</strong><span>{user.role === 'admin' ? member?.name : `${t(language, 'dueDate')} ${formatDate(loan.dueAt, language)}`}</span></div>
                  <span className={`fine-chip ${getFine(loan) ? 'fine-due' : 'fine-ok'}`}>{getFine(loan) ? `฿${getFine(loan)}` : formatDate(loan.dueAt, language)}</span>
                </div>;
              })}
            </div>
          )}
          <button className="text-link" onClick={() => onNavigate(user.role === 'admin' ? 'circulation' : 'my-loans')}>{language === 'th' ? 'ดูรายการทั้งหมด' : 'View all'} <ArrowUpRight size={15} /></button>
        </section>
      </div>

      {user.role === 'admin' ? (
        <div className="dashboard-grid lower-grid">
          <section className="panel activity-panel">
            <div className="section-heading"><div><h2>{t(language, 'recentLoans')}</h2><p>{language === 'th' ? 'กิจกรรมการยืมที่เกิดขึ้นล่าสุด' : 'Latest book checkouts'}</p></div><button className="button button-quiet" onClick={() => onNavigate('circulation')}>{language === 'th' ? 'ดูทั้งหมด' : 'View all'}</button></div>
            {latestLoans.length ? <div className="table-scroll"><table><thead><tr><th>{t(language, 'title')}</th><th>{t(language, 'member')}</th><th>{t(language, 'borrowDate')}</th><th>{t(language, 'status')}</th></tr></thead><tbody>
              {latestLoans.map((loan) => <tr key={loan.id}><td><div className="table-book"><span className="table-book-icon"><BookOpen size={15} /></span><strong>{getBook(loan.bookId)?.title ?? '—'}</strong></div></td><td>{getMember(loan.memberId)?.name ?? '—'}</td><td>{formatDate(loan.borrowedAt, language)}</td><td><span className={`status-pill ${loan.returnedAt ? 'status-returned' : getFine(loan) ? 'status-overdue' : 'status-active'}`}>{loan.returnedAt ? t(language, 'returned') : getFine(loan) ? t(language, 'overdue') : t(language, 'onLoan')}</span></td></tr>)}
            </tbody></table></div> : <div className="empty-compact">{t(language, 'noLoans')}</div>}
          </section>
          <section className="panel returns-panel">
            <div className="section-heading"><div><h2>{t(language, 'recentReturns')}</h2><p>{language === 'th' ? 'หนังสือที่คืนแล้วล่าสุด' : 'Recently returned books'}</p></div><span className="heading-icon green-icon"><BookOpen size={18} /></span></div>
            {latestReturns.length ? <div className="return-list">{latestReturns.map((loan) => <div className="return-item" key={loan.id}><span className="return-check"><BookOpen size={16} /></span><div><strong>{getBook(loan.bookId)?.title ?? '—'}</strong><span>{getMember(loan.memberId)?.name ?? '—'}</span></div><time>{formatDate(loan.returnedAt!, language)}</time></div>)}</div> : <div className="empty-compact">{t(language, 'noLoans')}</div>}
          </section>
        </div>
      ) : (
        <section className="panel reader-picks">
          <div className="section-heading"><div><h2>{t(language, 'popularBooks')}</h2><p>{language === 'th' ? 'หนังสือที่ผู้อ่านกำลังชื่นชอบ' : 'Reader favorites from our collection'}</p></div><button className="button button-quiet" onClick={() => onNavigate('books')}>{language === 'th' ? 'เปิดคลังหนังสือ' : 'Explore catalog'}</button></div>
          <div className="mini-book-row">{data.books.slice(0, 5).map((book, index) => <button className="mini-book-card" key={book.id} onClick={() => onBorrow(book.id)}><div className={`book-art art-${index % 5}`}><span>{book.title.slice(0, 2)}</span><strong>{book.title}</strong><small>{book.author}</small></div><div className="mini-book-caption"><strong>{book.title}</strong><span>{book.category}</span></div></button>)}</div>
        </section>
      )}
    </div>
  );
}
