import { useState, useRef, useEffect } from 'react';
import { Send, Paperclip, MessageSquare, Mail, Users, ArrowLeft, UserMinus } from 'lucide-react';
import { useData } from '@/store/DataContext';
import { useAuth } from '@/store/AuthContext';
import { Avatar } from '@/components/Avatar';
import { Modal } from '@/components/Modal';
import type { Child, Professional } from '@/types';

type SubTab = 'team' | 'chat' | 'private';

export function TeamTab({ child }: { child: Child }) {
  const { getProfessional, getChatForChild, addChatMessage, privateMessages, addPrivateMessage, resources, professionals, removeTeamMember } = useData();
  const { profile } = useAuth();
  const [subTab, setSubTab] = useState<SubTab>('team');
  const [selectedProf, setSelectedProf] = useState<Professional | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [privateRecipient, setPrivateRecipient] = useState<Professional | null>(null);
  const [privateInput, setPrivateInput] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);
  const pmEndRef = useRef<HTMLDivElement>(null);

  const team = child.careTeamIds.map((id) => getProfessional(id)).filter(Boolean) as Professional[];
  const messages = getChatForChild(child.id);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const sendChat = () => {
    if (!chatInput.trim() || !profile) return;
    addChatMessage({
      childId: child.id,
      senderId: profile.id,
      text: chatInput.trim(),
    });
    setChatInput('');
  };

  // Private messages
  const myPMs = privateMessages.filter(
    (m) => profile && (m.senderId === profile.id || m.recipientId === profile.id)
  );
  const conversationPartners = Array.from(
    new Set(myPMs.map((m) => (m.senderId === profile?.id ? m.recipientId : m.senderId)))
  )
    .map((id) => getProfessional(id))
    .filter(Boolean) as Professional[];

  const currentPMs = privateRecipient
    ? privateMessages
        .filter(
          (m) =>
            profile &&
            ((m.senderId === profile.id && m.recipientId === privateRecipient.id) ||
              (m.senderId === privateRecipient.id && m.recipientId === profile.id))
        )
        .sort((a, b) => a.timestamp.localeCompare(b.timestamp))
    : [];

  useEffect(() => {
    pmEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentPMs.length]);

  const sendPM = () => {
    if (!privateInput.trim() || !profile || !privateRecipient) return;
    addPrivateMessage({
      senderId: profile.id,
      recipientId: privateRecipient.id,
      text: privateInput.trim(),
    });
    setPrivateInput('');
  };

  const availableForPM = professionals.filter((p) => p.id !== profile?.id);

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Sub-tabs */}
      <div className="flex gap-1 p-1 bg-white rounded-xl shadow-soft border border-sand-200 w-fit">
        <SubTabBtn active={subTab === 'team'} onClick={() => setSubTab('team')} icon={Users} label="Care Team" />
        <SubTabBtn active={subTab === 'chat'} onClick={() => setSubTab('chat')} icon={MessageSquare} label="Team Chat" />
        <SubTabBtn active={subTab === 'private'} onClick={() => setSubTab('private')} icon={Mail} label="Private" />
      </div>

      {/* Care Team */}
      {subTab === 'team' && (
        <div className="space-y-4">
          {team.map((p) => (
            <div key={p.id} className="bg-white rounded-2xl shadow-card border border-sand-200/50 p-5">
              <div className="flex items-start gap-4">
                <Avatar professional={p} size="lg" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div>
                      <h4 className="font-display font-bold text-base text-sand-900">{p.fullName}</h4>
                      <p className="text-sm text-teal-600 font-medium">{p.role}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setPrivateRecipient(p)}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-sand-100 hover:bg-sand-200 text-sand-700 text-xs font-medium rounded-lg transition-colors"
                      >
                        <Mail className="w-3.5 h-3.5" /> Message
                      </button>
                      {profile?.isAdmin && p.id !== profile.id && (
                        <button
                          onClick={() => {
                            if (confirm(`Remove ${p.fullName} from ${child.firstName}'s care team?`)) {
                              removeTeamMember(child.id, p.id);
                            }
                          }}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-medium rounded-lg transition-colors"
                        >
                          <UserMinus className="w-3.5 h-3.5" /> Remove
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-sand-600 mt-2 leading-relaxed">{p.bio}</p>
                  <div className="mt-3 pt-3 border-t border-sand-100">
                    <p className="text-xs font-semibold text-sand-500 uppercase tracking-wide mb-1">Role in supporting {child.firstName}</p>
                    <p className="text-sm text-sand-700">
                      {roleInSupport(p, child)}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Team Chat */}
      {subTab === 'chat' && (
        <div className="bg-white rounded-2xl shadow-card border border-sand-200/50 flex flex-col h-[60vh]">
          <div className="px-5 py-3 border-b border-sand-100 flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-teal-600" />
            <span className="text-sm font-semibold text-sand-900">Care Team Discussion — {child.firstName}</span>
          </div>
          <div className="flex-1 overflow-y-auto scrollbar-thin p-4 space-y-3">
            {messages.map((msg) => {
              const sender = getProfessional(msg.senderId);
              const isMe = msg.senderId === profile?.id;
              return (
                <div key={msg.id} className={`flex gap-2.5 ${isMe ? 'flex-row-reverse' : ''}`}>
                  {sender && <Avatar professional={sender} size="sm" />}
                  <div className={`max-w-[75%] ${isMe ? 'items-end' : ''}`}>
                    <div className={`flex items-baseline gap-2 mb-0.5 ${isMe ? 'justify-end' : ''}`}>
                      <span className="text-xs font-semibold text-sand-700">{isMe ? 'You' : sender?.fullName}</span>
                      <span className="text-[10px] text-sand-400">
                        {new Date(msg.timestamp).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} {'\u00b7'} {new Date(msg.timestamp).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <div className={`rounded-2xl px-3.5 py-2.5 text-sm ${isMe ? 'bg-teal-600 text-white' : 'bg-sand-100 text-sand-800'}`}>
                      <p className="leading-relaxed">{msg.text}</p>
                      {msg.resourceTitle && (
                        <div className={`mt-2 flex items-center gap-1.5 text-xs ${isMe ? 'text-teal-100' : 'text-teal-600'} border-t ${isMe ? 'border-teal-500' : 'border-sand-200'} pt-1.5`}>
                          <Paperclip className="w-3 h-3" />
                          {msg.resourceTitle}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={chatEndRef} />
          </div>
          <div className="p-3 border-t border-sand-100 flex items-center gap-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendChat()}
              placeholder="Type a message to the care team..."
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
      )}

      {/* Private Messages */}
      {subTab === 'private' && (
        <div className="bg-white rounded-2xl shadow-card border border-sand-200/50 flex flex-col h-[60vh]">
          {!privateRecipient ? (
            <div className="flex flex-1 flex-col">
              <div className="px-5 py-3 border-b border-sand-100">
                <span className="text-sm font-semibold text-sand-900">Private Messages</span>
              </div>
              <div className="flex-1 overflow-y-auto scrollbar-thin">
                {conversationPartners.length > 0 ? (
                  conversationPartners.map((p) => {
                    const lastMsg = myPMs
                      .filter((m) => m.senderId === p.id || m.recipientId === p.id)
                      .sort((a, b) => b.timestamp.localeCompare(a.timestamp))[0];
                    return (
                      <button
                        key={p.id}
                        onClick={() => setPrivateRecipient(p)}
                        className="w-full flex items-center gap-3 px-5 py-3 hover:bg-sand-50 border-b border-sand-50 text-left transition-colors"
                      >
                        <Avatar professional={p} size="md" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-sand-900">{p.fullName}</p>
                          <p className="text-xs text-sand-500 truncate">{lastMsg.text}</p>
                        </div>
                        <span className="text-[10px] text-sand-400 flex-shrink-0">
                          {new Date(lastMsg.timestamp).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                        </span>
                      </button>
                    );
                  })
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
                    <Mail className="w-10 h-10 text-sand-300 mb-3" />
                    <p className="text-sm text-sand-400 mb-4">No conversations yet.</p>
                    <p className="text-xs text-sand-400">Start a new private message below.</p>
                  </div>
                )}
              </div>
              <div className="p-3 border-t border-sand-100">
                <p className="text-xs font-medium text-sand-500 mb-2">Start a new conversation:</p>
                <div className="flex flex-wrap gap-2">
                  {availableForPM.slice(0, 6).map((p) => (
                    <button
                      key={p.id}
                      onClick={() => setPrivateRecipient(p)}
                      className="flex items-center gap-2 bg-sand-50 hover:bg-sand-100 rounded-lg px-3 py-1.5 transition-colors"
                    >
                      <Avatar professional={p} size="xs" />
                      <span className="text-xs text-sand-700">{p.fullName}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col flex-1">
              <div className="px-4 py-3 border-b border-sand-100 flex items-center gap-2">
                <button
                  onClick={() => setPrivateRecipient(null)}
                  className="p-1.5 rounded-lg hover:bg-sand-100 text-sand-600"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <Avatar professional={privateRecipient} size="sm" />
                <div>
                  <p className="text-sm font-semibold text-sand-900">{privateRecipient.fullName}</p>
                  <p className="text-[11px] text-sand-500">{privateRecipient.role}</p>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto scrollbar-thin p-4 space-y-3">
                {currentPMs.map((msg) => {
                  const isMe = msg.senderId === profile?.id;
                  return (
                    <div key={msg.id} className={`flex ${isMe ? 'justify-end' : ''}`}>
                      <div className={`max-w-[75%] rounded-2xl px-3.5 py-2.5 text-sm ${isMe ? 'bg-teal-600 text-white' : 'bg-sand-100 text-sand-800'}`}>
                        <p className="leading-relaxed">{msg.text}</p>
                        <p className={`text-[10px] mt-1 ${isMe ? 'text-teal-200' : 'text-sand-400'}`}>
                          {new Date(msg.timestamp).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} {'\u00b7'} {new Date(msg.timestamp).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                  );
                })}
                {currentPMs.length === 0 && (
                  <div className="text-center py-8">
                    <p className="text-sm text-sand-400">No messages yet. Say hello!</p>
                  </div>
                )}
                <div ref={pmEndRef} />
              </div>
              <div className="p-3 border-t border-sand-100 flex items-center gap-2">
                <input
                  type="text"
                  value={privateInput}
                  onChange={(e) => setPrivateInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && sendPM()}
                  placeholder={`Message ${privateRecipient.fullName}...`}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-sand-300 bg-sand-50 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 focus:border-teal-400 transition-all placeholder:text-sand-400"
                />
                <button
                  onClick={sendPM}
                  className="w-10 h-10 bg-teal-600 hover:bg-teal-700 text-white rounded-xl flex items-center justify-center transition-colors flex-shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Professional detail modal */}
      <Modal open={!!selectedProf} onClose={() => setSelectedProf(null)} title="Professional Profile">
        {selectedProf && (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <Avatar professional={selectedProf} size="xl" />
              <div>
                <h3 className="font-display font-bold text-lg text-sand-900">{selectedProf.fullName}</h3>
                <p className="text-teal-600 font-medium text-sm">{selectedProf.role}</p>
              </div>
            </div>
            <p className="text-sm text-sand-700 leading-relaxed">{selectedProf.bio}</p>
            <div className="grid grid-cols-1 gap-2 text-sm">
              <div><span className="font-medium text-sand-500">Qualifications: </span><span className="text-sand-700">{selectedProf.qualifications}</span></div>
              <div><span className="font-medium text-sand-500">Experience: </span><span className="text-sand-700">{selectedProf.experience}</span></div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function roleInSupport(p: Professional, child: Child): string {
  const roleMap: Record<string, string> = {
    'Special Needs Teacher': `Coordinates ${child.firstName}'s overall learning plan, daily routines, and developmental goal tracking.`,
    'Occupational Therapist': `Supports ${child.firstName}'s sensory regulation, fine motor development, and daily living skills.`,
    'Speech Therapist': `Helps ${child.firstName} develop communication skills, expressive language, and social communication.`,
    'Physiotherapist': `Works on ${child.firstName}'s gross motor development, strength, balance, and mobility.`,
    'Pediatrician': `Provides medical oversight and coordinates diagnoses and referrals for ${child.firstName}.`,
    'Child Psychologist': `Supports ${child.firstName}'s emotional regulation, behavioural strategies, and family wellbeing.`,
    'Music Therapist': `Uses music to help ${child.firstName} express emotions, build social engagement, and regulate sensory input.`,
  };
  return roleMap[p.role] || `Provides specialist support for ${child.firstName}.`;
}

function SubTabBtn({ active, onClick, icon: Icon, label }: { active: boolean; onClick: () => void; icon: typeof Users; label: string }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
        active ? 'bg-teal-500 text-white shadow-sm' : 'text-sand-600 hover:text-teal-600'
      }`}
    >
      <Icon className="w-3.5 h-3.5" />
      {label}
    </button>
  );
}
