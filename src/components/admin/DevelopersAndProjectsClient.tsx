'use client';

import React, { useMemo, useState } from 'react';
import { FolderKanban, HardHat } from 'lucide-react';
import { cn } from '@/components/ui/Button';
import type { Locality } from '@/lib/types';
import type { AdminDeveloperItem } from '@/lib/api/developers-admin';
import type { AdminProjectItem } from '@/lib/api/projects-admin';
import { ProjectsTable } from '@/components/admin/ProjectsTable';
import { DevelopersTable } from '@/components/admin/DevelopersTable';

interface DevelopersAndProjectsClientProps {
  initialProjects: AdminProjectItem[];
  initialDevelopers: AdminDeveloperItem[];
  localities: Locality[];
  initialTab?: 'projects' | 'developers';
}

export function DevelopersAndProjectsClient({
  initialProjects,
  initialDevelopers,
  localities,
  initialTab = 'projects',
}: DevelopersAndProjectsClientProps) {
  const [activeTab, setActiveTab] = useState<'projects' | 'developers'>(initialTab);
  const [projects, setProjects] = useState<AdminProjectItem[]>(initialProjects);
  const [developers, setDevelopers] = useState<AdminDeveloperItem[]>(initialDevelopers);

  const developersWithLiveCounts = useMemo(() => {
    const countByDev = new Map<string, number>();
    for (const proj of projects) {
      if (!proj.developer_id) continue;
      countByDev.set(proj.developer_id, (countByDev.get(proj.developer_id) ?? 0) + 1);
    }
    return developers.map((dev) => ({
      ...dev,
      project_count: countByDev.get(dev.id) ?? 0,
    }));
  }, [developers, projects]);

  const handleDevelopersChange = (nextDevelopers: AdminDeveloperItem[]) => {
    setDevelopers(nextDevelopers);
    const nameById = new Map(nextDevelopers.map((d) => [d.id, d.name]));
    setProjects((prev) =>
      prev.map((p) => {
        if (!p.developer_id) return p;
        const updatedName = nameById.get(p.developer_id);
        return updatedName && updatedName !== p.developer_name
          ? { ...p, developer_name: updatedName }
          : p;
      })
    );
  };

  const switchTab = (tab: 'projects' | 'developers') => {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (tab === 'developers') {
        url.searchParams.set('tab', 'developers');
      } else {
        url.searchParams.delete('tab');
      }
      window.history.replaceState(null, '', url.pathname + url.search);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold font-heading text-ink">
            Developers &amp; Projects
          </h1>
          <p className="text-sm text-body mt-1">
            Manage real-estate developers, residential RERA projects, and Price Insights cards in one place.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Developers and Projects sections"
          className="inline-flex rounded-xl bg-surface p-1 border border-border self-start sm:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'projects'}
            onClick={() => switchTab('projects')}
            className={cn(
              'inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg transition-all',
              activeTab === 'projects'
                ? 'bg-gradient-brand text-white shadow-sm'
                : 'text-body hover:text-ink'
            )}
          >
            <FolderKanban className="w-4 h-4" />
            <span>Projects</span>
            <span
              className={cn(
                'text-xs px-1.5 py-0.5 rounded-full font-bold',
                activeTab === 'projects'
                  ? 'bg-white/20 text-white'
                  : 'bg-white text-muted border border-border'
              )}
            >
              {projects.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'developers'}
            onClick={() => switchTab('developers')}
            className={cn(
              'inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg transition-all',
              activeTab === 'developers'
                ? 'bg-gradient-brand text-white shadow-sm'
                : 'text-body hover:text-ink'
            )}
          >
            <HardHat className="w-4 h-4" />
            <span>Developers</span>
            <span
              className={cn(
                'text-xs px-1.5 py-0.5 rounded-full font-bold',
                activeTab === 'developers'
                  ? 'bg-white/20 text-white'
                  : 'bg-white text-muted border border-border'
              )}
            >
              {developersWithLiveCounts.length}
            </span>
          </button>
        </div>
      </div>

      {activeTab === 'projects' ? (
        <ProjectsTable
          embedded
          initialProjects={initialProjects}
          projects={projects}
          onProjectsChange={setProjects}
          developers={developersWithLiveCounts}
          localities={localities}
          onSwitchToDevelopers={() => switchTab('developers')}
        />
      ) : (
        <DevelopersTable
          embedded
          initialDevelopers={initialDevelopers}
          developers={developersWithLiveCounts}
          onDevelopersChange={handleDevelopersChange}
        />
      )}
    </div>
  );
}
