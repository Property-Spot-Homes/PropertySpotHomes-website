'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Search,
  Plus,
  Briefcase,
  Edit,
  Trash2,
  ExternalLink,
  AlertTriangle,
  Sparkles,
  Eye,
  EyeOff,
  Users,
  FileText,
  Mail,
  Phone,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import {
  getAllJobs,
  upsertJob,
  deleteJob,
  importStarterJobs,
  getAdminJobApplications,
  updateJobApplicationStatus,
  deleteJobApplication,
  type JobPosting,
  type JobType,
  type JobApplicationRecord,
  type JobApplicationStatus,
} from '@/lib/api/careers';
import { formatResumeSize } from '@/lib/utils/career-upload';

export default function CareersAdminPage() {
  const { toast } = useToast();
  const [adminTab, setAdminTab] = useState<'jobs' | 'applications'>('jobs');
  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [applications, setApplications] = useState<JobApplicationRecord[]>([]);
  const [appsTableMissing, setAppsTableMissing] = useState(false);
  const [appStatusFilter, setAppStatusFilter] = useState<'all' | JobApplicationStatus>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  // Add/Edit Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<JobPosting | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Delete Modal state
  const [deletingJob, setDeletingJob] = useState<JobPosting | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  const [form, setForm] = useState({
    title: '',
    department: 'Sales',
    type: 'Full-time' as JobType,
    location: 'Nalasopara West, Palghar',
    salary_range: '',
    description: '',
    requirementsText: '',
    is_active: true,
  });

  const loadJobs = async () => {
    setIsLoading(true);
    try {
      const [jobsData, appsData] = await Promise.all([
        getAllJobs(),
        getAdminJobApplications(),
      ]);
      setJobs(jobsData);
      setApplications(appsData.applications);
      setAppsTableMissing(Boolean(appsData.tableMissing));
    } catch (err) {
      console.error('Error loading jobs:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadJobs();
  }, []);

  const filteredJobs = jobs.filter((job) => {
    const matchesSearch =
      job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.department.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.location.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && job.is_active) ||
      (statusFilter === 'inactive' && !job.is_active);
    return matchesSearch && matchesStatus;
  });

  const openAddModal = () => {
    setEditingJob(null);
    setForm({
      title: '',
      department: 'Sales',
      type: 'Full-time',
      location: 'Nalasopara West, Palghar',
      salary_range: '',
      description: '',
      requirementsText: '',
      is_active: true,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (job: JobPosting) => {
    setEditingJob(job);
    setForm({
      title: job.title,
      department: job.department,
      type: job.type,
      location: job.location,
      salary_range: job.salary_range || '',
      description: job.description,
      requirementsText: (job.requirements || []).join('\n'),
      is_active: Boolean(job.is_active),
    });
    setIsModalOpen(true);
  };

  const handleSaveJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    const parsedRequirements = form.requirementsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const res = await upsertJob({
      id: editingJob?.id,
      title: form.title,
      department: form.department,
      location: form.location,
      type: form.type,
      description: form.description,
      requirements: parsedRequirements,
      salary_range: form.salary_range,
      is_active: form.is_active,
    });

    setIsSaving(false);

    if (res.success) {
      await loadJobs();
      setIsModalOpen(false);
      toast({
        title: editingJob ? 'Job Updated' : 'Job Opening Created',
        description: `"${form.title}" has been saved to Supabase.`,
        type: 'success',
      });
    } else {
      toast({
        title: 'Save Failed',
        description: res.error || 'Could not save job posting.',
        type: 'error',
      });
    }
  };

  const handleToggleActive = async (job: JobPosting) => {
    const nextActive = !job.is_active;
    setJobs((prev) => prev.map((j) => (j.id === job.id ? { ...j, is_active: nextActive } : j)));

    const res = await upsertJob({
      id: job.id,
      title: job.title,
      department: job.department,
      location: job.location,
      type: job.type,
      description: job.description,
      requirements: job.requirements,
      salary_range: job.salary_range || '',
      is_active: nextActive,
    });

    if (res.success) {
      toast({
        title: nextActive ? 'Job Activated' : 'Job Paused',
        description: `"${job.title}" is now ${nextActive ? 'visible' : 'hidden'} on /careers.`,
        type: 'success',
      });
    } else {
      await loadJobs();
      toast({ title: 'Error', description: res.error || 'Could not update status.', type: 'error' });
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingJob) return;
    setIsDeleting(true);
    const res = await deleteJob(deletingJob.id);
    setIsDeleting(false);

    if (res.success) {
      setJobs((prev) => prev.filter((j) => j.id !== deletingJob.id));
      toast({
        title: 'Job Deleted',
        description: `"${deletingJob.title}" has been removed.`,
        type: 'success',
      });
      setDeletingJob(null);
    } else {
      toast({
        title: 'Delete Failed',
        description: res.error || 'Could not delete job posting.',
        type: 'error',
      });
    }
  };

  const handleImportStarters = async () => {
    setIsImporting(true);
    const res = await importStarterJobs();
    setIsImporting(false);
    if (res.success) {
      await loadJobs();
      toast({
        title: 'Starter Openings Imported',
        description: `${res.count} job postings imported into Supabase.`,
        type: 'success',
      });
    } else {
      toast({ title: 'Import Failed', description: res.error || 'Could not import jobs.', type: 'error' });
    }
  };

  const handleAppStatusChange = async (appId: string, nextStatus: JobApplicationStatus) => {
    setApplications((prev) =>
      prev.map((a) => (a.id === appId ? { ...a, status: nextStatus } : a))
    );
    const res = await updateJobApplicationStatus(appId, nextStatus);
    if (!res.success) {
      await loadJobs();
      toast({
        title: 'Status Update Failed',
        description: res.error || 'Could not update applicant status.',
        type: 'error',
      });
    } else {
      toast({
        title: 'Application Status Updated',
        description: `Candidate marked as ${nextStatus}.`,
        type: 'success',
      });
    }
  };

  const handleDeleteApp = async (app: JobApplicationRecord) => {
    const res = await deleteJobApplication(app.id);
    if (res.success) {
      setApplications((prev) => prev.filter((a) => a.id !== app.id));
      toast({ title: 'Application Deleted', description: `${app.applicant_name} removed.`, type: 'success' });
    } else {
      toast({ title: 'Delete Failed', description: res.error || 'Could not delete.', type: 'error' });
    }
  };

  const filteredApplications = applications.filter((app) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      !q ||
      app.applicant_name.toLowerCase().includes(q) ||
      app.job_title.toLowerCase().includes(q) ||
      app.email.toLowerCase().includes(q) ||
      app.phone.includes(q);
    const matchesStatus = appStatusFilter === 'all' || app.status === appStatusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6 pb-20">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Careers Management</h1>
          <p className="text-body text-sm mt-1">
            Manage open positions and review candidate applications &amp; uploaded resumes
          </p>
        </div>
        <div className="flex items-center gap-2">
          {adminTab === 'jobs' && jobs.length === 0 && !isLoading && (
            <Button variant="outline" onClick={handleImportStarters} disabled={isImporting}>
              <Sparkles className="w-4 h-4 mr-2 text-brand-orange" />
              {isImporting ? 'Importing...' : 'Import Official Openings'}
            </Button>
          )}
          {adminTab === 'jobs' && (
            <Button variant="primary" onClick={openAddModal}>
              <Plus className="w-4 h-4 mr-2" />
              Add Job Opening
            </Button>
          )}
        </div>
      </div>

      {/* Primary Section Tabs: Open Positions | Candidate Applications */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border pb-4">
        <button
          type="button"
          onClick={() => setAdminTab('jobs')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold transition-colors border ${
            adminTab === 'jobs'
              ? 'bg-gradient-brand text-white border-transparent shadow-sm'
              : 'bg-white text-ink border-border hover:bg-surface'
          }`}
        >
          <Briefcase className="w-4 h-4" />
          Open Positions ({jobs.length})
        </button>
        <button
          type="button"
          onClick={() => setAdminTab('applications')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold transition-colors border ${
            adminTab === 'applications'
              ? 'bg-gradient-brand text-white border-transparent shadow-sm'
              : 'bg-white text-ink border-border hover:bg-surface'
          }`}
        >
          <Users className="w-4 h-4" />
          Candidate Applications ({applications.length})
        </button>
      </div>

      {adminTab === 'applications' ? (
        <div className="space-y-4">
          {appsTableMissing && (
            <div className="p-4 rounded-xl border border-amber-200 bg-amber-50 text-amber-900 text-sm">
              Run migration <code className="font-mono text-xs">supabase/migrations/20261220_02_job_applications_and_insights_provider.sql</code> in Supabase SQL Editor to enable dedicated <code className="font-mono text-xs">job_applications</code> storage and inline PDF/image resume viewing.
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-4 rounded-lg border border-border">
            <div className="relative w-full sm:w-96">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
              <input
                type="text"
                placeholder="Search candidates by name, role, email, or phone..."
                className="w-full pl-9 pr-4 py-2 bg-surface border border-transparent rounded-md text-sm focus:outline-none focus:border-brand-orange focus:bg-white transition-colors"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(['all', 'new', 'reviewing', 'shortlisted', 'hired', 'rejected'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setAppStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold capitalize transition-colors ${
                    appStatusFilter === st
                      ? 'bg-ink text-white'
                      : 'bg-surface text-body hover:text-ink border border-border'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-lg border border-border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-surface text-ink font-semibold border-b border-border">
                  <tr>
                    <th className="px-6 py-4">Candidate</th>
                    <th className="px-6 py-4">Role Applied</th>
                    <th className="px-6 py-4">Resume / CV</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Applied</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredApplications.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-16 text-center text-muted">
                        No candidate applications found yet.
                      </td>
                    </tr>
                  ) : (
                    filteredApplications.map((app) => (
                      <tr key={app.id} className="border-b border-border hover:bg-surface/50">
                        <td className="px-6 py-4">
                          <p className="font-semibold text-ink">{app.applicant_name}</p>
                          <div className="text-xs text-body flex flex-wrap gap-3 mt-1">
                            <a href={`mailto:${app.email}`} className="inline-flex items-center gap-1 hover:text-brand-orange">
                              <Mail className="w-3 h-3" /> {app.email}
                            </a>
                            <a href={`tel:+91${app.phone}`} className="inline-flex items-center gap-1 hover:text-brand-orange">
                              <Phone className="w-3 h-3" /> +91 {app.phone}
                            </a>
                          </div>
                          {app.cover_letter && (
                            <p className="text-xs text-muted mt-1.5 line-clamp-2 max-w-md" title={app.cover_letter}>
                              {app.cover_letter}
                            </p>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <p className="font-medium text-ink">{app.job_title}</p>
                          {app.department && (
                            <p className="text-xs text-muted">{app.department}</p>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          {app.resume_file_key ? (
                            <a
                              href={`/api/admin/careers/applications/${app.id}/resume`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-orange/10 text-brand-orange font-semibold text-xs hover:bg-brand-orange hover:text-white transition-colors"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>{app.resume_filename || 'View Resume'}</span>
                              {app.resume_size_bytes ? (
                                <span className="opacity-80">({formatResumeSize(app.resume_size_bytes)})</span>
                              ) : null}
                            </a>
                          ) : app.resume_url ? (
                            <a
                              href={app.resume_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-orange hover:underline"
                            >
                              External Resume <ExternalLink className="w-3 h-3" />
                            </a>
                          ) : (
                            <span className="text-xs text-muted">No file</span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <select
                            value={app.status}
                            onChange={(e) => handleAppStatusChange(app.id, e.target.value as JobApplicationStatus)}
                            className="rounded-lg border border-border bg-white px-2.5 py-1.5 text-xs font-semibold text-ink focus:outline-none focus:border-brand-orange"
                          >
                            <option value="new">New</option>
                            <option value="reviewing">Reviewing</option>
                            <option value="shortlisted">Shortlisted</option>
                            <option value="hired">Hired</option>
                            <option value="rejected">Rejected</option>
                          </select>
                        </td>
                        <td className="px-6 py-4 text-xs text-muted whitespace-nowrap">
                          {new Date(app.created_at).toLocaleDateString('en-IN')}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteApp(app)}
                            className="p-2 text-muted hover:text-error hover:bg-error/10 rounded-md transition-colors"
                            title="Delete application"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(['all', 'active', 'inactive'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setStatusFilter(tab)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold capitalize transition-colors ${
              statusFilter === tab
                ? 'bg-brand-orange text-white'
                : 'bg-surface text-body hover:text-ink border border-border'
            }`}
          >
            {tab} (
            {tab === 'all'
              ? jobs.length
              : tab === 'active'
              ? jobs.filter((j) => j.is_active).length
              : jobs.filter((j) => !j.is_active).length}
            )
          </button>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white p-4 rounded-lg border border-border">
        <div className="relative w-full sm:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
          <input
            type="text"
            placeholder="Search jobs by title, department, or location..."
            className="w-full pl-9 pr-4 py-2 bg-surface border border-transparent rounded-md text-sm focus:outline-none focus:border-brand-orange focus:bg-white transition-colors"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="text-xs text-muted">
          Showing <span className="font-semibold text-ink">{filteredJobs.length}</span> job postings
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white rounded-lg border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-surface text-ink font-semibold border-b border-border">
              <tr>
                <th className="px-6 py-4">Job Title</th>
                <th className="px-6 py-4">Department</th>
                <th className="px-6 py-4">Type & Location</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Date Posted</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-16 text-center text-muted">
                    Loading job postings from Supabase...
                  </td>
                </tr>
              ) : filteredJobs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-16 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <div className="w-16 h-16 bg-surface rounded-full flex items-center justify-center mb-4">
                        <Briefcase className="w-8 h-8 text-muted" />
                      </div>
                      <p className="text-ink font-semibold">No job openings found.</p>
                      <p className="text-xs text-muted mt-1">Click &quot;Add Job Opening&quot; to post a new role.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredJobs.map((job) => (
                  <tr key={job.id} className="border-b border-border hover:bg-surface/50 transition-colors">
                    <td className="px-6 py-4 font-semibold text-ink">
                      <div>
                        <p>{job.title}</p>
                        {job.salary_range && (
                          <p className="text-xs text-muted font-normal">{job.salary_range}</p>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-body">
                      {job.department}
                    </td>
                    <td className="px-6 py-4 text-body">
                      {job.type} • {job.location}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(job)}
                        className="cursor-pointer"
                        title="Click to toggle visibility on /careers"
                      >
                        <Badge variant={job.is_active ? 'available' : 'draft'}>
                          {job.is_active ? (
                            <span className="flex items-center gap-1">
                              <Eye className="w-3 h-3" /> Open
                            </span>
                          ) : (
                            <span className="flex items-center gap-1">
                              <EyeOff className="w-3 h-3" /> Closed
                            </span>
                          )}
                        </Badge>
                      </button>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-body text-xs">
                      {new Date(job.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/careers/${job.id}`}
                          target="_blank"
                          className="p-2 text-muted hover:text-brand-orange hover:bg-surface rounded-md transition-colors"
                          title="View live role page"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </Link>
                        <button
                          onClick={() => openEditModal(job)}
                          className="p-2 text-muted hover:text-ink hover:bg-surface rounded-md transition-colors"
                          title="Edit job"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeletingJob(job)}
                          className="p-2 text-muted hover:text-error hover:bg-error/10 rounded-md transition-colors"
                          title="Delete job"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
        </>
      )}

      {/* Add / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => !isSaving && setIsModalOpen(false)}
        title={editingJob ? `Edit Job: ${editingJob.title}` : 'Add Job Opening'}
      >
        <form onSubmit={handleSaveJob} className="space-y-4 max-h-[75vh] overflow-y-auto px-1">
          <Input
            label="Job Title"
            placeholder="e.g. Senior Property Consultant"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Department"
              placeholder="e.g. Sales"
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              required
            />
            <Select
              label="Employment Type"
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value as JobType })}
              options={[
                { label: 'Full-time', value: 'Full-time' },
                { label: 'Part-time', value: 'Part-time' },
                { label: 'Internship', value: 'Internship' },
                { label: 'Contract', value: 'Contract' },
              ]}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Location"
              placeholder="e.g. Vasai West, Mumbai"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              required
            />
            <Input
              label="Salary / Compensation (Optional)"
              placeholder="e.g. ₹ 4L - 6L PA + Incentives"
              value={form.salary_range}
              onChange={(e) => setForm({ ...form, salary_range: e.target.value })}
            />
          </div>

          <Textarea
            label="Job Description"
            placeholder="Overview of the role and key responsibilities..."
            rows={4}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            required
          />

          <Textarea
            label="Requirements (One per line)"
            placeholder={"2+ years in real estate sales\nExcellent communication skills\nOwn two-wheeler preferred"}
            rows={4}
            value={form.requirementsText}
            onChange={(e) => setForm({ ...form, requirementsText: e.target.value })}
          />

          <label className="flex items-center gap-2.5 p-3 rounded-lg border border-border bg-surface/60 cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
              className="w-4 h-4 rounded text-brand-orange focus:ring-brand-orange/20"
            />
            <div>
              <span className="text-sm font-semibold text-ink block">Active / Accepting Applications</span>
              <span className="text-xs text-muted">Display this job posting on the public /careers page.</span>
            </div>
          </label>

          <div className="pt-4 flex justify-end gap-3 sticky bottom-0 bg-white py-2 border-t mt-4">
            <Button variant="outline" type="button" onClick={() => setIsModalOpen(false)} disabled={isSaving}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" isLoading={isSaving}>
              {editingJob ? 'Update Job' : 'Save Job'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!deletingJob}
        onClose={() => !isDeleting && setDeletingJob(null)}
        title="Delete Job Opening"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-4 bg-error-light/30 border border-error/20 rounded-lg text-error">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-semibold">Are you sure you want to delete this job opening?</p>
              <p className="mt-1 text-ink font-medium">&quot;{deletingJob?.title}&quot;</p>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setDeletingJob(null)} disabled={isDeleting}>
              Cancel
            </Button>
            <Button
              variant="primary"
              className="bg-error hover:bg-error/90 text-white"
              onClick={handleDeleteConfirm}
              isLoading={isDeleting}
            >
              {isDeleting ? 'Deleting...' : 'Delete Job'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
