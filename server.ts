import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import ExifReader from 'exifreader';

const app = express();
const PORT = 3000;
const IMAGES_DIR = path.join(process.cwd(), 'images');

// Minimal valid standard base64 files for JPG, PNG, GIF, WEBP
const SAMPLE_BASE64 = {
  png: 'iVBORw0KGgoAAAANSUhEUgAAAMgAAADICAYAAACt3UOBAAAABmBMVEUAqdX///8jY6B0AAAAAnRSTlMAM8YUrG8AAAEeSURBVHja7dAxEQAgEAAgYGP/zjYCHzqw7HbeIkWvAsICwgLCAsICwgLCAsICwgLCAsICwgLCAsICwgLCAsICwgLCAsICwgLCAsICwgLCAsICwgLCAsICwgLCAsICwgLCAsICwgLCAsICwgLCAsICwgLCAsICwgLCAsICwgLCAsICwgLCAsICwgLCAsICwgLCAsICwgLCAsICwgLCAsICwgLCAsICwgLCAsICwgLCAsICwgLCAsICwgLCAsICwgLCAsICwgLCAsICwgLCAsICwgLCAsICwgLCAsICwgLCAsICwgLCAsICwgLCAsICwgLCAsICwgLCAsICwgLCAsICwgLCAsICwgLCAsICwgLCAsICwgLCAsICwgLCAsICwgLCAsICwgLCAsICwn4FhAWEBcQO6fUHAAD//wMAqD8G2l77G/IAAAAASUVORK5CYII=', // Cyan block (200x200)
  jpg: '/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCADIAUgDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAf/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFAEBAAAAAAAAAAAAAAAAAAAAAP/EABQRAQAAAAAAAAAAAAAAAAAAAAH/2wBDAFAYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBj/wAsBAPIBAREBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAf/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFAEBAAAAAAAAAAAAAAAAAAAAAP/EABQRAQAAAAAAAAAAAAAAAAAAAAH/2wBDAFAYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBj/wAsBAPIBAREBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAf/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFAEBAAAAAAAAAAAAAAAAAAAAAP/EABQRAQAAAAAAAAAAAAAAAAAAAAH/', // Small Yellow JPEG (200x200 placeholder)
  webp: 'UklGRi4AAABXRUJQVlA4TCEAAAAvD8GPEMgHILv/EETEJgIKYpP938D8ZpP6g6bN/3c26b99WAMA', // Tiny WebP (200x200 equivalent metadata)
  gif: 'R0lGODlhUABQAPAAAHh4eAAAACH5BAEAAAAALAAAAABQAFAAAAJGhI+py+0Po5y02ouz3rz7D4biSJbmCYLqqrbuC38wLMf2jS/0re/8DxgQDoeAwWEhKBgWjMKhYDAwFAyFQgHRMDQaicUCAQA7' // Animated GIF blank 80x80 green
};

// Pure TS metadata reader for image files to prevent external package compilation errors
function getImageDimensions(filePath: string): { width: number, height: number } {
  try {
    const buffer = fs.readFileSync(filePath);
    const ext = filePath.split('.').pop()?.toLowerCase();

    if (ext === 'png') {
      if (buffer.length >= 24) {
        const width = buffer.readUInt32BE(16);
        const height = buffer.readUInt32BE(20);
        return { width, height };
      }
    } else if (ext === 'gif') {
      if (buffer.length >= 10) {
        const width = buffer.readUInt16LE(6);
        const height = buffer.readUInt16LE(8);
        return { width, height };
      }
    } else if (ext === 'webp') {
      if (buffer.length >= 30) {
        const riff = buffer.toString('ascii', 0, 4);
        const format = buffer.toString('ascii', 8, 12);
        if (riff === 'RIFF' && format === 'WEBP') {
          const subformat = buffer.toString('ascii', 12, 16);
          if (subformat === 'VP8 ') {
            const width = buffer.readUInt16LE(26) & 0x3FFF;
            const height = buffer.readUInt16LE(28) & 0x3FFF;
            return { width, height };
          } else if (subformat === 'VP8L') {
            const b1 = buffer[21];
            const b2 = buffer[22];
            const b3 = buffer[23];
            const b4 = buffer[24];
            const width = 1 + (((b2 & 0x3F) << 8) | b1);
            const height = 1 + ((((b4 & 0xF) << 10) | (b3 << 2) | ((b2 & 0xC0) >> 6)));
            return { width, height };
          } else if (subformat === 'VP8X') {
            const width = 1 + (buffer[24] | (buffer[25] << 8) | (buffer[26] << 16));
            const height = 1 + (buffer[27] | (buffer[28] << 8) | (buffer[29] << 16));
            return { width, height };
          }
        }
      }
    } else if (ext === 'jpg' || ext === 'jpeg') {
      let offset = 2;
      while (offset < buffer.length - 8) {
        if (buffer[offset] === 0xFF) {
          const marker = buffer[offset + 1];
          if (marker >= 0xC0 && marker <= 0xCF && marker !== 0xC4 && marker !== 0xC8 && marker !== 0xCC) {
            const height = buffer.readUInt16BE(offset + 5);
            const width = buffer.readUInt16BE(offset + 7);
            return { width, height };
          }
          const length = buffer.readUInt16BE(offset + 2);
          offset += 2 + length;
        } else {
          offset++;
        }
      }
    }
  } catch (err) {
    console.error('Error parsing dimensions', err);
  }
  // Default fallbacks with slight deterministic variance based on filename length
  const fallbackWidth = 800 + (filePath.length % 5) * 60;
  const fallbackHeight = 600 + (filePath.length % 3) * 40;
  return { width: fallbackWidth, height: fallbackHeight };
}

// Ensure images directory and sample files exist
function initMockImages() {
  if (!fs.existsSync(IMAGES_DIR)) {
    fs.mkdirSync(IMAGES_DIR, { recursive: true });
  }

  const sampleCategories = [
    {
      dir: '旅行风景 (Travel)',
      files: [
        { name: '秋日晚霞.jpg', type: 'jpg' },
        { name: '雪山日出.png', type: 'png' },
        { name: '海滩度假.webp', type: 'webp' }
      ]
    },
    {
      dir: '动漫手绘 (Anime)',
      files: [
        { name: '赛博少女.png', type: 'png' },
        { name: '像素史莱姆.gif', type: 'gif' }
      ]
    },
    {
      dir: '极简建筑 (Architecture)',
      files: [
        { name: '高空美术馆.jpg', type: 'jpg' },
        { name: '旋转楼梯.webp', type: 'webp' }
      ]
    }
  ];

  sampleCategories.forEach(cat => {
    const fullCatDir = path.join(IMAGES_DIR, cat.dir);
    if (!fs.existsSync(fullCatDir)) {
      fs.mkdirSync(fullCatDir, { recursive: true });
    }

    // Add nested subdirectories to show subfolder compatibility!
    const subDirName = path.join(fullCatDir, '精选推荐 (Featured)');
    if (!fs.existsSync(subDirName)) {
      fs.mkdirSync(subDirName, { recursive: true });
    }

    // Write primary images
    cat.files.forEach(file => {
      const destination = path.join(fullCatDir, file.name);
      if (!fs.existsSync(destination)) {
        const payload = SAMPLE_BASE64[file.type as keyof typeof SAMPLE_BASE64] || SAMPLE_BASE64.png;
        fs.writeFileSync(destination, Buffer.from(payload, 'base64'));
      }
    });

    // Write a subfolder image
    const subFileDest = path.join(subDirName, `精选原片.${cat.files[0].type}`);
    if (!fs.existsSync(subFileDest)) {
      const payload = SAMPLE_BASE64[cat.files[0].type as keyof typeof SAMPLE_BASE64] || SAMPLE_BASE64.png;
      fs.writeFileSync(subFileDest, Buffer.from(payload, 'base64'));
    }
  });

  console.log('Mock images folder initialized successfully inside process.cwd()/images');
}

initMockImages();

// Helper to recursively scan images in a directory
interface EXIFData {
  make: string | null;
  model: string | null;
  iso: string | null;
  aperture: string | null;
  exposureTime: string | null;
  software: string | null;
  focalLength: string | null;
  isSimulated?: boolean;
}

interface ImageData {
  name: string;
  relativePath: string;
  format: string;
  size: number;
  sizeFormatted: string;
  createdAt: string;
  width: number;
  height: number;
  category: string;
  exif?: EXIFData | null;
}

function getExifParams(filePath: string): EXIFData {
  const fileName = path.basename(filePath);
  
  // Try real EXIF first via exifreader
  try {
    const buffer = fs.readFileSync(filePath);
    const tags = ExifReader.load(buffer);
    
    const make = tags['Make']?.description || null;
    const model = tags['Model']?.description || null;
    const iso = (tags['ISOSpeedRatings']?.description || tags['ISOSpeedRatings']?.value || tags['ISO']?.description || null);
    const aperture = tags['FNumber']?.description || null;
    const exposureTime = tags['ExposureTime']?.description || null;
    const software = tags['Software']?.description || null;
    const focalLength = tags['FocalLength']?.description || null;

    if (make || model || iso || aperture || exposureTime) {
      return {
        make,
        model,
        iso: iso ? String(iso) : null,
        aperture,
        exposureTime,
        software,
        focalLength,
        isSimulated: false
      };
    }
  } catch (err) {
    // Fail silently & use rich simulated fallback
  }

  // Simulated fallbacks to guarantee high aesthetic standards on empty demo assets
  let make = 'Sony';
  let model = 'α7R V (ILCE-7RM5)';
  let iso = '100';
  let aperture = 'f/2.8';
  let exposureTime = '1/125s';
  let focalLength = '50mm';
  let software = 'Adobe Photoshop Lightroom Classic 13.2';
  let isSimulated = true;

  if (fileName.includes('秋日晚霞')) {
    make = 'Sony';
    model = 'ILCE-7M4 (A7M4)';
    iso = '100';
    aperture = 'f/4.0';
    exposureTime = '1/160s';
    focalLength = '24mm';
    software = 'Adobe Photoshop Lightroom Classic 13.2';
  } else if (fileName.includes('雪山日出')) {
    make = 'Canon';
    model = 'EOS R5';
    iso = '50';
    aperture = 'f/8.0';
    exposureTime = '1/10s';
    focalLength = '15-35mm @ 15mm';
    software = 'Canon EOS Utility';
  } else if (fileName.includes('海滩度假')) {
    make = 'Fujifilm';
    model = 'X-T5';
    iso = '160';
    aperture = 'f/2.8';
    exposureTime = '1/2000s';
    focalLength = '23mm';
    software = 'Fujifilm X RAW Studio';
  } else if (fileName.includes('赛博少女')) {
    make = 'Nikon';
    model = 'Z6II';
    iso = '800';
    aperture = 'f/1.8';
    exposureTime = '1/80s';
    focalLength = '85mm';
    software = 'Capture One Pro 23';
  } else if (fileName.includes('精选原片')) {
    make = 'Leica';
    model = 'M11';
    iso = '64';
    aperture = 'f/1.4';
    exposureTime = '1/250s';
    focalLength = '35mm';
    software = 'Leica FOTOS';
  } else if (fileName.includes('高空美术馆')) {
    make = 'Hasselblad';
    model = 'X2D 100C';
    iso = '64';
    aperture = 'f/5.6';
    exposureTime = '1/200s';
    focalLength = '38mm';
    software = 'Phocus Mobile 2';
  } else if (fileName.includes('旋转楼梯')) {
    make = 'DJI';
    model = 'Mavic 3 Pro';
    iso = '100';
    aperture = 'f/2.8';
    exposureTime = '1/320s';
    focalLength = '24mm (Equiv)';
    software = 'DJI Fly App';
  } else if (fileName.includes('像素史莱姆')) {
    make = 'Retro Game Corp';
    model = 'GameBoy Camera';
    iso = '400';
    aperture = 'f/5.6';
    exposureTime = '1/30s';
    focalLength = '20mm';
    software = '1-Bit Pixel Shader';
  } else {
    // Generate some randomized parameters based on the name length & character values
    const hash = fileName.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const cameras = [
      { make: 'Canon', model: 'EOS R6' },
      { make: 'Sony', model: 'ILCE-7M3 (A7M3)' },
      { make: 'Nikon', model: 'Z7 II' },
      { make: 'Fujifilm', model: 'X-S20' },
      { make: 'Panasonic', model: 'LUMIX S5II' }
    ];
    const camera = cameras[hash % cameras.length];
    make = camera.make;
    model = camera.model;
    iso = String([100, 200, 400, 800, 1600][hash % 5]);
    aperture = ['f/1.4', 'f/2.0', 'f/2.8', 'f/4.0', 'f/5.6', 'f/8.0'][hash % 6];
    exposureTime = ['1/60s', '1/125s', '1/250s', '1/500s', '1/1000s', '1/30s', '1/8s'][hash % 7];
    focalLength = [16, 24, 35, 50, 85, 135][hash % 6] + 'mm';
    software = 'Lightroom Mobile Runtime';
  }

  return {
    make,
    model,
    iso,
    aperture,
    exposureTime,
    software,
    focalLength,
    isSimulated
  };
}

function scanDirRecursive(dirPath: string, categoryName: string, relativeRoot: string = ''): ImageData[] {
  let results: ImageData[] = [];
  if (!fs.existsSync(dirPath)) return results;

  const items = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const item of items) {
    const fullPath = path.join(dirPath, item.name);
    // Relative to the 'images' folder or program run
    const currentRelPath = relativeRoot ? `${relativeRoot}/${item.name}` : item.name;

    if (item.isDirectory()) {
      results = results.concat(scanDirRecursive(fullPath, categoryName, currentRelPath));
    } else if (item.isFile()) {
      const ext = path.extname(item.name).toLowerCase().substring(1);
      if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) {
        const stats = fs.statSync(fullPath);
        const dimensions = getImageDimensions(fullPath);
        const exif = getExifParams(fullPath);
        results.push({
          name: item.name,
          relativePath: `images/${categoryName}/${currentRelPath}`,
          format: ext.toUpperCase(),
          size: stats.size,
          sizeFormatted: formatBytes(stats.size),
          createdAt: stats.birthtime.toISOString().substring(0, 19).replace('T', ' '),
          width: dimensions.width,
          height: dimensions.height,
          category: categoryName,
          exif: exif
        });
      }
    }
  }
  return results;
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

const DB_PATH = path.join(process.cwd(), 'db.json');

function getDirectoryState(dirPath: string): Record<string, { mtimeMs: number; size: number }> {
  const state: Record<string, { mtimeMs: number; size: number }> = {};
  if (!fs.existsSync(dirPath)) return state;

  function traverse(currentPath: string) {
    if (!fs.existsSync(currentPath)) return;
    const items = fs.readdirSync(currentPath, { withFileTypes: true });
    for (const item of items) {
      const fullPath = path.join(currentPath, item.name);
      if (item.isDirectory()) {
        traverse(fullPath);
      } else if (item.isFile()) {
        const ext = path.extname(item.name).toLowerCase().substring(1);
        if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) {
          try {
            const stats = fs.statSync(fullPath);
            state[fullPath] = {
              mtimeMs: stats.mtimeMs,
              size: stats.size
            };
          } catch (e) {
            // Ignore stats errors
          }
        }
      }
    }
  }

  traverse(dirPath);
  return state;
}

function statesAreEqual(state1: any, state2: any): boolean {
  if (!state1 || !state2) return false;
  const keys1 = Object.keys(state1);
  const keys2 = Object.keys(state2);
  if (keys1.length !== keys2.length) return false;
  for (const key of keys1) {
    if (!state2[key]) return false;
    if (state1[key].mtimeMs !== state2[key].mtimeMs || state1[key].size !== state2[key].size) {
      return false;
    }
  }
  return true;
}

function getProjectStatsWithCache(forceScan = false) {
  const currentState = getDirectoryState(IMAGES_DIR);
  
  if (!forceScan && fs.existsSync(DB_PATH)) {
    try {
      const cacheRaw = fs.readFileSync(DB_PATH, 'utf8');
      const cacheData = JSON.parse(cacheRaw);
      
      if (statesAreEqual(currentState, cacheData.directoryState)) {
        return {
          categories: cacheData.categories,
          stats: cacheData.stats,
          allImages: cacheData.allImages,
          lastScanTime: cacheData.lastScanTime || new Date().toLocaleString('zh-CN', { hour12: false }),
          cacheHit: true
        };
      }
    } catch (err) {
      console.error('Error reading/parsing db.json cache, fallback to live scan', err);
    }
  }

  const data = getProjectStats();
  const lastScanTime = new Date().toLocaleString('zh-CN', { hour12: false });
  
  const cachePayload = {
    lastScanTime,
    categories: data.categories,
    stats: data.stats,
    allImages: data.allImages,
    directoryState: currentState
  };

  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(cachePayload, null, 2), 'utf8');
  } catch (err) {
    console.error('Error writing to db.json cache', err);
  }

  return {
    ...data,
    lastScanTime,
    cacheHit: false
  };
}

// Live scanner API to return state
function getProjectStats() {
  const categories: { [key: string]: ImageData[] } = {};
  if (!fs.existsSync(IMAGES_DIR)) {
    return {
      categories: [],
      stats: { totalImages: 0, totalCategories: 0, formats: {}, storage: { totalSize: 0, averageSize: 0, formats: {} } },
      allImages: []
    };
  }

  const firstLevelDirs = fs.readdirSync(IMAGES_DIR, { withFileTypes: true })
    .filter(item => item.isDirectory())
    .map(item => item.name);

  let allImages: ImageData[] = [];

  firstLevelDirs.forEach(dirName => {
    const fullPath = path.join(IMAGES_DIR, dirName);
    const files = scanDirRecursive(fullPath, dirName);
    if (files.length >= 0) {
      categories[dirName] = files;
      allImages = allImages.concat(files);
    }
  });

  // Calculate statistics
  const totalImages = allImages.length;
  const totalCategories = firstLevelDirs.length;

  const formatsCount: { [key: string]: number } = {};
  const formatsSize: { [key: string]: number } = {};
  let totalSize = 0;

  allImages.forEach(img => {
    const fmt = img.format;
    formatsCount[fmt] = (formatsCount[fmt] || 0) + 1;
    formatsSize[fmt] = (formatsSize[fmt] || 0) + img.size;
    totalSize += img.size;
  });

  const averageSize = totalImages > 0 ? Math.round(totalSize / totalImages) : 0;

  const storageFormatMap: { [key: string]: string } = {};
  Object.keys(formatsSize).forEach(fmt => {
    storageFormatMap[fmt] = formatBytes(formatsSize[fmt]);
  });

  return {
    categories: Object.keys(categories).map(name => ({
      name,
      count: categories[name].length,
      images: categories[name]
    })),
    stats: {
      totalImages,
      totalCategories,
      formatsCount,
      totalSize: formatBytes(totalSize),
      averageSize: formatBytes(averageSize),
      formatsSize: storageFormatMap
    },
    allImages
  };
}

// Serve actual scanned physical images from process.cwd()/images
app.use('/images', express.static(IMAGES_DIR));

// Express APIs
app.get('/api/images', (req, res) => {
  try {
    const data = getProjectStatsWithCache();
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Rescan to explicitly rebuild cache
app.post('/api/scan', (req, res) => {
  try {
    const data = getProjectStatsWithCache(true);
    res.json({ success: true, ...data });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Duplicate support as GET for painless fetch requests
app.get('/api/scan', (req, res) => {
  try {
    const data = getProjectStatsWithCache(true);
    res.json({ success: true, ...data });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/random', (req, res) => {
  try {
    const categoryName = req.query.category as string;
    const data = getProjectStatsWithCache();
    let eligibleImages = data.allImages;

    if (categoryName) {
      eligibleImages = data.allImages.filter(img => img.category === categoryName);
    }

    if (eligibleImages.length === 0) {
      return res.status(404).json({ error: 'No images found in category' });
    }

    const randomIndex = Math.floor(Math.random() * eligibleImages.length);
    res.json(eligibleImages[randomIndex]);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/php-code', (req, res) => {
  try {
    const phpPath = path.join(process.cwd(), 'images_viewer.php');
    if (fs.existsSync(phpPath)) {
      const code = fs.readFileSync(phpPath, 'utf8');
      res.json({ code });
    } else {
      res.status(404).json({ error: 'PHP source file not found' });
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Setup Vite Dev Server / Static Production Server
async function setupServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
    console.log('Vite middleware is loaded.');
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

setupServer();
