import { motion, AnimatePresence } from 'motion/react';
import { X } from 'lucide-react';
import { ImageData } from '../types';
import { Theme } from '../themes';

interface LightboxModalProps {
  isModalOpen: boolean;
  setIsModalOpen: (open: boolean) => void;
  currentImage: ImageData | null;
  currentTheme: Theme;
}

export default function LightboxModal({
  isModalOpen,
  setIsModalOpen,
  currentImage,
  currentTheme
}: LightboxModalProps) {
  return (
    <AnimatePresence>
      {isModalOpen && currentImage && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-100 flex items-center justify-center p-4 md:p-6 bg-slate-950/90 backdrop-blur-md"
          onClick={() => setIsModalOpen(false)}
        >
          {/* Modal Box */}
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 250 }}
            className={`relative w-full max-w-5xl rounded-2xl overflow-hidden shadow-2xl border flex flex-col md:flex-row max-h-[92vh] ${
              currentTheme.isDark ? 'bg-slate-900 border-slate-800/80 text-white' : 'bg-white border-slate-200/20 text-slate-800'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 z-10 p-2 rounded-full bg-slate-900/40 hover:bg-slate-950/60 text-white backdrop-blur-xs transition-all duration-150 cursor-pointer border border-white/10"
              aria-label="关闭"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Left Column: Full-size Image Viewport */}
            <div className="flex-1 bg-slate-950 flex items-center justify-center p-6 relative group min-h-[320px] md:min-h-0">
              <img
                src={`/${currentImage.relativePath}`}
                alt={currentImage.name}
                className="max-w-full max-h-[45vh] md:max-h-[80vh] object-contain select-none"
              />
              <div className="absolute bottom-4 left-4 bg-black/60 backdrop-blur-xs px-3 py-1.5 rounded-lg text-[10px] font-mono text-slate-300 pointer-events-none select-none">
                /{currentImage.relativePath}
              </div>
            </div>

            {/* Right Column: Metadata Panels */}
            <div className={`w-full md:w-80 border-t md:border-t-0 md:border-l flex flex-col max-h-[45vh] md:max-h-[92vh] overflow-y-auto ${
              currentTheme.isDark ? 'bg-slate-950/30 border-slate-800' : 'bg-slate-50 border-slate-200'
            }`}>
              {/* Header */}
              <div className={`p-5 border-b shrink-0 text-left ${currentTheme.border}`}>
                <h3 className={`font-bold text-sm truncate ${currentTheme.isDark ? 'text-white' : 'text-slate-800'}`} title={currentImage.name}>
                  {currentImage.name}
                </h3>
                <p className={`text-xs font-semibold mt-1 truncate ${currentTheme.textMuted}`}>
                  分类：{currentImage.category}
                </p>
              </div>

              {/* Section 1: File Info */}
              <div className={`p-5 border-b space-y-4 text-left ${currentTheme.border}`}>
                <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  文件基本信息
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className={`text-[9px] uppercase font-bold tracking-wider ${currentTheme.isDark ? 'text-teal-400' : 'text-blue-500'}`}>图片尺寸</p>
                    <p className={`text-xs font-mono font-bold mt-0.5 ${currentTheme.isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                      {currentImage.width} &times; {currentImage.height} px
                    </p>
                  </div>
                  <div>
                    <p className={`text-[9px] uppercase font-bold tracking-wider ${currentTheme.isDark ? 'text-teal-400' : 'text-blue-500'}`}>存储体积</p>
                    <p className={`text-xs font-mono font-bold mt-0.5 ${currentTheme.isDark ? 'text-slate-200' : 'text-slate-700'}`}>{currentImage.sizeFormatted}</p>
                  </div>
                  <div>
                    <p className={`text-[9px] uppercase font-bold tracking-wider ${currentTheme.isDark ? 'text-teal-400' : 'text-blue-500'}`}>图片格式</p>
                    <p className={`text-xs font-mono font-bold mt-0.5 ${currentTheme.isDark ? 'text-slate-200' : 'text-slate-700'}`}>{currentImage.format}</p>
                  </div>
                  <div>
                    <p className={`text-[9px] uppercase font-bold tracking-wider ${currentTheme.isDark ? 'text-teal-400' : 'text-blue-500'}`}>创建时间</p>
                    <p className={`text-xs font-mono font-bold mt-0.5 ${currentTheme.isDark ? 'text-slate-200' : 'text-slate-700'}`}>{currentImage.createdAt}</p>
                  </div>
                </div>
              </div>

              {/* Section 2: EXIF Params */}
              {currentImage.exif && (
                <div className="p-5 space-y-4 text-left">
                  <div className="flex justify-between items-center">
                    <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      图像 EXIF 摄影参数
                    </h4>
                    {currentImage.exif.isSimulated ? (
                      <span className="text-[8px] bg-amber-500/15 text-amber-500 border border-amber-500/30 px-1.5 py-0.5 rounded uppercase font-black tracking-wider leading-none">
                        模拟 EXIF
                      </span>
                    ) : (
                      <span className="text-[8px] bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 px-1.5 py-0.5 rounded uppercase font-black tracking-wider leading-none">
                        RAW EXIF
                      </span>
                    )}
                  </div>

                  <div className="space-y-3 font-sans">
                    {currentImage.exif.model && (
                      <div className="flex flex-col text-xs">
                        <span className="text-slate-400 font-medium">相机与镜头</span>
                        <span className={`font-bold mt-0.5 italic ${currentTheme.isDark ? 'text-slate-100' : 'text-slate-700'}`}>
                          {currentImage.exif.make && `${currentImage.exif.make} `}
                          {currentImage.exif.model}
                        </span>
                      </div>
                    )}
                    
                    <div className="grid grid-cols-2 gap-3 pt-1">
                      {currentImage.exif.focalLength && (
                        <div>
                          <span className="text-[10px] text-slate-400 font-medium block">焦距</span>
                          <span className={`font-mono text-xs font-bold ${currentTheme.isDark ? 'text-slate-200' : 'text-slate-700'}`}>{currentImage.exif.focalLength}</span>
                        </div>
                      )}
                      {currentImage.exif.aperture && (
                        <div>
                          <span className="text-[10px] text-slate-400 font-medium block">光圈</span>
                          <span className={`font-mono text-xs font-bold ${currentTheme.isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                            {currentImage.exif.aperture.startsWith('f') ? currentImage.exif.aperture : `f/${currentImage.exif.aperture}`}
                          </span>
                        </div>
                      )}
                      {currentImage.exif.exposureTime && (
                        <div className="mt-2">
                          <span className="text-[10px] text-slate-400 font-medium block">曝光时间</span>
                          <span className={`font-mono text-xs font-bold ${currentTheme.isDark ? 'text-slate-200' : 'text-slate-700'}`}>{currentImage.exif.exposureTime}</span>
                        </div>
                      )}
                      {currentImage.exif.iso && (
                        <div className="mt-2">
                          <span className="text-[10px] text-slate-400 font-medium block">感光度</span>
                          <span className={`font-mono text-xs font-bold ${currentTheme.isDark ? 'text-slate-200' : 'text-slate-700'}`}>ISO {currentImage.exif.iso}</span>
                        </div>
                      )}
                    </div>

                    {currentImage.exif.software && (
                      <div className={`border-t mt-4 pt-3 flex flex-col text-xs ${currentTheme.border}`}>
                        <span className="text-slate-400 font-medium">处理软件</span>
                        <span className={`font-mono text-[11px] truncate mt-0.5 ${currentTheme.isDark ? 'text-slate-300' : 'text-slate-500'}`} title={currentImage.exif.software}>
                          {currentImage.exif.software}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
