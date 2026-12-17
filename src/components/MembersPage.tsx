import { AtSign, ChevronLeft, ChevronRight, Edit3, Mail, Phone, Plus, Search, Trash2, UserRound, UsersRound } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { t } from '../i18n';
import type { Language, Member } from '../types';
import { Modal } from './Modal';

export type MemberDraft = Omit<Member, 'id'>;

interface MembersPageProps {
  members: Member[];
  language: Language;
  loanCounts: Record<string, number>;
  onSave: (member: Member | null, draft: MemberDraft) => boolean | void;
  onDelete: (member: Member) => void;
}

export function MembersPage({ members, language, loanCounts, onSave, onDelete }: MembersPageProps) {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Member | null | undefined>(undefined);
  const perPage = 8;
  const list = useMemo(() => members.filter((member) => member.role === 'user' && `${member.name} ${member.email} ${member.memberCode} ${member.phone}`.toLowerCase().includes(query.toLowerCase())), [members, query]);
  const pageCount = Math.max(1, Math.ceil(list.length / perPage));
  const visible = list.slice((page - 1) * perPage, page * perPage);
  const openNew = () => setEditing(null);

  return <div className="page-content">
    <div className="page-heading"><div><div className="eyebrow">{t(language, 'admin')}</div><h1>{t(language, 'members')}</h1><p>{language === 'th' ? 'จัดการข้อมูลสมาชิกและติดตามกิจกรรมการยืม' : 'Manage library members and their borrowing activity'}</p></div><button className="button button-primary" onClick={openNew}><Plus size={17} />{t(language, 'addMember')}</button></div>
    <div className="member-summary-row">
      <div className="member-summary-card"><span className="summary-icon"><UsersRound size={19} /></span><div><strong>{members.filter((member) => member.role === 'user').length}</strong><span>{t(language, 'totalMembers')}</span></div></div>
      <div className="member-summary-card"><span className="summary-icon summary-green"><UserRound size={19} /></span><div><strong>{Object.values(loanCounts).filter((count) => count > 0).length}</strong><span>{language === 'th' ? 'กำลังยืมหนังสือ' : 'Currently borrowing'}</span></div></div>
    </div>
    <section className="panel data-panel">
      <div className="panel-toolbar"><div><h2>{language === 'th' ? 'สมาชิกทั้งหมด' : 'All members'}</h2><p>{list.length} {language === 'th' ? 'สมาชิก' : 'members'}</p></div><label className="search-field compact-search"><Search size={17} /><input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder={t(language, 'searchMembers')} /></label></div>
      {visible.length ? <div className="table-scroll"><table className="members-table"><thead><tr><th>{t(language, 'member')}</th><th>{t(language, 'memberCode')}</th><th>{t(language, 'phone')}</th><th>{t(language, 'joined')}</th><th>{t(language, 'myLoans')}</th><th>{t(language, 'actions')}</th></tr></thead><tbody>
        {visible.map((member, index) => <tr key={member.id}>
          <td><div className="member-table-cell"><span className={`avatar member-avatar member-avatar-${index % 5}`}>{member.name.charAt(0)}</span><div><strong>{member.name}</strong><span><Mail size={12} />{member.email}</span></div></div></td>
          <td><span className="member-code">{member.memberCode}</span></td>
          <td><span className="phone-value"><Phone size={13} />{member.phone || '—'}</span></td>
          <td>{new Intl.DateTimeFormat(language === 'th' ? 'th-TH' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${member.joinedAt}T00:00:00`))}</td>
          <td><span className={`loan-count ${loanCounts[member.id] ? 'count-active' : ''}`}>{loanCounts[member.id] ?? 0} {language === 'th' ? 'เล่ม' : 'books'}</span></td>
          <td><div className="table-actions"><button className="small-icon-button" aria-label={t(language, 'editMember')} onClick={() => setEditing(member)}><Edit3 size={15} /></button><button className="small-icon-button danger-hover" aria-label={t(language, 'delete')} onClick={() => onDelete(member)}><Trash2 size={15} /></button></div></td>
        </tr>)}
      </tbody></table></div> : <div className="empty-compact"><span className="empty-icon"><UsersRound size={20} /></span><p>{query ? t(language, 'noResults') : t(language, 'noMembers')}</p></div>}
      {list.length > perPage && <div className="table-pagination"><span>{t(language, 'page')} {page} {t(language, 'of')} {pageCount}</span><div><button className="pagination-button" disabled={page === 1} onClick={() => setPage((value) => value - 1)}><ChevronLeft size={17} /></button><button className="pagination-button current">{page}</button><button className="pagination-button" disabled={page === pageCount} onClick={() => setPage((value) => value + 1)}><ChevronRight size={17} /></button></div></div>}
    </section>
    {editing !== undefined && <MemberForm member={editing} language={language} onClose={() => setEditing(undefined)} onSave={(draft) => { if (onSave(editing, draft) !== false) setEditing(undefined); }} />}
  </div>;
}

function MemberForm({ member, language, onClose, onSave }: { member: Member | null; language: Language; onClose: () => void; onSave: (draft: MemberDraft) => void }) {
  const [name, setName] = useState(member?.name ?? '');
  const [email, setEmail] = useState(member?.email ?? '');
  const [phone, setPhone] = useState(member?.phone ?? '');
  const [password, setPassword] = useState('');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSave({
      memberCode: member?.memberCode ?? '',
      name: name.trim(), email: email.trim().toLowerCase(), phone: phone.trim(),
      joinedAt: member?.joinedAt ?? new Date().toISOString().slice(0, 10),
      password: password || member?.password || '123456',
      role: 'user',
    });
  };
  return <Modal title={member ? t(language, 'editMember') : t(language, 'addMember')} onClose={onClose}>
    <form className="form-grid single-form" onSubmit={submit}>
      <label className="form-field"><span>{t(language, 'name')} *</span><input required value={name} onChange={(event) => setName(event.target.value)} autoFocus /></label>
      <label className="form-field"><span>{t(language, 'email')} *</span><input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
      <label className="form-field"><span>{t(language, 'phone')}</span><input value={phone} onChange={(event) => setPhone(event.target.value)} /></label>
      <label className="form-field"><span>{t(language, 'password')} {!member && '*'}</span><input type="password" minLength={6} required={!member} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={member ? t(language, 'optional') : ''} /><small>{member && (language === 'th' ? 'เว้นว่างหากไม่ต้องการเปลี่ยนรหัสผ่าน' : 'Leave blank to keep the current password')}</small></label>
      <div className="modal-actions form-full"><button type="button" className="button button-outline" onClick={onClose}>{t(language, 'cancel')}</button><button type="submit" className="button button-primary"><AtSign size={16} />{t(language, 'save')}</button></div>
    </form>
  </Modal>;
}
