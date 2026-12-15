'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Clock,
  MapPin,
  Users,
  Upload,
  CheckCircle2,
  Loader2,
  Building2,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { TypeBadge } from '@/components/StatusBadge';
import type { Opportunity } from '@/types/database';

export default function ApplyOpportunityPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const supabase = createClient();

  const [opp, setOpp] = useState<Opportunity | null>(null);
  const [alreadyApplied, setAlreadyApplied] = useState(false);
  const [loading, setLoading] = useState(true);
  const [q1, setQ1] = useState('');
  const [q2, setQ2] = useState('');
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const { data: oppData, error: oppErr } = await supabase
        .from('opportunities')
        .select('*')
        .eq('id', params.id)
        .single();

      if (oppErr || !oppData) {
        setError('Opportunity not found or not available for your school.');
        setLoading(false);
        return;
      }

      setOpp(oppData as Opportunity);

      if (user) {
        const { data: existing } = await supabase
          .from('applications')
          .select('id')
          .eq('opportunity_id', params.id)
          .eq('student_id', user.id)
          .maybeSingle();
        if (existing) setAlreadyApplied(true);
      }

      setLoading(false);
    }
    load();
  }, [params.id, supabase]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setError('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf') {
      setError('CV must be a PDF file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('CV file must be under 5MB.');
      return;
    }
    setCvFile(file);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!opp) return;
    setError('');

    if (!q1.trim() || !q2.trim()) {
      setError('Please answer both questions.');
      return;
    }
    if (!cvFile) {
      setError('Please attach your CV as a PDF.');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('opportunity_id', opp.id);
      formData.append('q1', q1.trim());
      formData.append('q2', q2.trim());
      formData.append('cv', cvFile);

      const res = await fetch('/api/applications', {
        method: 'POST',
        body: formData,
      });
      const json = await res.json();

      if (!res.ok) {
        setError(json.error || 'Could not submit application.');
        setSubmitting(false);
        return;
      }

      router.push('/student/applications');
      router.refresh();
    } catch {
      setError('Network error while submitting application.');
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-gray-400">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-brand-accent" />
        Loading opportunity...
      </div>
    );
  }

  if (!opp) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center">
        <p className="text-red-400">{error || 'Opportunity not found.'}</p>
        <Link
          href="/student"
          className="mt-4 inline-flex items-center gap-1.5 text-sm text-brand-accent hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Opportunities
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
      <Link
        href="/student"
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-gray-400 transition-colors hover:text-brand-accent"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Opportunities
      </Link>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Opportunity Details */}
        <section className="rounded-2xl border border-brand-border bg-brand-surface p-6 sm:p-8 lg:col-span-7">
          <div className="mb-4 flex items-center gap-3">
            <TypeBadge type={opp.type} />
            <span className="text-xs text-gray-400">{opp.school}</span>
          </div>

          <h1 className="text-2xl font-bold text-white sm:text-3xl">{opp.title}</h1>
          <p className="mt-2 flex items-center gap-2 text-base text-gray-400">
            <Building2 className="h-4 w-4 text-gray-500" />
            {opp.company_name ? `${opp.company_name} · ` : ''}
            {opp.parent_name}
          </p>

          <div className="mt-5 flex flex-wrap gap-5 text-sm text-brand-accent">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4" /> {opp.duration}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4" /> {opp.location || 'Remote'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-4 w-4" /> {opp.spots} {opp.spots === 1 ? 'spot' : 'spots'}
            </span>
          </div>

          <div className="mt-8 border-t border-brand-border pt-6">
            <h2 className="text-base font-semibold text-white">About This Opportunity</h2>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-gray-300">
              {opp.description || 'No description provided.'}
            </p>
          </div>

          <div className="mt-8 border-t border-brand-border pt-6">
            <h2 className="text-base font-semibold text-white">Requirements</h2>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-gray-300">
              {opp.requirements || 'No specific requirements listed.'}
            </p>
          </div>
        </section>

        {/* Right: Application Form */}
        <section className="h-fit rounded-2xl border border-brand-border bg-brand-surface p-6 sm:p-8 lg:sticky lg:top-24 lg:col-span-5">
          <h2 className="text-lg font-bold text-brand-accent">Submit Application</h2>

          {alreadyApplied ? (
            <div className="mt-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-sm text-emerald-300">
              <p className="font-semibold">You have already applied to this opportunity.</p>
              <Link
                href="/student/applications"
                className="mt-3 inline-block text-xs font-semibold text-brand-accent hover:underline"
              >
                Track your application status &rarr;
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-5">
              <div>
                <label htmlFor="q1" className="mb-1.5 block text-xs font-medium text-gray-300">
                  Why do you deserve this role?
                </label>
                <textarea
                  id="q1"
                  rows={4}
                  maxLength={1000}
                  value={q1}
                  onChange={(e) => setQ1(e.target.value)}
                  placeholder="Highlight relevant skills, projects, or coursework..."
                  className="w-full rounded-xl border border-gray-700 bg-brand-bg p-3 text-sm text-white placeholder-gray-500 focus:border-brand-accent focus:outline-none"
                />
                <p className="mt-1 text-right text-[11px] text-gray-500">
                  {q1.length} / 1000
                </p>
              </div>

              <div>
                <label htmlFor="q2" className="mb-1.5 block text-xs font-medium text-gray-300">
                  Why are you interested in this opportunity?
                </label>
                <textarea
                  id="q2"
                  rows={4}
                  maxLength={1000}
                  value={q2}
                  onChange={(e) => setQ2(e.target.value)}
                  placeholder="Share what excites you about this field or host..."
                  className="w-full rounded-xl border border-gray-700 bg-brand-bg p-3 text-sm text-white placeholder-gray-500 focus:border-brand-accent focus:outline-none"
                />
                <p className="mt-1 text-right text-[11px] text-gray-500">
                  {q2.length} / 1000
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-gray-300">
                  CV / Portfolio (PDF only, max 5MB)
                </label>
                <label
                  className={`relative flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-5 text-center transition-colors ${
                    cvFile
                      ? 'border-emerald-500/60 bg-emerald-500/5'
                      : 'border-gray-700 bg-brand-bg hover:border-brand-accent'
                  }`}
                >
                  <input
                    type="file"
                    accept="application/pdf"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                  {cvFile ? (
                    <>
                      <CheckCircle2 className="mb-1.5 h-6 w-6 text-emerald-400" />
                      <span className="text-sm font-semibold text-brand-accent">
                        {cvFile.name}
                      </span>
                      <span className="mt-0.5 text-xs text-gray-400">
                        Click to replace PDF
                      </span>
                    </>
                  ) : (
                    <>
                      <Upload className="mb-1.5 h-6 w-6 text-gray-400" />
                      <span className="text-sm text-gray-300">
                        Click to attach your CV (PDF)
                      </span>
                      <span className="mt-0.5 text-xs text-gray-500">
                        Stored privately — only visible to you and the host
                      </span>
                    </>
                  )}
                </label>
              </div>

              {error && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-400">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-accent py-3 text-sm font-bold text-gray-950 transition-colors hover:bg-brand-accentHover disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {submitting ? 'Submitting Application...' : 'Submit Application'}
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
