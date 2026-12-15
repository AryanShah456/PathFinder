'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Send } from 'lucide-react';
import type { OpportunityType } from '@/types/database';

export default function PostOpportunityPage() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [type, setType] = useState<OpportunityType>('Internship');
  const [duration, setDuration] = useState('');
  const [location, setLocation] = useState('');
  const [spots, setSpots] = useState(1);
  const [requirements, setRequirements] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!title.trim() || !duration.trim()) {
      setError('Please enter both a title and duration.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/opportunities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          type,
          duration: duration.trim(),
          location: location.trim() || 'Remote',
          spots,
          requirements: requirements.trim(),
          description: description.trim(),
        }),
      });
      const json = await res.json();

      if (!res.ok) {
        setError(json.error || 'Could not publish opportunity.');
        return;
      }

      setSuccess('Opportunity published! Redirecting to your dashboard...');
      setTimeout(() => {
        router.push('/parent');
        router.refresh();
      }, 1000);
    } catch {
      setError('Network error while publishing.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-8">
      <h1 className="text-3xl font-bold text-white">Post Opportunity</h1>
      <p className="mt-1.5 text-sm text-gray-400">
        Share an internship or job shadowing experience with students.
      </p>

      <form
        onSubmit={handlePublish}
        className="mt-6 space-y-5 rounded-2xl border border-brand-border bg-brand-surface p-6 sm:p-8"
      >
        <div>
          <label htmlFor="title" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-brand-accent">
            Job Title
          </label>
          <input
            id="title"
            type="text"
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Junior Marketing Intern"
            className="w-full rounded-lg border border-brand-border bg-brand-bg px-3.5 py-2.5 text-sm text-white placeholder-gray-500 focus:border-brand-accent focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="type" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-brand-accent">
            Opportunity Type
          </label>
          <select
            id="type"
            value={type}
            onChange={(e) => setType(e.target.value as OpportunityType)}
            className="w-full rounded-lg border border-brand-border bg-brand-bg px-3.5 py-2.5 text-sm text-white focus:border-brand-accent focus:outline-none"
          >
            <option value="Internship">Internship</option>
            <option value="Job Shadowing">Job Shadowing</option>
          </select>
          <p className="mt-1.5 text-xs text-gray-400">
            Internships are restricted at the database level to students from your own school. Job Shadowing is open to all PathFinder students.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="duration" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-brand-accent">
              Duration
            </label>
            <input
              id="duration"
              type="text"
              maxLength={60}
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="e.g. 2 weeks"
              className="w-full rounded-lg border border-brand-border bg-brand-bg px-3.5 py-2.5 text-sm text-white placeholder-gray-500 focus:border-brand-accent focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="location" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-brand-accent">
              Location
            </label>
            <input
              id="location"
              type="text"
              maxLength={120}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Dubai / Remote"
              className="w-full rounded-lg border border-brand-border bg-brand-bg px-3.5 py-2.5 text-sm text-white placeholder-gray-500 focus:border-brand-accent focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="spots" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-brand-accent">
              Spots
            </label>
            <input
              id="spots"
              type="number"
              min={1}
              max={50}
              value={spots}
              onChange={(e) => setSpots(Math.min(50, Math.max(1, Number(e.target.value) || 1)))}
              className="w-full rounded-lg border border-brand-border bg-brand-bg px-3.5 py-2.5 text-sm text-white focus:border-brand-accent focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="requirements" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-brand-accent">
            Requirements
          </label>
          <textarea
            id="requirements"
            rows={3}
            maxLength={1000}
            value={requirements}
            onChange={(e) => setRequirements(e.target.value)}
            placeholder="e.g. Year 11+, own laptop, interest in software or design"
            className="w-full rounded-lg border border-brand-border bg-brand-bg px-3.5 py-2.5 text-sm text-white placeholder-gray-500 focus:border-brand-accent focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="description" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-brand-accent">
            Description
          </label>
          <textarea
            id="description"
            rows={4}
            maxLength={2000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe day-to-day activities and what the student will learn..."
            className="w-full rounded-lg border border-brand-border bg-brand-bg px-3.5 py-2.5 text-sm text-white placeholder-gray-500 focus:border-brand-accent focus:outline-none"
          />
        </div>

        {error && (
          <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-400">
            {error}
          </div>
        )}
        {success && (
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-400">
            {success}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-blue py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          Publish Opportunity
        </button>
      </form>
    </div>
  );
}
