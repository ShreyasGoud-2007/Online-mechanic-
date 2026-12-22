import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, Loader2, MessageSquare, Send, X } from 'lucide-react';
import {
  getMessages,
  sendMessage,
  subscribeToBookingMessages,
  unsubscribeChannel,
} from '../lib/api';

export default function BookingChat({ booking, currentUserId, onClose }) {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  const bottomRef = useRef(null);

  const loadHistory = useCallback(async () => {
    if (!booking?.id) return;
    setError('');
    try {
      const data = await getMessages(booking.id);
      setMessages(data || []);
    } catch (err) {
      setError(err.message || 'Failed to load chat history.');
    } finally {
      setLoading(false);
    }
  }, [booking?.id]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    if (!booking?.id) return undefined;
    const channel = subscribeToBookingMessages(booking.id, (incoming) => {
      setMessages((prev) => {
        if (prev.some((m) => m.id === incoming.id)) return prev;
        return [...prev, incoming];
      });
    });
    return () => {
      unsubscribeChannel(channel);
    };
  }, [booking?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (!booking) return null;

  const handleSend = async (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !currentUserId) return;

    setError('');
    setSending(true);
    try {
      const created = await sendMessage(booking.id, currentUserId, text);
      setMessages((prev) => {
        if (prev.some((m) => m.id === created.id)) return prev;
        return [...prev, created];
      });
      setDraft('');
    } catch (err) {
      setError(err.message || 'Could not send message.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Booking Real-Time Chat"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="flex h-[520px] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-bold text-white">
              <MessageSquare className="h-4 w-4 text-amber-400" />
              Booking Chat · {booking.vehicle_reg}
            </h2>
            <p className="text-[11px] text-slate-400">
              {booking.vehicle_make} {booking.vehicle_model} · {booking.location_area}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close chat"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-3 overflow-y-auto bg-slate-950/60 p-4">
          {loading ? (
            <div className="flex h-full items-center justify-center text-xs text-slate-400">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-amber-400" />
              Loading messages...
            </div>
          ) : messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center text-xs text-slate-500">
              <MessageSquare className="mb-2 h-7 w-7 text-slate-600" />
              <p>No messages yet. Say hello to coordinate arrival!</p>
            </div>
          ) : (
            messages.map((msg) => {
              const isMine = msg.sender_id === currentUserId;
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    isMine ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                      isMine
                        ? 'rounded-br-sm bg-amber-500 font-medium text-slate-950'
                        : 'rounded-bl-sm border border-slate-800 bg-slate-900 text-slate-100'
                    }`}
                  >
                    <p>{msg.content}</p>
                  </div>
                  <span className="mt-1 text-[10px] text-slate-500">
                    {new Date(msg.created_at).toLocaleTimeString('en-IN', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {error && (
          <div className="flex items-center gap-2 border-t border-rose-500/20 bg-rose-500/10 px-4 py-2 text-xs text-rose-300">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Input */}
        <form
          onSubmit={handleSend}
          className="flex items-center gap-2 border-t border-slate-800 bg-slate-900 p-3"
        >
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Type a message..."
            className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-amber-500"
          />
          <button
            type="submit"
            disabled={sending || !draft.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-amber-400 disabled:opacity-50"
          >
            {sending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
