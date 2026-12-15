import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, setup_complete')
    .eq('id', user.id)
    .single();

  if (!profile || !profile.setup_complete) {
    redirect('/onboarding');
  }

  redirect(profile.role === 'student' ? '/student' : '/parent');
}
