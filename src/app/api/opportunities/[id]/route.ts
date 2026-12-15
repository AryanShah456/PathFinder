import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { updateListingStatusSchema } from '@/lib/validation';

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = updateListingStatusSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('opportunities')
    .update({ listing_status: parsed.data.listing_status })
    .eq('id', params.id)
    .eq('posted_by', user.id)
    .select()
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message || 'Opportunity not found or forbidden' },
      { status: 404 }
    );
  }

  return NextResponse.json({ opportunity: data });
}

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { error } = await supabase
    .from('opportunities')
    .delete()
    .eq('id', params.id)
    .eq('posted_by', user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ deleted: true });
}
