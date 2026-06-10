import { Stats, ImageData } from '../types';
import { Theme } from '../themes';

interface StatsSectionProps {
  stats: Stats | null;
  currentImage: ImageData | null;
  currentTheme: Theme;
}

export default function StatsSection({
  stats,
  currentImage,
  currentTheme
}: StatsSectionProps) {
  return (
    <aside className="w-full lg:w-72 shrink-0 flex flex-col gap-6" id="right-sidebar">
      
      {/* 1. Global Summaries */}
      <div className={`rounded-xl border p-6 shadow-sm transition-all duration-300 ${currentTheme.cardBg} ${currentTheme.border}`} id="summary-section">
        <h3 className={`text-[11px] font-bold uppercase tracking-wider mb-4 ${currentTheme.textMuted}`}>
          ① 数据大盘统计
        </h3>
        {stats ? (
          <div className="grid grid-cols-2 gap-3">
            <div className={`p-3 rounded-lg border text-left ${
              currentTheme.isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-100'
            }`}>
              <p className={`text-2xl font-bold font-mono leading-none ${currentTheme.title}`}>
                {stats.totalImages}
              </p>
              <p className={`text-[10px] font-bold mt-1.5 ${currentTheme.textMuted}`}>图片总数</p>
            </div>
            <div className={`p-3 rounded-lg border text-left ${
              currentTheme.isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-100'
            }`}>
              <p className={`text-2xl font-bold font-mono leading-none ${currentTheme.title}`}>
                {stats.totalCategories}
              </p>
              <p className={`text-[10px] font-bold mt-1.5 ${currentTheme.textMuted}`}>分类文件夹</p>
            </div>
          </div>
        ) : (
          <div className={`py-6 text-center text-xs ${currentTheme.textMuted}`}>大类统计筹备中...</div>
        )}
      </div>

      {/* 2. Format breakdown list strictly following design mockup and colors */}
      <div className={`rounded-xl border p-6 shadow-sm transition-all duration-300 ${currentTheme.cardBg} ${currentTheme.border}`} id="formats-section">
        <h3 className={`text-[11px] font-bold uppercase tracking-wider mb-3.5 ${currentTheme.textMuted}`}>
          ② 格式分布统计
        </h3>
        {stats ? (
          <div className="space-y-3.5">
            {['JPG', 'PNG', 'WEBP', 'GIF'].map(formatName => {
              const count = stats.formatsCount[formatName] || stats.formatsCount[formatName.toLowerCase()] || 0;
              const percentage = stats.totalImages > 0 ? Math.round((count / stats.totalImages) * 100) : 0;
              
              let colorHex = 'bg-blue-500';
              if (formatName === 'PNG') colorHex = 'bg-emerald-500';
              else if (formatName === 'WEBP') colorHex = 'bg-indigo-500';
              else if (formatName === 'GIF') colorHex = 'bg-amber-500';

              return (
                <div key={formatName} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className={`font-semibold ${currentTheme.text}`}>{formatName} 格式</span>
                    <span className={`font-mono font-medium ${currentTheme.textMuted}`}>{count} 张 ({percentage}%)</span>
                  </div>
                  <div className={`w-full h-1.5 rounded-full overflow-hidden ${
                    currentTheme.isDark ? 'bg-slate-950 border border-slate-850' : 'bg-slate-100'
                  }`}>
                    <div className={`h-full rounded-full ${colorHex} transition-all duration-300`} style={{ width: `${percentage}%` }}></div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className={`py-6 text-center text-xs ${currentTheme.textMuted}`}>统计计算中...</div>
        )}
      </div>

      {/* 3. Storage space information */}
      <div className={`rounded-xl border p-6 shadow-sm transition-all duration-300 ${currentTheme.cardBg} ${currentTheme.border}`} id="storage-section">
        <h3 className={`text-[11px] font-bold uppercase tracking-wider mb-3 ${currentTheme.textMuted}`}>
          ③ 存储容量统计
        </h3>
        {stats ? (
          <div className="space-y-4">
            <div className={`flex justify-between items-end border-b pb-2.5 ${currentTheme.border}`}>
              <span className={`text-xs font-semibold ${currentTheme.text}`}>磁盘占用</span>
              <span className={`text-sm font-bold font-mono ${currentTheme.title}`}>{stats.totalSize}</span>
            </div>
            <div className={`flex justify-between items-end border-b pb-2.5 ${currentTheme.border}`}>
              <span className={`text-xs font-semibold ${currentTheme.text}`}>平均图像体积</span>
              <span className={`text-sm font-bold font-mono ${currentTheme.title}`}>{stats.averageSize}</span>
            </div>
            
            <div className="space-y-1.5 text-left">
              <span className={`text-[10px] font-bold block ${currentTheme.textMuted}`}>单个格式大小分布:</span>
              {['JPG', 'PNG', 'WEBP', 'GIF'].map(fmt => {
                const sizeVal = stats.formatsSize[fmt] || stats.formatsSize[fmt.toLowerCase()] || '0 B';
                return (
                  <div key={fmt} className={`flex justify-between text-[10px] font-medium ${currentTheme.text}`}>
                    <span>{fmt} 类型体积</span>
                    <span className="font-mono font-semibold">{sizeVal}</span>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className={`py-4 text-center text-xs ${currentTheme.textMuted}`}>正在计量单张格式分布...</div>
        )}
      </div>

      {/* 4. EXIF details card in the right-sidebar panel */}
      {currentImage && currentImage.exif && (
        <div className={`rounded-xl border p-6 shadow-sm flex flex-col gap-3 font-sans transition-all duration-300 transform scale-100 ${
          currentTheme.cardBg} ${currentTheme.border}`} id="exif-sidebar-section"
        >
          <div className={`flex justify-between items-center border-b pb-2 ${currentTheme.border}`}>
            <h3 className={`text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 ${currentTheme.textMuted}`}>
              <span>④ 图像 EXIF 摄影参数</span>
            </h3>
            {currentImage.exif.isSimulated ? (
              <span className="text-[9px] bg-amber-500/10 text-amber-600 border border-amber-500/20 px-1.5 py-0.5 rounded font-black tracking-wide leading-none">MOCK</span>
            ) : (
              <span className="text-[9px] bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 px-1.5 py-0.5 rounded font-black tracking-wide leading-none">RAW EXIF</span>
            )}
          </div>
          <div className="space-y-2.5 text-left">
            {currentImage.exif.model && (
              <div className="flex justify-between items-start text-xs">
                <span className={currentTheme.textMuted}>相机型号</span>
                <span className={`text-right font-semibold max-w-[150px] break-words ${currentTheme.text}`}>
                  {currentImage.exif.make && `${currentImage.exif.make} `}{currentImage.exif.model}
                </span>
              </div>
            )}
            {currentImage.exif.focalLength && (
              <div className="flex justify-between items-center text-xs">
                <span className={currentTheme.textMuted}>焦点距离</span>
                <span className={`font-mono font-bold ${currentTheme.text}`}>{currentImage.exif.focalLength}</span>
              </div>
            )}
            {currentImage.exif.aperture && (
              <div className="flex justify-between items-center text-xs">
                <span className={currentTheme.textMuted}>光圈孔径</span>
                <span className={`font-mono font-bold ${currentTheme.text}`}>
                  {currentImage.exif.aperture.startsWith('f') ? currentImage.exif.aperture : `f/${currentImage.exif.aperture}`}
                </span>
              </div>
            )}
            {currentImage.exif.exposureTime && (
              <div className="flex justify-between items-center text-xs">
                <span className={currentTheme.textMuted}>曝光时间</span>
                <span className={`font-mono font-bold ${currentTheme.text}`}>{currentImage.exif.exposureTime}</span>
              </div>
            )}
            {currentImage.exif.iso && (
              <div className="flex justify-between items-center text-xs">
                <span className={currentTheme.textMuted}>感光参数</span>
                <span className={`font-mono font-bold ${currentTheme.text}`}>ISO {currentImage.exif.iso}</span>
              </div>
            )}
            {currentImage.exif.software && (
              <div className="flex justify-between items-center text-xs">
                <span className={currentTheme.textMuted}>制作程序</span>
                <span className={`font-mono text-[11px] truncate max-w-[140px] text-right ${currentTheme.text}`} title={currentImage.exif.software}>
                  {currentImage.exif.software}
                </span>
              </div>
            )}
          </div>
        </div>
      )}

    </aside>
  );
}
