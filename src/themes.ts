export interface Theme {
  id: string;
  name: string;
  icon: string;
  isDark: boolean;
  bg: string;
  text: string;
  textMuted: string;
  title: string;
  cardBg: string;
  cardBorder: string;
  border: string;
  primaryBg: string;
  primaryHoverBg: string;
  primaryText: string;
  accentBg: string;
  accentBorder: string;
  accentText: string;
  badgeBg: string;
  badgeText: string;
  inputBg: string;
  inputBorder: string;
  headerBg: string;
  headerBorder: string;
  sidebarBg: string;
  footerBg: string;
  footerBorder: string;
}

export const themes: Theme[] = [
  {
    id: 'pearl-slate',
    name: '珍珠白 (Pearl Slate)',
    icon: 'Sun',
    isDark: false,
    bg: 'bg-slate-50 text-slate-800',
    text: 'text-slate-700',
    textMuted: 'text-slate-400',
    title: 'text-slate-900',
    cardBg: 'bg-white',
    cardBorder: 'border-slate-200/80',
    border: 'border-slate-200',
    primaryBg: 'bg-blue-600',
    primaryHoverBg: 'hover:bg-blue-700 active:bg-blue-800',
    primaryText: 'text-blue-600',
    accentBg: 'bg-blue-50/50',
    accentBorder: 'border-blue-100',
    accentText: 'text-blue-700',
    badgeBg: 'bg-slate-100 text-slate-500',
    badgeText: 'text-slate-500',
    inputBg: 'bg-white',
    inputBorder: 'border-slate-200',
    headerBg: 'bg-white',
    headerBorder: 'border-slate-200',
    sidebarBg: 'bg-white border border-slate-200/80',
    footerBg: 'bg-slate-100',
    footerBorder: 'border-slate-200',
  },
  {
    id: 'obsidian-midnight',
    name: '曜石黑 (Obsidian Dark)',
    icon: 'Moon',
    isDark: true,
    bg: 'bg-slate-950 text-slate-100',
    text: 'text-slate-300',
    textMuted: 'text-slate-500',
    title: 'text-white',
    cardBg: 'bg-slate-900',
    cardBorder: 'border-slate-800',
    border: 'border-slate-800',
    primaryBg: 'bg-indigo-600',
    primaryHoverBg: 'hover:bg-indigo-700 active:bg-indigo-800',
    primaryText: 'text-indigo-400',
    accentBg: 'bg-indigo-950/40',
    accentBorder: 'border-indigo-900/50',
    accentText: 'text-indigo-400',
    badgeBg: 'bg-slate-800 text-slate-400',
    badgeText: 'text-slate-400',
    inputBg: 'bg-slate-950',
    inputBorder: 'border-slate-800',
    headerBg: 'bg-slate-900',
    headerBorder: 'border-slate-800',
    sidebarBg: 'bg-slate-900 border border-slate-800',
    footerBg: 'bg-slate-950',
    footerBorder: 'border-slate-900',
  },
  {
    id: 'warm-ochre',
    name: '暖阳木 (Warm Ochre)',
    icon: 'Coffee',
    isDark: false,
    bg: 'bg-[#fcf8f2] text-amber-950',
    text: 'text-amber-900/90',
    textMuted: 'text-amber-700/60',
    title: 'text-amber-950 font-serif',
    cardBg: 'bg-[#fdfbf7]',
    cardBorder: 'border-amber-900/10',
    border: 'border-amber-900/10',
    primaryBg: 'bg-amber-700',
    primaryHoverBg: 'hover:bg-amber-800 active:bg-amber-900',
    primaryText: 'text-amber-700',
    accentBg: 'bg-amber-50',
    accentBorder: 'border-amber-200/40',
    accentText: 'text-amber-800',
    badgeBg: 'bg-amber-100/40 text-amber-800/70',
    badgeText: 'text-amber-700/80',
    inputBg: 'bg-[#fdfbf7]',
    inputBorder: 'border-amber-900/15',
    headerBg: 'bg-[#fdfbf7]',
    headerBorder: 'border-amber-900/10',
    sidebarBg: 'bg-[#fdfbf7] border border-amber-900/10',
    footerBg: 'bg-[#f5ebd9]/40',
    footerBorder: 'border-amber-900/10',
  },
  {
    id: 'cyberpunk-neon',
    name: '霓虹夜 (Cyberpunk Neon)',
    icon: 'Terminal',
    isDark: true,
    bg: 'bg-black text-lime-400 font-mono',
    text: 'text-teal-300',
    textMuted: 'text-teal-600/80',
    title: 'text-lime-400 uppercase font-bold tracking-wider',
    cardBg: 'bg-slate-950',
    cardBorder: 'border-fuchsia-950/60',
    border: 'border-teal-950/65',
    primaryBg: 'bg-fuchsia-600',
    primaryHoverBg: 'hover:bg-fuchsia-700 active:bg-fuchsia-800',
    primaryText: 'text-fuchsia-400',
    accentBg: 'bg-fuchsia-950/20',
    accentBorder: 'border-fuchsia-950',
    accentText: 'text-fuchsia-300',
    badgeBg: 'bg-slate-900 text-teal-400',
    badgeText: 'text-teal-400',
    inputBg: 'bg-slate-950',
    inputBorder: 'border-fuchsia-950',
    headerBg: 'bg-slate-950',
    headerBorder: 'border-fuchsia-950',
    sidebarBg: 'bg-slate-950 border border-fuchsia-950',
    footerBg: 'bg-black',
    footerBorder: 'border-teal-950',
  }
];
