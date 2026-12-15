import { createClient } from '@/lib/supabase/server';
import { ChatWorkspace } from '@/components/ChatWorkspace';

export const dynamic = 'force-dynamic';

export default async function ParentMessagesPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  return <ChatWorkspace currentUserId={user.id} />;
}
