'use client';

import { useEffect, useState, useCallback } from 'react';
import { Loader2, FileText } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { StatusBadge } from '@/components/StatusBadge';
import { formatDate } from '@/lib/format';
import type { Application, ApplicationStatus } from '@/types/database';

const FILTERS: Array<'All' | ApplicationStatus> = ['All', 'Pending', 'Accepted', 'Declined'];

export default function MyApplicationsPage() {
  const supabase = createClient();
  const [applications, setApplications] = useState<Application[]>([]);
  const [filter, setFilter] = useState<'All' | ApplicationStatus>('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadApplications = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    let query = supabase
      .from('applications')
      .select('*')
      .eq('student_id', user.id)
      .order('created_at', { ascending: false });

    if (filter !== 'All') {
      query = query.eq('status', filter);
    }

    const { data, error: loadErr } = await query;
    if (loadErr) {
      setError('Failed to load your applications.');
    } else {
      setApplications((data as Application[]) || []);
      setError('');
    }
    setLoading(false);
  }, [filter, supabase]);

  useEffect(() => {
    loadApplications();

    let channel: ReturnType<typeof supabase.channel> | null = null;
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) return;
      channel = supabase
        .channel(`student-apps-${user.id}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'applications',
            filter: `student_id=eq.${user.id}`,
          },
          () => {
            loadApplications();
          }
        )
        .subscribe();
    });

    return () => {
      if (channel) supabase.removeChannel(channel);
    };
  }, [loadApplications, supabase]);

  async function openMyCV(appId: string) {
    const res = await fetch(`/api/applications/${appId}/cv`);
    const json = await res.json();
    if (res.ok && json.url) {
      window.open(json.url, '_blank', 'noopener,noreferrer');
    } else {
      alert(json.error || 'Could not open CV.');
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white">My Applications</h1>
        <p className="mt-1.5 text-sm text-gray-400">
          Track the real-time status of your submitted internship and shadowing applications.
        </p>
      </div>

      {/* Status Filter Tabs */}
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
          Loading applications...
        </div>
      ) : error ? (
        <p className="py-12 text-center text-sm text-red-400">{error}</p>
      ) : applications.length === 0 ? (
        <div className="rounded-2xl border border-brand-border bg-brand-surface p-12 text-center text-sm text-gray-400">
          No {filter === 'All' ? '' : filter.toLowerCase() + ' '}applications found.
        </div>
      ) : (
        <div className="space-y-4">
          {applications.map((app) => (
            <article
              key={app.id}
              className="rounded-2xl border border-brand-border bg-brand-surface p-6 transition-colors hover:border-gray-700"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <StatusBadge status={app.status} />
                  <span className="text-xs text-gray-400">
                    Applied on {formatDate(app.created_at)}
                  </span>
                </div>
                <button
                  onClick={() => openMyCV(app.id)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-400 hover:text-blue-300"
                >
                  <FileText className="h-3.5 w-3.5" /> View Submitted CV
                </button>
              </div>

              <h2 className="mt-3 text-lg font-semibold text-white">
                {app.opportunity_title}
              </h2>
              <p className="text-sm text-brand-accent">Posted by {app.parent_name}</p>

              <p className="mt-3 border-l-2 border-brand-border pl-3 text-sm italic text-gray-400">
                &ldquo;
                {app.q1.length > 140 ? `${app.q1.slice(0, 140)}...` : app.q1}
                &rdquo;
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
