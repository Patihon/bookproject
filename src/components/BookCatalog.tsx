import { BookOpen, Check, ChevronLeft, ChevronRight, Edit3, Eye, Library, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { t } from '../i18n';
import { availableCopies } from '../services/libraryStore';
import type { Book, Language, LibraryData } from '../types';
import { Modal } from './Modal';

export type BookDraft = Omit<Book, 'id'>;

interface BookCatalogProps {
  data: LibraryData;
  language: Language;
  isAdmin: boolean;
  onSave: (book: Book | null, draft: BookDraft) => boolean | void;
  onDelete: (book: Book) => void;
  onBorrow: (bookId: string) => void;
  notifyError: (message: string) => void;
  searchTerm: string;
  onSearchTermChange: (value: string) => void;
}

const blankDraft = (): BookDraft => ({ isbn: '', title: '', author: '', category: '', publisher: '', totalCopies: 1, cover: '' });
const palette = ['art-blue', 'art-coral', 'art-sage', 'art-violet', 'art-amber'];

export function BookCatalog({ data, language, isAdmin, onSave, onDelete, onBorrow, notifyError, searchTerm, onSearchTermChange }: BookCatalogProps) {
  const query = searchTerm;
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Book | null | undefined>(undefined);
  const [details, setDetails] = useState<Book | null>(null);
  const perPage = 8;
  const categories = [...new Set(data.books.map((book) => book.category).filter(Boolean))].sort();
  const filtered = useMemo(() => data.books.filter((book) => {
    const text = `${book.title} ${book.author} ${book.isbn} ${book.publisher}`.toLowerCase();
    return text.includes(query.toLowerCase()) && (!category || book.category === category);
  }), [category, data.books, query]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / perPage));
  const visible = filtered.slice((page - 1) * perPage, page * perPage);

  useEffect(() => setPage(1), [category, query]);

  const openNewBook = () => setEditing(null);
  const openEditBook = (book: Book) => setEditing(book);
  const closeForm = () => setEditing(undefined);

  return (
    <div className="page-content">
      <div className="page-heading">
        <div><div className="eyebrow">{isAdmin ? t(language, 'books') : t(language, 'catalog')}</div><h1>{isAdmin ? t(language, 'books') : t(language, 'catalog')}</h1><p>{t(language, 'catalogSub')}</p></div>
        {isAdmin && <button className="button button-primary" onClick={openNewBook}><Plus size={17} />{t(language, 'addBook')}</button>}
      </div>

      <div className="catalog-tools panel">
        <div className="search-field"><Search size={18} /><input aria-label={t(language, 'searchPlaceholder')} value={query} onChange={(event) => onSearchTermChange(event.target.value)} placeholder={t(language, 'searchPlaceholder')} /><button type="button" className="search-clear" onClick={() => onSearchTermChange('')} aria-label={t(language, 'clearSearch')}><X size={15} /></button></div>
        <label className="select-field"><Library size={17} /><select value={category} onChange={(event) => { setCategory(event.target.value); setPage(1); }}><option value="">{t(language, 'allCategories')}</option>{categories.map((item) => <option key={item}>{item}</option>)}</select></label>
        <div className="catalog-count">{filtered.length} {language === 'th' ? 'รายการ' : filtered.length === 1 ? 'title' : 'titles'}</div>
      </div>

      {visible.length ? <div className="book-grid">
        {visible.map((book, index) => {
          const copies = availableCopies(book, data.loans);
          const available = copies > 0;
          return <article className="catalog-book-card" key={book.id}>
            <button type="button" className={`book-art catalog-book-art ${palette[index % palette.length]}`} onClick={() => setDetails(book)} aria-label={`${t(language, 'details')}: ${book.title}`}>
              {book.cover ? <img src={book.cover} alt="" /> : <><span className="art-category">{book.category || (language === 'th' ? 'หนังสือ' : 'BOOK')}</span><BookOpen className="art-book-icon" size={27} /><strong>{book.title}</strong><small>{book.author}</small><i className="art-lines" /></>}
              <span className="art-overlay"><Eye size={16} /> {t(language, 'details')}</span>
            </button>
            <div className="catalog-book-info">
              <div className="book-info-top"><span className="category-chip">{book.category || t(language, 'books')}</span><span className={`stock-dot ${available ? 'in-stock' : 'out-stock'}`}><i />{available ? t(language, 'availableLabel') : t(language, 'unavailable')}</span></div>
              <h3 title={book.title}>{book.title}</h3>
              <p>{book.author}</p>
              <div className="book-card-bottom">
                <span className="book-copies"><BookOpen size={14} /> {copies}/{book.totalCopies} {t(language, 'booksCount')}</span>
                <div className="book-actions">
                  {isAdmin ? <>
                    <button className="small-icon-button" aria-label={t(language, 'editBook')} onClick={() => openEditBook(book)}><Edit3 size={15} /></button>
                    <button className="small-icon-button danger-hover" aria-label={t(language, 'delete')} onClick={() => onDelete(book)}><Trash2 size={15} /></button>
                  </> : <button className="button button-small button-outline" disabled={!available} onClick={() => onBorrow(book.id)}>{available ? t(language, 'borrow') : t(language, 'unavailable')}</button>}
                </div>
              </div>
            </div>
          </article>;
        })}
      </div> : <div className="empty-state panel"><span className="empty-icon"><BookOpen size={24} /></span><h3>{query || category ? t(language, 'noResults') : t(language, 'noBook')}</h3><p>{query || category ? t(language, 'clearSearch') : t(language, 'catalogSub')}</p>{(query || category) && <button className="button button-outline" onClick={() => { onSearchTermChange(''); setCategory(''); }}>{t(language, 'clearSearch')}</button>}</div>}

      {filtered.length > perPage && <div className="pagination">
        <span>{t(language, 'page')} {page} {t(language, 'of')} {pageCount}</span>
        <div><button className="pagination-button" disabled={page <= 1} aria-label={t(language, 'prev')} onClick={() => setPage((value) => value - 1)}><ChevronLeft size={17} /></button>{Array.from({ length: pageCount }, (_, index) => index + 1).slice(Math.max(0, page - 2), Math.min(pageCount, page + 1)).map((item) => <button className={`pagination-button ${page === item ? 'current' : ''}`} key={item} onClick={() => setPage(item)}>{item}</button>)}<button className="pagination-button" disabled={page >= pageCount} aria-label={t(language, 'next')} onClick={() => setPage((value) => value + 1)}><ChevronRight size={17} /></button></div>
      </div>}

      {editing !== undefined && <BookForm book={editing} language={language} onClose={closeForm} onSave={(draft) => { if (onSave(editing, draft) !== false) closeForm(); }} notifyError={notifyError} />}
      {details && <BookDetails book={details} language={language} available={availableCopies(details, data.loans)} onClose={() => setDetails(null)} onBorrow={() => { setDetails(null); onBorrow(details.id); }} isAdmin={isAdmin} onEdit={() => { setDetails(null); openEditBook(details); }} />}
    </div>
  );
}

interface BookFormProps {
  book: Book | null;
  language: Language;
  onClose: () => void;
  onSave: (draft: BookDraft) => void;
  notifyError: (message: string) => void;
}

function BookForm({ book, language, onClose, onSave, notifyError }: BookFormProps) {
  const [draft, setDraft] = useState<BookDraft>(book ? { ...book } : blankDraft());
  const update = (key: keyof BookDraft, value: string | number) => setDraft((current) => ({ ...current, [key]: value }));
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSave({ ...draft, title: draft.title.trim(), author: draft.author.trim(), isbn: draft.isbn.trim() });
  };
  const uploadCover = (file?: File) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { notifyError(t(language, 'maxUpload')); return; }
    if (!file.type.startsWith('image/')) { notifyError(language === 'th' ? 'กรุณาเลือกไฟล์รูปภาพ' : 'Please choose an image file'); return; }
    const reader = new FileReader();
    reader.onload = () => update('cover', String(reader.result));
    reader.onerror = () => notifyError(language === 'th' ? 'อ่านไฟล์รูปภาพไม่สำเร็จ' : 'Unable to read the image file');
    reader.readAsDataURL(file);
  };
  return <Modal title={book ? t(language, 'editBook') : t(language, 'addBook')} onClose={onClose} wide>
    <form className="form-grid" onSubmit={submit}>
      <label className="form-field form-full"><span>{t(language, 'title')} *</span><input required value={draft.title} onChange={(event) => update('title', event.target.value)} placeholder={language === 'th' ? 'กรอกชื่อหนังสือ' : 'Enter book title'} /></label>
      <label className="form-field"><span>{t(language, 'author')} *</span><input required value={draft.author} onChange={(event) => update('author', event.target.value)} /></label>
      <label className="form-field"><span>{t(language, 'isbn')} *</span><input required value={draft.isbn} onChange={(event) => update('isbn', event.target.value)} /></label>
      <label className="form-field"><span>{t(language, 'category')}</span><input value={draft.category} onChange={(event) => update('category', event.target.value)} list="book-categories" placeholder={t(language, 'selectCategory')} /><datalist id="book-categories"><option value="วรรณกรรม" /><option value="นิยาย" /><option value="จิตวิทยา" /><option value="การเงิน" /><option value="พัฒนาตนเอง" /></datalist></label>
      <label className="form-field"><span>{t(language, 'publisher')}</span><input value={draft.publisher} onChange={(event) => update('publisher', event.target.value)} /></label>
      <label className="form-field"><span>{t(language, 'copies')} *</span><input type="number" min="1" required value={draft.totalCopies} onChange={(event) => update('totalCopies', Math.max(1, Number(event.target.value)))} /></label>
      <div className="form-field"><span>{t(language, 'bookCover')}</span><div className="upload-row">
        {draft.cover ? <img className="cover-preview" src={draft.cover} alt="Book cover preview" /> : <span className="cover-placeholder"><BookOpen size={20} /></span>}
        <label className="button button-outline upload-button"><Upload size={15} />{t(language, 'chooseCover')}<input type="file" accept="image/*" onChange={(event) => uploadCover(event.target.files?.[0])} /></label>
        {draft.cover && <button type="button" className="small-icon-button" onClick={() => update('cover', '')}><X size={15} /></button>}
      </div><small>{t(language, 'coverHint')} · 2 MB</small></div>
      <div className="modal-actions form-full"><button type="button" className="button button-outline" onClick={onClose}>{t(language, 'cancel')}</button><button type="submit" className="button button-primary"><Check size={16} />{t(language, 'save')}</button></div>
    </form>
  </Modal>;
}

function BookDetails({ book, language, available, onClose, onBorrow, isAdmin, onEdit }: { book: Book; language: Language; available: number; onClose: () => void; onBorrow: () => void; isAdmin: boolean; onEdit: () => void }) {
  return <Modal title={t(language, 'details')} onClose={onClose}>
    <div className="book-detail">
      <div className={`book-art detail-art ${palette[(book.title.length + 2) % palette.length]}`}>{book.cover ? <img src={book.cover} alt="" /> : <><BookOpen size={30} /><strong>{book.title}</strong><small>{book.author}</small></>}</div>
      <span className="category-chip">{book.category || t(language, 'books')}</span>
      <h3>{book.title}</h3><p>{book.author}</p>
      <div className="detail-list"><div><span>{t(language, 'isbn')}</span><strong>{book.isbn}</strong></div><div><span>{t(language, 'publisher')}</span><strong>{book.publisher || '—'}</strong></div><div><span>{t(language, 'available')}</span><strong>{available} / {book.totalCopies}</strong></div></div>
      <div className="modal-actions">{isAdmin ? <button className="button button-primary" onClick={onEdit}><Edit3 size={16} />{t(language, 'editBook')}</button> : <button className="button button-primary" disabled={available < 1} onClick={onBorrow}><BookOpen size={16} />{t(language, 'borrowNow')}</button>}</div>
    </div>
  </Modal>;
}
