export interface EXIFData {
  make: string | null;
  model: string | null;
  iso: string | null;
  aperture: string | null;
  exposureTime: string | null;
  software: string | null;
  focalLength: string | null;
  isSimulated?: boolean;
}

export interface ImageData {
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

export interface Category {
  name: string;
  count: number;
  images: ImageData[];
}

export interface Stats {
  totalImages: number;
  totalCategories: number;
  formatsCount: Record<string, number>;
  totalSize: string;
  averageSize: string;
  formatsSize: Record<string, string>;
}

export interface ThemeConfig {
  id: string;
  name: string;
  icon: string;
  cssClass: string;
}

export type ActiveTab = 'preview' | 'phpCode';
