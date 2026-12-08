import React from 'react';

interface IconProps {
  className?: string;
}

export const GruvboxLogoMark: React.FC<IconProps> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <rect x="2" y="2" width="28" height="28" rx="4" fill="var(--gb-bg1)" stroke="var(--gb-orange)" strokeWidth="2" />
    <path d="M9 12L14 16L9 20" stroke="var(--gb-yellow)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M16 20H23" stroke="var(--gb-green)" strokeWidth="2.4" strokeLinecap="round" />
    <circle cx="23" cy="10" r="2.2" fill="var(--gb-aqua)" />
  </svg>
);

export const TreeTopologyIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M12 6V12M12 12L6 18M12 12L18 18" stroke="var(--gb-aqua)" strokeWidth="2" strokeLinecap="round" />
    <circle cx="12" cy="5" r="2.5" fill="var(--gb-bg0)" stroke="var(--gb-orange)" strokeWidth="2" />
    <circle cx="6" cy="18.5" r="2.5" fill="var(--gb-bg0)" stroke="var(--gb-green)" strokeWidth="2" />
    <circle cx="18" cy="18.5" r="2.5" fill="var(--gb-bg0)" stroke="var(--gb-green)" strokeWidth="2" />
  </svg>
);

export const DijkstraGraphIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M5 12L12 5L19 12L12 19L5 12Z" stroke="var(--gb-blue)" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M5 12L19 12" stroke="var(--gb-yellow)" strokeWidth="1.8" strokeDasharray="2 2" />
    <circle cx="5" cy="12" r="2.4" fill="var(--gb-green)" />
    <circle cx="12" cy="5" r="2.4" fill="var(--gb-bg0)" stroke="var(--gb-blue)" strokeWidth="2" />
    <circle cx="12" cy="19" r="2.4" fill="var(--gb-bg0)" stroke="var(--gb-blue)" strokeWidth="2" />
    <circle cx="19" cy="12" r="2.4" fill="var(--gb-orange)" />
  </svg>
);

export const PatrolGuardIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 3L19 6V11.5C19 15.9 16 19.8 12 21C8 19.8 5 15.9 5 11.5V6L12 3Z"
      fill="var(--gb-bg1)"
      stroke="var(--gb-red)"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path d="M9.5 11.5L11.5 13.5L15 9.5" stroke="var(--gb-yellow)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const ArtifactGemIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <polygon
      points="12,3 20,9 12,21 4,9"
      fill="var(--gb-bg1)"
      stroke="var(--gb-yellow)"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path d="M4 9H20M12 3L8.5 9L12 21L15.5 9L12 3Z" stroke="var(--gb-orange)" strokeWidth="1.5" strokeLinejoin="round" />
  </svg>
);

export const ExplorerAgentIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="4" y="4" width="16" height="16" rx="3" fill="var(--gb-bg1)" stroke="var(--gb-green)" strokeWidth="2" />
    <circle cx="9.5" cy="10.5" r="1.4" fill="var(--gb-fg0)" />
    <circle cx="14.5" cy="10.5" r="1.4" fill="var(--gb-fg0)" />
    <path d="M9 15H15" stroke="var(--gb-aqua)" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const ScrollBookIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M4 5.5C4 4.7 4.7 4 5.5 4H12V20H5.5C4.7 20 4 19.3 4 18.5V5.5Z" stroke="var(--gb-purple)" strokeWidth="2" />
    <path d="M20 5.5C20 4.7 19.3 4 18.5 4H12V20H18.5C19.3 20 20 19.3 20 18.5V5.5Z" stroke="var(--gb-blue)" strokeWidth="2" />
    <path d="M7 8.5H9.5M7 12H9.5M14.5 8.5H17M14.5 12H17" stroke="var(--gb-yellow)" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const SunThemeIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="4.2" stroke="currentColor" strokeWidth="2" />
    <path
      d="M12 2.5V4.5M12 19.5V21.5M4.5 12H2.5M21.5 12H19.5M5.3 5.3L6.7 6.7M17.3 17.3L18.7 18.7M18.7 5.3L17.3 6.7M6.7 17.3L5.3 18.7"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);

export const MoonThemeIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M20 14.2A8 8 0 0 1 9.8 4 8.2 8.2 0 1 0 20 14.2Z"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const GameExplorerSprite: React.FC<IconProps> = ({ className = 'w-8 h-8' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    {/* Backpack */}
    <rect x="4" y="13" width="5" height="10" rx="2" fill="#b57614" stroke="#1d2021" strokeWidth="1.6" />
    {/* Hood & Cape */}
    <path
      d="M8 13C8 8 11.5 5 16 5C20.5 5 24 8 24 13V25C24 26.1 23.1 27 22 27H10C8.9 27 8 26.1 8 25V13Z"
      fill="#79740e"
      stroke="#1d2021"
      strokeWidth="1.8"
    />
    {/* Face Visor */}
    <rect x="10.5" y="10.5" width="11" height="7" rx="2.5" fill="#fbf1c7" stroke="#1d2021" strokeWidth="1.5" />
    {/* Eyes */}
    <circle cx="13.8" cy="14" r="1.4" fill="#1d2021" />
    <circle cx="18.2" cy="14" r="1.4" fill="#1d2021" />
    {/* Explorer Belt & Buckle */}
    <rect x="8.5" y="20" width="15" height="3" fill="#3c3836" />
    <rect x="14.2" y="19.6" width="3.6" height="3.8" rx="0.6" fill="#fabd2f" stroke="#1d2021" strokeWidth="1" />
    {/* Torch / Lantern */}
    <circle cx="25.5" cy="18.5" r="2.6" fill="#fabd2f" stroke="#af3a03" strokeWidth="1.4" />
  </svg>
);

export const GameEnemySprite: React.FC<IconProps> = ({ className = 'w-8 h-8' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    {/* Horns */}
    <path d="M9 10L6 5L12 8" fill="#fabd2f" stroke="#1d2021" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M23 10L26 5L20 8" fill="#fabd2f" stroke="#1d2021" strokeWidth="1.5" strokeLinejoin="round" />
    {/* Body */}
    <rect x="7" y="8" width="18" height="18" rx="4" fill="#cc241d" stroke="#1d2021" strokeWidth="1.8" />
    {/* Angry Brow */}
    <path d="M10.5 13L14.5 14.8M21.5 13L17.5 14.8" stroke="#1d2021" strokeWidth="1.8" strokeLinecap="round" />
    {/* Glowing Eyes */}
    <circle cx="12.5" cy="16" r="1.5" fill="#fbf1c7" />
    <circle cx="19.5" cy="16" r="1.5" fill="#fbf1c7" />
    {/* Fangs */}
    <path d="M11.5 21H20.5" stroke="#1d2021" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M13 21L14 19L15 21M17 21L18 19L19 21" fill="#fbf1c7" />
    {/* Sword */}
    <path d="M26 11L29 8M25 14L28 19" stroke="#d5c4a1" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const GamePatrolSprite: React.FC<IconProps> = ({ className = 'w-8 h-8' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    {/* Knight Helmet */}
    <path
      d="M9 12C9 7.6 12.1 4.5 16 4.5C19.9 4.5 23 7.6 23 12V25C23 26.1 22.1 27 21 27H11C9.9 27 9 26.1 9 25V12Z"
      fill="#8f3f71"
      stroke="#1d2021"
      strokeWidth="1.8"
    />
    {/* Plume */}
    <path d="M16 4.5C16 2.5 19 2 20.5 3.5" stroke="#fe8019" strokeWidth="2.2" strokeLinecap="round" />
    {/* Armor Visor Slit */}
    <rect x="11" y="11.5" width="10" height="4" rx="1" fill="#1d2021" />
    <circle cx="13.5" cy="13.5" r="1" fill="#fe8019" />
    <circle cx="18.5" cy="13.5" r="1" fill="#fe8019" />
    {/* Spear */}
    <path d="M26.5 6V26" stroke="#d5c4a1" strokeWidth="2" strokeLinecap="round" />
    <path d="M26.5 4L24.5 8H28.5L26.5 4Z" fill="#fabd2f" stroke="#1d2021" strokeWidth="1" />
  </svg>
);

export const GameCoinSprite: React.FC<IconProps> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    {/* Outer Coin Rim */}
    <circle cx="16" cy="16" r="11" fill="#fabd2f" stroke="#af3a03" strokeWidth="2" />
    {/* Inner Stamped Ring */}
    <circle cx="16" cy="16" r="7.5" fill="#d79921" stroke="#fbf1c7" strokeWidth="1.2" strokeOpacity="0.8" />
    {/* Gem / Star Emblem */}
    <path d="M16 10.5L18.2 15.8L16 21.5L13.8 15.8L16 10.5Z" fill="#fbf1c7" />
  </svg>
);

export const GameExitPortalSprite: React.FC<IconProps> = ({ className = 'w-8 h-8' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path
      d="M7 27V13C7 8 11 4.5 16 4.5C21 4.5 25 8 25 13V27H7Z"
      fill="#427b58"
      stroke="#1d2021"
      strokeWidth="1.8"
    />
    <path
      d="M10.5 27V14C10.5 10.8 13 8.5 16 8.5C19 8.5 21.5 10.8 21.5 14V27"
      fill="#8ec07c"
      stroke="#fbf1c7"
      strokeWidth="1.3"
    />
    <circle cx="18.8" cy="18.5" r="1.4" fill="#1d2021" />
  </svg>
);

