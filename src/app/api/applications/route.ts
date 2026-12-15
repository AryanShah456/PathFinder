import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { isValidPdfBuffer } from '@/lib/validation';
import { sendNewApplicationEmail } from '@/lib/email/resend';

const MAX_CV_BYTES = 5 * 1024 * 1024; // 5MB

export async function POST(request: Request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data: studentProfile } = await supabase
    .from('profiles')
    .select('id, name, role, school, grade')
    .eq('id', user.id)
    .single();

  if (!studentProfile || studentProfile.role !== 'student') {
    return NextResponse.json(
      { error: 'Only student accounts can submit applications.' },
      { status: 403 }
    );
  }

  const formData = await request.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json({ error: 'Invalid form submission' }, { status: 400 });
  }

  const opportunityId = String(formData.get('opportunity_id') || '').trim();
  const q1 = String(formData.get('q1') || '').trim();
  const q2 = String(formData.get('q2') || '').trim();
  const cvFile = formData.get('cv');

  if (!opportunityId || !q1 || !q2) {
    return NextResponse.json(
      { error: 'Please answer both application questions.' },
      { status: 400 }
    );
  }
  if (q1.length > 1000 || q2.length > 1000) {
    return NextResponse.json(
      { error: 'Each answer must be 1,000 characters or fewer.' },
      { status: 400 }
    );
  }
  if (!(cvFile instanceof File)) {
    return NextResponse.json({ error: 'Please attach your CV as a PDF.' }, { status: 400 });
  }
  if (cvFile.type !== 'application/pdf') {
    return NextResponse.json({ error: 'CV must be a PDF file.' }, { status: 400 });
  }
  if (cvFile.size > MAX_CV_BYTES) {
    return NextResponse.json({ error: 'CV file must be under 5MB.' }, { status: 400 });
  }

  const buffer = Buffer.from(await cvFile.arrayBuffer());
  if (!isValidPdfBuffer(buffer)) {
    return NextResponse.json(
      { error: 'Uploaded file is not a valid PDF document.' },
      { status: 400 }
    );
  }

  // Verify opportunity exists, is open, and student is eligible
  const { data: opp, error: oppError } = await supabase
    .from('opportunities')
    .select('*')
    .eq('id', opportunityId)
    .single();

  if (oppError || !opp) {
    return NextResponse.json({ error: 'Opportunity not found.' }, { status: 404 });
  }
  if (opp.listing_status !== 'Open') {
    return NextResponse.json(
      { error: 'This opportunity is no longer accepting applications.' },
      { status: 400 }
    );
  }
  if (opp.type === 'Internship' && opp.school !== studentProfile.school) {
    return NextResponse.json(
      { error: `This internship is only open to students at ${opp.school}.` },
      { status: 403 }
    );
  }

  // Check duplicate application BEFORE uploading CV (prevents orphaned files)
  const { data: existingApp } = await supabase
    .from('applications')
    .select('id')
    .eq('opportunity_id', opp.id)
    .eq('student_id', user.id)
    .maybeSingle();

  if (existingApp) {
    return NextResponse.json(
      { error: 'You have already applied to this opportunity.' },
      { status: 409 }
    );
  }

  // Upload CV to private Supabase Storage bucket under {student_id}/{timestamp}.pdf
  const cvPath = `${user.id}/${Date.now()}-${opp.id}.pdf`;
  const { error: uploadError } = await supabase.storage
    .from('cvs')
    .upload(cvPath, buffer, {
      contentType: 'application/pdf',
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json(
      { error: 'Failed to upload CV: ' + uploadError.message },
      { status: 500 }
    );
  }

  // Insert application record
  const { data: application, error: insertError } = await supabase
    .from('applications')
    .insert({
      opportunity_id: opp.id,
      opportunity_title: opp.title,
      student_id: user.id,
      student_name: studentProfile.name,
      student_grade: studentProfile.grade,
      parent_id: opp.posted_by,
      parent_name: opp.parent_name,
      q1,
      q2,
      cv_path: cvPath,
      status: 'Pending',
    })
    .select()
    .single();

  if (insertError) {
    // Clean up uploaded CV if database insert fails
    await supabase.storage.from('cvs').remove([cvPath]);
    return NextResponse.json(
      { error: 'Could not submit application: ' + insertError.message },
      { status: 500 }
    );
  }

  // Notify posting parent via Resend (non-blocking if Resend is not configured yet)
  try {
    const admin = createAdminClient();
    const { data: parentProfile } = await admin
      .from('profiles')
      .select('email, name')
      .eq('id', opp.posted_by)
      .single();

    if (parentProfile?.email) {
      await sendNewApplicationEmail({
        parentEmail: parentProfile.email,
        parentName: parentProfile.name,
        studentName: studentProfile.name,
        studentGrade: studentProfile.grade,
        opportunityTitle: opp.title,
      });
    }
  } catch (emailErr) {
    console.error('[New Application Email Error]', emailErr);
  }

  return NextResponse.json({ application }, { status: 201 });
}
