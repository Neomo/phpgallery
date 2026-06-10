import { FolderOpen, Sparkles } from 'lucide-react';
import { Category } from '../types';
import { Theme } from '../themes';

interface CategorySidebarProps {
  categories: Category[];
  selectedCategory: string;
  onSelectCategory: (name: string) => void;
  onGlobalRandomFill: () => void;
  currentTheme: Theme;
}

export default function CategorySidebar({
  categories,
  selectedCategory,
  onSelectCategory,
  onGlobalRandomFill,
  currentTheme
}: CategorySidebarProps) {
  return (
    <aside 
      className={`w-full lg:w-60 shrink-0 flex flex-col rounded-xl transition-all duration-300 ${currentTheme.sidebarBg}`} 
      id="left-sidebar"
    >
      <div className={`p-4 border-b flex items-center justify-between ${currentTheme.border}`}>
        <span className={`text-[11px] font-bold uppercase tracking-widest ${currentTheme.textMuted}`}>
          一类文件夹分类
        </span>
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full font-mono ${currentTheme.badgeBg} ${currentTheme.badgeText}`}>
          {categories.length}
        </span>
      </div>

      <div className="p-3 flex-grow">
        {categories.length === 0 ? (
          <div className={`py-8 px-4 text-center border border-dashed rounded-lg ${currentTheme.border} ${currentTheme.isDark ? 'bg-slate-900/40' : 'bg-slate-50/50'}`}>
            <FolderOpen className={`w-7 h-7 mx-auto mb-1 animate-pulse ${currentTheme.textMuted}`} />
            <p className={`text-[11px] font-semibold ${currentTheme.textMuted}`}>正在搜索本地图片...</p>
          </div>
        ) : (
          <div className="space-y-1 max-h-[50vh] overflow-y-auto pr-1">
            {categories.map((cat, idx) => {
              const isSelected = selectedCategory === cat.name;
              return (
                <button
                  key={cat.name}
                  id={`btn-cat-${idx}`}
                  onClick={() => onSelectCategory(cat.name)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-left text-sm transition-all cursor-pointer ${
                    isSelected
                      ? currentTheme.isDark
                        ? 'bg-slate-800 text-teal-300 font-bold'
                        : `${currentTheme.accentBg} ${currentTheme.accentText} font-medium`
                      : `${currentTheme.text} hover:bg-slate-100 dark:hover:bg-slate-800/40`
                  }`}
                >
                  <div className="flex items-center space-x-2.5 min-w-0">
                    <FolderOpen className={`w-4 h-4 shrink-0 ${
                      isSelected
                        ? currentTheme.isDark ? 'text-teal-400' : 'text-blue-500'
                        : 'text-slate-400'
                    }`} />
                    <span className="truncate block text-xs font-semibold">{cat.name}</span>
                  </div>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${
                    isSelected
                      ? currentTheme.isDark
                        ? 'bg-teal-950 text-teal-300 border border-teal-900'
                        : 'bg-blue-100/70 text-blue-700'
                      : currentTheme.badgeBg
                  }`}>
                    {cat.count}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Showcase Global Trigger */}
      <div className={`p-4 border-t mt-auto rounded-b-xl ${currentTheme.border} ${currentTheme.isDark ? 'bg-slate-950/40' : 'bg-slate-50/50'}`}>
        <button
          id="btn-global-random"
          onClick={onGlobalRandomFill}
          className={`w-full flex items-center justify-center space-x-1.5 py-2 px-3 text-white rounded text-xs font-bold shadow-xs cursor-pointer transition-colors duration-150 ${currentTheme.primaryBg} ${currentTheme.primaryHoverBg}`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>全库随机抽取</span>
        </button>
        <div className={`mt-3 rounded-md p-2.5 border ${currentTheme.isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-100 border-slate-200'}`}>
          <p className={`text-[9px] font-mono tracking-wider ${currentTheme.textMuted}`}>SCAN_ROOT</p>
          <p className={`text-[10px] truncate font-mono ${currentTheme.text}`}>./images/</p>
        </div>
      </div>
    </aside>
  );
}
