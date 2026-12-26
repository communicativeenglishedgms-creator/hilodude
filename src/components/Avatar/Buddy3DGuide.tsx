import React from 'react';
import type { AvatarActivity, AvatarEmotion, BuddyId } from '@/src/types';
import { BuddyAvatar } from '@/src/components/Avatar/BuddyAvatar';
import { useAppStore } from '@/src/store/useAppStore';

export type BuddyExpression =
  | 'normal'
  | 'happy'
  | 'explaining'
  | 'thinking'
  | 'surprised'
  | 'celebrate'
  | 'encourage'
  | 'clapping'
  | 'waving'
  | 'pointing'
  | 'watching'
  | 'cover_eyes';

interface Buddy3DGuideProps {
  expression?: BuddyExpression;
  speaking?: boolean;
  lookX?: number;
  peekPin?: boolean;
  errorShake?: boolean;
  successJump?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  label?: string;
  buddyId?: BuddyId;
}

/**
 * Unified buddy renderer: ALWAYS renders the learner's chosen buddy character (`user.buddyId`)
 * so the old dark default guide never appears anywhere in the app.
 */
export const Buddy3DGuide: React.FC<Buddy3DGuideProps> = ({
  expression = 'normal',
  speaking = false,
  lookX,
  peekPin = false,
  errorShake = false,
  successJump = false,
  size = 'md',
  className = '',
  label,
  buddyId,
}) => {
  const userBuddyId = useAppStore((s) => s.user?.buddyId);
  const customBuddies = useAppStore((s) => s.settings.customBuddies);
  const accessory = useAppStore((s) => s.prefs?.buddyAccessory);

  const resolvedId: BuddyId = buddyId || userBuddyId || 'balu';

  const emotionMap: Record<BuddyExpression, AvatarEmotion> = {
    normal: 'neutral',
    happy: 'happy',
    explaining: 'encouraging',
    thinking: 'thoughtful',
    surprised: 'surprised',
    celebrate: 'happy',
    encourage: 'encouraging',
    clapping: 'happy',
    waving: 'happy',
    pointing: 'interested',
    watching: 'interested',
    cover_eyes: 'neutral',
  };

  const activity: AvatarActivity = speaking
    ? 'speaking'
    : expression === 'thinking'
      ? 'thinking'
      : expression === 'watching'
        ? 'listening'
        : 'idle';

  return (
    <div role="img" aria-label={label || 'Your English learning buddy'} className={`inline-flex items-center justify-center ${className}`}>
      <BuddyAvatar
        buddyId={resolvedId}
        size={size}
        emotion={emotionMap[expression]}
        activity={activity}
        accessory={accessory}
        customBuddies={customBuddies}
        speaking={speaking}
        lookX={expression === 'watching' ? lookX : undefined}
        coverEyes={expression === 'cover_eyes'}
        peekPin={peekPin}
        errorShake={errorShake}
        successJump={successJump}
        forceWave={expression === 'waving'}
      />
    </div>
  );
};
