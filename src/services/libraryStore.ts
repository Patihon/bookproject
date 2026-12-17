import type { AuthUser, Book, LibraryData, Loan, Member } from '../types';

const STORAGE_KEY = 'book-orbit-library-v1';
const SESSION_KEY = 'book-orbit-session-v1';
export const DAILY_FINE = 5;

const dateOffset = (days: number): string => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};

export function nextMemberCode(members: Member[]): string {
  const maxNumber = members.reduce((max, member) => {
    const match = /^MBR-(\d+)$/.exec(member.memberCode);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return `MBR-${String(maxNumber + 1).padStart(3, '0')}`;
}

const initialBooks: Book[] = [
  { id: 'b-1', isbn: '9786162874858', title: 'ร้านไม่สะดวกซื้อของคุณทกโก', author: 'คิม โฮยอน', category: 'วรรณกรรม', publisher: 'Piccolo', totalCopies: 8 },
  { id: 'b-2', isbn: '9786161859024', title: 'Atomic Habits เพราะชีวิตดีได้กว่าที่เป็น', author: 'James Clear', category: 'พัฒนาตนเอง', publisher: 'เนชั่นบุ๊คส์', totalCopies: 6 },
  { id: 'b-3', isbn: '9786160459974', title: 'เมื่อแมวที่บ้านคุณผันตัวมาเป็นไลฟ์โค้ช', author: 'Seo Dong-won', category: 'จิตวิทยา', publisher: 'Springbooks', totalCopies: 5 },
  { id: 'b-4', isbn: '9786168293212', title: 'โลกใบใหญ่ของแมวตัวเล็ก', author: 'James Norbury', category: 'วรรณกรรม', publisher: 'Biblio', totalCopies: 4 },
  { id: 'b-5', isbn: '9786162873318', title: 'The Psychology of Money', author: 'Morgan Housel', category: 'การเงิน', publisher: 'ลิลลี่เฮาส์', totalCopies: 7 },
  { id: 'b-6', isbn: '9786161856412', title: 'ไม่ใช่ทุกการจากลาจะพาเรามาพบกันอีก', author: 'นักเขียนหลากหลาย', category: 'นิยาย', publisher: 'Springbooks', totalCopies: 3 },
  { id: 'b-7', isbn: '9786168187122', title: 'ความสุขของกะทิ', author: 'งามพรรณ เวชชาชีวะ', category: 'วรรณกรรม', publisher: 'แพรวสำนักพิมพ์', totalCopies: 5 },
  { id: 'b-8', isbn: '9786162872342', title: 'คิดมากไปทำไม', author: 'ชเวแดโฮ', category: 'จิตวิทยา', publisher: 'Springbooks', totalCopies: 4 },
  { id: 'b-9', isbn: '9786160457383', title: 'โลกของโซฟี', author: 'Jostein Gaarder', category: 'ปรัชญา', publisher: 'มติชน', totalCopies: 2 },
  { id: 'b-10', isbn: '9786161848328', title: 'The Creative Act', author: 'Rick Rubin', category: 'ศิลปะ', publisher: 'Howto', totalCopies: 3 },
];

const initialMembers: Member[] = [
  { id: 'm-admin', memberCode: 'ADM-001', name: 'ผู้ดูแลระบบ', email: 'admin@example.com', phone: '080-000-0000', joinedAt: dateOffset(-320), password: '123456', role: 'admin' },
  { id: 'm-1', memberCode: 'MBR-001', name: 'สมชาย ใจดี', email: 'user1@example.com', phone: '081-234-5678', joinedAt: dateOffset(-120), password: '123456', role: 'user' },
  { id: 'm-2', memberCode: 'MBR-002', name: 'สมหญิง รักเรียน', email: 'user2@example.com', phone: '089-123-4567', joinedAt: dateOffset(-75), password: '123456', role: 'user' },
  { id: 'm-3', memberCode: 'MBR-003', name: 'ธนกร อ่านดี', email: 'thanakorn@example.com', phone: '086-456-7890', joinedAt: dateOffset(-32), password: '123456', role: 'user' },
  { id: 'm-4', memberCode: 'MBR-004', name: 'พิมพ์ชนก รักหนังสือ', email: 'pimchanok@example.com', phone: '095-987-6543', joinedAt: dateOffset(-14), password: '123456', role: 'user' },
];

const initialLoans: Loan[] = [
  { id: 'l-1', bookId: 'b-1', memberId: 'm-1', borrowedAt: dateOffset(-3), dueAt: dateOffset(4), returnedAt: null },
  { id: 'l-2', bookId: 'b-2', memberId: 'm-2', borrowedAt: dateOffset(-17), dueAt: dateOffset(-3), returnedAt: null },
  { id: 'l-3', bookId: 'b-5', memberId: 'm-3', borrowedAt: dateOffset(-8), dueAt: dateOffset(-1), returnedAt: null },
  { id: 'l-4', bookId: 'b-3', memberId: 'm-1', borrowedAt: dateOffset(-35), dueAt: dateOffset(-21), returnedAt: dateOffset(-20), fineAmount: DAILY_FINE },
  { id: 'l-5', bookId: 'b-4', memberId: 'm-4', borrowedAt: dateOffset(-12), dueAt: dateOffset(-5), returnedAt: dateOffset(-6) },
  { id: 'l-6', bookId: 'b-8', memberId: 'm-2', borrowedAt: dateOffset(-1), dueAt: dateOffset(6), returnedAt: null },
];

export function loadLibraryData(): LibraryData {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      return JSON.parse(saved) as LibraryData;
    } catch (error) {
      console.error('Unable to read saved library data.', error);
      localStorage.removeItem(STORAGE_KEY);
    }
  }
  return { members: initialMembers, books: initialBooks, loans: initialLoans };
}

export function saveLibraryData(data: LibraryData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function getSession(): AuthUser | null {
  const value = localStorage.getItem(SESSION_KEY);
  if (!value) return null;
  try {
    return JSON.parse(value) as AuthUser;
  } catch (error) {
    console.error('Unable to read saved session.', error);
    localStorage.removeItem(SESSION_KEY);
    return null;
  }
}

export function signIn(data: LibraryData, email: string, password: string): AuthUser {
  const member = data.members.find((item) => item.email.toLowerCase() === email.trim().toLowerCase() && item.password === password);
  if (!member) throw new Error('อีเมลหรือรหัสผ่านไม่ถูกต้อง');
  const user = { id: member.id, name: member.name, email: member.email, role: member.role };
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  return user;
}

export function signUp(data: LibraryData, name: string, email: string, phone: string, password: string): { data: LibraryData; user: AuthUser } {
  const normalizedEmail = email.trim().toLowerCase();
  if (data.members.some((member) => member.email.toLowerCase() === normalizedEmail)) {
    throw new Error('อีเมลนี้ถูกใช้งานแล้ว');
  }
  const member: Member = {
    id: crypto.randomUUID(),
    memberCode: nextMemberCode(data.members),
    name: name.trim(),
    email: normalizedEmail,
    phone: phone.trim(),
    joinedAt: dateOffset(0),
    password,
    role: 'user',
  };
  const updated = { ...data, members: [...data.members, member] };
  const user = { id: member.id, name: member.name, email: member.email, role: member.role };
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  return { data: updated, user };
}

export function signOut(): void {
  localStorage.removeItem(SESSION_KEY);
}

export function availableCopies(book: Book, loans: Loan[]): number {
  const active = loans.filter((loan) => loan.bookId === book.id && !loan.returnedAt).length;
  return Math.max(0, book.totalCopies - active);
}

export function getFine(loan: Loan, today = dateOffset(0)): number {
  if (loan.returnedAt) return loan.fineAmount ?? 0;
  if (loan.dueAt >= today) return 0;
  const daysLate = Math.ceil((new Date(`${today}T00:00:00`).getTime() - new Date(`${loan.dueAt}T00:00:00`).getTime()) / 86_400_000);
  return Math.max(0, daysLate) * DAILY_FINE;
}

export function requestLoan(data: LibraryData, bookId: string, memberId: string, dueAt: string): LibraryData {
  const book = data.books.find((item) => item.id === bookId);
  const member = data.members.find((item) => item.id === memberId);
  if (!book || !member) throw new Error('ไม่พบข้อมูลหนังสือหรือสมาชิก');
  if (availableCopies(book, data.loans) <= 0) throw new Error('หนังสือเล่มนี้ถูกยืมครบจำนวนแล้ว');
  if (data.loans.some((loan) => loan.memberId === memberId && loan.bookId === bookId && !loan.returnedAt)) {
    throw new Error('คุณกำลังยืมหนังสือเล่มนี้อยู่แล้ว');
  }
  if (data.loans.filter((loan) => loan.memberId === memberId && !loan.returnedAt).length >= 5) {
    throw new Error('สมาชิกสามารถยืมหนังสือพร้อมกันได้ไม่เกิน 5 เล่ม');
  }
  if (dueAt <= dateOffset(0)) throw new Error('วันกำหนดคืนต้องเป็นวันถัดไปหรือหลังจากนั้น');
  const loan: Loan = { id: crypto.randomUUID(), bookId, memberId, borrowedAt: dateOffset(0), dueAt, returnedAt: null };
  return { ...data, loans: [loan, ...data.loans] };
}

export function returnLoan(data: LibraryData, loanId: string): LibraryData {
  const loan = data.loans.find((item) => item.id === loanId);
  if (!loan || loan.returnedAt) throw new Error('ไม่พบรายการยืมที่ยังไม่ได้คืน');
  const fineAmount = getFine(loan);
  return {
    ...data,
    loans: data.loans.map((item) => item.id === loanId ? { ...item, returnedAt: dateOffset(0), fineAmount } : item),
  };
}

export function createLoanForStaff(data: LibraryData, bookId: string, memberId: string, dueAt: string): LibraryData {
  return requestLoan(data, bookId, memberId, dueAt);
}
