import type { ReactNode } from 'react';

export type Tab = 'sea' | 'diary' | 'settings';

interface Props {
  tab: Tab;
  visible: boolean;
  onSelect: (tab: Tab) => void;
}

const stroke = {
  stroke: 'currentColor',
  strokeWidth: 1.3,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

const TABS: { id: Tab; label: string; icon: ReactNode }[] = [
  {
    id: 'sea',
    label: '心の海',
    icon: (
      <path d="M3 8c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 13c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 18c2-2 4-2 6 0s4 2 6 0 4-2 6 0" {...stroke} />
    ),
  },
  {
    id: 'diary',
    label: '日記',
    icon: <path d="M6 4h11a1.5 1.5 0 011.5 1.5v13A1.5 1.5 0 0117 20H6a1 1 0 01-1-1V5a1 1 0 011-1zM8.5 4v16M11.5 9H15M11.5 12.5H15" {...stroke} />,
  },
  {
    id: 'settings',
    label: '設定',
    icon: (
      <>
        <path d="M4 7h9M18 7h2M4 17h2M11 17h9" {...stroke} />
        <circle cx="15.5" cy="7" r="2.4" {...stroke} />
        <circle cx="8.5" cy="17" r="2.4" {...stroke} />
      </>
    ),
  },
];

export function TabBar({ tab, visible, onSelect }: Props) {
  return (
    <nav className={`tab-bar ${tab === 'sea' ? '' : 'tab-bar--solid'} ${visible ? 'is-visible' : ''}`} aria-label="メニュー">
      {TABS.map((t) => (
        <button
          key={t.id}
          className={t.id === tab ? 'is-active' : ''}
          aria-current={t.id === tab ? 'page' : undefined}
          onClick={() => onSelect(t.id)}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            {t.icon}
          </svg>
          {t.label}
        </button>
      ))}
    </nav>
  );
}
