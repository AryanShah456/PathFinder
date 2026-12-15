import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { updateApplicationStatusSchema } from '@/lib/validation';
import { sendApplicationDecisionEmail } from '@/lib/email/resend';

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
  const parsed = updateApplicationStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
  }

  const newStatus = parsed.data.status;

  // Verify the application belongs to this parent
  const { data: existingApp, error: fetchError } = await supabase
    .from('applications')
    .select('*')
    .eq('id', params.id)
    .eq('parent_id', user.id)
    .single();

  if (fetchError || !existingApp) {
    return NextResponse.json({ error: 'Application not found' }, { status: 404 });
  }

  // Update application status
  const { data: updatedApp, error: updateError } = await supabase
    .from('applications')
    .update({ status: newStatus })
    .eq('id', params.id)
    .eq('parent_id', user.id)
    .select()
    .single();

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 });
  }

  // Multi-spot auto-close: only close the opportunity when accepted count >= spots
  let listingClosed = false;
  if (newStatus === 'Accepted') {
    const [{ data: opp }, { count: acceptedCount }] = await Promise.all([
      supabase
        .from('opportunities')
        .select('id, spots')
        .eq('id', existingApp.opportunity_id)
        .single(),
      supabase
        .from('applications')
        .select('id', { count: 'exact', head: true })
        .eq('opportunity_id', existingApp.opportunity_id)
        .eq('status', 'Accepted'),
    ]);

    if (opp && (acceptedCount ?? 0) >= opp.spots) {
      await supabase
        .from('opportunities')
        .update({ listing_status: 'Closed' })
        .eq('id', opp.id)
        .eq('posted_by', user.id);
      listingClosed = true;
    }
  }

  // Notify student via Resend
  try {
    const admin = createAdminClient();
    const { data: studentProfile } = await admin
      .from('profiles')
      .select('email, name')
      .eq('id', existingApp.student_id)
      .single();

    if (studentProfile?.email) {
      await sendApplicationDecisionEmail({
        studentEmail: studentProfile.email,
        studentName: studentProfile.name,
        opportunityTitle: existingApp.opportunity_title,
        parentName: existingApp.parent_name,
        status: newStatus,
      });
    }
  } catch (emailErr) {
    console.error('[Application Decision Email Error]', emailErr);
  }

  return NextResponse.json({ application: updatedApp, listingClosed });
}
