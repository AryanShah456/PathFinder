import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { sendMessageSchema } from '@/lib/validation';

export async function POST(request: Request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = sendMessageSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid message' },
      { status: 400 }
    );
  }

  if (parsed.data.receiver_id === user.id) {
    return NextResponse.json(
      { error: 'You cannot send a message to yourself.' },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from('messages')
    .insert({
      sender_id: user.id,
      receiver_id: parsed.data.receiver_id,
      text: parsed.data.text,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ message: data }, { status: 201 });
}
