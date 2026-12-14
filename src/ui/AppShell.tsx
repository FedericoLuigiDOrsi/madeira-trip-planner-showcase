import { NavLink, useNavigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import { getMe } from '../data/store';

export function Header({ title, back }: { title?: string; back?: boolean }) {
  const me = getMe();
  const navigate = useNavigate();
  return (
    <header className="fixed top-0 inset-x-0 z-40 bg-bg/80 backdrop-blur-md max-w-[430px] mx-auto h-16 flex justify-between items-center px-screen-edge">
      {back ? (
        <button
          onClick={() => navigate(-1)}
          aria-label="Indietro"
          className="w-10 h-10 rounded-full bg-surface shadow-soft flex items-center justify-center active:scale-95 transition-transform"
        >
          <span className="material-symbols-outlined text-[20px] text-ink">arrow_back</span>
        </button>
      ) : (
        <h1 className="font-display font-bold text-[20px] tracking-tight text-ink flex items-center gap-1.5">
          <span className="text-[18px]">🌋</span> Madeira
        </h1>
      )}
      {title && <span className="font-display font-semibold text-[15px] text-ink">{title}</span>}
      <div className="w-10 h-10 rounded-full bg-dark flex items-center justify-center shadow-soft">
        <span className="font-display font-semibold text-[13px] text-white">
          {me ? me.name.slice(0, 2).toUpperCase() : '·'}
        </span>
      </div>
    </header>
  );
}

const NAV = [
  { to: '/swipe', icon: 'style', label: 'Scopri' },
  { to: '/map', icon: 'public', label: 'Isola' },
  { to: '/hiking', icon: 'hiking', label: 'Trek' },
  { to: '/lobby', icon: 'groups', label: 'Gruppo' },
  { to: '/plan', icon: 'map', label: 'Piano' },
  { to: '/profile', icon: 'person', label: 'Profilo' },
];

export function BottomNav() {
  return (
    <div className="fixed bottom-5 inset-x-0 z-40 flex justify-center pointer-events-none">
      <nav className="pointer-events-auto bg-dark rounded-full shadow-nav flex items-center gap-1 p-1.5">
        {NAV.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            aria-label={n.label}
            className={({ isActive }) =>
              `flex items-center justify-center rounded-full transition-all active:scale-90 duration-200 ${
                isActive ? 'bg-white text-dark w-12 h-12 shadow-soft' : 'text-white/55 w-11 h-11 hover:text-white'
              }`
            }
          >
            {({ isActive }) => (
              <span className={`material-symbols-outlined text-[22px] ${isActive ? 'filled' : ''}`}>{n.icon}</span>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

/** Page wrapper: phone-width column on light bg, optional chrome. */
export function Page({
  children,
  chrome = true,
  title,
  back,
}: {
  children: ReactNode;
  chrome?: boolean;
  title?: string;
  back?: boolean;
}) {
  return (
    <div className="max-w-[430px] mx-auto min-h-dvh relative bg-bg">
      {chrome && <Header title={title} back={back} />}
      <main className={chrome ? 'pt-16 pb-28' : ''}>{children}</main>
      {chrome && <BottomNav />}
    </div>
  );
}

export function PrimaryButton({
  children,
  onClick,
  disabled,
  sub,
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  sub?: string;
}) {
  return (
    <div className="w-full">
      <button
        onClick={onClick}
        disabled={disabled}
        className={`w-full h-14 rounded-full bg-dark text-white font-display font-semibold text-[16px] flex items-center justify-center gap-2 transition-all shadow-card ${
          disabled ? 'opacity-40 cursor-not-allowed' : 'hover:opacity-90 active:scale-[0.98]'
        }`}
      >
        {children}
      </button>
      {sub && <p className="mt-3 text-center text-[12px] text-ink-3">{sub}</p>}
    </div>
  );
}

/** Round white icon button (favorite, back, info) over photos or surfaces. */
export function RoundButton({
  icon,
  onClick,
  active,
  label,
  filledWhenActive = true,
}: {
  icon: string;
  onClick?: () => void;
  active?: boolean;
  label: string;
  filledWhenActive?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      className="w-10 h-10 rounded-full bg-white shadow-soft flex items-center justify-center active:scale-90 transition-transform"
    >
      <span
        className={`material-symbols-outlined text-[20px] ${active && filledWhenActive ? 'filled text-sud-ovest' : 'text-ink'}`}
      >
        {icon}
      </span>
    </button>
  );
}

export function RatingBadge({ value, reviews }: { value: number; reviews?: number }) {
  return (
    <span className="inline-flex items-center gap-1 bg-white/90 border border-border rounded-full px-2.5 py-1 text-[12px] font-semibold text-ink">
      <span className="material-symbols-outlined filled text-[14px] text-[#f5a623]">star</span>
      {value.toFixed(1)}
      {reviews != null && <span className="text-ink-3 font-medium ml-0.5">· {reviews}</span>}
    </span>
  );
}
