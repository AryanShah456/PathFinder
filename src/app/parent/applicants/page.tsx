'use client';

import { useEffect, useMemo, useState, useCallback } from 'react';
import { FileText, Loader2, X, Check, Ban } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { StatusBadge } from '@/components/StatusBadge';
import { formatDate } from '@/lib/format';
import type { Application, ApplicationStatus } from '@/types/database';

const FILTERS: Array<'Pending' | 'Accepted' | 'Declined' | 'All'> = [
  'Pending',
  'Accepted',
  'Declined',
  'All',
];

export default function ParentApplicantsPage() {
  const supabase = useMemo(() => createClient(), []);
  const [applications, setApplications] = useState<Application[]>([]);
  const [filter, setFilter] = useState<'Pending' | 'Accepted' | 'Declined' | 'All'>('Pending');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [modal, setModal] = useState<{ title: string; body: string } | null>(null);

  const loadApplicants = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    let query = supabase
      .from('applications')
      .select('*')
      .eq('parent_id', user.id)
      .order('created_at', { ascending: false });

    if (filter !== 'All') {
      query = query.eq('status', filter);
    }

    const { data } = await query;
    setApplications((data as Application[]) || []);
    setLoading(false);
  }, [filter, supabase]);

  useEffect(() => {
    loadApplicants();

    let channel: ReturnType<typeof supabase.channel> | null = null;
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) return;
      channel = supabase
        .channel(`parent-apps-${user.id}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'applications',
            filter: `parent_id=eq.${user.id}`,
          },
          () => {
            loadApplicants();
          }
        )
        .subscribe();
    });

    return () => {
      if (channel) supabase.removeChannel(channel);
    };
  }, [loadApplicants, supabase]);

  async function handleDecision(
    appId: string,
    status: Extract<ApplicationStatus, 'Accepted' | 'Declined'>
  ) {
    setBusyId(appId);
    const res = await fetch(`/api/applications/${appId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    const json = await res.json();
    if (!res.ok) {
      alert(json.error || 'Failed to update application status.');
    } else {
      await loadApplicants();
    }
    setBusyId(null);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white">Applicants</h1>
        <p className="mt-1.5 text-sm text-gray-400">
          Review student responses and CVs. Decisions automatically email the student via Resend and close your listing once all spots are filled.
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="mb-6 flex flex-wrap gap-2 border-b border-brand-border pb-4">
        {FILTERS.map((tab) => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            className={`rounded-lg border px-4 py-1.5 text-sm font-medium transition-colors ${
              filter === tab
                ? 'border-brand-accent bg-brand-surface text-white'
                : 'border-brand-border text-gray-400 hover:text-white'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-gray-400">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-brand-accent" />
          Loading applicants...
        </div>
      ) : applications.length === 0 ? (
        <div className="rounded-2xl border border-brand-border bg-brand-surface p-12 text-center text-sm text-gray-400">
          No {filter === 'All' ? '' : filter.toLowerCase() + ' '}applications found.
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {applications.map((app) => (
            <article
              key={app.id}
              className="flex flex-col rounded-2xl border border-brand-border bg-brand-surface p-6"
            >
              <div className="mb-3 flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-brand-accent">{app.student_name}</h2>
                  <p className="text-xs text-gray-400">
                    {app.student_grade || 'Grade N/A'} &middot; Applied {formatDate(app.created_at)}
                  </p>
                </div>
                <StatusBadge status={app.status} />
              </div>

              <p className="mb-4 text-sm text-gray-300">
                <strong className="text-white">Opportunity:</strong> {app.opportunity_title}
              </p>

              <div className="mb-4 flex-1 space-y-3 rounded-xl bg-brand-bg p-4 text-xs leading-relaxed">
                <button
                  type="button"
                  onClick={() =>
                    setModal({
                      title: `${app.student_name} — Why do they deserve this role?`,
                      body: app.q1,
                    })
                  }
                  className="block w-full text-left hover:text-gray-200"
                >
                  <strong className="text-brand-accent">Why they deserve it:</strong>
                  <p className="mt-1 line-clamp-3 text-gray-300">{app.q1}</p>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setModal({
                      title: `${app.student_name} — Why are they interested?`,
                      body: app.q2,
                    })
                  }
                  className="block w-full border-t border-brand-border pt-3 text-left hover:text-gray-200"
                >
                  <strong className="text-brand-accent">Why they&apos;re interested:</strong>
                  <p className="mt-1 line-clamp-3 text-gray-300">{app.q2}</p>
                </button>

                <p className="pt-1 text-center text-[11px] text-gray-500">
                  Click either answer to read in full
                </p>
              </div>

              <a
                href={`/api/applications/${app.id}/cv`}
                target="_blank"
                rel="noopener noreferrer"
                className="mb-4 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-blue-500/30 bg-blue-500/10 py-2 text-xs font-semibold text-blue-400 transition-colors hover:bg-blue-500/20"
              >
                <FileText className="h-3.5 w-3.5" /> View Private Student CV (PDF)
              </a>

              {app.status === 'Pending' && (
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={busyId === app.id}
                    onClick={() => handleDecision(app.id, 'Accepted')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 py-2.5 text-xs font-bold text-white transition-colors hover:bg-emerald-500 disabled:opacity-50"
                  >
                    <Check className="h-4 w-4" /> Accept
                  </button>
                  <button
                    type="button"
                    disabled={busyId === app.id}
                    onClick={() => handleDecision(app.id, 'Declined')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-red-600 py-2.5 text-xs font-bold text-white transition-colors hover:bg-red-500 disabled:opacity-50"
                  >
                    <Ban className="h-4 w-4" /> Decline
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {/* Full Answer Modal */}
      {modal && (
        <div
          onClick={() => setModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[80vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-brand-border bg-brand-surface p-6"
          >
            <div className="mb-4 flex items-center justify-between border-b border-brand-border pb-3">
              <h3 className="text-base font-bold text-brand-accent">{modal.title}</h3>
              <button
                onClick={() => setModal(null)}
                aria-label="Close modal"
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-gray-200">
              {modal.body}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}