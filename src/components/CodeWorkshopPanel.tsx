import { HardDrive, Copy, Check, Download } from 'lucide-react';
import { Theme } from '../themes';

interface CodeWorkshopPanelProps {
  phpCode: string;
  copied: boolean;
  onCopyCode: () => void;
  onDownloadPHP: () => void;
  currentTheme: Theme;
}

export default function CodeWorkshopPanel({
  phpCode,
  copied,
  onCopyCode,
  onDownloadPHP,
  currentTheme
}: CodeWorkshopPanelProps) {
  return (
    <div 
      className="grid grid-cols-1 lg:grid-cols-12 gap-8 w-full text-left" 
      id="php-code-panel"
    >
      
      {/* Instructions Side Layout */}
      <div className="lg:col-span-4 flex flex-col gap-6">
        
        {/* Intro Card */}
        <div className={`border rounded-xl p-5 shadow-sm transition-all duration-300 ${currentTheme.cardBg} ${currentTheme.cardBorder}`}>
          <div className="flex items-center space-x-2 mb-3">
            <span className={`p-1 px-2.5 rounded text-[11px] font-bold leading-none ${
              currentTheme.isDark ? 'bg-indigo-950/50 text-indigo-300' : 'bg-blue-50 text-blue-700'
            }`}>
              PHP STANDALONE
            </span>
            <h3 className={`text-sm font-bold tracking-tight ${currentTheme.title}`}>单文件 PHP 运行机制</h3>
          </div>
          <p className={`text-xs leading-relaxed ${currentTheme.text}`}>
            此生成的单文件脚本拥有完整的服务端<b>自动扫文件夹、分发主级目录，支持多层级子目录随机读取图片</b>等高效率功能。您只需在任意支持 PHP 运行环境的服务器中部署此文件并访问即可！
          </p>
        </div>

        {/* Checklist steps */}
        <div className={`border rounded-xl p-5 shadow-sm space-y-4 transition-all duration-300 ${currentTheme.cardBg} ${currentTheme.cardBorder}`}>
          <h4 className={`text-xs font-bold uppercase tracking-widest ${currentTheme.textMuted}`}>🛠️ 快速安装教程</h4>
          
          <div className="relative pl-6">
            <div className={`absolute left-0 top-0.5 w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-black ${
              currentTheme.isDark ? 'bg-indigo-950/50 text-indigo-300' : 'bg-blue-100 text-blue-700'
            }`}>1</div>
            <span className={`text-xs font-bold block ${currentTheme.title}`}>下载/复制 PHP 文件</span>
            <p className={`text-[11px] mt-0.5 ${currentTheme.text}`}>点击右侧顶端按钮，您可以一键下载、或复制完整的具有高交互性的 PHP 应用代码。</p>
          </div>

          <div className="relative pl-6">
            <div className={`absolute left-0 top-0.5 w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-black ${
              currentTheme.isDark ? 'bg-indigo-950/50 text-indigo-300' : 'bg-blue-100 text-blue-700'
            }`}>2</div>
            <span className={`text-xs font-bold block ${currentTheme.title}`}>创建 images/ 图片目录</span>
            <p className={`text-[11px] mt-0.5 ${currentTheme.text}`}>在下载文件同级目录中，新创建一个名为 <code className="font-mono">images/</code> 的文件夹，然后添加分类一类文件夹（如旅游风景等），并将图片复制进去即可。</p>
          </div>

          <div className="relative pl-6">
            <div className={`absolute left-0 top-0.5 w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-black ${
              currentTheme.isDark ? 'bg-indigo-950/50 text-indigo-300' : 'bg-blue-100 text-blue-700'
            }`}>3</div>
            <span className={`text-xs font-bold block ${currentTheme.title}`}>直接启用看图</span>
            <p className={`text-[11px] mt-0.5 ${currentTheme.text}`}>上传到本地环境（127.0.0.1）或线上、宝塔、群晖、Nginx 中，打开对应的网页入口即可流畅体验。</p>
          </div>

        </div>

        {/* Technical badge details */}
        <div className={`rounded-xl p-5 border transition-all duration-300 ${
          currentTheme.isDark ? 'bg-slate-900/40 border-teal-950/40 text-teal-200' : 'bg-slate-900 border-slate-800 text-slate-100'
        }`}>
          <div className="flex items-center space-x-2 text-white mb-2.5">
            <HardDrive className={`w-4 h-4 ${currentTheme.isDark ? 'text-teal-400' : 'text-blue-400'}`} />
            <span className="text-xs font-bold">PHP 兼容与解析要求</span>
          </div>
          <ul className="space-y-1.5 text-[11px] text-slate-300">
            <li>• <b>运行环境</b>：兼容 PHP 7.4+ 到 8.x</li>
            <li>• <b>免配置项</b>：自动扫描并在不存在时创建 images/ 索引</li>
            <li>• <b>多卡统计</b>：包含完整的比例饼图和元数据交互底盒</li>
            <li>• <b>极致打包</b>：无任何庞大第三方框架，轻装零依赖</li>
          </ul>
        </div>

      </div>

      {/* Code Editor Side */}
      <div className="lg:col-span-8 flex flex-col">
        <div className={`rounded-2xl border overflow-hidden shadow-lg flex flex-col flex-grow bg-slate-950/90 ${
          currentTheme.isDark ? 'border-indigo-950/60' : 'border-slate-800'
        }`}>
          
          {/* Editor Tool control block */}
          <div className="px-5 py-3.5 bg-slate-950 border-b border-slate-900 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="w-2.5 h-2.5 rounded-full bg-red-400"></div>
              <div className="w-2.5 h-2.5 rounded-full bg-yellow-400"></div>
              <div className="w-2.5 h-2.5 rounded-full bg-green-400"></div>
              <span className="text-slate-400 font-mono text-[10px] pl-2 block">images_viewer.php</span>
            </div>

            <div className="flex items-center space-x-2.5">
              <button
                onClick={onCopyCode}
                className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-200 active:scale-95 rounded text-xs font-semibold cursor-pointer transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
                <span>{copied ? '已复制' : '复制源代码'}</span>
              </button>
              
              <button
                onClick={onDownloadPHP}
                className={`flex items-center space-x-1.5 px-3.5 py-1.5 hover:opacity-90 active:scale-95 text-white rounded text-xs font-bold shadow-md cursor-pointer transition-all ${
                  currentTheme.isDark ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-blue-600 hover:bg-blue-700'
                }`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>下载完整 PHP 程序</span>
              </button>
            </div>
          </div>

          {/* HTML Scroll Code Window */}
          <div className="p-5 overflow-auto max-h-[60vh] text-left text-slate-300 font-mono text-[11px] leading-relaxed bg-slate-950/80">
            <pre className="whitespace-pre-wrap select-text">{phpCode || 'PHP 代码模块加载中...'}</pre>
          </div>

        </div>
      </div>

    </div>
  );
}
