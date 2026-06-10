import { RefreshCw, ShieldCheck } from 'lucide-react';
import { Theme } from '../themes';

interface FooterPanelProps {
  currentTheme: Theme;
  lastScanTime: string;
  isScanning: boolean;
  onScan: () => void;
}

export default function FooterPanel({ 
  currentTheme, 
  lastScanTime, 
  isScanning, 
  onScan 
}: FooterPanelProps) {
  return (
    <footer className={`py-4 min-h-16 border-t px-6 flex flex-col sm:flex-row items-center justify-between mt-auto shrink-0 transition-colors duration-300 text-xs gap-4 ${
      currentTheme.footerBg} ${currentTheme.footerBorder}`}
    >
      {/* Target Status Info */}
      <div className="flex flex-wrap gap-4 items-center justify-center sm:justify-start">
        <span className="flex items-center gap-2 text-[10px] font-bold">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span className={currentTheme.text}>本地图片系统就绪</span>
        </span>
        <span className="hidden sm:inline text-[10px] text-slate-350">|</span>
        
        {/* Real Dynamic Last Scan time */}
        <span className={`text-[11px] font-semibold flex items-center gap-1.5 ${currentTheme.text}`}>
          <ShieldCheck className="w-3.5 h-3.5 text-blue-500 shrink-0" />
          <span>最近一次扫描缓存时间: </span>
          <strong className="font-mono bg-blue-500/10 text-blue-600 dark:text-teal-300 dark:bg-teal-900/30 px-1.5 py-0.5 rounded">
            {lastScanTime || '从未扫描 / 正在初始化'}
          </strong>
        </span>
      </div>

      {/* Action Trigger Button */}
      <div className="flex items-center gap-4 flex-wrap justify-center">
        <button
          id="btn-trigger-full-scan"
          onClick={onScan}
          disabled={isScanning}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold transition-all shadow-sm cursor-pointer ${
            isScanning 
              ? 'opacity-50 cursor-not-allowed bg-slate-100 text-slate-400' 
              : `${currentTheme.cardBg} ${currentTheme.border} ${currentTheme.text} hover:scale-[1.02] active:scale-98`
          }`}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin text-blue-500' : 'text-slate-500'}`} />
          <span>{isScanning ? '正在同步重建数据库...' : '立即手动扫盘重建缓存'}</span>
        </button>

        <span className={`text-[10px] font-mono hidden md:inline ${currentTheme.textMuted}`}>
          CACHE_FILE: db.json
        </span>
      </div>
    </footer>
  );
}
