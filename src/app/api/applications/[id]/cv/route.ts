import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: app, error } = await supabase
      .from('applications')
      .select('id, student_id, parent_id, cv_path')
      .eq('id', params.id)
      .single();

    if (error || !app) {
      return NextResponse.json({ error: 'Application not found' }, { status: 404 });
    }

    if (app.student_id !== user.id && app.parent_id !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    if (!app.cv_path) {
      return NextResponse.json({ error: 'No CV attached to this application' }, { status: 404 });
    }

    const admin = createAdminClient();
    const { data: signed, error: signError } = await admin.storage
      .from('cvs')
      .createSignedUrl(app.cv_path, 300);

    if (signError || !signed?.signedUrl) {
      return NextResponse.json(
        { error: signError?.message || 'Could not generate CV download link.' },
        { status: 500 }
      );
    }

    return NextResponse.redirect(signed.signedUrl);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}