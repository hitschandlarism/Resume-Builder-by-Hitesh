import React, { useEffect, useState } from 'react';
import { X, ArrowUpRight, Code2 } from 'lucide-react';
import type { ProjectItem } from '../types/resume';

interface ProjectLightboxProps {
  project: ProjectItem | null;
  onClose: () => void;
}

export const ProjectLightbox: React.FC<ProjectLightboxProps> = ({ project, onClose }) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [project?.id]);

  useEffect(() => {
    if (!project) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [project, onClose]);

  if (!project) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/70 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lightbox-project-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-2xl border border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink)] shadow-2xl"
      >
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-[var(--surface-subtle)] border-b border-[var(--hairline)]">
          {project.imageUrl && !imgFailed ? (
            <img
              src={project.imageUrl}
              alt={project.title}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[var(--surface-subtle)] to-[var(--accent-soft)]">
              <span className="font-display text-3xl font-semibold text-[var(--ink-secondary)]">
                {project.title}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-[var(--surface)]/95 border border-[var(--hairline)] flex items-center justify-center text-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--canvas)] transition-colors cursor-pointer"
            aria-label="Close project details"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--ink-muted)] font-mono tabular-nums">
              <span>{project.category}</span>
              <span aria-hidden="true">·</span>
              <span>{project.year}</span>
            </div>
            <h2
              id="lightbox-project-title"
              className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--ink)]"
            >
              {project.title}
            </h2>
            <p className="text-base text-[var(--ink-secondary)]">{project.subtitle}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 pt-4 border-t border-[var(--hairline)]">
            <div className="md:col-span-7 space-y-3">
              <h3 className="text-sm font-semibold text-[var(--ink)]">Overview</h3>
              <p className="text-sm sm:text-[15px] leading-relaxed text-[var(--ink-secondary)]">
                {project.description}
              </p>
            </div>
            <div className="md:col-span-5 space-y-3">
              <h3 className="text-sm font-semibold text-[var(--ink)]">Outcome</h3>
              <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                {project.impact}
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="text-xs text-[var(--ink-muted)] leading-relaxed">
              {project.stack.join(' · ')}
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {project.repoUrl && (
                <a
                  href={project.repoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg border border-[var(--hairline)] text-[var(--ink)] hover:border-[var(--ink)] transition-colors whitespace-nowrap shrink-0"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  Source Code
                </a>
              )}
              {project.liveUrl && (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap shrink-0"
                >
                  Live Demo
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
