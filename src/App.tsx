import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';

// Core Type Specs
import { Category, ImageData, Stats, ActiveTab } from './types';

// Palette Theme Map
import { Theme, themes } from './themes';

// Modular Child Panels
import Header from './components/Header';
import CategorySidebar from './components/CategorySidebar';
import SlideshowPanel from './components/SlideshowPanel';
import ImageDisplayArea from './components/ImageDisplayArea';
import StatsSection from './components/StatsSection';
import CodeWorkshopPanel from './components/CodeWorkshopPanel';
import LightboxModal from './components/LightboxModal';
import FooterPanel from './components/FooterPanel';
import { Keyboard, X } from 'lucide-react';

export default function App() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [currentImage, setCurrentImage] = useState<ImageData | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('preview');
  const [phpCode, setPhpCode] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string>('');
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [isShortcutModalOpen, setIsShortcutModalOpen] = useState<boolean>(false);
  const [lastScanTime, setLastScanTime] = useState<string>('');
  const [isScanning, setIsScanning] = useState<boolean>(false);

  // Theme state persistent to localStorage
  const [currentTheme, setCurrentTheme] = useState<Theme>(() => {
    try {
      const saved = localStorage.getItem('app_gallery_theme');
      if (saved) {
        const found = themes.find((theme) => theme.id === saved);
        if (found) return found;
      }
    } catch (e) {
      console.warn('Could not read cached theme preferences', e);
    }
    return themes[0]; // DEFAULT: Pearl Slate
  });

  // Display Mode & Sequential Navigation States
  const [displayMode, setDisplayMode] = useState<'random' | 'sequential'>('random');

  // Slideshow States
  const [slideshowActive, setSlideshowActive] = useState<boolean>(false);
  const [intervalSeconds, setIntervalSeconds] = useState<number>(5);
  const [msLeft, setMsLeft] = useState<number>(5000);

  // Initialize/Reset countdown whenever slideshow status, interval, or image loads change
  useEffect(() => {
    if (slideshowActive) {
      setMsLeft(intervalSeconds * 1000);
    }
  }, [slideshowActive, intervalSeconds, currentImage]);

  // Helper to retrieve alphabetical images sorted by name depending on active category
  const getSortedImages = (): ImageData[] => {
    if (selectedCategory) {
      const cat = categories.find((c) => c.name === selectedCategory);
      if (!cat || !cat.images) return [];
      return [...cat.images].sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
    }
    const allImgs: ImageData[] = [];
    categories.forEach((cat) => {
      if (cat.images) allImgs.push(...cat.images);
    });
    return allImgs.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
  };

  // Move forward or backward inside sorted filename indexes
  const handleSequentialPick = (direction: 'next' | 'prev') => {
    const list = getSortedImages();
    if (list.length === 0) {
      showToast('当前分类下无可循环展示的有效图片');
      return;
    }

    let targetIdx = 0;
    if (currentImage) {
      const idx = list.findIndex((img) => img.relativePath === currentImage.relativePath);
      if (idx !== -1) {
        if (direction === 'next') {
          targetIdx = (idx + 1) % list.length;
        } else {
          targetIdx = (idx - 1 + list.length) % list.length;
        }
      }
    }

    setLoading(true);
    // Mimic premium debounce transitions
    setTimeout(() => {
      setCurrentImage(list[targetIdx]);
      setLoading(false);
    }, 250);
  };

  // Handle ticking countdown loop
  useEffect(() => {
    if (!slideshowActive) return;
    if (loading) return; // Keep current progress frozen during transition loading

    const tickMs = 100;
    const timer = setInterval(() => {
      setMsLeft((prev) => {
        if (prev <= tickMs) {
          if (displayMode === 'random') {
            if (selectedCategory) {
              fetchRandomImage(selectedCategory);
            } else {
              handleGlobalRandomPick();
            }
          } else {
            handleSequentialPick('next');
          }
          return intervalSeconds * 1000;
        }
        return prev - tickMs;
      });
    }, tickMs);

    return () => clearInterval(timer);
  }, [slideshowActive, selectedCategory, intervalSeconds, loading, displayMode]);

  const progressPercent = Math.max(0, Math.min(100, (msLeft / (intervalSeconds * 1000)) * 100));

  // Fetch initial scanned data
  const fetchData = async () => {
    try {
      const res = await fetch('/api/images');
      const data = await res.json();
      setCategories(data.categories || []);
      setStats(data.stats || null);
      if (data.lastScanTime) {
        setLastScanTime(data.lastScanTime);
      }
    } catch (err) {
      console.error('Error fetching image data:', err);
      showToast('获取数据失败，请检查后端运行状态');
    }
  };

  // Re-scan system and override cache
  const handleManualScan = async () => {
    if (isScanning) return;
    setIsScanning(true);
    showToast('正在为您启动全盘深度扫描与EXIF计算...');
    try {
      const res = await fetch('/api/scan', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setCategories(data.categories || []);
        setStats(data.stats || null);
        if (data.lastScanTime) {
          setLastScanTime(data.lastScanTime);
        }
        showToast(`本地扫描重建完毕！已安全缓存至 db.json (${data.stats?.totalImages || 0} 张)`);
      } else {
        showToast('缓存重建失败，请检查服务器目录权限');
      }
    } catch (err) {
      console.error('Error manual scan:', err);
      showToast('发送扫描指令网络连接异常');
    } finally {
      setIsScanning(false);
    }
  };

  // Fetch PHP template source
  const fetchPhpSource = async () => {
    try {
      const res = await fetch('/api/php-code');
      const data = await res.json();
      if (data.code) {
        setPhpCode(data.code);
      }
    } catch (err) {
      console.error('Error fetching PHP source:', err);
    }
  };

  useEffect(() => {
    fetchData();
    fetchPhpSource();
  }, []);

  // Set keyboard hooks to trigger random/sequential images using "Space" key and close lightbox using "Escape" key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && activeTab === 'preview' && !isModalOpen && !isShortcutModalOpen) {
        // Prevent default spacebar scroll behavior
        e.preventDefault();
        
        if (displayMode === 'random') {
          if (selectedCategory) {
            fetchRandomImage(selectedCategory);
          } else {
            handleGlobalRandomPick();
          }
        } else {
          handleSequentialPick('next');
        }
      } else if (e.key === 'ArrowRight' && activeTab === 'preview' && !isModalOpen && !isShortcutModalOpen && displayMode === 'sequential') {
        e.preventDefault();
        handleSequentialPick('next');
      } else if (e.key === 'ArrowLeft' && activeTab === 'preview' && !isModalOpen && !isShortcutModalOpen && displayMode === 'sequential') {
        e.preventDefault();
        handleSequentialPick('prev');
      } else if (e.key === 'Escape') {
        if (isShortcutModalOpen) {
          setIsShortcutModalOpen(false);
        } else if (isModalOpen) {
          setIsModalOpen(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedCategory, activeTab, isModalOpen, isShortcutModalOpen, categories, displayMode]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3000);
  };

  // Fetch a random picture
  const fetchRandomImage = async (categoryName: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/random?category=${encodeURIComponent(categoryName)}`);
      if (res.status === 404) {
        showToast('此分类目录下无有效格式图片！');
        setCurrentImage(null);
        setLoading(false);
        return;
      }
      const data: ImageData = await res.json();
      // Brief simulated delay for professional UI State change transition
      setTimeout(() => {
        setCurrentImage(data);
        setLoading(false);
      }, 300);
    } catch (err) {
      console.error('Error picking random image:', err);
      showToast('无法调取随机图片，请重试');
      setLoading(false);
    }
  };

  // Helper to trigger global dynamic pick
  const handleGlobalRandomPick = () => {
    if (categories.length === 0) {
      showToast('检测到图片目录为空，目前尚无有效分类');
      return;
    }
    const randCatIndex = Math.floor(Math.random() * categories.length);
    const selectedCat = categories[randCatIndex].name;
    setSelectedCategory(selectedCat);
    fetchRandomImage(selectedCat);
  };

  // Trigger download of the single PHP code file
  const handleDownloadPHP = () => {
    if (!phpCode) {
      showToast('暂无PHP程序源代码内容');
      return;
    }
    const blob = new Blob([phpCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'images_viewer.php';
    link.click();
    URL.revokeObjectURL(url);
    showToast('images_viewer.php 下载启动！');
  };

  // Copy code utility
  const handleCopyCode = () => {
    if (!phpCode) return;
    navigator.clipboard.writeText(phpCode);
    setCopied(true);
    showToast('PHP 源代码已复制至剪贴板');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleThemeChange = (theme: Theme) => {
    setCurrentTheme(theme);
    try {
      localStorage.setItem('app_gallery_theme', theme.id);
    } catch (e) {
      console.warn('Could not save theme to cache', e);
    }
    showToast(`已成功切换至: ${theme.name}`);
  };

  return (
    <div className={`min-h-screen text-slate-800 font-sans flex flex-col select-none transition-colors duration-300 ${currentTheme.bg}`} id="root-container">
      
      {/* Toast Alert */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            className={`fixed top-20 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-xl text-xs font-bold shadow-xl border flex items-center space-x-2 ${
              currentTheme.isDark 
                ? 'bg-slate-900 text-teal-300 border-teal-900/35' 
                : 'bg-slate-950 text-white border-white/10'
            }`}
          >
            <div className={`w-1.5 h-1.5 rounded-full animate-pulse ${
              currentTheme.isDark ? 'bg-teal-400' : 'bg-blue-400'
            }`}></div>
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        currentTheme={currentTheme}
        onThemeChange={handleThemeChange}
      />

      {/* Main Content Area */}
      <div className="flex-grow max-w-7xl xl:max-w-[1600px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col">
        
        <AnimatePresence mode="wait">
          {activeTab === 'preview' ? (
            
            // ==================== TAB 1: PREVIEW SYSTEM ====================
            <motion.div
              key="preview-panel"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="flex flex-col lg:flex-row gap-8 items-stretch"
              id="preview-layout"
            >
              
              {/* LEFT COLUMN: Categories Navigation (Width 60 like the theme) */}
              <CategorySidebar
                categories={categories}
                selectedCategory={selectedCategory}
                onSelectCategory={(name) => {
                  setSelectedCategory(name);
                  if (displayMode === 'random') {
                    fetchRandomImage(name);
                  } else {
                    const cat = categories.find((c) => c.name === name);
                    if (cat?.images && cat.images.length > 0) {
                      const sorted = [...cat.images].sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
                      setLoading(true);
                      setTimeout(() => {
                        setCurrentImage(sorted[0]);
                        setLoading(false);
                      }, 250);
                    } else {
                      setCurrentImage(null);
                      showToast('该文件夹分类下无可循环展示的有效图片');
                    }
                  }
                }}
                onGlobalRandomFill={() => {
                  if (displayMode === 'random') {
                    handleGlobalRandomPick();
                  } else {
                    if (categories.length === 0) {
                      showToast('检测到图片目录为空，目前尚无有效分类');
                      return;
                    }
                    const randCatIndex = Math.floor(Math.random() * categories.length);
                    const selectedCat = categories[randCatIndex].name;
                    setSelectedCategory(selectedCat);
                    const cat = categories[randCatIndex];
                    if (cat?.images && cat.images.length > 0) {
                      const sorted = [...cat.images].sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
                      setLoading(true);
                      setTimeout(() => {
                        setCurrentImage(sorted[0]);
                        setLoading(false);
                      }, 250);
                    }
                  }
                }}
                currentTheme={currentTheme}
              />

              {/* CENTER DISPLAY AND SLIDESHOW CONTAINER */}
              <div className="flex-grow flex flex-col min-w-0">
                
                {/* Slideshow Control Panel */}
                <SlideshowPanel
                  slideshowActive={slideshowActive}
                  setSlideshowActive={setSlideshowActive}
                  intervalSeconds={intervalSeconds}
                  setIntervalSeconds={setIntervalSeconds}
                  progressPercent={progressPercent}
                  msLeft={msLeft}
                  currentTheme={currentTheme}
                  showToast={showToast}
                />

                {/* Central Showcase Card */}
                <ImageDisplayArea
                  currentImage={currentImage}
                  loading={loading}
                  selectedCategory={selectedCategory}
                  displayMode={displayMode}
                  onChangeDisplayMode={setDisplayMode}
                  onNextPick={() => {
                    if (displayMode === 'random') {
                      if (selectedCategory) {
                        fetchRandomImage(selectedCategory);
                      } else {
                        handleGlobalRandomPick();
                      }
                    } else {
                      handleSequentialPick('next');
                    }
                  }}
                  onPrevPick={() => handleSequentialPick('prev')}
                  onOpenModal={() => setIsModalOpen(true)}
                  currentTheme={currentTheme}
                />

              </div>

              {/* RIGHT COLUMN: Statistics Dashboard (Width 72 like the theme) */}
              <StatsSection
                stats={stats}
                currentImage={currentImage}
                currentTheme={currentTheme}
              />

            </motion.div>
          ) : (
            
            // ==================== TAB 2: PHP SINGLE-FILE CODE WORKSHOP ====================
            <motion.div
              key="php-panel"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="w-full"
            >
              <CodeWorkshopPanel
                phpCode={phpCode}
                copied={copied}
                onCopyCode={handleCopyCode}
                onDownloadPHP={handleDownloadPHP}
                currentTheme={currentTheme}
              />
            </motion.div>
          )}
        </AnimatePresence>

      </div>

      {/* Footer strictly matched to theme style */}
      <FooterPanel 
        currentTheme={currentTheme} 
        lastScanTime={lastScanTime}
        isScanning={isScanning}
        onScan={handleManualScan}
      />

      {/* Modal Lightbox */}
      <LightboxModal
        isModalOpen={isModalOpen}
        setIsModalOpen={setIsModalOpen}
        currentImage={currentImage}
        currentTheme={currentTheme}
      />

      {/* Mini Keyboard Shortcut Indicator Floating Button */}
      <div className="fixed bottom-6 right-6 z-40" id="shortcut-trigger-container">
        <button
          id="btn-shortcut-guide-trigger"
          onClick={() => setIsShortcutModalOpen(true)}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full border shadow-md hover:shadow-lg transition-all duration-300 text-[10px] font-bold cursor-pointer active:scale-95 ${
            currentTheme.isDark 
              ? 'bg-slate-900 border-slate-800 text-teal-400 hover:border-teal-500/50' 
              : 'bg-white border-slate-200 text-blue-600 hover:border-blue-400'
          }`}
        >
          <Keyboard className="w-3.5 h-3.5" />
          <span>快捷键说明</span>
        </button>
      </div>

      {/* Shortcut Guide Alert Modal */}
      <AnimatePresence>
        {isShortcutModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in" id="shortcut-guide-modal-container">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.6 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsShortcutModalOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-xs"
            />
            {/* Modal Box */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 15 }}
              transition={{ type: 'spring', damping: 25, stiffness: 350 }}
              className={`relative max-w-sm w-full rounded-2xl border p-6 shadow-2xl overflow-hidden z-10 ${
                currentTheme.cardBg
              } ${currentTheme.border}`}
              id="shortcut-guide-modal"
            >
              <div className={`flex items-center justify-between mb-4 pb-2 border-b ${currentTheme.border}`}>
                <div className="flex items-center gap-2">
                  <div className={`p-1.5 rounded-lg ${currentTheme.isDark ? 'bg-slate-950 text-teal-400' : 'bg-slate-100 text-blue-600'}`}>
                    <Keyboard className="w-4 h-4" />
                  </div>
                  <h4 className={`text-sm font-bold ${currentTheme.title}`}>系统可用快捷键</h4>
                </div>
                <button
                  id="btn-close-shortcut-modal"
                  onClick={() => setIsShortcutModalOpen(false)}
                  className={`p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer ${currentTheme.textMuted}`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Shortcuts Grid List */}
              <div className="space-y-3">
                <div className={`flex items-start justify-between p-2.5 rounded-lg text-xs ${currentTheme.isDark ? 'bg-slate-950/50' : 'bg-slate-50'}`}>
                  <div className="flex flex-col gap-0.5">
                    <span className={`font-bold ${currentTheme.text}`}>空格键</span>
                    <span className={`text-[10px] ${currentTheme.textMuted}`}>Space key</span>
                  </div>
                  <div className="bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 py-1 rounded-md font-mono text-center text-[10px] font-extrabold border border-slate-350 dark:border-slate-700 min-w-[65px] shadow-sm">
                    Space
                  </div>
                </div>

                <div className={`flex items-start justify-between p-2.5 rounded-lg text-xs ${currentTheme.isDark ? 'bg-slate-950/50' : 'bg-slate-50'}`}>
                  <div className="flex flex-col gap-0.5">
                    <span className={`font-bold ${currentTheme.text}`}>左右方向键</span>
                    <span className={`text-[10px] ${currentTheme.textMuted}`}>顺序模式下切换图片</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <div className="bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2 py-1 rounded-md font-mono text-center text-[10px] font-extrabold border border-slate-350 dark:border-slate-700 min-w-[26px] shadow-sm">
                      ←
                    </div>
                    <div className="bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2 py-1 rounded-md font-mono text-center text-[10px] font-extrabold border border-slate-350 dark:border-slate-700 min-w-[26px] shadow-sm">
                      →
                    </div>
                  </div>
                </div>

                <div className={`flex items-start justify-between p-2.5 rounded-lg text-xs ${currentTheme.isDark ? 'bg-slate-950/50' : 'bg-slate-50'}`}>
                  <div className="flex flex-col gap-0.5">
                    <span className={`font-bold ${currentTheme.text}`}>退出 & 关闭</span>
                    <span className={`text-[10px] ${currentTheme.textMuted}`}>关闭浏览灯箱及窗口</span>
                  </div>
                  <div className="bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 px-2.5 py-1 rounded-md font-mono text-center text-[10px] font-extrabold border border-slate-350 dark:border-slate-700 min-w-[65px] shadow-sm">
                    Esc
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-150 dark:border-slate-800/80 text-center">
                <p className={`text-[10px] leading-relaxed ${currentTheme.textMuted}`}>无需特殊设置，即可在预览大厅内随时敲击键盘触发</p>
                <button
                  onClick={() => setIsShortcutModalOpen(false)}
                  className={`mt-3 w-full py-2 bg-blue-600 hover:bg-blue-700 dark:bg-teal-600 dark:hover:bg-teal-500 font-bold text-center text-xs text-white rounded-lg cursor-pointer transition-colors active:scale-98`}
                >
                  我知道了
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
