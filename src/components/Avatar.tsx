import type { Professional } from '@/types';

interface AvatarProps {
  professional?: Professional;
  color?: string;
  initials?: string;
  emoji?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  onClick?: () => void;
  title?: string;
}

const sizeMap = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-14 h-14 text-base',
  xl: 'w-20 h-20 text-2xl',
};

export function Avatar({
  professional,
  color,
  initials,
  emoji,
  size = 'md',
  onClick,
  title,
}: AvatarProps) {
  const bg = professional?.avatarColor || color || 'bg-teal-500';
  const label = professional?.avatarInitials || initials || '??';
  const sizeClass = sizeMap[size];

  if (emoji) {
    const isImage = emoji.startsWith('/assets/avatars/');
    return (
      <div
        className={`${sizeClass} rounded-full flex items-center justify-center overflow-hidden ${isImage ? 'bg-sand-100' : bg} shadow-soft cursor-default select-none`}
        title={title}
        onClick={onClick}
      >
        {isImage ? (
          <img src={emoji} alt={title || 'Avatar'} className="w-full h-full object-cover" />
        ) : (
          <span className="text-lg">{emoji}</span>
        )}
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-full flex items-center justify-center ${bg} text-white font-semibold shadow-soft select-none ${
        onClick ? 'cursor-pointer hover:ring-2 hover:ring-teal-300 transition-all' : ''
      }`}
      title={title || professional?.fullName}
      onClick={onClick}
    >
      {label}
    </div>
  );
}
