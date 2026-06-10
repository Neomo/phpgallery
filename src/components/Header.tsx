import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  FileImage,
  Sparkles,
  CodeXml,
  Sun,
  Moon,
  Coffee,
  Terminal,
  ChevronDown,
  Check
} from 'lucide-react';
import { Theme, themes } from '../themes';
import { ActiveTab } from '../types';

interface HeaderProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  currentTheme: Theme;
  onThemeChange: (theme: Theme) => void;
}

export default function Header({
  activeTab,
  setActiveTab,
  currentTheme,
  onThemeChange
}: HeaderProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);

  // Helper to render relevant theme icon dynamically
  const renderThemeIcon = (iconName: string, className = "w-4 h-4") => {
    switch (iconName) {
      case 'Sun': return <Sun className={className} />;
      case 'Moon': return <Moon className={className} />;
      case 'Coffee': return <Coffee className={className} />;
      case 'Terminal': return <Terminal className={className} />;
      default: return <Sun className={className} />;
    }
  };

  return (
    <header className={`h-16 shrink-0 border-b sticky top-0 z-45 transition-colors duration-300 ${currentTheme.headerBg} ${currentTheme.headerBorder}`} id="main-header">
      <div className="max-w-7xl mx-auto px-6 h-full flex items-center justify-between">
        
        {/* Branding */}
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center text-white shadow-sm shadow-blue-100">
            <FileImage className="w-4.5 h-4.5" />
          </div>
          <div>
            <span className={`font-bold tracking-tight text-sm md:text-base ${currentTheme.title}`}>PHP Random Gallery Studio</span>
            <p className={`text-[10px] font-mono tracking-wider -mt-0.5 ${currentTheme.textMuted}`}>
              VERSION 2.5 &bull; MULTI-THEMED STUDIO
            </p>
          </div>
        </div>

        {/* Desktop Controls (Main View Tab and Theme Dropdown) */}
        <div className="flex items-center gap-4">
          
          {/* Tab Switcher */}
          <div className={`flex items-center p-1 rounded-lg border ${currentTheme.border} ${currentTheme.isDark ? 'bg-slate-950/60' : 'bg-slate-100'}`}>
            <button
              id="btn-tab-preview"
              onClick={() => setActiveTab('preview')}
              className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded text-xs font-semibold tracking-tight transition-all duration-150 cursor-pointer ${
                activeTab === 'preview'
                  ? currentTheme.isDark 
                    ? 'bg-slate-800 text-teal-300 shadow-sm font-bold'
                    : 'bg-white text-blue-600 shadow-sm font-bold'
                  : `${currentTheme.textMuted} hover:${currentTheme.text}`
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>实时效果预览</span>
            </button>
            <button
              id="btn-tab-php"
              onClick={() => setActiveTab('phpCode')}
              className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded text-xs font-semibold tracking-tight transition-all duration-150 cursor-pointer ${
                activeTab === 'phpCode'
                  ? currentTheme.isDark
                    ? 'bg-slate-800 text-teal-300 shadow-sm font-bold'
                    : 'bg-white text-blue-600 shadow-sm font-bold'
                  : `${currentTheme.textMuted} hover:${currentTheme.text}`
              }`}
            >
              <CodeXml className="w-3.5 h-3.5" />
              <span>PHP 程序代码工坊</span>
            </button>
          </div>

          {/* Dedicated Theme Dropdown Selector */}
          <div className="relative">
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-bold transition-all cursor-pointer ${currentTheme.cardBg} ${currentTheme.border} ${currentTheme.text} hover:opacity-90 active:scale-95`}
              title="切换应用程序主题"
            >
              {renderThemeIcon(currentTheme.icon, `${currentTheme.isDark ? 'text-teal-400' : 'text-blue-500'} w-3.5 h-3.5`)}
              <span className="hidden sm:inline">{currentTheme.name}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            <AnimatePresence>
              {dropdownOpen && (
                <>
                  {/* Backdrop click barrier */}
                  <div className="fixed inset-0 z-40" onClick={() => setDropdownOpen(false)} />
                  
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.95 }}
                    transition={{ duration: 0.15 }}
                    className={`absolute right-0 mt-2 w-52 rounded-xl border shadow-xl z-50 p-1.5 ${currentTheme.cardBg} ${currentTheme.cardBorder}`}
                  >
                    <p className={`text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 mb-1 ${currentTheme.textMuted}`}>
                      请选择主题风格
                    </p>
                    <div className="space-y-0.5">
                      {themes.map((theme) => {
                        const isSelected = theme.id === currentTheme.id;
                        return (
                          <button
                            key={theme.id}
                            onClick={() => {
                              onThemeChange(theme);
                              setDropdownOpen(false);
                            }}
                            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-left text-xs font-bold transition-colors cursor-pointer ${
                              isSelected
                                ? currentTheme.isDark
                                  ? 'bg-slate-800 text-teal-300'
                                  : 'bg-blue-50 text-blue-700'
                                : `${currentTheme.text} hover:bg-slate-100 dark:hover:bg-slate-800/50`
                            }`}
                          >
                            <div className="flex items-center gap-2.5">
                              {renderThemeIcon(theme.icon, isSelected 
                                ? theme.isDark ? 'text-teal-300 w-3.5 h-3.5' : 'text-blue-600 w-3.5 h-3.5'
                                : 'text-slate-400 w-3.5 h-3.5'
                              )}
                              <span>{theme.name}</span>
                            </div>
                            {isSelected && (
                              <Check className={`w-3.5 h-3.5 ${theme.isDark ? 'text-teal-300' : 'text-blue-600'}`} />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>

        </div>

      </div>
    </header>
  );
}
