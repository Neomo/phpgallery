import { Image as ImageIcon, RefreshCw, Maximize2, HelpCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import { ImageData } from '../types';
import { Theme } from '../themes';

interface ImageDisplayAreaProps {
  currentImage: ImageData | null;
  loading: boolean;
  selectedCategory: string;
  displayMode: 'random' | 'sequential';
  onChangeDisplayMode: (mode: 'random' | 'sequential') => void;
  onNextPick: () => void;
  onPrevPick: () => void;
  onOpenModal: () => void;
  currentTheme: Theme;
}

export default function ImageDisplayArea({
  currentImage,
  loading,
  selectedCategory,
  displayMode,
  onChangeDisplayMode,
  onNextPick,
  onPrevPick,
  onOpenModal,
  currentTheme
}: ImageDisplayAreaProps) {
  return (
    <main 
      className={`flex-1 min-w-0 flex flex-col p-6 rounded-2xl border transition-all duration-300 ${
        currentTheme.isDark ? 'bg-slate-900/60 border-slate-800' : 'bg-slate-100 border-slate-200'
      }`} 
      id="middle-gallery"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex flex-col">
          <h2 className={`text-lg font-bold tracking-tight ${currentTheme.title}`}>图片展示大厅</h2>
          <p className={`text-xs ${currentTheme.textMuted}`}>
            {selectedCategory ? `当前读取分类: ${selectedCategory}` : '请点击左侧分类开启展示'}
          </p>
        </div>

        {selectedCategory && (
          <div className="flex flex-wrap items-center gap-3">
            {/* Mode Switch Selection */}
            <div className={`inline-flex p-1 rounded-xl border select-none ${
              currentTheme.isDark ? 'bg-slate-950 border-slate-850' : 'bg-slate-200/50 border-slate-200'
            }`} id="mode-segmented-ctrl">
              <button
                id="btn-mode-random"
                onClick={() => onChangeDisplayMode('random')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  displayMode === 'random'
                    ? (currentTheme.isDark ? 'bg-indigo-600 text-white shadow-sm' : 'bg-white text-blue-700 shadow-sm')
                    : `${currentTheme.textMuted} hover:text-slate-700 dark:hover:text-slate-200`
                }`}
              >
                纯随机
              </button>
              <button
                id="btn-mode-sequential"
                onClick={() => onChangeDisplayMode('sequential')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  displayMode === 'sequential'
                    ? (currentTheme.isDark ? 'bg-indigo-600 text-white shadow-sm' : 'bg-white text-blue-700 shadow-sm')
                    : `${currentTheme.textMuted} hover:text-slate-700 dark:hover:text-slate-200`
                }`}
              >
                顺序循环
              </button>
            </div>

            {/* Navigation buttons */}
            {displayMode === 'random' ? (
              <button
                id="btn-refresh-pick"
                onClick={onNextPick}
                className={`group flex items-center gap-2 px-4 py-2 border rounded-lg shadow-sm transition-all text-xs font-bold cursor-pointer ${
                  currentTheme.cardBg} ${currentTheme.border} ${currentTheme.text} hover:border-blue-400 dark:hover:border-teal-400 active:scale-95`}
              >
                <RefreshCw className={`w-3.5 h-3.5 group-hover:rotate-180 transition-transform duration-300 ${
                  currentTheme.isDark ? 'text-teal-400' : 'text-blue-600'
                }`} />
                <span>下一张随机</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  id="btn-prev-pick"
                  onClick={onPrevPick}
                  className={`flex items-center gap-1.5 px-3.5 py-2 border rounded-lg shadow-sm transition-all text-xs font-bold cursor-pointer ${
                    currentTheme.cardBg} ${currentTheme.border} ${currentTheme.text} hover:border-blue-400 dark:hover:border-teal-400 active:scale-95`}
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>上一张</span>
                </button>
                <button
                  id="btn-next-pick-seq"
                  onClick={onNextPick}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-lg shadow-sm transition-all text-xs font-bold cursor-pointer bg-blue-600 hover:bg-blue-700 text-white dark:bg-teal-600 dark:hover:bg-teal-500 active:scale-95`}
                >
                  <span>下一张 (Space)</span>
                  <ChevronRight className="w-4 h-4 text-white" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Image Display Card */}
      <div className={`flex-1 relative rounded-xl shadow-lg border overflow-hidden flex items-center justify-center min-h-[430px] group transition-all duration-300 ${currentTheme.cardBg} ${currentTheme.cardBorder}`}>
        
        {/* Empty state placeholder */}
        {!currentImage && !loading && (
          <div className="text-center max-w-sm px-6 py-12" id="placeholder-box">
            <div className={`inline-flex p-4 rounded-full border mb-3 animate-pulse ${
              currentTheme.isDark ? 'bg-slate-950/40 border-slate-850 text-slate-700' : 'bg-slate-50 border-slate-100 text-slate-400'
            }`}>
              <ImageIcon className="w-10 h-10" />
            </div>
            <h4 className={`text-sm font-bold ${currentTheme.title}`}>未载入展示分类</h4>
            <p className={`text-xs mt-2 leading-relaxed ${currentTheme.textMuted}`}>
              点击左侧任意一类图像文件夹，系统将自动索引其目录下（包含子级目录）的所有图像资产，并为您随机载入。
            </p>
          </div>
        )}

        {/* Dynamic Loader */}
        {loading && (
          <div className={`absolute inset-0 flex items-center justify-center z-20 ${
            currentTheme.isDark ? 'bg-slate-950/90' : 'bg-white/90'
          }`} id="micro-loader">
            <div className="flex flex-col items-center">
              <RefreshCw className={`w-8 h-8 animate-spin ${currentTheme.isDark ? 'text-teal-400' : 'text-blue-600'}`} />
              <span className={`text-xs font-bold mt-2 ${currentTheme.textMuted}`}>读取本地数据中...</span>
            </div>
          </div>
        )}

        {/* Render Image with hovering metadata frame */}
        {currentImage && !loading && (
          <div className="w-full h-full flex items-center justify-center p-3 relative" id="image-view-port">
            <img
              src={`/${currentImage.relativePath}`}
              alt={currentImage.name}
              onClick={onOpenModal}
              className="max-w-full max-h-[62vh] object-contain rounded-lg transition-all duration-300 cursor-pointer hover:scale-[1.01] hover:brightness-[1.03] active:scale-[0.99] shadow-sm select-none"
              title="点击查看原图及详细 EXIF 参数"
            />
            
            {/* Maximize Button Overlay */}
            <div 
              onClick={onOpenModal}
              className={`absolute top-5 right-5 p-2 rounded-full cursor-pointer opacity-0 group-hover:opacity-100 shadow-sm flex items-center justify-center transition-all duration-150 ${
                currentTheme.isDark ? 'bg-slate-900/80 hover:bg-slate-950 text-teal-400' : 'bg-slate-900/60 hover:bg-slate-950 text-white'
              }`}
              title="查看原图"
            >
              <Maximize2 className="w-4 h-4" />
            </div>

            {/* Hover Floating Metadata Stripe */}
            <div className="absolute bottom-0 inset-x-0 bg-black/90 backdrop-blur-xs text-white px-6 py-4 flex flex-col transform translate-y-full group-hover:translate-y-0 transition-transform duration-350 ease-out border-t border-white/10 gap-3 z-10 text-left">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <p className="text-[9px] uppercase font-bold text-blue-400 tracking-wider">图片尺寸</p>
                  <p className="text-xs font-mono font-semibold">{currentImage.width} &times; {currentImage.height} px</p>
                </div>
                <div>
                  <p className="text-[9px] uppercase font-bold text-blue-400 tracking-wider">存储大小</p>
                  <p className="text-xs font-mono font-semibold">{currentImage.sizeFormatted}</p>
                </div>
                <div>
                  <p className="text-[9px] uppercase font-bold text-blue-400 tracking-wider">图片格式</p>
                  <p className="text-xs font-mono font-semibold">{currentImage.format}</p>
                </div>
                <div>
                  <p className="text-[9px] uppercase font-bold text-blue-400 tracking-wider">文件创建时间</p>
                  <p className="text-xs font-mono font-semibold">{currentImage.createdAt}</p>
                </div>
              </div>

              {currentImage.exif && (
                <div className="border-t border-white/10 pt-2.5 grid grid-cols-2 md:grid-cols-4 gap-4">
                  {currentImage.exif.model && (
                    <div className="col-span-2">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <span className="text-[9px] uppercase font-bold text-emerald-400 tracking-wider">相机与镜头</span>
                        {currentImage.exif.isSimulated && (
                          <span className="text-[7.5px] bg-amber-500/20 text-text-amber-300 border border-amber-500/30 px-1 py-0.5 rounded font-black tracking-normal leading-none scale-90 origin-left">MOCK EXIF</span>
                        )}
                      </div>
                      <p className="text-xs font-semibold text-slate-150 italic truncate" title={`${currentImage.exif.make || ''} ${currentImage.exif.model}`}>
                        {currentImage.exif.make && `${currentImage.exif.make} `}{currentImage.exif.model}
                      </p>
                    </div>
                  )}
                  {currentImage.exif.aperture && (
                    <div>
                      <p className="text-[9px] uppercase font-bold text-emerald-400 tracking-wider">光圈孔径</p>
                      <p className="text-xs font-mono font-semibold text-slate-100">
                        {currentImage.exif.aperture.startsWith('f') ? currentImage.exif.aperture : `f/${currentImage.exif.aperture}`}
                      </p>
                    </div>
                  )}
                  {currentImage.exif.exposureTime && (
                    <div>
                      <p className="text-[9px] uppercase font-bold text-emerald-400 tracking-wider">曝光与感光</p>
                      <p className="text-xs font-mono font-semibold text-slate-100">
                        {currentImage.exif.exposureTime} {currentImage.exif.iso && `&bull; ISO ${currentImage.exif.iso}`}
                      </p>
                    </div>
                  )}
                </div>
              )}

              <div className="w-full border-t border-white/10 pt-2 flex justify-between items-center text-[9px] text-slate-400">
                <span>相对路径: <code className="text-slate-350 font-mono">/{currentImage.relativePath}</code></span>
              </div>
            </div>

          </div>
        )}

      </div>

      <div className="text-center pt-3 text-[10px] font-medium flex items-center justify-center gap-1.5 animate-pulse">
        <HelpCircle className={`w-3.5 h-3.5 ${currentTheme.textMuted}`} />
        <span className={currentTheme.textMuted}>交互提示: 点击图片可在灯箱中查看原图及详细 EXIF 参数；悬停展现浮层元数据；按住键盘「空格键 (Space)」可在本分类下无缝换图。</span>
      </div>
    </main>
  );
}
