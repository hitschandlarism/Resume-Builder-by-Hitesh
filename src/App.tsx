import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  ChevronDown,
  Download,
  Mail,
  Moon,
  Sun,
  Printer,
  Check,
  Code2,
} from 'lucide-react';
import { DEFAULT_RESUME } from './data/defaultResume';
import type { FaceMode, ProjectItem, ResumeData, SkillCategoryKey } from './types/resume';
import {
  clearResumeData,
  loadResumeData,
  loadTheme,
  saveResumeData,
  saveTheme,
} from './utils/storage';
import { TopBar } from './components/TopBar';
import { InteractiveFace } from './components/InteractiveFace';
import { ProjectLightbox } from './components/ProjectLightbox';
import { ResumeStudio } from './components/ResumeStudio';

const SKILL_CATEGORIES: ('All' | SkillCategoryKey)[] = [
  'All',
  'Frontend & Core',
  'Backend & Data',
  'Tools & Platforms',
];

export default function App() {
  const [resume, setResume] = useState<ResumeData>(() => loadResumeData());
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadTheme());
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saved' | 'error'>('idle');
  const [editorOpen, setEditorOpen] = useState(false);
  const [activeSkillCategory, setActiveSkillCategory] = useState<'All' | SkillCategoryKey>('All');
  const [selectedSkillFilter, setSelectedSkillFilter] = useState<string | null>(null);
  const [expandedRoleId, setExpandedRoleId] = useState<string | null>(() => {
    const initial = loadResumeData();
    return initial.experience[0]?.id ?? null;
  });
  const [activeProject, setActiveProject] = useState<ProjectItem | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  // Contact form state
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [senderMessage, setSenderMessage] = useState('');
  const [contactFeedback, setContactFeedback] = useState<'idle' | 'error' | 'sent'>('idle');

  // Sync Tailwind v4 class-based dark mode
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  // Persist every resume change to localStorage
  useEffect(() => {
    const ok = saveResumeData(resume);
    setSaveStatus(ok ? 'saved' : 'error');
  }, [resume]);

  const handleModeChange = (mode: FaceMode) => {
    setResume((prev) => ({
      ...prev,
      portrait: { ...prev.portrait, mode },
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleCustomPhotoUpload = (dataUrl: string) => {
    setResume((prev) => ({
      ...prev,
      portrait: { ...prev.portrait, customImageUrl: dataUrl, mode: 'custom' },
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleReset = () => {
    clearResumeData();
    setResume(DEFAULT_RESUME);
    setExpandedRoleId(DEFAULT_RESUME.experience[0]?.id ?? null);
    setSelectedSkillFilter(null);
  };

  const handlePrintOrDownloadCv = () => {
    if (resume.resumePdfUrl.trim()) {
      window.open(resume.resumePdfUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    window.print();
  };

  const filteredSkills = useMemo(() => {
    if (activeSkillCategory === 'All') return resume.skills;
    return resume.skills.filter((s) => s.category === activeSkillCategory);
  }, [resume.skills, activeSkillCategory]);

  const visibleProjects = useMemo(() => {
    if (!selectedSkillFilter) return resume.projects;
    const key = selectedSkillFilter.toLowerCase();
    const matched = resume.projects.filter((p) =>
      p.stack.some((st) => st.toLowerCase().includes(key) || key.includes(st.toLowerCase())),
    );
    return matched.length > 0 ? matched : resume.projects;
  }, [resume.projects, selectedSkillFilter]);

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!senderName.trim() || !senderEmail.includes('@') || !senderMessage.trim()) {
      setContactFeedback('error');
      return;
    }
    const subject = encodeURIComponent(`Inquiry from ${senderName.trim()}`);
    const body = encodeURIComponent(
      `${senderMessage.trim()}\n\n— ${senderName.trim()} (${senderEmail.trim()})`,
    );
    if (resume.email) {
      const a = document.createElement('a');
      a.href = `mailto:${resume.email}?subject=${subject}&body=${body}`;
      a.click();
    }
    setContactFeedback('sent');
    setSenderName('');
    setSenderEmail('');
    setSenderMessage('');
  };

  const marqueeItems = [
    resume.roleTitle,
    'Interactive Resume',
    'Frontend & Systems',
    'Product Engineering',
    resume.location,
  ].filter(Boolean);

  return (
    <div id="top" className="min-h-screen bg-[var(--canvas)] text-[var(--ink)]">
      {/* Strict 3-Zone Top Navigation */}
      <TopBar brandMark={resume.brandMark} onEditClick={() => setEditorOpen(true)} />

      <main>
        {/* HERO: Orbital Centerpiece Stage */}
        <section className="relative aperture-grid border-b border-[var(--hairline)] overflow-hidden">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-8 pt-12 pb-14 lg:pt-16 lg:pb-18">
            {/* Utility strip inside hero (keeps top bar strictly 3-zone) */}
            <div className="flex items-center justify-between gap-4 pb-8 lg:pb-10 no-print">
              <div className="text-xs text-[var(--ink-muted)] flex items-center gap-2 min-w-0">
                <span className="truncate">{resume.availability}</span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{resume.location}</span>
              </div>

              <button
                type="button"
                onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
                className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg border border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:border-[var(--ink)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              >
                {theme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
                {theme === 'light' ? 'Dark canvas' : 'Light canvas'}
              </button>
            </div>

            {/* 3-Column Orbital Hero: Left Identity — Center Turning Face — Right Dossier */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-6 items-center">
              {/* Left Flank */}
              <div className="lg:col-span-4 order-2 lg:order-1 space-y-6 text-center lg:text-left">
                <div className="space-y-2.5">
                  <p className="text-sm font-medium text-[var(--accent)]">{resume.roleTitle}</p>
                  <h1 className="font-display text-[clamp(2.35rem,4vw,3.6rem)] leading-[1.03] font-semibold tracking-[-0.03em] text-balance text-[var(--ink)]">
                    {resume.fullName}
                  </h1>
                  <p className="text-base sm:text-[17px] leading-relaxed text-[var(--ink-secondary)] max-w-md mx-auto lg:mx-0">
                    {resume.headline}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 no-print">
                  <button
                    type="button"
                    onClick={handlePrintOrDownloadCv}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg bg-[var(--ink)] text-[var(--canvas)] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    Download CV
                  </button>
                  <a
                    href="#contact"
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg border border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink)] transition-colors whitespace-nowrap shrink-0"
                  >
                    Get in touch
                  </a>
                </div>

                <p className="text-xs leading-relaxed text-[var(--ink-muted)] max-w-sm mx-auto lg:mx-0 no-print">
                  {resume.tagline}
                </p>
              </div>

              {/* Exact Centerpiece: Interactive Cursor-Tracking Rotating Face */}
              <div className="lg:col-span-4 order-1 lg:order-2 flex justify-center">
                <InteractiveFace
                  fullName={resume.fullName}
                  portrait={resume.portrait}
                  onModeChange={handleModeChange}
                  onCustomImageUpload={handleCustomPhotoUpload}
                  onOpenEditor={() => setEditorOpen(true)}
                />
              </div>

              {/* Right Flank: Clean Unboxed Resume Ledger */}
              <div className="lg:col-span-4 order-3 lg:pl-8">
                <dl className="divide-y divide-[var(--hairline)] border-t border-b border-[var(--hairline)]">
                  <div className="py-3.5 flex items-baseline justify-between gap-4">
                    <dt className="text-xs text-[var(--ink-muted)]">Base</dt>
                    <dd className="text-sm font-medium text-[var(--ink)] text-right">
                      {resume.location}
                    </dd>
                  </div>
                  <div className="py-3.5 flex items-baseline justify-between gap-4">
                    <dt className="text-xs text-[var(--ink-muted)]">Status</dt>
                    <dd className="text-sm font-medium text-[var(--ink)] text-right">
                      {resume.availability}
                    </dd>
                  </div>
                  <div className="py-3.5 flex items-baseline justify-between gap-4">
                    <dt className="text-xs text-[var(--ink-muted)]">Email</dt>
                    <dd className="text-sm font-medium text-[var(--ink)] text-right truncate">
                      <a href={`mailto:${resume.email}`} className="hover:text-[var(--accent)]">
                        {resume.email}
                      </a>
                    </dd>
                  </div>
                  <div className="py-3.5 flex items-baseline justify-between gap-4">
                    <dt className="text-xs text-[var(--ink-muted)]">Profiles</dt>
                    <dd className="flex items-center gap-3 text-sm font-medium text-[var(--ink)]">
                      {resume.socials.github && (
                        <a
                          href={resume.socials.github}
                          target="_blank"
                          rel="noreferrer"
                          className="hover:text-[var(--accent)] transition-colors"
                        >
                          GitHub
                        </a>
                      )}
                      {resume.socials.github && resume.socials.linkedin && (
                        <span className="text-[var(--ink-muted)]" aria-hidden="true">
                          ·
                        </span>
                      )}
                      {resume.socials.linkedin && (
                        <a
                          href={resume.socials.linkedin}
                          target="_blank"
                          rel="noreferrer"
                          className="hover:text-[var(--accent)] transition-colors"
                        >
                          LinkedIn
                        </a>
                      )}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            {/* Full-Width Key Highlights Strip below the Hero Split */}
            {resume.metrics.length > 0 && (
              <div className="mt-14 pt-8 border-t border-[var(--hairline)] grid grid-cols-2 lg:grid-cols-4 gap-8">
                {resume.metrics.map((metric) => (
                  <div key={metric.id} className="space-y-1 print-break-inside-avoid">
                    <div className="font-display text-3xl sm:text-4xl font-semibold tracking-tight tabular-nums text-[var(--ink)]">
                      {metric.value}
                    </div>
                    <div className="text-sm font-medium text-[var(--ink)]">{metric.label}</div>
                    <div className="text-xs text-[var(--ink-muted)]">{metric.context}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Quiet Animated Marquee Divider */}
        <div
          className="border-b border-[var(--hairline)] bg-[var(--surface)] overflow-hidden py-3.5 no-print"
          aria-hidden="true"
        >
          <div className="marquee-track">
            {[0, 1].map((dup) => (
              <div key={dup} className="flex items-center gap-8 pr-8 text-xs tracking-wide text-[var(--ink-muted)] font-mono">
                {marqueeItems.map((item, i) => (
                  <React.Fragment key={`${dup}-${i}`}>
                    <span>{item}</span>
                    <span>·</span>
                  </React.Fragment>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* SECTION 1: About & Interactive Skill Matrix (Asymmetric 5/7 Split) */}
        <section id="about" className="py-20 lg:py-24 border-b border-[var(--hairline)]">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-14 lg:gap-12">
            {/* Left Column: Narrative + Education + Certifications */}
            <div className="lg:col-span-5 space-y-10">
              <div className="space-y-4">
                <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-balance">
                  01. Profile & Craft
                </h2>
                <p className="text-base leading-relaxed text-[var(--ink-secondary)]">
                  {resume.bio}
                </p>
                <p className="text-sm leading-relaxed text-[var(--ink-muted)] pt-2 border-t border-[var(--hairline)]">
                  {resume.philosophy}
                </p>
              </div>

              {/* Education */}
              {resume.education.length > 0 && (
                <div className="space-y-4 print-break-inside-avoid">
                  <h3 className="text-sm font-semibold text-[var(--ink)]">Education</h3>
                  <div className="divide-y divide-[var(--hairline)] border-t border-b border-[var(--hairline)]">
                    {resume.education.map((edu) => (
                      <div key={edu.id} className="py-4 space-y-1">
                        <div className="flex items-baseline justify-between gap-4">
                          <span className="font-medium text-sm text-[var(--ink)]">{edu.degree}</span>
                          <span className="text-xs font-mono tabular-nums text-[var(--ink-muted)] shrink-0">
                            {edu.period}
                          </span>
                        </div>
                        <div className="text-xs text-[var(--ink-secondary)]">{edu.institution}</div>
                        <p className="text-xs text-[var(--ink-muted)] leading-relaxed pt-1">
                          {edu.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Certifications */}
              {resume.certifications.length > 0 && (
                <div className="space-y-3 print-break-inside-avoid">
                  <h3 className="text-sm font-semibold text-[var(--ink)]">Certifications</h3>
                  <div className="divide-y divide-[var(--hairline)] border-t border-b border-[var(--hairline)]">
                    {resume.certifications.map((cert) => (
                      <div key={cert.id} className="py-3 flex items-baseline justify-between gap-4">
                        <div className="min-w-0">
                          <span className="text-sm text-[var(--ink)]">{cert.title}</span>
                          <span className="text-xs text-[var(--ink-muted)] ml-2">
                            · {cert.issuer}
                          </span>
                        </div>
                        <span className="text-xs font-mono tabular-nums text-[var(--ink-muted)] shrink-0">
                          {cert.year}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Interactive Filterable Skill Index */}
            <div className="lg:col-span-7 space-y-6 lg:pl-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h3 className="font-display text-2xl font-semibold tracking-tight text-[var(--ink)]">
                    Technical Capabilities
                  </h3>
                  <p className="text-xs text-[var(--ink-muted)] mt-1 no-print">
                    Select any skill below to cross-filter related projects.
                  </p>
                </div>

                {/* Segmented Interactive Category Tabs */}
                <div className="flex flex-wrap gap-1 p-1 rounded-xl border border-[var(--hairline)] bg-[var(--surface)] no-print">
                  {SKILL_CATEGORIES.map((cat) => {
                    const shortLabel =
                      cat === 'Frontend & Core'
                        ? 'Frontend'
                        : cat === 'Backend & Data'
                          ? 'Backend'
                          : cat === 'Tools & Platforms'
                            ? 'Tools'
                            : 'All';
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setActiveSkillCategory(cat)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          activeSkillCategory === cat
                            ? 'bg-[var(--ink)] text-[var(--canvas)]'
                            : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                        }`}
                      >
                        {shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="divide-y divide-[var(--hairline)] border-t border-b border-[var(--hairline)]">
                {filteredSkills.map((skill) => {
                  const isActive = selectedSkillFilter === skill.name;
                  return (
                    <button
                      key={skill.id}
                      type="button"
                      onClick={() => {
                        setSelectedSkillFilter(isActive ? null : skill.name);
                        if (!isActive) {
                          document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' });
                        }
                      }}
                      className={`w-full py-3.5 px-2 grid grid-cols-12 items-center gap-4 text-left transition-colors cursor-pointer ${
                        isActive ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--surface)]'
                      }`}
                    >
                      <div className="col-span-6 sm:col-span-5 flex flex-col">
                        <span
                          className={`text-sm font-medium ${
                            isActive ? 'text-[var(--accent)]' : 'text-[var(--ink)]'
                          }`}
                        >
                          {skill.name}
                        </span>
                        <span className="text-xs text-[var(--ink-muted)]">{skill.category}</span>
                      </div>

                      <div className="col-span-4 sm:col-span-5">
                        <div className="h-[2px] w-full bg-[var(--hairline)] overflow-hidden rounded-full">
                          <div
                            style={{ width: `${skill.level}%` }}
                            className={`h-full transition-transform duration-300 ${
                              isActive ? 'bg-[var(--accent)]' : 'bg-[var(--ink)]'
                            }`}
                          />
                        </div>
                      </div>

                      <div className="col-span-2 text-right font-mono text-xs tabular-nums text-[var(--ink-muted)]">
                        {skill.years}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: Kinetic Experience Accordion Ledger */}
        <section id="experience" className="py-20 lg:py-24 border-b border-[var(--hairline)] bg-[var(--surface)]">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-8 space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2">
                <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">
                  02. Experience Ledger
                </h2>
                <p className="text-sm text-[var(--ink-secondary)]">
                  Click any role to inspect deliverables, outcomes, and stack.
                </p>
              </div>
            </div>

            <div className="divide-y divide-[var(--hairline)] border-t border-b border-[var(--hairline)]">
              {resume.experience.map((role, idx) => {
                const isOpen = expandedRoleId === role.id;
                return (
                  <div key={role.id} className="print-break-inside-avoid">
                    <button
                      type="button"
                      onClick={() => setExpandedRoleId(isOpen ? null : role.id)}
                      className="w-full py-6 sm:py-7 grid grid-cols-1 md:grid-cols-12 gap-4 items-center text-left group cursor-pointer"
                      aria-expanded={isOpen}
                    >
                      <div className="md:col-span-1 font-mono text-xs tabular-nums text-[var(--ink-muted)]">
                        0{idx + 1}
                      </div>
                      <div className="md:col-span-5 space-y-1">
                        <div className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--ink)] group-hover:text-[var(--accent)] transition-colors">
                          {role.role}
                        </div>
                        <div className="text-sm text-[var(--ink-secondary)]">
                          {role.company}
                          <span aria-hidden="true"> · </span>
                          {role.location}
                        </div>
                      </div>
                      <div className="md:col-span-5 md:text-right font-mono text-xs sm:text-sm tabular-nums text-[var(--ink-muted)]">
                        {role.period}
                      </div>
                      <div className="hidden md:flex md:col-span-1 justify-end text-[var(--ink-muted)] no-print">
                        <ChevronDown
                          className={`w-5 h-5 transition-transform duration-200 ${
                            isOpen ? 'rotate-180 text-[var(--accent)]' : ''
                          }`}
                        />
                      </div>
                    </button>

                    {isOpen && (
                      <div className="pb-8 md:pl-[8.3333%] grid grid-cols-1 lg:grid-cols-12 gap-8">
                        <div className="lg:col-span-7 space-y-4">
                          <p className="text-sm sm:text-[15px] leading-relaxed text-[var(--ink-secondary)]">
                            {role.summary}
                          </p>
                          <ul className="space-y-2 text-sm text-[var(--ink)] leading-relaxed">
                            {role.highlights
                              .filter((h) => h.trim())
                              .map((item, i) => (
                                <li key={i} className="flex gap-3">
                                  <span
                                    aria-hidden="true"
                                    className="font-mono text-xs text-[var(--accent)] pt-0.5 shrink-0"
                                  >
                                    —
                                  </span>
                                  <span>{item}</span>
                                </li>
                              ))}
                          </ul>
                        </div>
                        <div className="lg:col-span-5 lg:pl-8 space-y-2">
                          <h4 className="text-xs font-semibold text-[var(--ink)]">Tools Used</h4>
                          <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
                            {role.stack.join(' · ')}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 3: Asymmetric Bento Project Archive */}
        <section id="projects" className="py-20 lg:py-24 border-b border-[var(--hairline)]">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-8 space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2">
                <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">
                  03. Selected Projects
                </h2>
                <p className="text-sm text-[var(--ink-secondary)]">
                  Click any project to open the full case study view.
                </p>
              </div>

              {selectedSkillFilter && (
                <div className="flex items-center gap-3 text-xs no-print">
                  <span className="text-[var(--ink-secondary)]">
                    Filtered by <strong className="text-[var(--ink)]">{selectedSkillFilter}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedSkillFilter(null)}
                    className="text-[var(--accent)] hover:underline cursor-pointer"
                  >
                    Clear filter
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {visibleProjects.map((project, idx) => {
                const isWide = project.featured || (visibleProjects.length === 3 && idx === 0);
                const imgBroken = Boolean(failedImages[project.id]);
                return (
                  <article
                    key={project.id}
                    onClick={() => setActiveProject(project)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setActiveProject(project);
                      }
                    }}
                    className={`group rounded-2xl border border-[var(--hairline)] bg-[var(--surface)] overflow-hidden flex flex-col cursor-pointer transition-colors hover:border-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] print-break-inside-avoid ${
                      isWide ? 'lg:col-span-12 lg:grid lg:grid-cols-12' : 'lg:col-span-6'
                    }`}
                  >
                    <div
                      className={`relative overflow-hidden bg-[var(--surface-subtle)] ${
                        isWide ? 'aspect-[16/10] lg:aspect-auto lg:col-span-7 lg:min-h-[360px]' : 'aspect-[4/3]'
                      }`}
                    >
                      {project.imageUrl && !imgBroken ? (
                        <img
                          src={project.imageUrl}
                          alt={project.title}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedImages((prev) => ({ ...prev, [project.id]: true }))
                          }
                          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[var(--surface-subtle)] to-[var(--accent-soft)] p-8 text-center">
                          <span className="font-display text-2xl font-semibold text-[var(--ink-secondary)]">
                            {project.title}
                          </span>
                        </div>
                      )}
                    </div>

                    <div
                      className={`p-6 sm:p-8 flex flex-col justify-between gap-6 ${
                        isWide ? 'lg:col-span-5' : 'flex-1'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-[var(--ink-muted)]">
                          <span>{project.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{project.year}</span>
                        </div>
                        <h3 className="font-display text-2xl font-semibold tracking-tight text-[var(--ink)] group-hover:text-[var(--accent)] transition-colors">
                          {project.title}
                        </h3>
                        <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                          {project.description}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-[var(--hairline)] flex items-end justify-between gap-4">
                        <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                          {project.stack.join(' · ')}
                        </p>
                        <div className="flex items-center gap-2 shrink-0 text-[var(--ink)]">
                          {project.repoUrl && <Code2 className="w-4 h-4 text-[var(--ink-muted)]" />}
                          <ArrowUpRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 4: Contact & Print-Ready CV Strip */}
        <section id="contact" className="py-20 lg:py-24 bg-[var(--surface)] no-print">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-5 space-y-6">
              <div className="space-y-3">
                <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-balance">
                  04. Let’s build something durable.
                </h2>
                <p className="text-sm sm:text-base leading-relaxed text-[var(--ink-secondary)]">
                  Reach out directly for roles, freelance builds, or technical collaborations. You
                  can also save a clean printable copy of this resume anytime.
                </p>
              </div>

              <div className="space-y-3 pt-2 border-t border-[var(--hairline)]">
                <a
                  href={`mailto:${resume.email}`}
                  className="flex items-center gap-3 text-sm font-medium text-[var(--ink)] hover:text-[var(--accent)] transition-colors"
                >
                  <Mail className="w-4 h-4 text-[var(--ink-muted)]" />
                  {resume.email}
                </a>
                {resume.phone && (
                  <div className="text-sm text-[var(--ink-secondary)] font-mono tabular-nums pl-7">
                    {resume.phone}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={handlePrintOrDownloadCv}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-[var(--hairline)] text-[var(--ink)] hover:border-[var(--ink)] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Printer className="w-4 h-4" />
                  Print / Save PDF
                </button>
                <button
                  type="button"
                  onClick={() => setEditorOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Customize Details
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 lg:pl-8">
              <form
                onSubmit={handleContactSubmit}
                className="space-y-4 p-6 sm:p-8 rounded-2xl border border-[var(--hairline)] bg-[var(--canvas)]"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5"
                    >
                      Your Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      value={senderName}
                      onChange={(e) => {
                        setSenderName(e.target.value);
                        if (contactFeedback !== 'idle') setContactFeedback('idle');
                      }}
                      placeholder="Riya Sharma"
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5"
                    >
                      Email Address
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      value={senderEmail}
                      onChange={(e) => {
                        setSenderEmail(e.target.value);
                        if (contactFeedback !== 'idle') setContactFeedback('idle');
                      }}
                      placeholder="you@company.com"
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5"
                  >
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    value={senderMessage}
                    onChange={(e) => {
                      setSenderMessage(e.target.value);
                      if (contactFeedback !== 'idle') setContactFeedback('idle');
                    }}
                    placeholder="Share a quick note about the role or project."
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
                  <div className="text-xs min-h-[20px]">
                    {contactFeedback === 'error' && (
                      <span className="text-red-600 dark:text-red-400">
                        Please fill in your name, a valid email, and a message.
                      </span>
                    )}
                    {contactFeedback === 'sent' && (
                      <span className="inline-flex items-center gap-1.5 text-[var(--accent)]">
                        <Check className="w-3.5 h-3.5" />
                        Draft opened in your email app.
                      </span>
                    )}
                  </div>
                  <button
                    type="submit"
                    className="px-6 py-2.5 text-sm font-medium rounded-lg bg-[var(--ink)] text-[var(--canvas)] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Send Message
                  </button>
                </div>
              </form>
            </div>
          </div>
        </section>
      </main>

      {/* Minimal Quiet Footer */}
      <footer className="border-t border-[var(--hairline)] bg-[var(--canvas)] no-print">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--ink-muted)]">
          <div>
            © {new Date().getFullYear()} {resume.fullName}
          </div>
          <div className="flex items-center gap-4">
            {resume.socials.github && (
              <a
                href={resume.socials.github}
                target="_blank"
                rel="noreferrer"
                className="hover:text-[var(--ink)] transition-colors"
              >
                GitHub
              </a>
            )}
            {resume.socials.linkedin && (
              <a
                href={resume.socials.linkedin}
                target="_blank"
                rel="noreferrer"
                className="hover:text-[var(--ink)] transition-colors"
              >
                LinkedIn
              </a>
            )}
            {resume.socials.website && (
              <a
                href={resume.socials.website}
                target="_blank"
                rel="noreferrer"
                className="hover:text-[var(--ink)] transition-colors"
              >
                Website
              </a>
            )}
          </div>
        </div>
      </footer>

      {/* Project Lightbox Modal */}
      <ProjectLightbox project={activeProject} onClose={() => setActiveProject(null)} />

      {/* Slide-Over Resume Studio Editor */}
      <ResumeStudio
        open={editorOpen}
        data={resume}
        saveStatus={saveStatus}
        onClose={() => setEditorOpen(false)}
        onChange={setResume}
        onReset={handleReset}
      />
    </div>
  );
}
