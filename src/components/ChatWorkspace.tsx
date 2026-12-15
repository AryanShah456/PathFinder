'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { Send, Search, AlertTriangle, MessageSquare } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { formatTime, getInitial } from '@/lib/format';
import { containsContactInfo } from '@/lib/validation';
import type { Message } from '@/types/database';

interface Partner {
  id: string;
  name: string;
  role: string;
  lastMessage?: string;
}

interface ChatWorkspaceProps {
  currentUserId: string;
}

export function ChatWorkspace({ currentUserId }: ChatWorkspaceProps) {
  const supabase = createClient();
  const [partners, setPartners] = useState<Partner[]>([]);
  const [loadingPartners, setLoadingPartners] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Partner[]>([]);
  const [activePartner, setActivePartner] = useState<Partner | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const loadConversations = useCallback(async () => {
    const { data, error: msgErr } = await supabase
      .from('messages')
      .select('sender_id, receiver_id, text, created_at')
      .or(`sender_id.eq.${currentUserId},receiver_id.eq.${currentUserId}`)
      .order('created_at', { ascending: false })
      .limit(200);

    if (msgErr) {
      setLoadingPartners(false);
      return;
    }

    const partnerMap = new Map<string, string>();
    (data || []).forEach((m) => {
      const otherId = m.sender_id === currentUserId ? m.receiver_id : m.sender_id;
      if (!partnerMap.has(otherId)) {
        partnerMap.set(otherId, m.text);
      }
    });

    const ids = Array.from(partnerMap.keys());
    if (ids.length === 0) {
      setPartners([]);
      setLoadingPartners(false);
      return;
    }

    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, name, role')
      .in('id', ids);

    const ordered: Partner[] = ids
      .map((id) => {
        const p = (profiles || []).find((u) => u.id === id);
        if (!p) return null;
        return {
          id: p.id,
          name: p.name,
          role: p.role,
          lastMessage: partnerMap.get(id),
        };
      })
      .filter(Boolean) as Partner[];

    setPartners(ordered);
    setLoadingPartners(false);
  }, [currentUserId, supabase]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  // Debounced user search
  useEffect(() => {
    const trimmed = searchQuery.trim().toLowerCase();
    if (trimmed.length < 2) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      const { data } = await supabase
        .from('profiles')
        .select('id, name, role')
        .ilike('name_lower', `${trimmed}%`)
        .neq('id', currentUserId)
        .limit(12);
      setSearchResults((data as Partner[]) || []);
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery, currentUserId, supabase]);

  // Load messages + subscribe to Realtime when active partner changes
  useEffect(() => {
    if (!activePartner) return;

    let cancelled = false;
    setLoadingMessages(true);
    setError('');

    async function fetchThread() {
      const { data, error: loadErr } = await supabase
        .from('messages')
        .select('*')
        .or(
          `and(sender_id.eq.${currentUserId},receiver_id.eq.${activePartner!.id}),and(sender_id.eq.${activePartner!.id},receiver_id.eq.${currentUserId})`
        )
        .order('created_at', { ascending: true })
        .limit(100);

      if (!cancelled) {
        if (loadErr) {
          setError('Failed to load messages.');
        } else {
          setMessages((data as Message[]) || []);
        }
        setLoadingMessages(false);
      }
    }

    fetchThread();

    const channel = supabase
      .channel(`chat-${currentUserId}-${activePartner.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `receiver_id=eq.${currentUserId}`,
        },
        (payload) => {
          const incoming = payload.new as Message;
          if (incoming.sender_id === activePartner.id) {
            setMessages((prev) =>
              prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]
            );
            loadConversations();
          }
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [activePartner, currentUserId, supabase, loadConversations]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!activePartner || !draft.trim() || sending) return;

    setSending(true);
    setError('');

    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          receiver_id: activePartner.id,
          text: draft.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Could not send message.');
      } else {
        const sentMsg = json.message as Message;
        setMessages((prev) =>
          prev.some((m) => m.id === sentMsg.id) ? prev : [...prev, sentMsg]
        );
        setDraft('');
        loadConversations();
      }
    } catch {
      setError('Network error while sending message.');
    } finally {
      setSending(false);
    }
  }

  const showContactWarning = draft.length > 0 && containsContactInfo(draft);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8">
      <div className="flex h-[calc(100vh-130px)] min-h-[520px] flex-col overflow-hidden rounded-2xl border border-brand-border bg-brand-surface md:flex-row">
        {/* Sidebar */}
        <aside className="flex w-full flex-col border-b border-brand-border md:w-80 md:border-b-0 md:border-r">
          <div className="border-b border-brand-border p-4">
            <h2 className="mb-3 text-base font-semibold text-white">Conversations</h2>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-gray-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search users by name..."
                className="w-full rounded-lg border border-gray-700 bg-brand-bg py-2 pl-9 pr-3 text-sm text-white placeholder-gray-500 focus:border-brand-accent focus:outline-none"
              />
              {searchResults.length > 0 && (
                <div className="absolute left-0 right-0 top-11 z-20 max-h-56 overflow-y-auto rounded-lg border border-gray-700 bg-gray-900 shadow-xl">
                  {searchResults.map((user) => (
                    <button
                      key={user.id}
                      type="button"
                      onClick={() => {
                        setActivePartner(user);
                        setSearchQuery('');
                        setSearchResults([]);
                      }}
                      className="flex w-full items-center justify-between border-b border-gray-800 px-3 py-2.5 text-left text-sm text-gray-200 hover:bg-gray-800 hover:text-brand-accent"
                    >
                      <span className="font-medium">{user.name}</span>
                      <span className="text-xs capitalize text-gray-400">{user.role}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {loadingPartners ? (
              <p className="p-6 text-center text-sm text-gray-500">Loading chats...</p>
            ) : partners.length === 0 ? (
              <p className="p-6 text-center text-sm text-gray-500">
                No conversations yet. Search for a user above to start chatting.
              </p>
            ) : (
              partners.map((partner) => {
                const isSelected = activePartner?.id === partner.id;
                return (
                  <button
                    key={partner.id}
                    type="button"
                    onClick={() => setActivePartner(partner)}
                    className={`flex w-full items-center gap-3 border-b border-white/5 px-4 py-3.5 text-left transition-colors ${
                      isSelected ? 'bg-gray-800' : 'hover:bg-gray-800/50'
                    }`}
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-700 text-sm font-bold text-gray-200">
                      {getInitial(partner.name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <p className="truncate text-sm font-semibold text-white">{partner.name}</p>
                        <span className="text-[11px] capitalize text-gray-400">{partner.role}</span>
                      </div>
                      {partner.lastMessage && (
                        <p className="truncate text-xs text-gray-400">{partner.lastMessage}</p>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Main Chat Area */}
        <section className="flex flex-1 flex-col bg-brand-bg">
          {!activePartner ? (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center text-gray-500">
              <MessageSquare className="mb-3 h-10 w-10 text-gray-600" />
              <h3 className="text-base font-semibold text-gray-300">Select a conversation</h3>
              <p className="mt-1 text-sm">
                Choose a person from the sidebar or search by name to start messaging.
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3 border-b border-brand-border bg-brand-surface px-6 py-3.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-accent text-sm font-bold text-gray-950">
                  {getInitial(activePartner.name)}
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">{activePartner.name}</h3>
                  <p className="text-xs capitalize text-gray-400">
                    PathFinder {activePartner.role}
                  </p>
                </div>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto p-6">
                {loadingMessages ? (
                  <p className="text-center text-sm text-gray-500">Loading messages...</p>
                ) : messages.length === 0 ? (
                  <p className="text-center text-sm text-gray-500">
                    No messages yet. Say hello!
                  </p>
                ) : (
                  messages.map((m) => {
                    const isMine = m.sender_id === currentUserId;
                    return (
                      <div
                        key={m.id}
                        className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[72%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                            isMine
                              ? 'rounded-tr-sm bg-brand-accent font-medium text-gray-950'
                              : 'rounded-tl-sm bg-gray-800 text-gray-100'
                          }`}
                        >
                          <p className="whitespace-pre-wrap break-words">{m.text}</p>
                          <span
                            className={`mt-1 block text-[10px] ${
                              isMine ? 'text-right text-gray-800/75' : 'text-gray-400'
                            }`}
                          >
                            {formatTime(m.created_at)}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {showContactWarning && (
                <div className="flex items-center gap-2 border-t border-yellow-500/20 bg-yellow-500/10 px-4 py-2 text-xs text-yellow-300">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>
                    Safety reminder: For student safeguarding, keep coordination on PathFinder rather than sharing personal phone numbers or private emails.
                  </span>
                </div>
              )}

              {error && (
                <div className="px-4 py-1.5 text-xs text-red-400">{error}</div>
              )}

              <form
                onSubmit={handleSend}
                className="flex items-center gap-3 border-t border-brand-border bg-brand-surface p-4"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  maxLength={2000}
                  placeholder="Type a message..."
                  className="flex-1 rounded-lg border border-gray-700 bg-brand-bg px-4 py-2.5 text-sm text-white placeholder-gray-500 focus:border-brand-accent focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  aria-label="Send message"
                  className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-accent text-gray-950 transition-colors hover:bg-brand-accentHover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
