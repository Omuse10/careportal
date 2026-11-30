import { useState, useRef, useEffect } from 'react';
import { Send, MessageSquare, Search } from 'lucide-react';
import { useData } from '@/store/DataContext';
import { useAuth } from '@/store/AuthContext';
import { Avatar } from '@/components/Avatar';
import { Badge } from '@/components/Badge';

export function Messages() {
  const { children, getChatForChild, addChatMessage, getProfessional } = useData();
  const { profile } = useAuth();
  const [selectedChildId, setSelectedChildId] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [search, setSearch] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  const visibleChildren = children.filter((c) =>
    c.firstName.toLowerCase().includes(search.toLowerCase())
  );

  const selectedChild = children.find((c) => c.id === selectedChildId);
  const messages = selectedChildId ? getChatForChild(selectedChildId) : [];
  const team = selectedChild ? selectedChild.careTeamIds.map((id) => getProfessional(id)).filter(Boolean) : [];

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const sendChat = () => {
    if (!chatInput.trim() || !profile || !selectedChildId) return;
    addChatMessage({
      childId: selectedChildId,
      senderId: profile.id,
      text: chatInput.trim(),
    });
    setChatInput('');
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="font-display font-bold text-2xl text-sand-900 mb-1">Messages</h1>
        <p className="text-sm text-sand-500">Shared discussions linked to each child's care team.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Child list */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-2xl shadow-card border border-sand-200/50 overflow-hidden">
            <div className="px-4 py-3 border-b border-sand-100">
              <span className="text-sm font-semibold text-sand-900">Conversations</span>
            </div>
            <div className="px-3 py-2 border-b border-sand-100">
              <div className="relative">
                <Search className="w-4 h-4 text-sand-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search children..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-sand-200 bg-sand-50 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 focus:border-teal-400 transition-all placeholder:text-sand-400"
                />
              </div>
            </div>
            <div className="divide-y divide-sand-50 max-h-[55vh] overflow-y-auto scrollbar-thin">
              {visibleChildren.map((c) => {
                const msgs = getChatForChild(c.id);
                const lastMsg = msgs[msgs.length - 1];
                const lastSender = lastMsg ? getProfessional(lastMsg.senderId) : null;
                return (
                  <button
                    key={c.id}
                    onClick={() => setSelectedChildId(c.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${
                      selectedChildId === c.id ? 'bg-teal-50' : 'hover:bg-sand-50'
                    }`}
                  >
                    <Avatar emoji={c.avatarEmoji} color={c.avatarColor} size="md" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-sand-900">{c.firstName}'s Care Team</p>
                      <p className="text-xs text-sand-500 truncate">
                        {lastMsg ? `${lastSender?.fullName ?? 'Unknown'}: ${lastMsg.text}` : 'No messages yet — start the conversation'}
                      </p>
                    </div>
                    {msgs.length > 0 && <Badge color="sand">{msgs.length}</Badge>}
                  </button>
                );
              })}
              {visibleChildren.length === 0 && (
                <div className="px-4 py-8 text-center">
                  <p className="text-sm text-sand-400">No children found.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Message thread */}
        <div className="lg:col-span-2">
          {selectedChild ? (
            <div className="bg-white rounded-2xl shadow-card border border-sand-200/50 flex flex-col h-[65vh]">
              <div className="px-5 py-3 border-b border-sand-100 flex items-center gap-3">
                <Avatar emoji={selectedChild.avatarEmoji} color={selectedChild.avatarColor} size="md" />
                <div className="flex-1">
                  <p className="font-display font-bold text-sm text-sand-900">{selectedChild.firstName}'s Care Team</p>
                  <div className="flex -space-x-1 mt-1">
                    {team.map((p) => (
                      <div key={p!.id} className="ring-2 ring-white rounded-full">
                        <Avatar professional={p!} size="xs" title={p!.fullName} />
                      </div>
                    ))}
                  </div>
                </div>
                <MessageSquare className="w-5 h-5 text-teal-500" />
              </div>
              <div className="flex-1 overflow-y-auto scrollbar-thin p-4 space-y-3">
                {messages.map((msg) => {
                  const sender = getProfessional(msg.senderId);
                  const isMe = msg.senderId === profile?.id;
                  return (
                    <div key={msg.id} className={`flex gap-2.5 ${isMe ? 'flex-row-reverse' : ''}`}>
                      {sender && <Avatar professional={sender} size="sm" />}
                      <div className="max-w-[75%]">
                        <div className={`flex items-baseline gap-2 mb-0.5 ${isMe ? 'justify-end' : ''}`}>
                          <span className="text-xs font-semibold text-sand-700">{isMe ? 'You' : sender?.fullName}</span>
                          <span className="text-[10px] text-sand-400">
                            {new Date(msg.timestamp).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} {'\u00b7'} {new Date(msg.timestamp).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <div className={`rounded-2xl px-3.5 py-2.5 text-sm ${isMe ? 'bg-teal-600 text-white' : 'bg-sand-100 text-sand-800'}`}>
                          {msg.text}
                        </div>
                      </div>
                    </div>
                  );
                })}
                {messages.length === 0 && (
                  <div className="text-center py-12">
                    <MessageSquare className="w-10 h-10 text-sand-300 mx-auto mb-3" />
                    <p className="text-sm text-sand-400">No messages yet. Send the first message below.</p>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>
              <div className="p-3 border-t border-sand-100 flex items-center gap-2">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && sendChat()}
                  placeholder={`Message ${selectedChild.firstName}'s care team...`}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-sand-300 bg-sand-50 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 focus:border-teal-400 transition-all placeholder:text-sand-400"
                />
                <button
                  onClick={sendChat}
                  className="w-10 h-10 bg-teal-600 hover:bg-teal-700 text-white rounded-xl flex items-center justify-center transition-colors flex-shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl shadow-card border border-sand-200/50 p-12 text-center">
              <MessageSquare className="w-12 h-12 text-sand-300 mx-auto mb-4" />
              <p className="text-sand-400 text-sm">Select a conversation to view and send messages.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
