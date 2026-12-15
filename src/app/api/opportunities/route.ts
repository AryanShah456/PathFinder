import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createOpportunitySchema } from '@/lib/validation';

export async function GET(request: Request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const type = searchParams.get('type');
  const search = searchParams.get('q')?.trim().toLowerCase() || '';
  const sort = searchParams.get('sort') === 'oldest' ? 'oldest' : 'newest';

  // RLS automatically filters Internship listings to the student's school
  let query = supabase
    .from('opportunities')
    .select('*')
    .eq('listing_status', 'Open')
    .order('created_at', { ascending: sort === 'oldest' });

  if (type === 'Internship' || type === 'Job Shadowing') {
    query = query.eq('type', type);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const filtered = search
    ? (data || []).filter(
        (opp) =>
          opp.title.toLowerCase().includes(search) ||
          opp.parent_name.toLowerCase().includes(search) ||
          (opp.company_name || '').toLowerCase().includes(search) ||
          opp.description.toLowerCase().includes(search)
      )
    : data || [];

  return NextResponse.json({ opportunities: filtered });
}

export async function POST(request: Request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, name, role, school, company_name')
    .eq('id', user.id)
    .single();

  if (profileError || !profile) {
    return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
  }

  if (profile.role !== 'parent') {
    return NextResponse.json(
      { error: 'Only parent accounts can post opportunities.' },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = createOpportunitySchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid opportunity details' },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from('opportunities')
    .insert({
      ...parsed.data,
      posted_by: user.id,
      parent_name: profile.name,
      company_name: profile.company_name,
      school: profile.school,
      listing_status: 'Open',
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ opportunity: data }, { status: 201 });
}
