'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, UserCheck } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { GRADE_OPTIONS, type UserRole } from '@/types/database';

export default function OnboardingPage() {
  const router = useRouter();
  const supabase = createClient();

  const [schools, setSchools] = useState<string[]>([]);
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('student');
  const [school, setSchool] = useState('');
  const [grade, setGrade] = useState<string>(GRADE_OPTIONS[0]);
  const [companyName, setCompanyName] = useState('');
  const [companyDomain, setCompanyDomain] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function init() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.push('/login');
        return;
      }

      const { data: existing } = await supabase
        .from('profiles')
        .select('role, setup_complete')
        .eq('id', user.id)
        .maybeSingle();

      if (existing?.setup_complete) {
        router.push(existing.role === 'student' ? '/student' : '/parent');
        return;
      }

      const { data: schoolRows } = await supabase
        .from('schools')
        .select('name')
        .order('name');
      setSchools((schoolRows || []).map((s) => s.name));
    }
    init();
  }, [router, supabase]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    const trimmedName = name.trim();
    if (!trimmedName || !school) {
      setError('Please enter your full name and select a school.');
      return;
    }

    if (role === 'parent' && (!companyName.trim() || !companyDomain.trim())) {
      setError('Please enter your company name and industry sector.');
      return;
    }

    setLoading(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.push('/login');
      return;
    }

    const { error: insertErr } = await supabase.from('profiles').insert({
      id: user.id,
      email: user.email || '',
      name: trimmedName,
      role,
      school,
      grade: role === 'student' ? grade : null,
      company_name: role === 'parent' ? companyName.trim() : null,
      company_domain: role === 'parent' ? companyDomain.trim() : null,
      setup_complete: true,
    });

    setLoading(false);

    if (insertErr) {
      setError('Could not save your profile: ' + insertErr.message);
      return;
    }

    router.push(role === 'student' ? '/student' : '/parent');
    router.refresh();
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-brand-bg px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-brand-border bg-brand-surface p-8 shadow-2xl">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-accent/15 text-brand-accent">
            <UserCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Complete Your Profile</h1>
            <p className="text-xs text-gray-400">
              Tell us a bit about yourself to personalize PathFinder.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="name" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-brand-accent">
              Full Name
            </label>
            <input
              id="name"
              type="text"
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your full name"
              className="w-full rounded-lg border border-brand-border bg-brand-bg px-3.5 py-2.5 text-sm text-white placeholder-gray-500 focus:border-brand-accent focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="role" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-brand-accent">
              I am a...
            </label>
            <select
              id="role"
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="w-full rounded-lg border border-brand-border bg-brand-bg px-3.5 py-2.5 text-sm text-white focus:border-brand-accent focus:outline-none"
            >
              <option value="student">Student</option>
              <option value="parent">Parent / Opportunity Host</option>
            </select>
          </div>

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
              <option value="">Select your school...</option>
              {schools.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {role === 'student' ? (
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
          ) : (
            <>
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
                  placeholder="e.g. Acme Technologies"
                  className="w-full rounded-lg border border-brand-border bg-brand-bg px-3.5 py-2.5 text-sm text-white placeholder-gray-500 focus:border-brand-accent focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="companyDomain" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-brand-accent">
                  Industry Sector
                </label>
                <input
                  id="companyDomain"
                  type="text"
                  maxLength={80}
                  value={companyDomain}
                  onChange={(e) => setCompanyDomain(e.target.value)}
                  placeholder="e.g. Technology, Finance, Healthcare"
                  className="w-full rounded-lg border border-brand-border bg-brand-bg px-3.5 py-2.5 text-sm text-white placeholder-gray-500 focus:border-brand-accent focus:outline-none"
                />
              </div>
            </>
          )}

          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-400">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand-blue py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Finish Setup
          </button>
        </form>
      </div>
    </main>
  );
}
