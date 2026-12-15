'use client';

import { useEffect, useState } from 'react';
import { Loader2, Save } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { GRADE_OPTIONS, type Profile } from '@/types/database';

export default function StudentProfilePage() {
  const supabase = createClient();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [schools, setSchools] = useState<string[]>([]);
  const [school, setSchool] = useState('');
  const [grade, setGrade] = useState<string>(GRADE_OPTIONS[0]);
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
        setGrade(prof.grade || GRADE_OPTIONS[0]);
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

    if (!school) {
      setError('Please select a school.');
      return;
    }

    setSaving(true);
    const { error: updateErr } = await supabase
      .from('profiles')
      .update({ school, grade })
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
      <h1 className="text-3xl font-bold text-white">My Profile</h1>
      <p className="mt-1.5 text-sm text-gray-400">
        Keep your school and grade level up to date.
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
              School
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
            <label htmlFor="grade" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-brand-accent">
              Grade / Year
            </label>
            <select
              id="grade"
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              className="w-full rounded-lg border border-brand-border bg-brand-bg px-3.5 py-2.5 text-sm text-white focus:border-brand-accent focus:outline-none"
            >
              {GRADE_OPTIONS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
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
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand-accent py-2.5 text-sm font-bold text-gray-950 hover:bg-brand-accentHover disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Changes
          </button>
        </form>
      </div>
    </div>
  );
}
