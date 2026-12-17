export type Role = 'admin' | 'user';
export type Language = 'th' | 'en';
export type Page = 'dashboard' | 'books' | 'circulation' | 'members' | 'my-loans' | 'history';

export interface Member {
  id: string;
  memberCode: string;
  name: string;
  email: string;
  phone: string;
  joinedAt: string;
  password: string;
  role: Role;
}

export interface Book {
  id: string;
  isbn: string;
  title: string;
  author: string;
  category: string;
  publisher: string;
  totalCopies: number;
  cover?: string;
}

export interface Loan {
  id: string;
  bookId: string;
  memberId: string;
  borrowedAt: string;
  dueAt: string;
  returnedAt: string | null;
  fineAmount?: number;
}

export interface LibraryData {
  members: Member[];
  books: Book[];
  loans: Loan[];
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}
