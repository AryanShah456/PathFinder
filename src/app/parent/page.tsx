'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { PlusCircle, Users, Briefcase, CheckCircle2, Loader2, Trash2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { StatusBadge, TypeBadge } from '@/components/StatusBadge';
import { formatDate } from '@/lib/format';
import type { Opportunity } from '@/types/database';

export default function ParentDashboardPage() {
  const supabase = createClient();
  const [listings, setListings] = useState<Opportunity[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [acceptedCount, setAcceptedCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const [{ data: opps }, { count: pending }, { count: accepted }] =
      await Promise.all([
        supabase
          .from('opportunities')
          .select('*')
          .eq('posted_by', user.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('applications')
          .select('id', { count: 'exact', head: true })
          .eq('parent_id', user.id)
          .eq('status', 'Pending'),
        supabase
          .from('applications')
          .select('id', { count: 'exact', head: true })
          .eq('parent_id', user.id)
          .eq('status', 'Accepted'),
      ]);

    setListings((opps as Opportunity[]) || []);
    setPendingCount(pending ?? 0);
    setAcceptedCount(accepted ?? 0);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  async function toggleListingStatus(opp: Opportunity) {
    setBusyId(opp.id);
    const nextStatus = opp.listing_status === 'Open' ? 'Closed' : 'Open';
    const res = await fetch(`/api/opportunities/${opp.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ listing_status: nextStatus }),
    });
    if (res.ok) {
      await loadDashboard();
    }
    setBusyId(null);
  }

  async function deleteListing(oppId: string) {
    if (!confirm('Delete this opportunity and its associated applications?')) return;
    setBusyId(oppId);
    const res = await fetch(`/api/opportunities/${oppId}`, { method: 'DELETE' });
    if (res.ok) {
      await loadDashboard();
    }
    setBusyId(null);
  }

  const openListings = listings.filter((l) => l.listing_status === 'Open').length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">Parent Dashboard</h1>
          <p className="mt-1 text-sm text-gray-400">
            Manage your posted opportunities and review student applications.
          </p>
        </div>
        <Link
          href="/parent/post"
          className="inline-flex items-center gap-2 rounded-xl bg-brand-accent px-5 py-2.5 text-sm font-bold text-gray-950 transition-colors hover:bg-brand-accentHover"
        >
          <PlusCircle className="h-4 w-4" />
          Post Opportunity
        </Link>
      </div>

      {/* KPI Row */}
      <div className="mb-10 grid gap-5 sm:grid-cols-3">
        <div className="rounded-2xl border border-brand-border bg-brand-surface p-6">
          <div className="flex items-center justify-between text-gray-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Open Listings</span>
            <Briefcase className="h-4 w-4 text-brand-accent" />
          </div>
          <p className="mt-3 text-3xl font-bold text-white">{openListings}</p>
        </div>

        <Link
          href="/parent/applicants"
          className="rounded-2xl border border-brand-border bg-brand-surface p-6 transition-colors hover:border-brand-accent/60"
        >
          <div className="flex items-center justify-between text-gray-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Pending Applicants</span>
            <Users className="h-4 w-4 text-yellow-400" />
          </div>
          <p className="mt-3 text-3xl font-bold text-white">{pendingCount}</p>
        </Link>

        <div className="rounded-2xl border border-brand-border bg-brand-surface p-6">
          <div className="flex items-center justify-between text-gray-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Accepted Students</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-3 text-3xl font-bold text-white">{acceptedCount}</p>
        </div>
      </div>

      {/* Own Listings Management */}
      <section>
        <h2 className="mb-4 text-lg font-semibold text-white">Your Posted Opportunities</h2>
        {loading ? (
          <div className="flex items-center justify-center py-12 text-gray-400">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-brand-accent" />
            Loading listings...
          </div>
        ) : listings.length === 0 ? (
          <div className="rounded-2xl border border-brand-border bg-brand-surface p-10 text-center">
            <p className="text-sm text-gray-400">You haven&apos;t posted any opportunities yet.</p>
            <Link
              href="/parent/post"
              className="mt-4 inline-block text-sm font-semibold text-brand-accent hover:underline"
            >
              Create your first listing &rarr;
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {listings.map((opp) => (
              <div
                key={opp.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-brand-border bg-brand-surface p-5 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <TypeBadge type={opp.type} />
                    <StatusBadge status={opp.listing_status} />
                    <span className="text-xs text-gray-500">
                      Posted {formatDate(opp.created_at)}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-white">{opp.title}</h3>
                  <p className="mt-1 text-xs text-gray-400">
                    {opp.duration} &middot; {opp.location} &middot; {opp.spots}{' '}
                    {opp.spots === 1 ? 'spot' : 'spots'}
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    disabled={busyId === opp.id}
                    onClick={() => toggleListingStatus(opp)}
                    className="rounded-lg border border-gray-700 px-3.5 py-2 text-xs font-semibold text-gray-200 transition-colors hover:border-brand-accent hover:text-brand-accent disabled:opacity-50"
                  >
                    {opp.listing_status === 'Open' ? 'Close Listing' : 'Reopen Listing'}
                  </button>
                  <button
                    disabled={busyId === opp.id}
                    onClick={() => deleteListing(opp.id)}
                    aria-label="Delete listing"
                    className="rounded-lg border border-red-500/30 p-2 text-red-400 transition-colors hover:bg-red-500 hover:text-white disabled:opacity-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
