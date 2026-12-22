import { DEFAULT_RESUME } from '../data/defaultResume';
import type { ResumeData } from '../types/resume';

const STORAGE_KEY = 'orbital_resume_data_v1';
const THEME_KEY = 'orbital_resume_theme_v1';

export function loadResumeData(): ResumeData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_RESUME;
    const parsed = JSON.parse(raw) as Partial<ResumeData>;
    return {
      ...DEFAULT_RESUME,
      ...parsed,
      portrait: {
        ...DEFAULT_RESUME.portrait,
        ...(parsed.portrait ?? {}),
        rig: {
          ...DEFAULT_RESUME.portrait.rig,
          ...(parsed.portrait?.rig ?? {}),
        },
      },
      socials: {
        ...DEFAULT_RESUME.socials,
        ...(parsed.socials ?? {}),
      },
      metrics: Array.isArray(parsed.metrics) ? parsed.metrics : DEFAULT_RESUME.metrics,
      skills: Array.isArray(parsed.skills) ? parsed.skills : DEFAULT_RESUME.skills,
      experience: Array.isArray(parsed.experience) ? parsed.experience : DEFAULT_RESUME.experience,
      projects: Array.isArray(parsed.projects) ? parsed.projects : DEFAULT_RESUME.projects,
      education: Array.isArray(parsed.education) ? parsed.education : DEFAULT_RESUME.education,
      certifications: Array.isArray(parsed.certifications)
        ? parsed.certifications
        : DEFAULT_RESUME.certifications,
    };
  } catch {
    return DEFAULT_RESUME;
  }
}

export function saveResumeData(data: ResumeData): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function clearResumeData(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function loadTheme(): 'light' | 'dark' {
  try {
    const stored = window.localStorage.getItem(THEME_KEY);
    if (stored === 'dark' || stored === 'light') return stored;
  } catch {
    // Ignore storage errors
  }
  return 'light';
}

export function saveTheme(theme: 'light' | 'dark'): void {
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore storage errors
  }
}

export function exportResumeJson(data: ResumeData): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const slug = data.fullName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'resume';
  a.href = url;
  a.download = `${slug}-resume.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Compress an uploaded portrait or project image so it fits cleanly inside localStorage.
 */
export function compressImageFile(file: File, maxSize = 640, quality = 0.84): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported image format.'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function makeId(prefix = 'item'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
