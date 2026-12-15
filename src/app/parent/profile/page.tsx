'use client';

import { useEffect, useState } from 'react';
import { Loader2, Save } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { Profile } from '@/types/database';

export default function ParentProfilePage() {
  const supabase = createClient();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [schools, setSchools] = useState<string[]>([]);
  const [school, setSchool] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [companyDomain, setCompanyDomain] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    async function load() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const [{ data: p }, { data: s }] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', user.id).single(),
        supabase.from('schools').select('name').order('name'),
      ]);

      if (p) {
        const prof = p as Profile;
        setProfile(prof);
        setSchool(prof.school);
        setCompanyName(prof.company_name || '');
        setCompanyDomain(prof.company_domain || '');
      }
      setSchools((s || []).map((row) => row.name));
    }
    load();
  }, [supabase]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setError('');
    setSuccess('');

    if (!school || !companyName.trim() || !companyDomain.trim()) {
      setError('Please fill in all fields.');
      return;
    }

    setSaving(true);
    const { error: updateErr } = await supabase
      .from('profiles')
      .update({
        school,
        company_name: companyName.trim(),
        company_domain: companyDomain.trim(),
      })
      .eq('id', profile.id);
    setSaving(false);

    if (updateErr) {
      setError('Could not save profile: ' + updateErr.message);
    } else {
      setSuccess('Profile updated successfully!');
    }
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-8 sm:px-8">
      <h1 className="text-3xl font-bold text-white">Your Profile</h1>
      <p className="mt-1.5 text-sm text-gray-400">
        Update your affiliated school and company details.
      </p>

      <div className="mt-6 rounded-2xl border border-brand-border bg-brand-surface p-6 sm:p-8">
        {profile && (
          <div className="mb-6 rounded-xl border-l-4 border-brand-accent bg-brand-bg p-4">
            <p className="text-sm font-semibold text-white">{profile.name}</p>
            <p className="text-xs text-gray-400">{profile.email}</p>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-5">
          <div>
            <label htmlFor="school" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-brand-accent">
              School / Organization
            </label>
            <select
              id="school"
              value={school}
              onChange={(e) => setSchool(e.target.value)}
              className="w-full rounded-lg border border-brand-border bg-brand-bg px-3.5 py-2.5 text-sm text-white focus:border-brand-accent focus:outline-none"
            >
              {schools.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="companyName" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-brand-accent">
              Company Name
            </label>
            <input
              id="companyName"
              type="text"
              maxLength={120}
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="w-full rounded-lg border border-brand-border bg-brand-bg px-3.5 py-2.5 text-sm text-white focus:border-brand-accent focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="companyDomain" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-brand-accent">
              Company Sector
            </label>
            <input
              id="companyDomain"
              type="text"
              maxLength={80}
              value={companyDomain}
              onChange={(e) => setCompanyDomain(e.target.value)}
              className="w-full rounded-lg border border-brand-border bg-brand-bg px-3.5 py-2.5 text-sm text-white focus:border-brand-accent focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-xs text-red-400">
              {error}
            </div>
          )}
          {success && (
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-400">
              {success}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand-blue py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Changes
          </button>
        </form>
      </div>
    </div>
  );
}
