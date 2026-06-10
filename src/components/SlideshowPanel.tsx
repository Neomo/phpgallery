import { Clock, Play, Pause } from 'lucide-react';
import { Theme } from '../themes';

interface SlideshowPanelProps {
  slideshowActive: boolean;
  setSlideshowActive: (active: boolean) => void;
  intervalSeconds: number;
  setIntervalSeconds: (sec: number) => void;
  progressPercent: number;
  msLeft: number;
  currentTheme: Theme;
  showToast: (msg: string) => void;
}

export default function SlideshowPanel({
  slideshowActive,
  setSlideshowActive,
  intervalSeconds,
  setIntervalSeconds,
  progressPercent,
  msLeft,
  currentTheme,
  showToast
}: SlideshowPanelProps) {
  return (
    <div 
      className={`mb-6 p-4 rounded-xl border shadow-xs flex flex-wrap gap-4 items-center justify-between transition-colors duration-300 ${currentTheme.cardBg} ${currentTheme.border}`} 
      id="slideshow-panel"
    >
      <div className="flex items-center gap-3">
        <button
          id="btn-slideshow-toggle"
          onClick={() => {
            setSlideshowActive(!slideshowActive);
            showToast(!slideshowActive ? '幻灯片播放已启动' : '幻灯片播放已停止');
          }}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            slideshowActive
              ? 'bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 dark:bg-red-950/20 dark:text-red-400 dark:border-red-900/30'
              : currentTheme.isDark
                ? 'bg-slate-800 text-teal-300 hover:bg-slate-700/80 border border-slate-700'
                : 'bg-blue-50 text-blue-600 hover:bg-blue-100 border border-blue-200'
          }`}
        >
          {slideshowActive ? (
            <>
              <Pause className="w-3.5 h-3.5" />
              <span>停止幻灯片</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5" />
              <span>启动幻灯片</span>
            </>
          )}
        </button>

        <div className={`flex items-center gap-2 text-xs font-bold py-1.5 px-3 rounded-lg border ${currentTheme.isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
          <Clock className={`w-3.5 h-3.5 ${currentTheme.textMuted}`} />
          <span>播放间隔:</span>
          <input
            type="number"
            min="1"
            max="60"
            value={intervalSeconds}
            onChange={(e) => {
              const val = Math.max(1, Math.min(60, parseInt(e.target.value) || 5));
              setIntervalSeconds(val);
            }}
            className={`w-12 bg-white border rounded px-1.5 py-0.5 text-center font-mono font-bold dark:bg-slate-950 dark:border-slate-800 ${currentTheme.text}`}
          />
          <span>秒</span>
        </div>
      </div>

      <div className="flex-1 min-w-[200px] flex items-center gap-2">
        <span className={`text-[10px] uppercase font-bold tracking-wider ${currentTheme.textMuted}`}>倒计时进度:</span>
        <div className={`flex-grow h-2 rounded-full overflow-hidden border relative ${currentTheme.isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-100 border-slate-200/50'}`}>
          <div
            className={`absolute left-0 top-0 h-full transition-all duration-100 ${
              slideshowActive 
                ? currentTheme.isDark ? 'bg-teal-400 animate-pulse' : 'bg-blue-600 animate-pulse'
                : 'bg-slate-300 dark:bg-slate-700'
            }`}
            style={{ width: `${progressPercent}%` }}
          ></div>
        </div>
        <span className={`text-xs font-bold font-mono w-8 text-right ${currentTheme.text}`}>
          {slideshowActive ? `${Math.ceil(msLeft / 1000)}s` : '--'}
        </span>
      </div>
    </div>
  );
}
