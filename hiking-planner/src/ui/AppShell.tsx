import { NavLink, useLocation } from 'react-router-dom';

const NAV = [
  { to: '/', icon: 'explore', label: 'Sentieri' },
  { to: '/plan', icon: 'auto_awesome', label: 'Pianifica' },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const location = useLocation();

  const titles: Record<string, string> = {
    '/': 'Madeira Hiking',
    '/plan': 'Pianificatore AI',
  };
  const title = titles[location.pathname] ?? 'Madeira Hiking';

  return (
    <div className="min-h-dvh flex flex-col bg-bg max-w-[430px] mx-auto">
      <header className="sticky top-0 z-40 bg-surface/95 backdrop-blur-sm border-b border-border px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-[20px]">🏔️</span>
          <h1 className="font-display font-bold text-[16px] text-ink">{title}</h1>
        </div>
        <span className="text-[11px] text-ink-3 font-semibold">Madeira, Portogallo</span>
      </header>

      <main className="flex-1 overflow-y-auto pb-20">
        {children}
      </main>

      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] bg-surface/95 backdrop-blur-sm border-t border-border flex z-40">
        {NAV.map(n => (
          <NavLink key={n.to} to={n.to}
            className={({ isActive }) =>
              `flex-1 flex flex-col items-center justify-center gap-0.5 h-16 transition-colors ${
                isActive ? 'text-dark' : 'text-ink-3'
              }`
            }
          >
            <span className="material-symbols-outlined text-[22px]">{n.icon}</span>
            <span className="text-[10px] font-semibold">{n.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
