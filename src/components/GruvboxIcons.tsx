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
