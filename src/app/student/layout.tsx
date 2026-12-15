import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { Navbar } from '@/components/Navbar';
import type { Profile } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (!profile || !profile.setup_complete) {
    redirect('/onboarding');
  }

  if (profile.role !== 'student') {
    redirect('/parent');
  }

  return (
    <div className="min-h-screen bg-brand-bg">
      <Navbar profile={profile as Profile} />
      <main>{children}</main>
    </div>
  );
}
