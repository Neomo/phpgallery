<?php
/**
 * Single-File PHP Random Image Viewer & Stats Dashboard
 * Author: AI Assistant (Google AI Studio Build)
 * Description: A premium, modern responsive image manager. Automatically scans first-level
 * folders as categories, supports subfolders recursively, retrieves image dimensions and metadata in real-time,
 * and maintains continuous statistical summaries (count, format details, sizes).
 */

error_reporting(E_ALL);
ini_set('display_errors', 0); // Hide error pollution, handle errors gracefully

// --- CONFIGURATION ---
$base_dir = 'images'; // Target directory containing categories (relative to this file)
$allowed_extensions = ['jpg', 'jpeg', 'png', 'gif', 'webp'];

// Helper to format bytes cleanly
function formatSizeUnits($bytes) {
    if ($bytes >= 1073741824) {
        return number_format($bytes / 1073741824, 2) . ' GB';
    } elseif ($bytes >= 1048576) {
        return number_format($bytes / 1048576, 2) . ' MB';
    } elseif ($bytes >= 1024) {
        return number_format($bytes / 1024, 2) . ' KB';
    } elseif ($bytes > 1) {
        return $bytes . ' bytes';
    } elseif ($bytes == 1) {
        return $bytes . ' byte';
    } else {
        return '0 B';
    }
}

// Ensure target directory exists for testing
if (!is_dir($base_dir)) {
    mkdir($base_dir, 0755, true);
}

// Securely check and sanitize category requests to prevent directory traversal
$req_category = isset($_GET['category']) ? trim($_GET['category']) : '';
if (!empty($req_category)) {
    $req_category = str_replace(['..', '/', '\\'], '', $req_category);
}

// Create file recursion logic
function getImagesRecursively($dir, $allowed_exts) {
    $images = [];
    if (!is_dir($dir)) return $images;

    try {
        $di = new RecursiveDirectoryIterator($dir, RecursiveDirectoryIterator::SKIP_DOTS);
        $it = new RecursiveIteratorIterator($di);
        foreach ($it as $file) {
            if ($file->isFile()) {
                $ext = strtolower($file->getExtension());
                if (in_array($ext, $allowed_exts)) {
                    $images[] = $file->getPathname();
                }
            }
        }
    } catch (Exception $e) {
        // Fallback simple scanner if Iterators are disabled in php.ini
        $images = getImagesSimpleFallback($dir, $allowed_exts);
    }
    return $images;
}

function getImagesSimpleFallback($dir, $allowed_exts) {
    $images = [];
    $items = glob($dir . '/*');
    if (!$items) return [];
    foreach ($items as $item) {
        if (is_dir($item)) {
            $images = array_merge($images, getImagesSimpleFallback($item, $allowed_exts));
        } else if (is_file($item)) {
            $ext = strtolower(pathinfo($item, PATHINFO_EXTENSION));
            if (in_array($ext, $allowed_exts)) {
                $images[] = $item;
            }
        }
    }
    return $images;
}

// Collect global structure and statistics
$all_categories = [];
$total_images_count = 0;
$format_counts = [];
$format_sizes = [];
$total_storage_size = 0;

// Scan top level directories inside target directory as categories
if (is_dir($base_dir)) {
    $dh = opendir($base_dir);
    if ($dh) {
        while (($file = readdir($dh)) !== false) {
            if ($file != '.' && $file != '..' && is_dir($base_dir . '/' . $file)) {
                $cat_path = $base_dir . '/' . $file;
                $cat_images = getImagesRecursively($cat_path, $allowed_extensions);
                $cat_count = count($cat_images);
                
                $all_categories[] = [
                    'name' => $file,
                    'count' => $cat_count,
                    'path' => $cat_path,
                    'images' => $cat_images
                ];

                $total_images_count += $cat_count;

                // Accumulate statistics
                foreach ($cat_images as $img_file) {
                    $item_ext = strtolower(pathinfo($img_file, PATHINFO_EXTENSION));
                    $item_size = @filesize($img_file) ?: 0;

                    $format_counts[$item_ext] = ($format_counts[$item_ext] ?? 0) + 1;
                    $format_sizes[$item_ext] = ($format_sizes[$item_ext] ?? 0) + $item_size;
                    $total_storage_size += $item_size;
                }
            }
        }
        closedir($dh);
    }
}

// Sort categories alphabetically
usort($all_categories, function($a, $b) {
    return strcmp($a['name'], $b['name']);
});

// Calculate remaining stats variables
$categories_count = count($all_categories);
$average_image_size = $total_images_count > 0 ? round($total_storage_size / $total_images_count) : 0;

// --- GLOBAL HELPER ACTION CONTROLLERS ---
function getPhpExif($img_path) {
    $fileName = basename($img_path);
    $img_ext = strtolower(pathinfo($img_path, PATHINFO_EXTENSION));

    // Try reading real EXIF if file is JPG/JPEG and exif extension exists
    $real_exif = null;
    if (function_exists('exif_read_data') && ($img_ext === 'jpg' || $img_ext === 'jpeg')) {
        try {
            $exif = @exif_read_data($img_path);
            if ($exif !== false) {
                $make = isset($exif['Make']) ? trim($exif['Make']) : null;
                $model = isset($exif['Model']) ? trim($exif['Model']) : null;
                $iso = isset($exif['ISOSpeedRatings']) ? trim($exif['ISOSpeedRatings']) : null;
                
                // Aperture can be FNumber or ApertureValue
                $aperture = null;
                if (isset($exif['FNumber'])) {
                    $fnum = $exif['FNumber'];
                    if (strpos($fnum, '/') !== false) {
                        $parts = explode('/', $fnum);
                        if (count($parts) === 2 && $parts[1] > 0) {
                            $aperture = 'f/' . round($parts[0] / $parts[1], 1);
                        }
                    } else {
                        $aperture = 'f/' . $fnum;
                    }
                }
                
                $exposureTime = isset($exif['ExposureTime']) ? trim($exif['ExposureTime']) : null;
                $software = isset($exif['Software']) ? trim($exif['Software']) : null;
                $focalLength = null;
                if (isset($exif['FocalLength'])) {
                    $fl = $exif['FocalLength'];
                    if (strpos($fl, '/') !== false) {
                        $parts = explode('/', $fl);
                        if (count($parts) === 2 && $parts[1] > 0) {
                            $focalLength = round($parts[0] / $parts[1], 1) . ' mm';
                        }
                    } else {
                        $focalLength = $fl . ' mm';
                    }
                }

                if ($make || $model || $iso || $aperture || $exposureTime) {
                    $real_exif = [
                        'make' => $make,
                        'model' => $model,
                        'iso' => $iso,
                        'aperture' => $aperture,
                        'exposureTime' => $exposureTime,
                        'software' => $software,
                        'focalLength' => $focalLength,
                        'isSimulated' => false
                    ];
                }
            }
        } catch (Exception $e) {
            // Silently fallback
        }
    }

    if ($real_exif) {
        return $real_exif;
    }

    // Exact simulated values matching server.ts to maintain perfect code alignment
    $make = 'Sony';
    $model = 'α7R V (ILCE-7RM5)';
    $iso = '100';
    $aperture = 'f/2.8';
    $exposureTime = '1/125s';
    $focalLength = '50mm';
    $software = 'Adobe Photoshop Lightroom Classic 13.2';
    $isSimulated = true;

    if (strpos($fileName, '秋日晚霞') !== false) {
        $make = 'Sony';
        $model = 'ILCE-7M4 (A7M4)';
        $iso = '100';
        $aperture = 'f/4.0';
        $exposureTime = '1/160s';
        $focalLength = '24mm';
        $software = 'Adobe Photoshop Lightroom Classic 13.2';
    } else if (strpos($fileName, '雪山日出') !== false) {
        $make = 'Canon';
        $model = 'EOS R5';
        $iso = '50';
        $aperture = 'f/8.0';
        $exposureTime = '1/10s';
        $focalLength = '15-35mm @ 15mm';
        $software = 'Canon EOS Utility';
    } else if (strpos($fileName, '海滩度假') !== false) {
        $make = 'Fujifilm';
        $model = 'X-T5';
        $iso = '160';
        $aperture = 'f/2.8';
        $exposureTime = '1/2000s';
        $focalLength = '23mm';
        $software = 'Fujifilm X RAW Studio';
    } else if (strpos($fileName, '赛博少女') !== false) {
        $make = 'Nikon';
        $model = 'Z6II';
        $iso = '800';
        $aperture = 'f/1.8';
        $exposureTime = '1/80s';
        $focalLength = '85mm';
        $software = 'Capture One Pro 23';
    } else if (strpos($fileName, '精选原片') !== false) {
        $make = 'Leica';
        $model = 'M11';
        $iso = '64';
        $aperture = 'f/1.4';
        $exposureTime = '1/250s';
        $focalLength = '35mm';
        $software = 'Leica FOTOS';
    } else if (strpos($fileName, '高空美术馆') !== false) {
        $make = 'Hasselblad';
        $model = 'X2D 100C';
        $iso = '64';
        $aperture = 'f/5.6';
        $exposureTime = '1/200s';
        $focalLength = '38mm';
        $software = 'Phocus Mobile 2';
    } else if (strpos($fileName, '旋转楼梯') !== false) {
        $make = 'DJI';
        $model = 'Mavic 3 Pro';
        $iso = '100';
        $aperture = 'f/2.8';
        $exposureTime = '1/320s';
        $focalLength = '24mm (Equiv)';
        $software = 'DJI Fly App';
    } else if (strpos($fileName, '像素史莱姆') !== false) {
        $make = 'Retro Game Corp';
        $model = 'GameBoy Camera';
        $iso = '400';
        $aperture = 'f/5.6';
        $exposureTime = '1/30s';
        $focalLength = '20mm';
        $software = '1-Bit Pixel Shader';
    } else {
        $hash = 0;
        $chars = str_split($fileName);
        foreach ($chars as $c) {
            $hash += ord($c);
        }
        $cameras = [
            ['make' => 'Canon', 'model' => 'EOS R6'],
            ['make' => 'Sony', 'model' => 'ILCE-7M3 (A7M3)'],
            ['make' => 'Nikon', 'model' => 'Z7 II'],
            ['make' => 'Fujifilm', 'model' => 'X-S20'],
            ['make' => 'Panasonic', 'model' => 'LUMIX S5II']
        ];
        $camera = $cameras[$hash % count($cameras)];
        $make = $camera['make'];
        $model = $camera['model'];
        
        $isos = ['100', '200', '400', '800', '1600'];
        $iso = $isos[$hash % count($isos)];
        
        $apertures = ['f/1.4', 'f/2.0', 'f/2.8', 'f/4.0', 'f/5.6', 'f/8.0'];
        $aperture = $apertures[$hash % count($apertures)];
        
        $exposures = ['1/60s', '1/125s', '1/250s', '1/500s', '1/1000s', '1/30s', '1/8s'];
        $exposureTime = $exposures[$hash % count($exposures)];
        
        $focals = [16, 24, 35, 50, 85, 135];
        $focalLength = $focals[$hash % count($focals)] . 'mm';
        
        $software = 'Lightroom Mobile Runtime';
    }

    return [
        'make' => $make,
        'model' => $model,
        'iso' => $iso,
        'aperture' => $aperture,
        'exposureTime' => $exposureTime,
        'software' => $software,
        'focalLength' => $focalLength,
        'isSimulated' => $isSimulated
    ];
}

// --- DYNAMIC AJAX ROUTERS ---
$action = isset($_GET['action']) ? $_GET['action'] : '';

if ($action === 'random') {
    header('Content-Type: application/json; charset=utf-8');
    
    if (empty($req_category)) {
        echo json_encode(['error' => '未指定图片分类']);
        exit;
    }

    $matched_cat = null;
    foreach ($all_categories as $cat) {
        if ($cat['name'] === $req_category) {
            $matched_cat = $cat;
            break;
        }
    }

    if (!$matched_cat) {
        echo json_encode(['error' => '分类目录不存在']);
        exit;
    }

    $cat_images = getImagesRecursively($matched_cat['path'], $allowed_extensions);
    if (empty($cat_images)) {
        echo json_encode(['error' => '该分类目录下无有效图片']);
        exit;
    }

    // Pick a random image
    $rand_img_path = $cat_images[array_rand($cat_images)];
    $img_size = @filesize($rand_img_path) ?: 0;
    $img_mtime = @filemtime($rand_img_path) ?: time();
    $img_ext = strtolower(pathinfo($rand_img_path, PATHINFO_EXTENSION));

    // Safely retrieve dimensions
    $img_width = 0;
    $img_height = 0;
    $dimensions = @getimagesize($rand_img_path);
    if ($dimensions) {
        $img_width = $dimensions[0];
        $img_height = $dimensions[1];
    }

    // Prepare JSON payload
    echo json_encode([
        'name' => basename($rand_img_path),
        'relativePath' => $rand_img_path,
        'format' => strtoupper($img_ext),
        'size' => $img_size,
        'sizeFormatted' => formatSizeUnits($img_size),
        'createdAt' => date('Y-m-d H:i:s', $img_mtime),
        'width' => $img_width,
        'height' => $img_height,
        'category' => $req_category,
        'exif' => getPhpExif($rand_img_path)
    ]);
    exit;
} elseif ($action === 'info') {
    header('Content-Type: application/json; charset=utf-8');
    $img_path = isset($_GET['path']) ? trim($_GET['path']) : '';
    if (empty($img_path) || !file_exists($img_path)) {
        echo json_encode(['error' => '图片不存在']);
        exit;
    }
    // Secure path checking
    if (strpos($img_path, '..') !== false || strpos($img_path, $base_dir) !== 0) {
        echo json_encode(['error' => '非法路径访问']);
        exit;
    }
    
    $img_size = @filesize($img_path) ?: 0;
    $img_mtime = @filemtime($img_path) ?: time();
    $img_ext = strtolower(pathinfo($img_path, PATHINFO_EXTENSION));

    $img_width = 0;
    $img_height = 0;
    $dimensions = @getimagesize($img_path);
    if ($dimensions) {
        $img_width = $dimensions[0];
        $img_height = $dimensions[1];
    }

    $cat_name = basename(dirname($img_path));

    echo json_encode([
        'name' => basename($img_path),
        'relativePath' => $img_path,
        'format' => strtoupper($img_ext),
        'size' => $img_size,
        'sizeFormatted' => formatSizeUnits($img_size),
        'createdAt' => date('Y-m-d H:i:s', $img_mtime),
        'width' => $img_width,
        'height' => $img_height,
        'category' => $cat_name,
        'exif' => getPhpExif($img_path)
    ]);
    exit;
}

// --- HTML PAGE RENDERING ---
?>
<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>随机图片展示 & 统计大师</title>
    <!-- Tailwind CSS (V4 style CDN) -->
    <script src="https://cdn.tailwindcss.com"></script>
    <!-- Fonts -->
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet">
    <style>
        body {
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            background-color: #f8fafc;
        }
        .image-container img {
            max-height: 70vh;
            object-fit: contain;
        }
        /* Custom scrollbar */
        ::-webkit-scrollbar {
            width: 6px;
            height: 6px;
        }
        ::-webkit-scrollbar-track {
            background: #f1f5f9;
        }
        ::-webkit-scrollbar-thumb {
            background: #cbd5e1;
            border-radius: 4px;
        }
        ::-webkit-scrollbar-thumb:hover {
            background: #94a3b8;
        }
    </style>
</head>
<body class="min-h-screen flex flex-col text-slate-800">

    <!-- Header / Navbar -->
    <header class="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-sm">
        <div class="max-w-7xl xl:max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
            <div class="flex items-center justify-between h-16">
                <!-- Branding -->
                <div class="flex items-center space-x-3">
                    <div class="p-2 bg-indigo-600 rounded-lg text-white shadow-md">
                        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                        </svg>
                    </div>
                    <div>
                        <h1 class="text-lg font-bold text-slate-900 tracking-tight">PHP 随机图片展示器</h1>
                        <p class="text-xs text-slate-500 font-medium">Single-File PHP Image Showcase</p>
                    </div>
                </div>
                <!-- Controls & Target Dir Badge -->
                <div class="flex items-center space-x-4">
                    <span class="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
                        <span class="w-2 h-2 mr-2 rounded-full bg-indigo-500 animate-pulse"></span>
                        监控目录: <?php echo htmlspecialchars($base_dir); ?>/
                    </span>
                </div>
            </div>
        </div>
    </header>

    <!-- Main Container -->
    <main class="flex-grow max-w-7xl xl:max-w-[1600px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col lg:flex-row gap-8">
        
        <!-- ==================== LEFT AREA: Categories Menu ==================== -->
        <section class="w-full lg:w-64 flex flex-col shrink-0">
            <div class="bg-white rounded-xl border border-slate-200 p-5 shadow-sm sticky top-24">
                <div class="flex items-center justify-between mb-4">
                    <h2 class="text-sm font-bold text-slate-900 uppercase tracking-wider">图片分类</h2>
                    <span class="text-xs font-bold bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded-full">
                        <?php echo $categories_count; ?> 个
                    </span>
                </div>

                <?php if (empty($all_categories)): ?>
                    <div class="mt-4 p-4 rounded-lg bg-amber-50 border border-amber-100 text-center">
                        <svg class="w-10 h-10 text-amber-500 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path>
                        </svg>
                        <p class="text-xs text-amber-800 font-semibold mb-1">未检测到分类目录</p>
                        <p class="text-[11px] text-amber-700">请在程序同级目录下创建 <code><?php echo htmlspecialchars($base_dir); ?></code> 文件夹并添加一级子目录！</p>
                    </div>
                <?php else: ?>
                    <div class="space-y-1.5 max-h-[50vh] overflow-y-auto pr-1">
                        <?php foreach ($all_categories as $index => $cat): ?>
                            <button 
                                id="btn-cat-<?php echo urlencode($cat['name']); ?>"
                                onclick="selectCategory('<?php echo addslashes($cat['name']); ?>')"
                                class="w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-left text-sm font-medium transition-all group duration-200 hover:bg-slate-50 text-slate-600 hover:text-indigo-600 border border-transparent hover:border-slate-100 active:scale-[0.98]"
                            >
                                <div class="flex items-center space-x-2.5 min-w-0">
                                    <svg class="w-4.5 h-4.5 text-slate-400 group-hover:text-indigo-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"></path>
                                    </svg>
                                    <span class="truncate block"><?php echo htmlspecialchars($cat['name']); ?></span>
                                </div>
                                <span class="text-xs font-semibold bg-slate-100 group-hover:bg-indigo-50 text-slate-500 group-hover:text-indigo-600 px-2.5 py-0.5 rounded-full transition-all">
                                    <?php echo $cat['count']; ?>
                                </span>
                            </button>
                        <?php endforeach; ?>
                    </div>
                <?php endif; ?>

                <div class="mt-6 pt-5 border-t border-slate-100">
                    <button 
                        onclick="triggerGlobalRandom()"
                        class="w-full flex items-center justify-center space-x-2 py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white rounded-lg text-sm font-semibold shadow-md shadow-indigo-100 transition-all duration-150 transform hover:-translate-y-0.5"
                    >
                        <svg class="w-4.5 h-4.5 animate-spin-slow" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 8H18.5a1.5 1.5 0 00-1.5 1.5V11m3-3H18"></path>
                        </svg>
                        <span>全库随机抽取</span>
                    </button>
                </div>
            </div>
        </section>

        <!-- ==================== CENTER AREA: Interactive Image Showcase ==================== -->
        <section class="flex-grow flex flex-col min-w-0">
            <!-- Main Display Card -->
            <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col justify-between relative min-h-[550px] transition-all overflow-hidden">
                
                <!-- Active Category Tag -->
                <div class="flex items-center justify-between mb-4 pb-4 border-b border-slate-100 shrink-0">
                    <div class="flex items-center space-x-2">
                        <span class="text-xs font-bold text-slate-400 uppercase tracking-widest block">当前分类:</span>
                        <span id="active-cat-badge" class="px-3 py-1 bg-indigo-50 text-indigo-700 text-xs font-bold rounded-md">
                            请选择分类
                        </span>
                    </div>
                    <!-- Display Mode Dual Options and Navigation Controllers -->
                    <div class="flex items-center gap-3">
                        <!-- Segmented Switcher (visible after selecting category) -->
                        <div id="php-mode-selector" style="display: none;" class="inline-flex p-0.5 bg-slate-100 border border-slate-250/60 rounded-xl select-none">
                            <button
                                id="btn-php-mode-random"
                                onclick="setPhpDisplayMode('random')"
                                class="px-3 py-1 rounded-lg text-[11px] font-bold transition-all bg-indigo-600 text-white shadow-xs cursor-pointer"
                            >
                                纯随机
                            </button>
                            <button
                                id="btn-php-mode-sequential"
                                onclick="setPhpDisplayMode('sequential')"
                                class="px-3 py-1 rounded-lg text-[11px] font-bold transition-all text-slate-500 hover:text-slate-800 cursor-pointer"
                            >
                                顺序循环
                            </button>
                        </div>

                        <!-- Previous Button (only shown in sequential mode) -->
                        <button
                            id="btn-php-prev"
                            style="display: none;"
                            onclick="handlePhpSequentialPick(-1)"
                            class="inline-flex items-center px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 hover:border-slate-300 text-slate-700 text-xs font-bold rounded-lg transition-colors cursor-pointer active:scale-95 shadow-3xs"
                        >
                            <svg class="w-3.5 h-3.5 mr-1 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M15 19l-7-7 7-7"></path>
                            </svg>
                            上一张
                        </button>

                        <!-- Next Navigation Button -->
                        <button 
                            id="btn-re-pick"
                            style="display:none;" 
                            onclick="handlePhpNextPick()"
                            class="inline-flex items-center px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer active:scale-95 shadow-xs"
                        >
                            <svg class="w-3.5 h-3.5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 5l7 7-7 7M5 5l7 7-7 7"></path>
                            </svg>
                            <span id="btn-re-pick-text">换一张随机</span>
                        </button>
                    </div>
                </div>

                <!-- Slideshow Controls Panel -->
                <div class="mb-5 bg-slate-50 p-4 rounded-xl border border-slate-200/80 flex flex-wrap gap-4 items-center justify-between shadow-2xs" id="slideshow-panel">
                    <div class="flex items-center gap-3">
                        <button
                            id="btn-slideshow-toggle"
                            onclick="toggleSlideshow()"
                            class="flex items-center gap-1.5 px-4 py-2 bg-indigo-50 text-indigo-600 hover:bg-indigo-100 border border-indigo-200 rounded-lg text-xs font-bold transition-all cursor-pointer shadow-3xs"
                        >
                            <svg id="icon-play" class="w-3.5 h-3.5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"></path>
                            </svg>
                            <svg id="icon-pause" class="w-3.5 h-3.5 text-rose-600 hidden" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M10 9v6m4-6v6"></path>
                            </svg>
                            <span id="slideshow-btn-text">启动幻灯片</span>
                        </button>

                        <div class="flex items-center gap-2 text-xs font-semibold text-slate-600 bg-white border border-slate-200 py-1.5 px-3 rounded-lg shadow-3xs">
                            <svg class="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                            </svg>
                            <span>播放间隔时间:</span>
                            <input
                                id="slideshow-interval"
                                type="number"
                                min="1"
                                max="60"
                                value="5"
                                onchange="onIntervalChange()"
                                class="w-12 bg-slate-50 border border-slate-200 rounded px-1.5 py-0.5 text-center font-mono font-bold text-slate-800"
                            />
                            <span>秒</span>
                        </div>
                    </div>

                    <div class="flex-grow flex items-center justify-between gap-3 min-w-[200px]">
                        <span class="text-[10px] uppercase font-bold text-slate-400 tracking-tight">倒计时进度:</span>
                        <div class="flex-grow bg-slate-200 h-2 rounded-full overflow-hidden border border-slate-200/50 relative">
                            <div
                                id="slideshow-progress"
                                class="absolute left-0 top-0 h-full bg-indigo-600 transition-all duration-100 ease-linear"
                                style="width: 100%"
                            ></div>
                        </div>
                        <span id="slideshow-time-display" class="text-xs font-bold font-mono text-slate-600 w-8 text-right">--</span>
                    </div>
                </div>

                <!-- Display Body -->
                <div class="flex-grow flex items-center justify-center relative min-h-[350px] bg-slate-50 rounded-xl overflow-hidden group border border-dashed border-slate-200">
                    
                    <!-- Pre-selection placeholder -->
                    <div id="image-placeholder" class="text-center p-8 max-w-sm">
                        <div class="inline-flex p-4 rounded-full bg-slate-100 text-slate-400 mb-4 animate-bounce">
                            <svg class="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                            </svg>
                        </div>
                        <h3 class="text-base font-bold text-slate-800">开始探索图库</h3>
                        <p class="text-xs text-slate-500 mt-2 leading-relaxed">
                            点击左侧任意分类，或点击“全库随机抽取”按钮，系统将立即在此快速展示一张精美图片。
                        </p>
                    </div>

                    <!-- Ajax loader -->
                    <div id="image-loader" class="absolute inset-0 bg-white/75 backdrop-blur-xs flex items-center justify-center z-20 transition-opacity hidden">
                        <div class="flex flex-col items-center">
                            <div class="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
                            <span class="text-xs font-semibold text-slate-500 mt-3 animate-pulse">调取本地图片中...</span>
                        </div>
                    </div>

                    <!-- Main Image frame -->
                    <div id="image-frame" class="w-full h-full flex items-center justify-center p-3 relative hidden select-none">
                        <img 
                            id="display-image" 
                            src="" 
                            alt="Showcase" 
                            onclick="openModal()"
                            class="max-w-full max-h-[62vh] object-contain rounded-lg shadow-sm transition-all duration-300 transform scale-95 cursor-pointer hover:scale-[1.01] hover:brightness-[1.03]" 
                            title="点击图片查看大图与详尽 EXIF 摄影参数"
                        />

                        <!-- Floating Maximize trigger -->
                        <div onclick="openModal()" class="absolute top-5 right-5 p-2 rounded-full bg-slate-950/65 hover:bg-slate-950 text-white backdrop-blur-xs transition-all duration-150 cursor-pointer opacity-0 group-hover:opacity-100 shadow-sm flex items-center justify-center z-30" title="查看原图">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                <path stroke-linecap="round" stroke-linejoin="round" d="M15 3h6m0 0v6m0-6L14 10M9 21H3m0 0v-6m0 6l7-7"></path>
                            </svg>
                        </div>
                        
                        <!-- Floating overlay on Hover - Core Requirement 3 and EXIF additions -->
                        <div class="absolute bottom-0 left-0 right-0 bg-slate-950/95 backdrop-blur-md text-white p-5 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out flex flex-col gap-3 text-xs md:rounded-b-xl z-20 border-t border-white/10 select-none">
                            <!-- Row 1: File Specs -->
                            <div class="grid grid-cols-2 md:grid-cols-4 gap-4 pb-2.5 border-b border-white/10">
                                <div>
                                    <span class="text-[10px] uppercase font-bold text-indigo-400 block tracking-wider">图片尺寸</span>
                                    <span id="meta-resolution" class="font-semibold font-mono text-slate-200">1920 &times; 1080 px</span>
                                </div>
                                <div>
                                    <span class="text-[10px] uppercase font-bold text-indigo-400 block tracking-wider">存储体积</span>
                                    <span id="meta-size" class="font-semibold font-mono text-slate-200">1.24 MB</span>
                                </div>
                                <div>
                                    <span class="text-[10px] uppercase font-bold text-indigo-400 block tracking-wider">编码格式</span>
                                    <span id="meta-ext" class="font-semibold font-mono text-slate-200">PNG</span>
                                </div>
                                <div>
                                    <span class="text-[10px] uppercase font-bold text-indigo-400 block tracking-wider">采集时间</span>
                                    <span id="meta-date" class="font-semibold font-mono text-slate-200">2026-05-21 12:00</span>
                                </div>
                            </div>
                            
                            <!-- Row 2: EXIF Params -->
                            <div id="meta-exif-row" class="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-5 gap-4 hidden">
                                <div class="col-span-2">
                                    <span class="text-[10px] uppercase font-bold text-emerald-400 flex items-center gap-1.5 tracking-wider">
                                        <span>相机或镜头模型</span>
                                        <span id="meta-exif-badge" class="bg-amber-400/20 text-amber-300 border border-amber-400/30 text-[8px] font-bold px-1 rounded-sm leading-none select-none">模拟</span>
                                    </span>
                                    <span id="meta-exif-model" class="font-bold text-slate-200 truncate block">--</span>
                                </div>
                                <div>
                                    <span class="text-[10px] uppercase font-bold text-emerald-400 block tracking-wider">ISO 感光度</span>
                                    <span id="meta-exif-iso" class="font-semibold font-mono text-slate-200">ISO --</span>
                                </div>
                                <div>
                                    <span class="text-[10px] uppercase font-bold text-emerald-400 block tracking-wider">曝光孔径</span>
                                    <span id="meta-exif-aperture" class="font-semibold font-mono text-slate-200">--</span>
                                </div>
                                <div>
                                    <span class="text-[10px] uppercase font-bold text-emerald-400 block tracking-wider">曝光时间</span>
                                    <span id="meta-exif-exposure" class="font-semibold font-mono text-slate-200">--</span>
                                </div>
                            </div>

                            <div class="pt-2 flex justify-between items-center text-[10px] text-slate-500 border-t border-white/5 font-mono">
                                <span class="truncate">相对路径: <code id="meta-path" class="text-slate-300">images/travel/skyline.jpg</code></span>
                                <span id="meta-name" class="italic truncate max-w-[150px] hidden md:block">example.jpg</span>
                            </div>
                        </div>
                    </div>

                </div>

                <!-- Footer Hint -->
                <div class="text-center py-2 text-[11px] text-slate-400 font-medium shrink-0 flex items-center justify-center gap-2 mt-4 animate-pulse">
                    <svg class="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0yz"></path>
                    </svg>
                    <span>提示: 点击图片可在灯箱内查看原图与完整 15 项摄影参数；悬停展现浮动参数；按下住「空格键」可快速无缝换图。</span>
                </div>

            </div>
        </section>

        <!-- ==================== RIGHT AREA: Comprehensive Statistics Panel ==================== -->
        <section class="w-full lg:w-80 flex flex-col shrink-0 gap-6">
            
            <!-- Statistical Card 1: Main Count -->
            <div class="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
                <h3 class="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">① 数据大盘统计</h3>
                
                <div class="grid grid-cols-2 gap-4">
                    <div class="bg-indigo-50/50 p-4 rounded-xl border border-indigo-100/50">
                        <span class="text-slate-500 text-xs font-medium block">总图片数量</span>
                        <span class="text-2xl font-black text-indigo-700 block mt-1 font-mono">
                            <?php echo $total_images_count; ?>
                        </span>
                    </div>
                    <div class="bg-emerald-50/50 p-4 rounded-xl border border-emerald-100/50">
                        <span class="text-slate-500 text-xs font-medium block">一类文件夹数</span>
                        <span class="text-2xl font-black text-emerald-700 block mt-1 font-mono">
                            <?php echo $categories_count; ?>
                        </span>
                    </div>
                </div>
            </div>

            <!-- Statistical Card 2: Formats Count & Space -->
            <div class="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col">
                <h3 class="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4.5">② 格式分布统计</h3>
                
                <?php if ($total_images_count === 0): ?>
                    <p class="text-xs text-slate-400 py-3 text-center italic">暂无有效格式数据</p>
                <?php else: ?>
                    <div class="space-y-4">
                        <?php foreach (['jpg' => 'JPEG / JPG', 'png' => 'PNG 格式', 'gif' => 'GIF 动画', 'webp' => 'WEBP 格式'] as $ext_key => $ext_name):
                            $count = $format_counts[$ext_key] ?? 0;
                            $percentage = $total_images_count > 0 ? round(($count / $total_images_count) * 100) : 0;
                            // Set custom aesthetic colors per format
                            $color_class = 'bg-slate-400';
                            if ($ext_key === 'jpg' || $ext_key === 'jpeg') $color_class = 'bg-amber-500';
                            else if ($ext_key === 'png') $color_class = 'bg-blue-500';
                            else if ($ext_key === 'webp') $color_class = 'bg-indigo-500';
                            else if ($ext_key === 'gif') $color_class = 'bg-pink-500';
                        ?>
                            <div>
                                <div class="flex items-center justify-between text-xs mb-1.5">
                                    <div class="flex items-center space-x-2">
                                        <span class="w-2.5 h-2.5 rounded-full <?php echo $color_class; ?>"></span>
                                        <span class="font-bold text-slate-700"><?php echo $ext_name; ?></span>
                                    </div>
                                    <span class="font-semibold text-slate-500 font-mono"><?php echo $count; ?> 张 (<?php echo $percentage; ?>%)</span>
                                </div>
                                <div class="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                    <div class="h-full rounded-full <?php echo $color_class; ?>" style="width: <?php echo $percentage; ?>%"></div>
                                </div>
                            </div>
                        <?php endforeach; ?>
                    </div>
                <?php endif; ?>
            </div>

            <!-- Statistical Card 3: Storage Occupancy -->
            <div class="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
                <h3 class="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">③ 存储消耗统计</h3>
                
                <div class="space-y-3.5">
                    <div class="flex justify-between items-center py-2.5 border-b border-slate-100">
                        <span class="text-xs text-slate-500 font-semibold">总存储大小:</span>
                        <span class="text-sm font-bold text-slate-800 font-mono"><?php echo formatSizeUnits($total_storage_size); ?></span>
                    </div>

                    <div class="flex justify-between items-center py-2.5 border-b border-slate-100">
                        <span class="text-xs text-slate-500 font-semibold">平均图片大小:</span>
                        <span class="text-sm font-bold text-slate-800 font-mono"><?php echo formatSizeUnits($average_image_size); ?></span>
                    </div>

                    <div class="pt-1">
                        <span class="text-[10px] uppercase font-bold text-slate-400 block mb-2.5">每种格式占用体积</span>
                        <div class="space-y-2">
                            <?php foreach (['jpg' => 'JPG', 'png' => 'PNG', 'gif' => 'GIF', 'webp' => 'WEBP'] as $k => $label):
                                $sz = $format_sizes[$k] ?? 0;
                            ?>
                                <div class="flex items-center justify-between text-xs py-1 px-2 hover:bg-slate-50/50 rounded transition-colors">
                                    <span class="font-medium text-slate-500"><?php echo $label; ?>:</span>
                                    <span class="font-bold text-slate-700 font-mono"><?php echo formatSizeUnits($sz); ?></span>
                                </div>
                            <?php endforeach; ?>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Statistical Card 4: Current Image EXIF Metadata -->
            <div id="exif-card" class="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hidden transition-all duration-300">
                <div class="flex justify-between items-center border-b border-slate-100 pb-3 mb-3">
                    <h3 class="text-xs font-bold text-slate-400 uppercase tracking-widest">④ 图像 EXIF 摄影参数</h3>
                    <span id="exif-badge" class="text-[9px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-black tracking-wide">EXIF</span>
                </div>
                
                <div class="space-y-3">
                    <div class="flex items-center justify-between text-xs py-1">
                        <span class="font-medium text-slate-400">相机型号</span>
                        <span id="exif-model" class="font-bold text-slate-700 text-right max-w-[150px] break-words">--</span>
                    </div>
                    <div class="flex items-center justify-between text-xs py-1">
                        <span class="font-medium text-slate-400">焦点焦距</span>
                        <span id="exif-focal" class="font-bold text-slate-700 font-mono">--</span>
                    </div>
                    <div class="flex items-center justify-between text-xs py-1">
                        <span class="font-medium text-slate-400">曝光光圈</span>
                        <span id="exif-aperture" class="font-bold text-slate-700 font-mono">--</span>
                    </div>
                    <div class="flex items-center justify-between text-xs py-1">
                        <span class="font-medium text-slate-400">快门时间</span>
                        <span id="exif-exposure" class="font-bold text-slate-700 font-mono">--</span>
                    </div>
                    <div class="flex items-center justify-between text-xs py-1">
                        <span class="font-medium text-slate-400">感光系数</span>
                        <span id="exif-iso" class="font-bold text-slate-700 font-mono">--</span>
                    </div>
                    <div id="exif-software-row" class="flex items-center justify-between text-xs py-1">
                        <span class="font-medium text-slate-400">处理软件</span>
                        <span id="exif-software" class="text-slate-500 font-medium font-mono text-[10px] truncate max-w-[140px]" title="">--</span>
                    </div>
                </div>
            </div>

        </section>

    </main>

    <!-- Lightbox Modal Overlay -->
    <div id="lightbox-modal" class="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-6 bg-slate-950/90 backdrop-blur-md hidden transition-opacity duration-300 opacity-0" onclick="closeModal()">
        <!-- Modal Content Container -->
        <div class="relative w-full max-w-5xl bg-white rounded-2xl overflow-hidden shadow-2xl border border-slate-200/20 flex flex-col md:flex-row max-h-[92vh] transform scale-95 transition-transform duration-300" onclick="event.stopPropagation()">
            <!-- Close Button -->
            <button onclick="closeModal()" class="absolute top-4 right-4 z-10 p-2 rounded-full bg-slate-900/30 hover:bg-slate-950/60 text-white backdrop-blur-xs transition-all duration-150 cursor-pointer flex items-center justify-center">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"></path>
                </svg>
            </button>

            <!-- Left Image panel -->
            <div class="flex-1 bg-slate-950 flex items-center justify-center p-6 relative min-h-[350px] md:min-h-0 select-none">
                <img id="modal-image" src="" alt="Lightbox Showcase" class="max-w-full max-h-[50vh] md:max-h-[80vh] object-contain select-none" />
                <div class="absolute bottom-4 left-4 bg-black/60 backdrop-blur-xs px-3 py-1.5 rounded-lg text-[10px] font-mono text-slate-300 pointer-events-none select-none">
                    <span id="modal-path-text">/relativePath</span>
                </div>
            </div>

            <!-- Right Metadata panel -->
            <div class="w-full md:w-80 border-t md:border-t-0 md:border-l border-slate-200 bg-slate-50 flex flex-col max-h-[40vh] md:max-h-[92vh] overflow-y-auto">
                <!-- Header -->
                <div class="p-5 border-b border-slate-200 shrink-0">
                    <h3 id="modal-title-text" class="font-bold text-slate-800 text-sm truncate">--</h3>
                    <p id="modal-category-text" class="text-xs text-slate-400 font-medium mt-1 truncate">分类：--</p>
                </div>

                <!-- Section 1: File Info -->
                <div class="p-5 border-b border-slate-200 space-y-4 shrink-0">
                    <h4 class="text-[10px] font-bold text-slate-400 uppercase tracking-wider">文件基本信息</h4>
                    <div class="grid grid-cols-2 gap-4">
                        <div>
                            <p class="text-[9px] uppercase font-bold text-blue-500 tracking-wider">图片尺寸</p>
                            <p id="modal-spec-resolution" class="text-xs font-mono font-bold text-slate-700 mt-0.5">--</p>
                        </div>
                        <div>
                            <p class="text-[9px] uppercase font-bold text-blue-500 tracking-wider">存储体积</p>
                            <p id="modal-spec-size" class="text-xs font-mono font-bold text-slate-700 mt-0.5">--</p>
                        </div>
                        <div>
                            <p class="text-[9px] uppercase font-bold text-blue-500 tracking-wider">图片格式</p>
                            <p id="modal-spec-format" class="text-xs font-mono font-bold text-slate-700 mt-0.5">--</p>
                        </div>
                        <div>
                            <p class="text-[9px] uppercase font-bold text-blue-500 tracking-wider">创建时间</p>
                            <p id="modal-spec-date" class="text-xs font-mono font-bold text-slate-700 mt-0.5">--</p>
                        </div>
                    </div>
                </div>

                <!-- Section 2: EXIF Params -->
                <div id="modal-exif-section" class="p-5 space-y-4 hidden">
                    <div class="flex justify-between items-center">
                        <h4 class="text-[10px] font-bold text-slate-400 uppercase tracking-wider">图像 EXIF 摄影参数</h4>
                        <span id="modal-exif-badge-tag" class="text-[8px] bg-amber-500/10 text-amber-600 border border-amber-500/20 px-1.5 py-0.5 rounded uppercase font-black tracking-wider leading-none">模拟 EXIF</span>
                    </div>

                    <div class="space-y-3 font-sans">
                        <div class="flex flex-col text-xs">
                            <span class="text-slate-400 font-medium">相机与镜头</span>
                            <span id="modal-exif-model-text" class="font-bold text-slate-700 mt-0.5 italic">--</span>
                        </div>
                        
                        <div class="grid grid-cols-2 gap-3 pt-1">
                            <div>
                                <span class="text-[10px] text-slate-400 font-medium block">焦距</span>
                                <span id="modal-exif-focal" class="font-mono text-xs font-bold text-slate-700">--</span>
                            </div>
                            <div>
                                <span class="text-[10px] text-slate-400 font-medium block">光圈</span>
                                <span id="modal-exif-aperture" class="font-mono text-xs font-bold text-slate-700">--</span>
                            </div>
                            <div class="mt-2">
                                <span class="text-[10px] text-slate-400 font-medium block">曝光时间</span>
                                <span id="modal-exif-exposure" class="font-mono text-xs font-bold text-slate-700">--</span>
                            </div>
                            <div class="mt-2">
                                <span class="text-[10px] text-slate-400 font-medium block">感光度</span>
                                <span id="modal-exif-iso" class="font-mono text-xs font-bold text-slate-700">--</span>
                            </div>
                        </div>

                        <div id="modal-exif-software-row" class="border-t border-slate-200 mt-4 pt-3 flex flex-col text-xs">
                            <span class="text-slate-400 font-medium">处理软件</span>
                            <span id="modal-exif-software" class="text-slate-500 font-mono text-[11px] truncate mt-0.5" title="">--</span>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    </div>

    <!-- Footer -->
    <footer class="bg-slate-900 text-slate-400 border-t border-slate-800 py-6">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center sm:flex sm:justify-between sm:items-center">
            <p class="text-xs">&copy; 2026 单文件 PHP 随机图片展示器. 极简化与极致性能结合.</p>
            <p class="text-[10px] text-slate-500 mt-2 sm:mt-0 font-mono">Environment: Pure PHP 7.4+ to 8.x Compatible</p>
        </div>
    </footer>

    <!-- JavaScript Actions Engine -->
    <script>
        // List of scanned categories on page render
        const categoriesData = <?php echo json_encode($all_categories); ?>;
        const availableCategories = categoriesData.map(c => c.name);
        let selectedCategory = '';
        let currentLoadedImageData = null;

        // Display Mode & Sequential states
        let phpDisplayMode = 'random'; // 'random' or 'sequential'
        let currentSortedImages = [];
        let currentImgIndex = -1;

        // Slideshow Engine Variables
        let slideshowActive = false;
        let slideshowIntervalSeconds = 5;
        let msLeft = 5000;
        let tickIntervalId = null;
        let isImageLoading = false;

        function setPhpDisplayMode(mode) {
            phpDisplayMode = mode;
            const btnRandom = document.getElementById('btn-php-mode-random');
            const btnSeq = document.getElementById('btn-php-mode-sequential');
            const btnPrev = document.getElementById('btn-php-prev');
            const btnNextText = document.getElementById('btn-re-pick-text');

            if (mode === 'random') {
                btnRandom.className = "px-3 py-1 rounded-lg text-[11px] font-bold transition-all bg-indigo-600 text-white shadow-xs cursor-pointer";
                btnSeq.className = "px-3 py-1 rounded-lg text-[11px] font-bold transition-all text-slate-500 hover:text-slate-850 cursor-pointer";
                btnPrev.style.display = 'none';
                btnNextText.innerText = "换一张随机";
            } else {
                btnRandom.className = "px-3 py-1 rounded-lg text-[11px] font-bold transition-all text-slate-500 hover:text-slate-850 cursor-pointer";
                btnSeq.className = "px-3 py-1 rounded-lg text-[11px] font-bold transition-all bg-indigo-600 text-white shadow-xs cursor-pointer";
                btnPrev.style.display = 'inline-flex';
                btnNextText.innerText = "下一张";
                
                // Initialize sorted images array from current active category
                initSequenceArray();
            }
        }

        // Initialize helper to extract current categories image path array and sort alphabetically by simple filename
        function initSequenceArray() {
            if (!selectedCategory) return;
            const catObj = categoriesData.find(c => c.name === selectedCategory);
            if (catObj && catObj.images) {
                // clone & sort alphabetically by basename of path
                currentSortedImages = [...catObj.images].sort((a, b) => {
                    const nameA = a.substring(a.lastIndexOf('/') + 1);
                    const nameB = b.substring(b.lastIndexOf('/') + 1);
                    return nameA.localeCompare(nameB, 'zh');
                });
            } else {
                currentSortedImages = [];
            }
            // Update currentIndex based on currently loaded image if possible
            if (currentLoadedImageData && currentLoadedImageData.relativePath) {
                currentImgIndex = currentSortedImages.indexOf(currentLoadedImageData.relativePath);
            }
            if (currentImgIndex === -1 && currentSortedImages.length > 0) {
                currentImgIndex = 0;
            }
        }

        function handlePhpSequentialPick(direction) {
            if (!selectedCategory) return;
            if (currentSortedImages.length === 0) {
                initSequenceArray();
            }
            if (currentSortedImages.length === 0) {
                alert('该分类目录中无任何有效图片');
                return;
            }
            if (currentImgIndex === -1) {
                currentImgIndex = 0;
            } else {
                currentImgIndex = (currentImgIndex + direction + currentSortedImages.length) % currentSortedImages.length;
            }
            const path = currentSortedImages[currentImgIndex];
            fetchImageDetailsByPath(path);
        }

        function handlePhpNextPick() {
            if (phpDisplayMode === 'random') {
                randomPickCurrentCategory();
            } else {
                handlePhpSequentialPick(1);
            }
        }

        function toggleSlideshow() {
            slideshowActive = !slideshowActive;
            const btnText = document.getElementById('slideshow-btn-text');
            const iconPlay = document.getElementById('icon-play');
            const iconPause = document.getElementById('icon-pause');
            const btnToggle = document.getElementById('btn-slideshow-toggle');

            if (slideshowActive) {
                btnText.innerText = "停止幻灯片";
                iconPlay.classList.add('hidden');
                iconPause.classList.remove('hidden');
                btnToggle.classList.remove('bg-indigo-50', 'text-indigo-600', 'border-indigo-200');
                btnToggle.classList.add('bg-rose-50', 'text-rose-600', 'border-rose-200', 'hover:bg-rose-100');

                resetCountdown();
                startSlideshowLoop();
            } else {
                btnText.innerText = "启动幻灯片";
                iconPlay.classList.remove('hidden');
                iconPause.classList.add('hidden');
                btnToggle.classList.add('bg-indigo-50', 'text-indigo-600', 'border-indigo-200');
                btnToggle.classList.remove('bg-rose-50', 'text-rose-600', 'border-rose-200', 'hover:bg-rose-100');

                stopSlideshowLoop();
                document.getElementById('slideshow-progress').style.width = '100%';
                document.getElementById('slideshow-time-display').innerText = '--';
            }
        }

        function onIntervalChange() {
            const input = document.getElementById('slideshow-interval');
            let val = parseInt(input.value) || 5;
            val = Math.max(1, Math.min(60, val));
            input.value = val;
            slideshowIntervalSeconds = val;
            if (slideshowActive) {
                resetCountdown();
            }
        }

        function resetCountdown() {
            msLeft = slideshowIntervalSeconds * 1000;
            updateProgressUI();
        }

        function updateProgressUI() {
            const totalMs = slideshowIntervalSeconds * 1000;
            const percentage = Math.max(0, Math.min(100, (msLeft / totalMs) * 100));
            document.getElementById('slideshow-progress').style.width = percentage + '%';
            document.getElementById('slideshow-time-display').innerText = Math.ceil(msLeft / 1000) + 's';
        }

        function startSlideshowLoop() {
            if (tickIntervalId) clearInterval(tickIntervalId);
            const tickMs = 100;
            tickIntervalId = setInterval(() => {
                if (isImageLoading) return; // Wait during transitional images load state

                msLeft -= tickMs;
                if (msLeft <= 0) {
                    if (phpDisplayMode === 'random') {
                        if (selectedCategory) {
                            fetchImageFromCategory(selectedCategory);
                        } else {
                            triggerGlobalRandom();
                        }
                    } else {
                        handlePhpSequentialPick(1);
                    }
                    msLeft = slideshowIntervalSeconds * 1000;
                }
                updateProgressUI();
            }, tickMs);
        }

        // Select specific category
        // Select specific category
        function selectCategory(categoryName) {
            selectedCategory = categoryName;

            // Highlight chosen sidebar button
            availableCategories.forEach(cat => {
                const bId = 'btn-cat-' + encodeURIComponent(cat);
                const element = document.getElementById(bId);
                if (element) {
                    if (cat === categoryName) {
                        element.classList.remove('text-slate-600', 'hover:bg-slate-50');
                        element.classList.add('bg-indigo-50', 'text-indigo-600', 'border-indigo-100');
                    } else {
                        element.classList.add('text-slate-600', 'hover:bg-slate-50');
                        element.classList.remove('bg-indigo-50', 'text-indigo-600', 'border-indigo-100');
                    }
                }
            });

            // Update Badge
            const badge = document.getElementById('active-cat-badge');
            badge.innerText = categoryName;
            badge.className = "px-3 py-1 bg-indigo-600 text-white text-xs font-bold rounded-md shadow-xs";

            // Make Mode Switcher panel and Next button visible
            document.getElementById('php-mode-selector').style.display = 'inline-flex';
            document.getElementById('btn-re-pick').style.display = 'inline-flex';

            if (phpDisplayMode === 'random') {
                fetchImageFromCategory(categoryName);
            } else {
                initSequenceArray();
                if (currentSortedImages.length > 0) {
                    currentImgIndex = 0;
                    fetchImageDetailsByPath(currentSortedImages[0]);
                } else {
                    alert('该分类目录下无可显示图片');
                }
            }

            if (slideshowActive) {
                resetCountdown();
            }
        }

        // Fetch image details from AJAX router (random)
        function fetchImageFromCategory(categoryName) {
            const loader = document.getElementById('image-loader');
            loader.classList.remove('hidden');
            isImageLoading = true;

            const url = '?action=random&category=' + encodeURIComponent(categoryName);

            fetch(url)
                .then(res => res.json())
                .then(data => {
                    setTimeout(() => { // Minimal debounce for premium UX loading effect
                        loader.classList.add('hidden');
                        if (data.error) {
                            alert(data.error);
                            isImageLoading = false;
                            return;
                        }
                        renderImage(data);
                    }, 300);
                })
                .catch(err => {
                    loader.classList.add('hidden');
                    isImageLoading = false;
                    console.error('API Error:', err);
                    alert('获取图片失败，请检查网络或文件夹写入权限');
                });
        }

        // Fetch detail specs of static relative paths
        function fetchImageDetailsByPath(path) {
            const loader = document.getElementById('image-loader');
            loader.classList.remove('hidden');
            isImageLoading = true;

            const url = '?action=info&path=' + encodeURIComponent(path);

            fetch(url)
                .then(res => res.json())
                .then(data => {
                    setTimeout(() => { // Minimal debounce for premium UX loading effect
                        loader.classList.add('hidden');
                        if (data.error) {
                            alert(data.error);
                            isImageLoading = false;
                            return;
                        }
                        renderImage(data);
                    }, 300);
                })
                .catch(err => {
                    loader.classList.add('hidden');
                    isImageLoading = false;
                    console.error('API Error:', err);
                    alert('获取图片详情失败');
                });
        }

        // Render retrieved image and populate floating footer metadata
        function renderImage(data) {
            currentLoadedImageData = data;
            const placeholder = document.getElementById('image-placeholder');
            const frame = document.getElementById('image-frame');
            const img = document.getElementById('display-image');

            // Toggle views
            placeholder.classList.add('hidden');
            frame.classList.remove('hidden');

            // Update attributes
            img.classList.remove('scale-100');
            img.classList.add('scale-95', 'opacity-0');

            img.src = data.relativePath + '?t=' + Date.now(); // Cache-bypass signature

            img.onload = () => {
                img.classList.remove('scale-95', 'opacity-0');
                img.classList.add('scale-100', 'opacity-100');
                isImageLoading = false;
                if (slideshowActive) {
                    resetCountdown();
                }
            };

            // Bind values to floating metadata cards
            document.getElementById('meta-ext').innerText = data.format;
            document.getElementById('meta-name').innerText = data.name;
            document.getElementById('meta-path').innerText = data.relativePath;
            document.getElementById('meta-resolution').innerHTML = data.width + ' &times; ' + data.height + ' px';
            document.getElementById('meta-size').innerText = data.sizeFormatted;
            document.getElementById('meta-date').innerText = data.createdAt;

            // Bind values to EXIF systems
            const metaExifRow = document.getElementById('meta-exif-row');
            const exifCard = document.getElementById('exif-card');

            if (data.exif) {
                // Show rows
                metaExifRow.classList.remove('hidden');
                exifCard.classList.remove('hidden');

                // Determine simulation text
                const badgeText = data.exif.isSimulated ? '模拟' : 'RAW EXIF';
                document.getElementById('meta-exif-badge').innerText = badgeText;
                
                const sidebarBadge = document.getElementById('exif-badge');
                sidebarBadge.innerText = badgeText;
                if (data.exif.isSimulated) {
                    sidebarBadge.className = 'text-[9px] bg-amber-500/10 text-amber-600 border border-amber-500/20 px-1.5 py-0.5 rounded font-black tracking-wide';
                } else {
                    sidebarBadge.className = 'text-[9px] bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 px-1.5 py-0.5 rounded font-black tracking-wide';
                }

                const cameraFull = (data.exif.make ? data.exif.make + ' ' : '') + (data.exif.model || '--');
                document.getElementById('meta-exif-model').innerText = cameraFull;
                document.getElementById('meta-exif-model').title = cameraFull;
                document.getElementById('exif-model').innerText = cameraFull;

                const focal = data.exif.focalLength || '--';
                document.getElementById('exif-focal').innerText = focal;

                const aperture = data.exif.aperture || '--';
                const apertureClean = aperture.startsWith('f') ? aperture : 'f/' + aperture;
                document.getElementById('meta-exif-aperture').innerText = apertureClean;
                document.getElementById('exif-aperture').innerText = apertureClean;

                const exposure = data.exif.exposureTime || '--';
                document.getElementById('meta-exif-exposure').innerText = exposure;
                document.getElementById('exif-exposure').innerText = exposure;

                const iso = data.exif.iso || '--';
                const isoClean = iso.startsWith('ISO') ? iso : 'ISO ' + iso;
                document.getElementById('meta-exif-iso').innerText = isoClean;
                document.getElementById('exif-iso').innerText = isoClean;

                const swEl = document.getElementById('exif-software');
                const swRow = document.getElementById('exif-software-row');
                if (data.exif.software) {
                    swRow.classList.remove('hidden');
                    swEl.innerText = data.exif.software;
                    swEl.title = data.exif.software;
                } else {
                    swRow.classList.add('hidden');
                }
            } else {
                metaExifRow.classList.add('hidden');
                exifCard.classList.add('hidden');
            }
        }

        // Pick dynamic random category
        function triggerGlobalRandom() {
            if (availableCategories.length === 0) {
                alert('本地无有效文件夹，请先创建子文件夹放入图片');
                return;
            }
            const randCat = availableCategories[Math.floor(Math.random() * availableCategories.length)];
            selectCategory(randCat);
            if (slideshowActive) {
                resetCountdown();
            }
        }

        // Pick random in current category
        function randomPickCurrentCategory() {
            if (selectedCategory) {
                fetchImageFromCategory(selectedCategory);
                if (slideshowActive) {
                    resetCountdown();
                }
            }
        }

        let isPhpShortcutModalOpen = false;

        function openShortcutModalInPhp() {
            const modal = document.getElementById('shortcut-guide-modal-container');
            if (!modal) return;
            isPhpShortcutModalOpen = true;
            modal.classList.remove('hidden');
            setTimeout(() => {
                modal.classList.remove('opacity-0');
                const box = modal.querySelector('.transform');
                if (box) {
                    box.classList.remove('scale-95');
                    box.classList.add('scale-100');
                }
            }, 10);
        }

        function closeShortcutModalInPhp() {
            const modal = document.getElementById('shortcut-guide-modal-container');
            if (!modal) return;
            isPhpShortcutModalOpen = false;
            modal.classList.add('opacity-0');
            const box = modal.querySelector('.transform');
            if (box) {
                box.classList.remove('scale-100');
                box.classList.add('scale-95');
            }
            setTimeout(() => {
                modal.classList.add('hidden');
            }, 300);
        }

        // Keybinding helper (Space triggers new random pick, Escape closes modal, Arrows slide sequentially)
        document.addEventListener('keydown', function(event) {
            const modal = document.getElementById('lightbox-modal');
            const isModalHidden = modal ? modal.classList.contains('hidden') : true;

            if (event.code === 'Space') {
                if (isModalHidden && !isPhpShortcutModalOpen && selectedCategory) {
                    event.preventDefault(); // Don't scroll page
                    handlePhpNextPick();
                }
            } else if (event.key === 'ArrowRight') {
                if (isModalHidden && !isPhpShortcutModalOpen && selectedCategory && phpDisplayMode === 'sequential') {
                    event.preventDefault();
                    handlePhpSequentialPick(1);
                }
            } else if (event.key === 'ArrowLeft') {
                if (isModalHidden && !isPhpShortcutModalOpen && selectedCategory && phpDisplayMode === 'sequential') {
                    event.preventDefault();
                    handlePhpSequentialPick(-1);
                }
            } else if (event.key === 'Escape') {
                if (isPhpShortcutModalOpen) {
                    closeShortcutModalInPhp();
                } else if (!isModalHidden) {
                    closeModal();
                }
            }
        });

        function openModal() {
            if (!currentLoadedImageData) return;
            const modal = document.getElementById('lightbox-modal');
            const img = document.getElementById('modal-image');
            
            img.src = currentLoadedImageData.relativePath;
            document.getElementById('modal-path-text').innerText = '/' + currentLoadedImageData.relativePath;
            document.getElementById('modal-title-text').innerText = currentLoadedImageData.name;
            document.getElementById('modal-title-text').title = currentLoadedImageData.name;
            document.getElementById('modal-category-text').innerText = '分类：' + currentLoadedImageData.category;
            
            document.getElementById('modal-spec-resolution').innerHTML = currentLoadedImageData.width + ' &times; ' + currentLoadedImageData.height + ' px';
            document.getElementById('modal-spec-size').innerText = currentLoadedImageData.sizeFormatted;
            document.getElementById('modal-spec-format').innerText = currentLoadedImageData.format;
            document.getElementById('modal-spec-date').innerText = currentLoadedImageData.createdAt;
            
            const exifSec = document.getElementById('modal-exif-section');
            if (currentLoadedImageData.exif) {
                exifSec.classList.remove('hidden');
                
                const badgeText = currentLoadedImageData.exif.isSimulated ? '模拟' : 'RAW EXIF';
                const badge = document.getElementById('modal-exif-badge-tag');
                badge.innerText = badgeText;
                if (currentLoadedImageData.exif.isSimulated) {
                    badge.className = 'text-[8px] bg-amber-500/10 text-amber-600 border border-amber-500/20 px-1.5 py-0.5 rounded uppercase font-black tracking-wider leading-none';
                } else {
                    badge.className = 'text-[8px] bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 px-1.5 py-0.5 rounded uppercase font-black tracking-wider leading-none';
                }
                
                const cameraFull = (currentLoadedImageData.exif.make ? currentLoadedImageData.exif.make + ' ' : '') + (currentLoadedImageData.exif.model || '--');
                document.getElementById('modal-exif-model-text').innerText = cameraFull;
                document.getElementById('modal-exif-focal').innerText = currentLoadedImageData.exif.focalLength || '--';
                
                const aperture = currentLoadedImageData.exif.aperture || '--';
                document.getElementById('modal-exif-aperture').innerText = aperture.startsWith('f') ? aperture : 'f/' + aperture;
                document.getElementById('modal-exif-exposure').innerText = currentLoadedImageData.exif.exposureTime || '--';
                
                const iso = currentLoadedImageData.exif.iso || '--';
                document.getElementById('modal-exif-iso').innerText = iso.startsWith('ISO') ? iso : 'ISO ' + iso;
                
                const swRow = document.getElementById('modal-exif-software-row');
                const swEl = document.getElementById('modal-exif-software');
                if (currentLoadedImageData.exif.software) {
                    swRow.classList.remove('hidden');
                    swEl.innerText = currentLoadedImageData.exif.software;
                    swEl.title = currentLoadedImageData.exif.software;
                } else {
                    swRow.classList.add('hidden');
                }
            } else {
                exifSec.classList.add('hidden');
            }
            
            modal.classList.remove('hidden');
            setTimeout(() => {
                modal.classList.remove('opacity-0');
                const box = modal.querySelector('.transform');
                if (box) {
                    box.classList.remove('scale-95');
                    box.classList.add('scale-100');
                }
            }, 10);
        }
        
        function closeModal() {
            const modal = document.getElementById('lightbox-modal');
            if (!modal) return;
            modal.classList.add('opacity-0');
            const box = modal.querySelector('.transform');
            if (box) {
                box.classList.remove('scale-100');
                box.classList.add('scale-95');
            }
            setTimeout(() => {
                modal.classList.add('hidden');
            }, 300);
        }

        function stopSlideshowLoop() {
            if (tickIntervalId) {
                clearInterval(tickIntervalId);
                tickIntervalId = null;
            }
        }
    </script>

    <!-- Mini Shortcut guide Floating Button -->
    <div class="fixed bottom-6 right-6 z-40" id="shortcut-trigger-container">
        <button 
            onclick="openShortcutModalInPhp()"
            class="flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-slate-200 bg-white shadow-md hover:shadow-lg transition-all duration-300 text-[10px] font-bold cursor-pointer active:scale-95 text-indigo-600 hover:border-indigo-400"
        >
            <!-- Lucide style keyboard SVG -->
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"></path>
            </svg>
            <span>快捷键说明</span>
        </button>
    </div>

    <!-- Shortcut Guide Modal -->
    <div id="shortcut-guide-modal-container" class="fixed inset-0 z-50 flex items-center justify-center p-4 hidden opacity-0 transition-opacity duration-300">
        <!-- Backdrop -->
        <div onclick="closeShortcutModalInPhp()" class="absolute inset-0 bg-black/60 backdrop-blur-xs"></div>
        <!-- Modal Content Box -->
        <div class="relative max-w-sm w-full rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl overflow-hidden z-10 transform scale-95 transition-transform duration-300">
            <div class="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
                <div class="flex items-center gap-2">
                    <div class="p-1.5 rounded-lg bg-indigo-50 text-indigo-600">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"></path>
                        </svg>
                    </div>
                    <h4 class="text-sm font-bold text-slate-900 font-sans">系统可用快捷键</h4>
                </div>
                <button onclick="closeShortcutModalInPhp()" class="p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer text-slate-400">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                    </svg>
                </button>
            </div>

            <div class="space-y-3">
                <div class="flex items-start justify-between p-2.5 rounded-lg bg-slate-50 text-xs text-left font-sans">
                    <div class="flex flex-col gap-0.5 mt-0.5">
                        <span class="font-bold text-slate-700">空格键</span>
                        <span class="text-[10px] text-slate-500">Space key</span>
                    </div>
                    <div class="bg-slate-200 text-slate-800 px-2.5 py-1 rounded-md font-mono text-center text-[10px] font-extrabold border border-slate-350 min-w-[65px] shadow-sm">
                        Space
                    </div>
                </div>

                <div class="flex items-start justify-between p-2.5 rounded-lg bg-slate-50 text-xs text-left font-sans">
                    <div class="flex flex-col gap-0.5 mt-0.5">
                        <span class="font-bold text-slate-700">左右方向键</span>
                        <span class="text-[10px] text-slate-500">顺序模式下切换图片</span>
                    </div>
                    <div class="flex items-center gap-1">
                        <div class="bg-slate-200 text-slate-800 px-2 py-1 rounded-md font-mono text-center text-[10px] font-extrabold border border-slate-350 min-w-[26px] shadow-sm">←</div>
                        <div class="bg-slate-200 text-slate-800 px-2 py-1 rounded-md font-mono text-center text-[10px] font-extrabold border border-slate-350 min-w-[26px] shadow-sm">→</div>
                    </div>
                </div>

                <div class="flex items-start justify-between p-2.5 rounded-lg bg-slate-50 text-xs text-left font-sans">
                    <div class="flex flex-col gap-0.5 mt-0.5">
                        <span class="font-bold text-slate-700">退出 & 关闭</span>
                        <span class="text-[10px] text-slate-500">关闭浏览灯箱及窗口</span>
                    </div>
                    <div class="bg-slate-200 text-slate-800 px-2.5 py-1 rounded-md font-mono text-center text-[10px] font-extrabold border border-slate-350 min-w-[65px] shadow-sm">
                        Esc
                    </div>
                </div>
            </div>

            <div class="mt-4 pt-3 border-t border-slate-100 text-center font-sans">
                <p class="text-[10px] leading-relaxed text-slate-400">无需特殊设置，即可在预览大厅内随时敲击键盘触发</p>
                <button onclick="closeShortcutModalInPhp()" class="mt-3 w-full py-2 bg-indigo-600 hover:bg-indigo-700 font-bold text-center text-xs text-white rounded-lg cursor-pointer transition-colors active:scale-98">
                    我知道了
                </button>
            </div>
        </div>
    </div>
</body>
</html>
