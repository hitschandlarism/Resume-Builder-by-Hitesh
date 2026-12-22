export type FaceMode = 'portrait' | 'rig' | 'custom';

export type SkillCategoryKey = 'Frontend & Core' | 'Backend & Data' | 'Tools & Platforms';

export interface RigAppearance {
  skinTone: string;
  hairColor: string;
  shirtColor: string;
  glasses: boolean;
  beard: boolean;
  hairStyle: 'cropped' | 'wavy' | 'swept';
}

export interface PortraitSettings {
  mode: FaceMode;
  presetImageUrl: string;
  customImageUrl: string;
  rig: RigAppearance;
}

export interface SocialLinks {
  github: string;
  linkedin: string;
  website: string;
  twitter: string;
}

export interface HighlightMetric {
  id: string;
  value: string;
  label: string;
  context: string;
}

export interface SkillItem {
  id: string;
  name: string;
  category: SkillCategoryKey;
  level: number; // 1 to 100
  years: string;
}

export interface ExperienceItem {
  id: string;
  role: string;
  company: string;
  location: string;
  period: string;
  summary: string;
  highlights: string[];
  stack: string[];
}

export interface ProjectItem {
  id: string;
  title: string;
  subtitle: string;
  year: string;
  category: string;
  featured: boolean;
  imageUrl: string;
  description: string;
  impact: string;
  stack: string[];
  liveUrl: string;
  repoUrl: string;
}

export interface EducationItem {
  id: string;
  degree: string;
  institution: string;
  period: string;
  detail: string;
}

export interface CertificationItem {
  id: string;
  title: string;
  issuer: string;
  year: string;
}

export interface ResumeData {
  brandMark: string;
  fullName: string;
  firstName: string;
  lastName: string;
  roleTitle: string;
  headline: string;
  tagline: string;
  bio: string;
  philosophy: string;
  location: string;
  availability: string;
  email: string;
  phone: string;
  resumePdfUrl: string;
  portrait: PortraitSettings;
  socials: SocialLinks;
  metrics: HighlightMetric[];
  skills: SkillItem[];
  experience: ExperienceItem[];
  projects: ProjectItem[];
  education: EducationItem[];
  certifications: CertificationItem[];
  updatedAt: string;
}
