import React, { useRef, useState } from 'react';
import {
  X,
  Plus,
  Trash2,
  Download,
  Upload,
  RotateCcw,
  Check,
  Image as ImageIcon,
} from 'lucide-react';
import type {
  CertificationItem,
  EducationItem,
  ExperienceItem,
  FaceMode,
  HighlightMetric,
  ProjectItem,
  ResumeData,
  SkillCategoryKey,
  SkillItem,
} from '../types/resume';
import { PRESET_PROJECT_IMAGES } from '../data/defaultResume';
import { compressImageFile, exportResumeJson, makeId } from '../utils/storage';

interface ResumeStudioProps {
  open: boolean;
  data: ResumeData;
  saveStatus: 'idle' | 'saved' | 'error';
  onClose: () => void;
  onChange: (next: ResumeData) => void;
  onReset: () => void;
}

type StudioTab = 'profile' | 'experience' | 'projects' | 'skills' | 'education' | 'data';

const TABS: { id: StudioTab; label: string }[] = [
  { id: 'profile', label: 'Profile & Face' },
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Projects' },
  { id: 'skills', label: 'Skills' },
  { id: 'education', label: 'Education' },
  { id: 'data', label: 'Save & Deploy' },
];

const SKIN_SWATCHES = ['#f2d2be', '#e5b899', '#d8a684', '#b9825c', '#8c5838', '#5e3a25'];
const HAIR_SWATCHES = ['#181b22', '#2d241e', '#593e2b', '#8e623d', '#b8b6b3', '#7f2d22'];
const SHIRT_SWATCHES = ['#1e3a8a', '#111318', '#0f766e', '#7c2d12', '#374151', '#1d4ed8'];

export const ResumeStudio: React.FC<ResumeStudioProps> = ({
  open,
  data,
  saveStatus,
  onClose,
  onChange,
  onReset,
}) => {
  const [tab, setTab] = useState<StudioTab>('profile');
  const [importMessage, setImportMessage] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const jsonInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const update = <K extends keyof ResumeData>(key: K, value: ResumeData[K]) => {
    onChange({
      ...data,
      [key]: value,
      updatedAt: new Date().toISOString(),
    });
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await compressImageFile(file, 720, 0.86);
      update('portrait', { ...data.portrait, customImageUrl: url, mode: 'custom' });
    } catch {
      setImportMessage('Could not load that image. Try JPG, PNG, or WebP.');
    } finally {
      e.target.value = '';
    }
  };

  const handleProjectImageUpload = async (projectId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await compressImageFile(file, 880, 0.82);
      update(
        'projects',
        data.projects.map((p) => (p.id === projectId ? { ...p, imageUrl: url } : p)),
      );
    } catch {
      setImportMessage('Could not load that project image.');
    } finally {
      e.target.value = '';
    }
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as ResumeData;
      if (!parsed.fullName || !Array.isArray(parsed.experience)) {
        throw new Error('Invalid format');
      }
      onChange({ ...data, ...parsed, updatedAt: new Date().toISOString() });
      setImportMessage('Resume JSON imported and saved locally.');
    } catch {
      setImportMessage('That file does not match the resume JSON format.');
    } finally {
      e.target.value = '';
    }
  };

  const addExperience = () => {
    const next: ExperienceItem = {
      id: makeId('exp'),
      role: 'New Role Title',
      company: 'Company Name',
      location: 'Remote',
      period: '2025 — Present',
      summary: 'Brief summary of your responsibilities and impact.',
      highlights: ['Describe a measurable achievement here.'],
      stack: ['React.js', 'TypeScript'],
    };
    update('experience', [next, ...data.experience]);
  };

  const addProject = () => {
    const next: ProjectItem = {
      id: makeId('proj'),
      title: 'New Project',
      subtitle: 'Short one-line description',
      year: String(new Date().getFullYear()),
      category: 'Full-Stack',
      featured: false,
      imageUrl: PRESET_PROJECT_IMAGES.delta,
      description: 'Explain the problem you solved, architecture decisions, and key features.',
      impact: 'Highlight the outcome, metric, or user benefit.',
      stack: ['React.js', 'Node.js'],
      liveUrl: '',
      repoUrl: '',
    };
    update('projects', [next, ...data.projects]);
  };

  const addSkill = () => {
    const next: SkillItem = {
      id: makeId('skill'),
      name: 'New Skill',
      category: 'Frontend & Core',
      level: 85,
      years: '1y',
    };
    update('skills', [...data.skills, next]);
  };

  const addMetric = () => {
    const next: HighlightMetric = {
      id: makeId('metric'),
      value: '10+',
      label: 'Metric Label',
      context: 'Short supporting context',
    };
    update('metrics', [...data.metrics, next]);
  };

  const addEducation = () => {
    const next: EducationItem = {
      id: makeId('edu'),
      degree: 'Degree or Program',
      institution: 'Institution Name',
      period: '2022 — 2026',
      detail: 'Relevant coursework, honors, or focus area.',
    };
    update('education', [...data.education, next]);
  };

  const addCertification = () => {
    const next: CertificationItem = {
      id: makeId('cert'),
      title: 'Certification Name',
      issuer: 'Issuing Organization',
      year: String(new Date().getFullYear()),
    };
    update('certifications', [...data.certifications, next]);
  };

  const inputCls =
    'w-full px-3 py-2 text-sm rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent)] transition-colors';
  const labelCls = 'block text-xs font-medium text-[var(--ink-secondary)] mb-1.5';

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/55 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="resume-studio-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl h-full bg-[var(--surface)] text-[var(--ink)] border-l border-[var(--hairline)] flex flex-col shadow-2xl"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[var(--hairline)] flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2
              id="resume-studio-title"
              className="font-display text-lg font-semibold tracking-tight text-[var(--ink)]"
            >
              Resume Studio
            </h2>
            <p className="text-xs text-[var(--ink-muted)] flex items-center gap-1.5 mt-0.5">
              {saveStatus === 'error' ? (
                <span className="text-red-600 dark:text-red-400">
                  Browser storage full — export JSON to keep changes
                </span>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5 text-[var(--accent)]" />
                  Changes auto-save to this browser
                </>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg border border-[var(--hairline)] flex items-center justify-center text-[var(--ink)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
            aria-label="Close Resume Studio"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Bar */}
        <div className="px-6 border-b border-[var(--hairline)] overflow-x-auto shrink-0">
          <div className="flex items-center gap-1 py-2.5 min-w-max">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === t.id
                    ? 'bg-[var(--ink)] text-[var(--canvas)]'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:bg-[var(--surface-subtle)]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {/* PROFILE & FACE */}
          {tab === 'profile' && (
            <div className="space-y-6">
              {/* Face Centerpiece Controls */}
              <div className="pb-6 border-b border-[var(--hairline)] space-y-4">
                <h3 className="font-display text-base font-semibold">Centerpiece Face</h3>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ['portrait', '3D Animated Portrait'],
                      ['rig', 'Turning Vector Rig'],
                      ['custom', 'Your Uploaded Photo'],
                    ] as [FaceMode, string][]
                  ).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => update('portrait', { ...data.portrait, mode })}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                        data.portrait.mode === mode
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                          : 'border-[var(--hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border border-[var(--hairline)] text-[var(--ink)] hover:border-[var(--ink)] transition-colors cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {data.portrait.customImageUrl ? 'Replace Face Photo' : 'Upload Face Photo'}
                  </button>
                  {data.portrait.customImageUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        update('portrait', {
                          ...data.portrait,
                          customImageUrl: '',
                          mode: 'portrait',
                        })
                      }
                      className="text-xs text-[var(--ink-muted)] hover:text-red-600 cursor-pointer"
                    >
                      Remove photo
                    </button>
                  )}
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </div>

                {data.portrait.mode === 'rig' && (
                  <div className="pt-3 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <span className={labelCls}>Skin Tone</span>
                      <div className="flex gap-2">
                        {SKIN_SWATCHES.map((c) => (
                          <button
                            key={c}
                            type="button"
                            aria-label={`Skin tone ${c}`}
                            onClick={() =>
                              update('portrait', {
                                ...data.portrait,
                                rig: { ...data.portrait.rig, skinTone: c },
                              })
                            }
                            style={{ backgroundColor: c }}
                            className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                              data.portrait.rig.skinTone === c
                                ? 'border-[var(--accent)] scale-110'
                                : 'border-transparent'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className={labelCls}>Hair Color</span>
                      <div className="flex gap-2">
                        {HAIR_SWATCHES.map((c) => (
                          <button
                            key={c}
                            type="button"
                            aria-label={`Hair color ${c}`}
                            onClick={() =>
                              update('portrait', {
                                ...data.portrait,
                                rig: { ...data.portrait.rig, hairColor: c },
                              })
                            }
                            style={{ backgroundColor: c }}
                            className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                              data.portrait.rig.hairColor === c
                                ? 'border-[var(--accent)] scale-110'
                                : 'border-transparent'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className={labelCls}>Attire Color</span>
                      <div className="flex gap-2">
                        {SHIRT_SWATCHES.map((c) => (
                          <button
                            key={c}
                            type="button"
                            aria-label={`Shirt color ${c}`}
                            onClick={() =>
                              update('portrait', {
                                ...data.portrait,
                                rig: { ...data.portrait.rig, shirtColor: c },
                              })
                            }
                            style={{ backgroundColor: c }}
                            className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                              data.portrait.rig.shirtColor === c
                                ? 'border-[var(--accent)] scale-110'
                                : 'border-transparent'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className={labelCls}>Hair Style</span>
                      <div className="flex gap-1.5">
                        {(['cropped', 'swept', 'wavy'] as const).map((style) => (
                          <button
                            key={style}
                            type="button"
                            onClick={() =>
                              update('portrait', {
                                ...data.portrait,
                                rig: { ...data.portrait.rig, hairStyle: style },
                              })
                            }
                            className={`px-2.5 py-1.5 text-xs rounded-lg border capitalize cursor-pointer ${
                              data.portrait.rig.hairStyle === style
                                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                                : 'border-[var(--hairline)] text-[var(--ink-secondary)]'
                            }`}
                          >
                            {style}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="sm:col-span-2 flex flex-wrap gap-5 pt-1">
                      <label className="inline-flex items-center gap-2 text-xs text-[var(--ink)] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={data.portrait.rig.glasses}
                          onChange={(e) =>
                            update('portrait', {
                              ...data.portrait,
                              rig: { ...data.portrait.rig, glasses: e.target.checked },
                            })
                          }
                          className="accent-[var(--accent)]"
                        />
                        Spectacles
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs text-[var(--ink)] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={data.portrait.rig.beard}
                          onChange={(e) =>
                            update('portrait', {
                              ...data.portrait,
                              rig: { ...data.portrait.rig, beard: e.target.checked },
                            })
                          }
                          className="accent-[var(--accent)]"
                        />
                        Light beard / stubble
                      </label>
                    </div>
                  </div>
                )}
              </div>

              {/* Personal Identity */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Full Name</label>
                  <input
                    className={inputCls}
                    value={data.fullName}
                    onChange={(e) => {
                      const val = e.target.value;
                      const parts = val.trim().split(/\s+/);
                      onChange({
                        ...data,
                        fullName: val,
                        firstName: parts[0] || val,
                        lastName: parts.slice(1).join(' '),
                        updatedAt: new Date().toISOString(),
                      });
                    }}
                  />
                </div>
                <div>
                  <label className={labelCls}>Header Wordmark</label>
                  <input
                    className={inputCls}
                    value={data.brandMark}
                    onChange={(e) => update('brandMark', e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>Role Title</label>
                  <input
                    className={inputCls}
                    value={data.roleTitle}
                    onChange={(e) => update('roleTitle', e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>Hero Headline</label>
                  <textarea
                    rows={2}
                    className={inputCls}
                    value={data.headline}
                    onChange={(e) => update('headline', e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>Short Intro Note</label>
                  <textarea
                    rows={2}
                    className={inputCls}
                    value={data.tagline}
                    onChange={(e) => update('tagline', e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>About Summary</label>
                  <textarea
                    rows={3}
                    className={inputCls}
                    value={data.bio}
                    onChange={(e) => update('bio', e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>Working Philosophy</label>
                  <textarea
                    rows={2}
                    className={inputCls}
                    value={data.philosophy}
                    onChange={(e) => update('philosophy', e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelCls}>Location</label>
                  <input
                    className={inputCls}
                    value={data.location}
                    onChange={(e) => update('location', e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelCls}>Availability</label>
                  <input
                    className={inputCls}
                    value={data.availability}
                    onChange={(e) => update('availability', e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelCls}>Email</label>
                  <input
                    type="email"
                    className={inputCls}
                    value={data.email}
                    onChange={(e) => update('email', e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelCls}>Phone</label>
                  <input
                    className={inputCls}
                    value={data.phone}
                    onChange={(e) => update('phone', e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelCls}>GitHub URL</label>
                  <input
                    className={inputCls}
                    value={data.socials.github}
                    onChange={(e) => update('socials', { ...data.socials, github: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls}>LinkedIn URL</label>
                  <input
                    className={inputCls}
                    value={data.socials.linkedin}
                    onChange={(e) =>
                      update('socials', { ...data.socials, linkedin: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Website / Portfolio URL</label>
                  <input
                    className={inputCls}
                    value={data.socials.website}
                    onChange={(e) =>
                      update('socials', { ...data.socials, website: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>External Resume PDF URL (optional)</label>
                  <input
                    className={inputCls}
                    placeholder="Leave blank to use built-in Print PDF"
                    value={data.resumePdfUrl}
                    onChange={(e) => update('resumePdfUrl', e.target.value)}
                  />
                </div>
              </div>

              {/* Metrics */}
              <div className="pt-6 border-t border-[var(--hairline)] space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-semibold">Key Highlights Strip</h3>
                  <button
                    type="button"
                    onClick={addMetric}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add highlight
                  </button>
                </div>
                <div className="space-y-3">
                  {data.metrics.map((m) => (
                    <div
                      key={m.id}
                      className="grid grid-cols-12 gap-2 items-center pb-3 border-b border-[var(--hairline)] last:border-b-0"
                    >
                      <input
                        className={`${inputCls} col-span-3 font-mono tabular-nums`}
                        value={m.value}
                        placeholder="12+"
                        onChange={(e) =>
                          update(
                            'metrics',
                            data.metrics.map((x) =>
                              x.id === m.id ? { ...x, value: e.target.value } : x,
                            ),
                          )
                        }
                      />
                      <input
                        className={`${inputCls} col-span-4`}
                        value={m.label}
                        placeholder="Label"
                        onChange={(e) =>
                          update(
                            'metrics',
                            data.metrics.map((x) =>
                              x.id === m.id ? { ...x, label: e.target.value } : x,
                            ),
                          )
                        }
                      />
                      <input
                        className={`${inputCls} col-span-4`}
                        value={m.context}
                        placeholder="Context"
                        onChange={(e) =>
                          update(
                            'metrics',
                            data.metrics.map((x) =>
                              x.id === m.id ? { ...x, context: e.target.value } : x,
                            ),
                          )
                        }
                      />
                      <button
                        type="button"
                        onClick={() =>
                          update(
                            'metrics',
                            data.metrics.filter((x) => x.id !== m.id),
                          )
                        }
                        className="col-span-1 flex justify-center text-[var(--ink-muted)] hover:text-red-600 cursor-pointer"
                        aria-label="Remove highlight"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* EXPERIENCE */}
          {tab === 'experience' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-semibold">Work Experience</h3>
                <button
                  type="button"
                  onClick={addExperience}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Role
                </button>
              </div>
              {data.experience.map((exp, index) => (
                <div
                  key={exp.id}
                  className="p-4 rounded-xl border border-[var(--hairline)] space-y-3 bg-[var(--canvas)]/50"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-[var(--ink-muted)]">
                      Role 0{index + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        update(
                          'experience',
                          data.experience.filter((x) => x.id !== exp.id),
                        )
                      }
                      className="text-xs text-[var(--ink-muted)] hover:text-red-600 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className={labelCls}>Title</label>
                      <input
                        className={inputCls}
                        value={exp.role}
                        onChange={(e) =>
                          update(
                            'experience',
                            data.experience.map((x) =>
                              x.id === exp.id ? { ...x, role: e.target.value } : x,
                            ),
                          )
                        }
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Company</label>
                      <input
                        className={inputCls}
                        value={exp.company}
                        onChange={(e) =>
                          update(
                            'experience',
                            data.experience.map((x) =>
                              x.id === exp.id ? { ...x, company: e.target.value } : x,
                            ),
                          )
                        }
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Date Range</label>
                      <input
                        className={inputCls}
                        value={exp.period}
                        onChange={(e) =>
                          update(
                            'experience',
                            data.experience.map((x) =>
                              x.id === exp.id ? { ...x, period: e.target.value } : x,
                            ),
                          )
                        }
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Location</label>
                      <input
                        className={inputCls}
                        value={exp.location}
                        onChange={(e) =>
                          update(
                            'experience',
                            data.experience.map((x) =>
                              x.id === exp.id ? { ...x, location: e.target.value } : x,
                            ),
                          )
                        }
                      />
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>Summary</label>
                    <textarea
                      rows={2}
                      className={inputCls}
                      value={exp.summary}
                      onChange={(e) =>
                        update(
                          'experience',
                          data.experience.map((x) =>
                            x.id === exp.id ? { ...x, summary: e.target.value } : x,
                          ),
                        )
                      }
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Bullet Highlights (one per line)</label>
                    <textarea
                      rows={3}
                      className={inputCls}
                      value={exp.highlights.join('\n')}
                      onChange={(e) =>
                        update(
                          'experience',
                          data.experience.map((x) =>
                            x.id === exp.id
                              ? { ...x, highlights: e.target.value.split('\n') }
                              : x,
                          ),
                        )
                      }
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Stack (comma separated)</label>
                    <input
                      className={inputCls}
                      value={exp.stack.join(', ')}
                      onChange={(e) =>
                        update(
                          'experience',
                          data.experience.map((x) =>
                            x.id === exp.id
                              ? {
                                  ...x,
                                  stack: e.target.value
                                    .split(',')
                                    .map((s) => s.trim())
                                    .filter(Boolean),
                                }
                              : x,
                          ),
                        )
                      }
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* PROJECTS */}
          {tab === 'projects' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-semibold">Projects Archive</h3>
                <button
                  type="button"
                  onClick={addProject}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Project
                </button>
              </div>
              {data.projects.map((proj) => (
                <div
                  key={proj.id}
                  className="p-4 rounded-xl border border-[var(--hairline)] space-y-3 bg-[var(--canvas)]/50"
                >
                  <div className="flex items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-2 text-xs text-[var(--ink-secondary)] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={proj.featured}
                        onChange={(e) =>
                          update(
                            'projects',
                            data.projects.map((x) =>
                              x.id === proj.id ? { ...x, featured: e.target.checked } : x,
                            ),
                          )
                        }
                        className="accent-[var(--accent)]"
                      />
                      Wide featured card
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        update(
                          'projects',
                          data.projects.filter((x) => x.id !== proj.id),
                        )
                      }
                      className="text-xs text-[var(--ink-muted)] hover:text-red-600 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className={labelCls}>Title</label>
                      <input
                        className={inputCls}
                        value={proj.title}
                        onChange={(e) =>
                          update(
                            'projects',
                            data.projects.map((x) =>
                              x.id === proj.id ? { ...x, title: e.target.value } : x,
                            ),
                          )
                        }
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Year</label>
                      <input
                        className={`${inputCls} font-mono tabular-nums`}
                        value={proj.year}
                        onChange={(e) =>
                          update(
                            'projects',
                            data.projects.map((x) =>
                              x.id === proj.id ? { ...x, year: e.target.value } : x,
                            ),
                          )
                        }
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className={labelCls}>Subtitle</label>
                      <input
                        className={inputCls}
                        value={proj.subtitle}
                        onChange={(e) =>
                          update(
                            'projects',
                            data.projects.map((x) =>
                              x.id === proj.id ? { ...x, subtitle: e.target.value } : x,
                            ),
                          )
                        }
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Category</label>
                      <input
                        className={inputCls}
                        value={proj.category}
                        onChange={(e) =>
                          update(
                            'projects',
                            data.projects.map((x) =>
                              x.id === proj.id ? { ...x, category: e.target.value } : x,
                            ),
                          )
                        }
                      />
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>Description</label>
                    <textarea
                      rows={2}
                      className={inputCls}
                      value={proj.description}
                      onChange={(e) =>
                        update(
                          'projects',
                          data.projects.map((x) =>
                            x.id === proj.id ? { ...x, description: e.target.value } : x,
                          ),
                        )
                      }
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Outcome / Impact</label>
                    <input
                      className={inputCls}
                      value={proj.impact}
                      onChange={(e) =>
                        update(
                          'projects',
                          data.projects.map((x) =>
                            x.id === proj.id ? { ...x, impact: e.target.value } : x,
                          ),
                        )
                      }
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className={labelCls}>Live URL</label>
                      <input
                        className={inputCls}
                        value={proj.liveUrl}
                        onChange={(e) =>
                          update(
                            'projects',
                            data.projects.map((x) =>
                              x.id === proj.id ? { ...x, liveUrl: e.target.value } : x,
                            ),
                          )
                        }
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Source Repo URL</label>
                      <input
                        className={inputCls}
                        value={proj.repoUrl}
                        onChange={(e) =>
                          update(
                            'projects',
                            data.projects.map((x) =>
                              x.id === proj.id ? { ...x, repoUrl: e.target.value } : x,
                            ),
                          )
                        }
                      />
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>Tech Stack (comma separated)</label>
                    <input
                      className={inputCls}
                      value={proj.stack.join(', ')}
                      onChange={(e) =>
                        update(
                          'projects',
                          data.projects.map((x) =>
                            x.id === proj.id
                              ? {
                                  ...x,
                                  stack: e.target.value
                                    .split(',')
                                    .map((s) => s.trim())
                                    .filter(Boolean),
                                }
                              : x,
                          ),
                        )
                      }
                    />
                  </div>
                  <div className="flex items-center gap-3 pt-1">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[var(--hairline)] text-[var(--ink)] hover:border-[var(--ink)] cursor-pointer">
                      <ImageIcon className="w-3.5 h-3.5" />
                      Upload Cover Image
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={(e) => handleProjectImageUpload(proj.id, e)}
                        className="hidden"
                      />
                    </label>
                    <span className="text-xs text-[var(--ink-muted)] truncate">
                      {proj.imageUrl.startsWith('data:')
                        ? 'Custom image stored'
                        : 'Using editorial artwork'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* SKILLS */}
          {tab === 'skills' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-semibold">Technical Skills</h3>
                <button
                  type="button"
                  onClick={addSkill}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Skill
                </button>
              </div>
              <div className="space-y-2.5">
                {data.skills.map((skill) => (
                  <div
                    key={skill.id}
                    className="grid grid-cols-12 gap-2 items-center pb-2.5 border-b border-[var(--hairline)]"
                  >
                    <input
                      className={`${inputCls} col-span-4`}
                      value={skill.name}
                      onChange={(e) =>
                        update(
                          'skills',
                          data.skills.map((x) =>
                            x.id === skill.id ? { ...x, name: e.target.value } : x,
                          ),
                        )
                      }
                    />
                    <select
                      className={`${inputCls} col-span-4`}
                      value={skill.category}
                      onChange={(e) =>
                        update(
                          'skills',
                          data.skills.map((x) =>
                            x.id === skill.id
                              ? { ...x, category: e.target.value as SkillCategoryKey }
                              : x,
                          ),
                        )
                      }
                    >
                      <option value="Frontend & Core">Frontend & Core</option>
                      <option value="Backend & Data">Backend & Data</option>
                      <option value="Tools & Platforms">Tools & Platforms</option>
                    </select>
                    <input
                      type="number"
                      min={10}
                      max={100}
                      className={`${inputCls} col-span-2 font-mono tabular-nums`}
                      value={skill.level}
                      onChange={(e) =>
                        update(
                          'skills',
                          data.skills.map((x) =>
                            x.id === skill.id
                              ? { ...x, level: Math.min(100, Math.max(10, Number(e.target.value) || 50)) }
                              : x,
                          ),
                        )
                      }
                    />
                    <input
                      className={`${inputCls} col-span-1 text-center px-1 font-mono`}
                      value={skill.years}
                      onChange={(e) =>
                        update(
                          'skills',
                          data.skills.map((x) =>
                            x.id === skill.id ? { ...x, years: e.target.value } : x,
                          ),
                        )
                      }
                    />
                    <button
                      type="button"
                      onClick={() =>
                        update(
                          'skills',
                          data.skills.filter((x) => x.id !== skill.id),
                        )
                      }
                      className="col-span-1 flex justify-center text-[var(--ink-muted)] hover:text-red-600 cursor-pointer"
                      aria-label={`Remove ${skill.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* EDUCATION & CERTS */}
          {tab === 'education' && (
            <div className="space-y-8">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-semibold">Education</h3>
                  <button
                    type="button"
                    onClick={addEducation}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Education
                  </button>
                </div>
                {data.education.map((edu) => (
                  <div
                    key={edu.id}
                    className="p-4 rounded-xl border border-[var(--hairline)] space-y-3 bg-[var(--canvas)]/50"
                  >
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          update(
                            'education',
                            data.education.filter((x) => x.id !== edu.id),
                          )
                        }
                        className="text-xs text-[var(--ink-muted)] hover:text-red-600 cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                    <input
                      className={inputCls}
                      value={edu.degree}
                      placeholder="Degree"
                      onChange={(e) =>
                        update(
                          'education',
                          data.education.map((x) =>
                            x.id === edu.id ? { ...x, degree: e.target.value } : x,
                          ),
                        )
                      }
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        className={inputCls}
                        value={edu.institution}
                        placeholder="Institution"
                        onChange={(e) =>
                          update(
                            'education',
                            data.education.map((x) =>
                              x.id === edu.id ? { ...x, institution: e.target.value } : x,
                            ),
                          )
                        }
                      />
                      <input
                        className={`${inputCls} font-mono`}
                        value={edu.period}
                        placeholder="2022 — 2026"
                        onChange={(e) =>
                          update(
                            'education',
                            data.education.map((x) =>
                              x.id === edu.id ? { ...x, period: e.target.value } : x,
                            ),
                          )
                        }
                      />
                    </div>
                    <textarea
                      rows={2}
                      className={inputCls}
                      value={edu.detail}
                      placeholder="Coursework or honors"
                      onChange={(e) =>
                        update(
                          'education',
                          data.education.map((x) =>
                            x.id === edu.id ? { ...x, detail: e.target.value } : x,
                          ),
                        )
                      }
                    />
                  </div>
                ))}
              </div>

              <div className="space-y-4 pt-6 border-t border-[var(--hairline)]">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-semibold">Certifications</h3>
                  <button
                    type="button"
                    onClick={addCertification}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Certification
                  </button>
                </div>
                {data.certifications.map((cert) => (
                  <div
                    key={cert.id}
                    className="grid grid-cols-12 gap-2 items-center pb-2.5 border-b border-[var(--hairline)]"
                  >
                    <input
                      className={`${inputCls} col-span-6`}
                      value={cert.title}
                      placeholder="Title"
                      onChange={(e) =>
                        update(
                          'certifications',
                          data.certifications.map((x) =>
                            x.id === cert.id ? { ...x, title: e.target.value } : x,
                          ),
                        )
                      }
                    />
                    <input
                      className={`${inputCls} col-span-3`}
                      value={cert.issuer}
                      placeholder="Issuer"
                      onChange={(e) =>
                        update(
                          'certifications',
                          data.certifications.map((x) =>
                            x.id === cert.id ? { ...x, issuer: e.target.value } : x,
                          ),
                        )
                      }
                    />
                    <input
                      className={`${inputCls} col-span-2 font-mono tabular-nums`}
                      value={cert.year}
                      placeholder="2025"
                      onChange={(e) =>
                        update(
                          'certifications',
                          data.certifications.map((x) =>
                            x.id === cert.id ? { ...x, year: e.target.value } : x,
                          ),
                        )
                      }
                    />
                    <button
                      type="button"
                      onClick={() =>
                        update(
                          'certifications',
                          data.certifications.filter((x) => x.id !== cert.id),
                        )
                      }
                      className="col-span-1 flex justify-center text-[var(--ink-muted)] hover:text-red-600 cursor-pointer"
                      aria-label="Remove certification"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SAVE & DEPLOY */}
          {tab === 'data' && (
            <div className="space-y-6">
              <div className="space-y-2">
                <h3 className="font-display text-base font-semibold">Backup & Restore</h3>
                <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
                  All edits are stored in your browser immediately. Export a JSON backup to save a
                  permanent copy or move your resume details to another device.
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => exportResumeJson(data)}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-[var(--ink)] text-[var(--canvas)] hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export Resume JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => jsonInputRef.current?.click()}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border border-[var(--hairline)] text-[var(--ink)] hover:border-[var(--ink)] transition-colors cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Import Resume JSON
                  </button>
                  <input
                    ref={jsonInputRef}
                    type="file"
                    accept="application/json"
                    onChange={handleImportJson}
                    className="hidden"
                  />
                </div>
                {importMessage && (
                  <p className="text-xs text-[var(--accent)] pt-1">{importMessage}</p>
                )}
              </div>

              <div className="pt-6 border-t border-[var(--hairline)] space-y-3">
                <h3 className="font-display text-base font-semibold">Hosting on Render.com</h3>
                <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
                  A ready-to-use <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-[var(--surface-subtle)]">render.yaml</code> file is included in the project root for zero-cost static hosting on Render.
                </p>
                <ol className="text-sm text-[var(--ink-secondary)] space-y-2 list-decimal list-inside leading-relaxed">
                  <li>Push this project to your GitHub repository.</li>
                  <li>In Render, choose <strong>New Static Site</strong> and connect the repository.</li>
                  <li>
                    Set Build Command to{' '}
                    <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-[var(--surface-subtle)]">
                      npm install && npm run build
                    </code>
                    .
                  </li>
                  <li>
                    Set Publish Directory to{' '}
                    <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-[var(--surface-subtle)]">
                      dist
                    </code>{' '}
                    and deploy.
                  </li>
                </ol>
              </div>

              <div className="pt-6 border-t border-[var(--hairline)] space-y-3">
                <h3 className="font-display text-base font-semibold">Reset Template</h3>
                <p className="text-sm text-[var(--ink-secondary)]">
                  Restore the original sample details and presentation portrait.
                </p>
                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset to Default Template
                  </button>
                ) : (
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        onReset();
                        setConfirmReset(false);
                        setImportMessage('Template restored.');
                      }}
                      className="px-4 py-2 text-xs font-medium rounded-lg bg-red-600 text-white cursor-pointer"
                    >
                      Confirm Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="px-3 py-2 text-xs font-medium text-[var(--ink-secondary)] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
