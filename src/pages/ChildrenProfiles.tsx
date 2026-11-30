import { useState } from 'react';
import { Search, ArrowRight, TrendingUp, Heart, Filter } from 'lucide-react';
import { useData } from '@/store/DataContext';
import { useAuth } from '@/store/AuthContext';
import { Avatar } from '@/components/Avatar';
import { Badge } from '@/components/Badge';

interface ChildrenProfilesProps {
  onOpenChild: (childId: string) => void;
}

export function ChildrenProfiles({ onOpenChild }: ChildrenProfilesProps) {
  const { children, getProfessional } = useData();
  const { profile } = useAuth();
  const [search, setSearch] = useState('');
  const [mineOnly, setMineOnly] = useState(false);

  const me = profile?.id;

  const filtered = children.filter((c) => {
    if (mineOnly && me && !c.careTeamIds.includes(me)) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        c.firstName.toLowerCase().includes(q) ||
        c.primaryNeeds.toLowerCase().includes(q) ||
        c.confirmedDiagnoses.some((d) => d.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display font-bold text-2xl text-sand-900 mb-1">Children's Profiles</h1>
          <p className="text-sm text-sand-500">Select a child to view their detailed profile and care team activity.</p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-sand-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, diagnosis, or support need..."
            className="w-full pl-11 pr-4 py-3 rounded-xl border border-sand-200 bg-white text-sm text-sand-900 focus:outline-none focus:ring-2 focus:ring-teal-400 focus:border-teal-400 transition-all shadow-soft placeholder:text-sand-400"
          />
        </div>
        <button
          onClick={() => setMineOnly(!mineOnly)}
          className={`flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
            mineOnly
              ? 'bg-teal-500 text-white shadow-soft'
              : 'bg-white border border-sand-200 text-sand-600 hover:bg-sand-50 shadow-soft'
          }`}
        >
          <Filter className="w-4 h-4" />
          {mineOnly ? 'My team only' : 'All children'}
        </button>
      </div>

      <p className="text-xs text-sand-400">{filtered.length} {filtered.length === 1 ? 'child' : 'children'}</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((child) => {
          const team = child.careTeamIds.map((id) => getProfessional(id)).filter(Boolean);
          const onTeam = me ? child.careTeamIds.includes(me) : false;
          return (
            <button
              key={child.id}
              onClick={() => onOpenChild(child.id)}
              className="group bg-white rounded-2xl shadow-card hover:shadow-float border border-sand-200/50 p-5 text-left transition-all hover:-translate-y-0.5"
            >
              <div className="flex items-start gap-3 mb-4">
                <Avatar emoji={child.avatarEmoji} color={child.avatarColor} size="lg" />
                <div className="flex-1 min-w-0">
                  <h3 className="font-display font-bold text-lg text-sand-900">{child.firstName}</h3>
                  <p className="text-sm text-sand-500">Age {child.age}</p>
                </div>
                {onTeam && (
                  <Badge color="teal">
                    <Heart className="w-3 h-3" />
                    My team
                  </Badge>
                )}
                <ArrowRight className="w-4 h-4 text-sand-300 group-hover:text-teal-500 group-hover:translate-x-0.5 transition-all" />
              </div>
              <p className="text-sm text-sand-600 line-clamp-2 mb-3 leading-relaxed">{child.primaryNeeds}</p>
              <div className="flex flex-wrap gap-1.5 mb-4">
                {child.confirmedDiagnoses.slice(0, 2).map((d) => (
                  <Badge key={d} color="teal">{d}</Badge>
                ))}
                {child.confirmedDiagnoses.length > 2 && (
                  <Badge color="sand">+{child.confirmedDiagnoses.length - 2}</Badge>
                )}
              </div>
              <div className="flex items-center justify-between">
                <div className="flex -space-x-1.5">
                  {team.slice(0, 4).map((p) => (
                    <div key={p!.id} className="ring-2 ring-white rounded-full">
                      <Avatar professional={p!} size="xs" title={p!.fullName} />
                    </div>
                  ))}
                  {team.length > 4 && (
                    <div className="w-6 h-6 rounded-full bg-sand-200 text-sand-600 text-[10px] font-semibold flex items-center justify-center ring-2 ring-white">
                      +{team.length - 4}
                    </div>
                  )}
                  {team.length === 0 && (
                    <span className="text-xs text-sand-400">No team members yet</span>
                  )}
                </div>
                <Badge color="sand">
                  <TrendingUp className="w-3 h-3" />
                  {team.length} on team
                </Badge>
              </div>
            </button>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-16">
          <Heart className="w-10 h-10 text-sand-300 mx-auto mb-3" />
          <p className="text-sand-400 text-sm">No children match your search.</p>
        </div>
      )}
    </div>
  );
}
