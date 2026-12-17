import { ArrowRight, BookOpen, Check, Globe2, LibraryBig, ShieldCheck, Sparkles } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { localizeError, t } from '../i18n';
import type { AuthUser, Language } from '../types';

interface AuthPageProps {
  language: Language;
  onLanguageChange: (language: Language) => void;
  onSignIn: (email: string, password: string) => AuthUser;
  onSignUp: (name: string, email: string, phone: string, password: string) => AuthUser;
  onError: (message: string) => void;
}

export function AuthPage({ language, onLanguageChange, onSignIn, onSignUp, onError }: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      if (mode === 'login') onSignIn(email, password);
      else onSignUp(name, email, phone, password);
    } catch (error) {
      onError(localizeError(error instanceof Error ? error.message : 'เกิดข้อผิดพลาด', language));
    } finally {
      setBusy(false);
    }
  };
  const demo = (role: 'admin' | 'user') => {
    setEmail(role === 'admin' ? 'admin@example.com' : 'user1@example.com');
    setPassword('123456');
    try {
      onSignIn(role === 'admin' ? 'admin@example.com' : 'user1@example.com', '123456');
    } catch (error) {
      onError(localizeError(error instanceof Error ? error.message : 'เกิดข้อผิดพลาด', language));
    }
  };

  return <main className="auth-page">
    <div className="auth-language"><Globe2 size={16} /><span>{t(language, 'language')}</span><select aria-label={t(language, 'language')} value={language} onChange={(event) => onLanguageChange(event.target.value as Language)}><option value="th">ไทย</option><option value="en">English</option></select></div>
    <div className="auth-layout">
      <section className="auth-story">
        <div className="auth-brand"><span className="brand-mark"><LibraryBig size={21} /></span><span>{t(language, 'app')}<small>{t(language, 'tagline')}</small></span></div>
        <div className="story-copy"><span className="story-label"><Sparkles size={14} />{language === 'th' ? 'พื้นที่แห่งการอ่าน เริ่มต้นที่นี่' : 'A little more wonder, every day'}</span><h1>{language === 'th' ? <>เปิดหน้าถัดไป<br /><em>ของเรื่องราวคุณ</em></> : <>Turn the page<br /><em>to your next story.</em></>}</h1><p>{language === 'th' ? 'ค้นพบหนังสือเล่มโปรด ติดตามการยืมคืน และให้ทุกวันมีเรื่องราวดี ๆ' : 'Find your next favorite, keep track of every loan and make room for a little more reading.'}</p></div>
        <div className="story-feature-list"><div><span><BookOpen size={17} /></span><div><strong>{language === 'th' ? 'คลังหนังสือที่คัดสรร' : 'A thoughtful collection'}</strong><small>{language === 'th' ? 'ค้นหาหนังสือที่ใช่สำหรับคุณ' : 'Discover something worth reading'}</small></div><Check size={16} /></div><div><span><ShieldCheck size={17} /></span><div><strong>{language === 'th' ? 'จัดการได้ในที่เดียว' : 'Everything in one place'}</strong><small>{language === 'th' ? 'ดูวันคืนและประวัติได้ง่าย ๆ' : 'Loans, returns and history at a glance'}</small></div><Check size={16} /></div></div>
        <div className="story-decoration"><span className="decor-book decor-book-one" /><span className="decor-book decor-book-two" /><span className="decor-book decor-book-three" /><i /></div>
        <div className="auth-copyright">© 2026 Book Orbit · {language === 'th' ? 'พื้นที่ที่ดีสำหรับการอ่าน' : 'Made for curious minds'}</div>
      </section>
      <section className="auth-form-side">
        <div className="auth-form-card">
          <span className="auth-icon"><BookOpen size={21} /></span>
          <div className="eyebrow">{mode === 'login' ? t(language, 'welcomeBack') : t(language, 'createAccount')}</div>
          <h2>{mode === 'login' ? t(language, 'signIn') : t(language, 'signUp')}</h2>
          <p className="auth-form-sub">{mode === 'login' ? t(language, 'signInSubtitle') : language === 'th' ? 'สมัครสมาชิกเพื่อเริ่มยืมหนังสือที่คุณชื่นชอบ' : 'Join the library to borrow your favorite books.'}</p>
          <form onSubmit={submit} className="auth-form">
            {mode === 'signup' && <><label className="form-field"><span>{t(language, 'name')}</span><input required autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder={t(language, 'firstName')} /></label><label className="form-field"><span>{t(language, 'phone')} <small>{t(language, 'optional')}</small></span><input autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="08X-XXX-XXXX" /></label></>}
            <label className="form-field"><span>{t(language, 'email')}</span><input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></label>
            <label className="form-field"><span>{t(language, 'password')}</span><input required minLength={6} type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="••••••••" /></label>
            <button type="submit" className="button button-primary auth-submit" disabled={busy}>{busy ? <span className="spinner" /> : <>{mode === 'login' ? t(language, 'signIn') : t(language, 'createAccount')}<ArrowRight size={17} /></>}</button>
          </form>
          <div className="auth-switch">{mode === 'login' ? t(language, 'noAccount') : t(language, 'backToLogin')} <button onClick={() => setMode((value) => value === 'login' ? 'signup' : 'login')}>{mode === 'login' ? t(language, 'signUp') : t(language, 'signIn')}</button></div>
          <div className="demo-divider"><span />{t(language, 'authDemo')}<span /></div>
          <div className="demo-buttons"><button onClick={() => demo('admin')}><ShieldCheck size={15} />{t(language, 'admin')}</button><button onClick={() => demo('user')}><BookOpen size={15} />{t(language, 'user')}</button></div>
          <p className="demo-note">{language === 'th' ? 'รหัสผ่านทั้งสองบัญชี: ' : 'Password for both: '}<code>123456</code></p>
        </div>
        <div className="auth-security"><ShieldCheck size={15} />{t(language, 'terms')}</div>
      </section>
    </div>
  </main>;
}
