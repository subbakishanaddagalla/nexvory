import React, { useState } from 'react';
import {
  Plus,
  ExternalLink,
  Pencil,
  Trash2,
  X,
  Award,
  Briefcase,
} from 'lucide-react';
import { SUBJECT_META } from '../data/curriculum';
import { useSkillPath } from '../context/SkillPathContext';
import {
  CertStatus,
  CertificationItem,
  InternshipItem,
  InternshipStatus,
  SubjectId,
} from '../types';
import { ProgressBar } from '../components/ProgressBar';

const CERT_STATUS_LABELS: Record<CertStatus, string> = {
  planned: 'Planned',
  studying: 'Studying',
  exam_scheduled: 'Exam Scheduled',
  earned: 'Earned',
};

const INTERN_STATUS_LABELS: Record<InternshipStatus, string> = {
  wishlist: 'Wishlist',
  applied: 'Applied',
  interviewing: 'Interviewing',
  offer: 'Offer',
  rejected: 'Rejected',
};

export const CareerPage: React.FC = () => {
  const {
    state,
    addCertification,
    updateCertification,
    deleteCertification,
    addInternship,
    updateInternship,
    deleteInternship,
  } = useSkillPath();

  const [tab, setTab] = useState<'certs' | 'internships'>('certs');

  // Cert modal state
  const [certModal, setCertModal] = useState(false);
  const [editingCertId, setEditingCertId] = useState<string | null>(null);
  const [certForm, setCertForm] = useState({
    name: '',
    provider: '',
    subject: 'networking' as SubjectId,
    targetDate: '',
    status: 'planned' as CertStatus,
    progressPercent: 0,
    credentialUrl: '',
    notes: '',
  });

  // Internship modal state
  const [internModal, setInternModal] = useState(false);
  const [editingInternId, setEditingInternId] = useState<string | null>(null);
  const [internForm, setInternForm] = useState({
    company: '',
    role: '',
    location: '',
    deadline: '',
    status: 'wishlist' as InternshipStatus,
    applicationUrl: '',
    notes: '',
  });

  const openCreateCert = () => {
    setEditingCertId(null);
    setCertForm({
      name: '',
      provider: '',
      subject: 'networking',
      targetDate: '',
      status: 'planned',
      progressPercent: 0,
      credentialUrl: '',
      notes: '',
    });
    setCertModal(true);
  };

  const openEditCert = (c: CertificationItem) => {
    setEditingCertId(c.id);
    setCertForm({
      name: c.name,
      provider: c.provider,
      subject: c.subject,
      targetDate: c.targetDate,
      status: c.status,
      progressPercent: c.progressPercent,
      credentialUrl: c.credentialUrl,
      notes: c.notes,
    });
    setCertModal(true);
  };

  const handleSaveCert = (e: React.FormEvent) => {
    e.preventDefault();
    if (!certForm.name.trim()) return;
    if (editingCertId) {
      updateCertification(editingCertId, certForm);
    } else {
      addCertification(certForm);
    }
    setCertModal(false);
  };

  const openCreateIntern = () => {
    setEditingInternId(null);
    setInternForm({
      company: '',
      role: '',
      location: '',
      deadline: '',
      status: 'wishlist',
      applicationUrl: '',
      notes: '',
    });
    setInternModal(true);
  };

  const openEditIntern = (i: InternshipItem) => {
    setEditingInternId(i.id);
    setInternForm({
      company: i.company,
      role: i.role,
      location: i.location,
      deadline: i.deadline,
      status: i.status,
      applicationUrl: i.applicationUrl,
      notes: i.notes,
    });
    setInternModal(true);
  };

  const handleSaveIntern = (e: React.FormEvent) => {
    e.preventDefault();
    if (!internForm.company.trim() || !internForm.role.trim()) return;
    if (editingInternId) {
      updateInternship(editingInternId, internForm);
    } else {
      addInternship(internForm);
    }
    setInternModal(false);
  };

  const earnedCerts = state.certifications.filter((c) => c.status === 'earned').length;
  const activeApps = state.internships.filter(
    (i) => i.status === 'applied' || i.status === 'interviewing'
  ).length;

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Certifications &amp; Internship Tracker
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Plan industry certifications alongside your Nexvory tracks and manage internship applications.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center p-1 rounded-lg bg-slate-100 dark:bg-[#11131A]">
              <button
                onClick={() => setTab('certs')}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  tab === 'certs'
                    ? 'bg-white dark:bg-[#161922] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Certifications ({state.certifications.length})
              </button>
              <button
                onClick={() => setTab('internships')}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  tab === 'internships'
                    ? 'bg-white dark:bg-[#161922] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Internships ({state.internships.length})
              </button>
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] p-4">
            <span className="text-xs text-slate-500 dark:text-slate-400">Target Certs</span>
            <p className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {state.certifications.length}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] p-4">
            <span className="text-xs text-slate-500 dark:text-slate-400">Earned Certs</span>
            <p className="mt-1 text-xl font-bold font-mono tabular-nums text-emerald-500">
              {earnedCerts}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] p-4">
            <span className="text-xs text-slate-500 dark:text-slate-400">Applications</span>
            <p className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {state.internships.length}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] p-4">
            <span className="text-xs text-slate-500 dark:text-slate-400">Active / Interviews</span>
            <p className="mt-1 text-xl font-bold font-mono tabular-nums text-violet-500">
              {activeApps}
            </p>
          </div>
        </div>
      </section>

      {tab === 'certs' ? (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={openCreateCert}
              className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700"
            >
              <Plus className="h-4 w-4" />
              Add Certification
            </button>
          </div>

          {state.certifications.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-zinc-800 p-10 text-center">
              <Award className="h-8 w-8 text-slate-400 mx-auto" />
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                No certifications added yet.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {state.certifications.map((cert) => (
                <article
                  key={cert.id}
                  className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        <span className={SUBJECT_META[cert.subject].accentClass}>
                          {SUBJECT_META[cert.subject].shortLabel}
                        </span>
                        <span className="mx-1.5">·</span>
                        <span>{cert.provider}</span>
                        <span className="mx-1.5">·</span>
                        <span>{CERT_STATUS_LABELS[cert.status]}</span>
                      </div>
                      <h2 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                        {cert.name}
                      </h2>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => openEditCert(cert)}
                        aria-label={`Edit ${cert.name}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-zinc-800"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => deleteCertification(cert.id)}
                        aria-label={`Delete ${cert.name}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-slate-100 dark:hover:bg-zinc-800"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <ProgressBar
                    value={cert.progressPercent}
                    max={100}
                    label="Exam Readiness"
                    showPercent
                  />

                  {cert.notes && (
                    <p className="text-xs text-slate-600 dark:text-slate-400">{cert.notes}</p>
                  )}

                  <div className="pt-3 border-t border-slate-200 dark:border-zinc-800 flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {cert.targetDate ? `Target: ${cert.targetDate}` : 'No target date'}
                    </span>

                    <div className="flex items-center gap-2">
                      <select
                        value={cert.status}
                        onChange={(e) =>
                          updateCertification(cert.id, {
                            status: e.target.value as CertStatus,
                            progressPercent:
                              e.target.value === 'earned' ? 100 : cert.progressPercent,
                          })
                        }
                        className="rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-2.5 py-1 text-xs text-slate-900 dark:text-white"
                      >
                        <option value="planned">Planned</option>
                        <option value="studying">Studying</option>
                        <option value="exam_scheduled">Exam Scheduled</option>
                        <option value="earned">Earned</option>
                      </select>

                      {/^https?:\/\//i.test(cert.credentialUrl) && (
                        <a
                          href={cert.credentialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-zinc-700 px-2.5 py-1 font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-zinc-800"
                        >
                          Info
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={openCreateIntern}
              className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700"
            >
              <Plus className="h-4 w-4" />
              Add Internship Application
            </button>
          </div>

          {state.internships.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-zinc-800 p-10 text-center">
              <Briefcase className="h-8 w-8 text-slate-400 mx-auto" />
              <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                No internship applications tracked yet
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Add target companies, deadlines, and interview notes as you prepare for engineering internships.
              </p>
              <button
                onClick={openCreateIntern}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-4 py-2 text-xs font-medium text-white hover:bg-violet-700"
              >
                <Plus className="h-3.5 w-3.5" />
                Log First Application
              </button>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] divide-y divide-slate-200 dark:divide-zinc-800">
              {state.internships.map((item) => (
                <div
                  key={item.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-violet-500">
                        {INTERN_STATUS_LABELS[item.status]}
                      </span>
                      {item.location && (
                        <>
                          <span className="mx-1.5">·</span>
                          <span>{item.location}</span>
                        </>
                      )}
                      {item.deadline && (
                        <>
                          <span className="mx-1.5">·</span>
                          <span className="font-mono tabular-nums">Deadline: {item.deadline}</span>
                        </>
                      )}
                    </div>
                    <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                      {item.role} — {item.company}
                    </h3>
                    {item.notes && (
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                        {item.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      value={item.status}
                      onChange={(e) =>
                        updateInternship(item.id, { status: e.target.value as InternshipStatus })
                      }
                      className="rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                    >
                      <option value="wishlist">Wishlist</option>
                      <option value="applied">Applied</option>
                      <option value="interviewing">Interviewing</option>
                      <option value="offer">Offer</option>
                      <option value="rejected">Rejected</option>
                    </select>
                    {/^https?:\/\//i.test(item.applicationUrl) && (
                      <a
                        href={item.applicationUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    )}
                    <button
                      onClick={() => openEditIntern(item)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-zinc-800"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => deleteInternship(item.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-slate-100 dark:hover:bg-zinc-800"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Certification Modal */}
      {certModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {editingCertId ? 'Edit Certification' : 'Add Certification'}
              </h2>
              <button
                onClick={() => setCertModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-zinc-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveCert} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Certification Name *</label>
                <input
                  required
                  value={certForm.name}
                  onChange={(e) => setCertForm({ ...certForm, name: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Provider</label>
                  <input
                    value={certForm.provider}
                    onChange={(e) => setCertForm({ ...certForm, provider: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Subject</label>
                  <select
                    value={certForm.subject}
                    onChange={(e) =>
                      setCertForm({ ...certForm, subject: e.target.value as SubjectId })
                    }
                    className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="networking">Networking</option>
                    <option value="linux">Linux</option>
                    <option value="python">Python</option>
                    <option value="cybersecurity">Cybersecurity</option>
                    <option value="cloud">Cloud</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Target Date</label>
                  <input
                    type="date"
                    value={certForm.targetDate}
                    onChange={(e) => setCertForm({ ...certForm, targetDate: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Prep Progress ({certForm.progressPercent}%)
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={certForm.progressPercent}
                    onChange={(e) =>
                      setCertForm({ ...certForm, progressPercent: Number(e.target.value) })
                    }
                    className="w-full accent-violet-600 mt-2"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Official URL</label>
                <input
                  type="url"
                  value={certForm.credentialUrl}
                  onChange={(e) => setCertForm({ ...certForm, credentialUrl: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={certForm.notes}
                  onChange={(e) => setCertForm({ ...certForm, notes: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCertModal(false)}
                  className="rounded-lg border border-slate-300 dark:border-zinc-700 px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Internship Modal */}
      {internModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {editingInternId ? 'Edit Application' : 'Add Internship Application'}
              </h2>
              <button
                onClick={() => setInternModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-zinc-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveIntern} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Company *</label>
                  <input
                    required
                    value={internForm.company}
                    onChange={(e) => setInternForm({ ...internForm, company: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Role *</label>
                  <input
                    required
                    value={internForm.role}
                    onChange={(e) => setInternForm({ ...internForm, role: e.target.value })}
                    placeholder="e.g. Cloud / Linux Intern"
                    className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Location</label>
                  <input
                    value={internForm.location}
                    onChange={(e) => setInternForm({ ...internForm, location: e.target.value })}
                    placeholder="Remote / Hybrid"
                    className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Deadline</label>
                  <input
                    type="date"
                    value={internForm.deadline}
                    onChange={(e) => setInternForm({ ...internForm, deadline: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Application URL</label>
                <input
                  type="url"
                  value={internForm.applicationUrl}
                  onChange={(e) => setInternForm({ ...internForm, applicationUrl: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Interview &amp; Prep Notes</label>
                <textarea
                  rows={3}
                  value={internForm.notes}
                  onChange={(e) => setInternForm({ ...internForm, notes: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setInternModal(false)}
                  className="rounded-lg border border-slate-300 dark:border-zinc-700 px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
