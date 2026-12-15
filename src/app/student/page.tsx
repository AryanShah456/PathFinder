'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Search, Clock, Users, MapPin, Building2, Loader2 } from 'lucide-react';
import { TypeBadge } from '@/components/StatusBadge';
import type { Opportunity } from '@/types/database';

export default function StudentBrowsePage() {
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');

  const fetchOpportunities = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (typeFilter !== 'all') params.set('type', typeFilter);
      if (search.trim()) params.set('q', search.trim());
      params.set('sort', sortOrder);

      const res = await fetch(`/api/opportunities?${params.toString()}`);
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Failed to load opportunities.');
      } else {
        setOpportunities(json.opportunities || []);
      }
    } catch {
      setError('Network error while loading opportunities.');
    } finally {
      setLoading(false);
    }
  }, [typeFilter, search, sortOrder]);

  useEffect(() => {
    const timer = setTimeout(fetchOpportunities, 200);
    return () => clearTimeout(timer);
  }, [fetchOpportunities]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white">Browse Opportunities</h1>
        <p className="mt-1.5 text-sm text-gray-400">
          Discover internships from your school community and job shadowing experiences across PathFinder.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="mb-8 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-gray-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, host, company, or description..."
            className="w-full rounded-xl border border-brand-border bg-brand-surface py-2.5 pl-10 pr-4 text-sm text-white placeholder-gray-500 focus:border-brand-accent focus:outline-none"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-xl border border-brand-border bg-brand-surface px-4 py-2.5 text-sm text-white focus:border-brand-accent focus:outline-none"
        >
          <option value="all">All Types</option>
          <option value="Internship">Internship</option>
          <option value="Job Shadowing">Job Shadowing</option>
        </select>

        <select
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}
          className="rounded-xl border border-brand-border bg-brand-surface px-4 py-2.5 text-sm text-white focus:border-brand-accent focus:outline-none"
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
        </select>
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-20 text-gray-400">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-brand-accent" />
          Loading opportunities...
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-8 text-center">
          <p className="text-sm text-red-400">{error}</p>
          <button
            onClick={fetchOpportunities}
            className="mt-4 rounded-lg bg-brand-surface px-4 py-2 text-xs font-semibold text-white hover:bg-gray-800"
          >
            Try Again
          </button>
        </div>
      ) : opportunities.length === 0 ? (
        <div className="rounded-2xl border border-brand-border bg-brand-surface p-12 text-center">
          <h3 className="text-base font-semibold text-white">No opportunities found</h3>
          <p className="mt-1 text-sm text-gray-400">
            Try adjusting your search keywords or filters, or check back soon.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {opportunities.map((opp) => (
            <article
              key={opp.id}
              className="flex flex-col rounded-2xl border border-brand-border bg-brand-surface p-6 transition-all hover:-translate-y-1 hover:border-brand-accent/60"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <TypeBadge type={opp.type} />
                <span className="text-xs text-gray-500">{opp.school}</span>
              </div>

              <h2 className="text-lg font-semibold text-white">{opp.title}</h2>
              <div className="mt-1.5 flex items-center gap-1.5 text-sm text-gray-400">
                <Building2 className="h-3.5 w-3.5 shrink-0 text-gray-500" />
                <span className="truncate">
                  {opp.company_name ? `${opp.company_name} · ` : ''}
                  {opp.parent_name}
                </span>
              </div>

              <p className="mt-3 line-clamp-3 flex-1 text-sm leading-relaxed text-gray-400">
                {opp.description || 'No description provided.'}
              </p>

              <div className="mt-5 flex flex-wrap gap-3 text-xs text-brand-accent">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {opp.duration}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {opp.location || 'Remote'}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5" />
                  {opp.spots} {opp.spots === 1 ? 'spot' : 'spots'}
                </span>
              </div>

              <Link
                href={`/student/opportunities/${opp.id}`}
                className="mt-5 block w-full rounded-xl border border-blue-500/30 bg-blue-500/10 py-2.5 text-center text-sm font-semibold text-blue-400 transition-colors hover:bg-blue-500/20 hover:text-blue-300"
              >
                View Details &amp; Apply
              </Link>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
