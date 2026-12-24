import { AnimalType, BonusId, ItemType, UpgradeId } from '../game/types';

export function CoinIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <circle cx="16" cy="16" r="13" fill="#FACC15" stroke="#854D0E" strokeWidth="2.4" />
      <circle cx="16" cy="16" r="9.2" fill="#FDE047" stroke="#CA8A04" strokeWidth="1.6" />
      <path d="M16 9.5v13M13 13c0-1.6 1.3-2.5 3-2.5s3 .9 3 2.4c0 3-6 2.1-6 5.2 0 1.5 1.3 2.4 3 2.4s3-.9 3-2.5" stroke="#92400E" strokeWidth="2.2" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function TruckSvgIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 28" className={className} aria-hidden="true">
      <rect x="2" y="5" width="21" height="14" rx="2" fill="#B46E32" stroke="#45230A" strokeWidth="2" />
      <path d="M22 19V7h7l5 6 4 1.5V19z" fill="#E03E2D" stroke="#4A120C" strokeWidth="2" strokeLinejoin="round" />
      <path d="M25 9h3.5l3 3.8H25z" fill="#BCEEFF" stroke="#244B63" strokeWidth="1.2" />
      <circle cx="10" cy="21" r="4.5" fill="#2A2623" stroke="#111" strokeWidth="1.5" />
      <circle cx="10" cy="21" r="2" fill="#D4CCC2" />
      <circle cx="31" cy="21" r="4.5" fill="#2A2623" stroke="#111" strokeWidth="1.5" />
      <circle cx="31" cy="21" r="2" fill="#D4CCC2" />
    </svg>
  );
}

export function AnimalSvgIcon({ type, className = 'w-8 h-8' }: { type: AnimalType; className?: string }) {
  switch (type) {
    case 'chicken':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <path d="M13 27l-2 5M21 27l2 5" stroke="#E07A16" strokeWidth="2.6" strokeLinecap="round" />
          <ellipse cx="17" cy="21" rx="10" ry="8.5" fill="#FFF4D8" stroke="#4A2E14" strokeWidth="2" />
          <path d="M7 18l-4-5 3 8z" fill="#F3DEB0" stroke="#4A2E14" strokeWidth="1.6" />
          <circle cx="24" cy="12.5" r="6" fill="#FFFDF5" stroke="#4A2E14" strokeWidth="2" />
          <path d="M21 6.5c0-2 2.5-3 3.5-1.2 1-1.8 3.5-.8 3.5 1.2z" fill="#E63946" stroke="#5A151B" strokeWidth="1.3" />
          <path d="M29.5 12l4.5 1.8-4.5 1.8z" fill="#FF9F1C" stroke="#5E3500" strokeWidth="1.2" />
          <circle cx="25.5" cy="11.5" r="1.4" fill="#1E140B" />
        </svg>
      );
    case 'pig':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <rect x="10" y="24" width="4" height="7" rx="1.5" fill="#EA8FA0" stroke="#5A2830" strokeWidth="1.6" />
          <rect x="21" y="24" width="4" height="7" rx="1.5" fill="#EA8FA0" stroke="#5A2830" strokeWidth="1.6" />
          <ellipse cx="17" cy="20" rx="11.5" ry="9" fill="#FBB4C0" stroke="#5A2830" strokeWidth="2" />
          <path d="M9 12l-3-6 7 4zM24 12l4-6-1 8z" fill="#EE8D9E" stroke="#5A2830" strokeWidth="1.6" />
          <ellipse cx="22" cy="19.5" rx="5" ry="3.8" fill="#FFD3DC" stroke="#5A2830" strokeWidth="1.5" />
          <circle cx="20.5" cy="19.5" r="1.1" fill="#6E2D36" />
          <circle cx="23.8" cy="19.5" r="1.1" fill="#6E2D36" />
          <circle cx="15" cy="15.5" r="1.5" fill="#231417" />
        </svg>
      );
    case 'cow':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <path d="M9 8L6 3l6 4zM27 8l3-5-6 4z" fill="#EAD29B" stroke="#3A281A" strokeWidth="1.6" />
          <rect x="7" y="9" width="22" height="19" rx="8" fill="#FFFFFF" stroke="#33251D" strokeWidth="2" />
          <circle cx="12" cy="14" r="4" fill="#3B2B23" />
          <rect x="9" y="19" width="18" height="10" rx="5" fill="#F8B6C4" stroke="#33251D" strokeWidth="1.8" />
          <circle cx="14.5" cy="24" r="1.5" fill="#5B2D35" />
          <circle cx="21.5" cy="24" r="1.5" fill="#5B2D35" />
          <circle cx="13.5" cy="15" r="1.7" fill="#1C1410" />
          <circle cx="22.5" cy="15" r="1.7" fill="#1C1410" />
        </svg>
      );
    case 'ostrich':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <path d="M14 23l-1 9M20 23l1 9" stroke="#E49B8C" strokeWidth="2.8" strokeLinecap="round" />
          <ellipse cx="15" cy="22" rx="9" ry="6.5" fill="#2F2B2C" stroke="#141111" strokeWidth="1.8" />
          <ellipse cx="13" cy="22" rx="5" ry="3.5" fill="#FAF6EE" />
          <path d="M19 19q4-6 2-12" stroke="#F0AAA0" strokeWidth="5" fill="none" strokeLinecap="round" />
          <circle cx="22" cy="7.5" r="4.5" fill="#F0AAA0" stroke="#3B2320" strokeWidth="1.6" />
          <path d="M26 6.5l5 1.5-5 1.5z" fill="#FFBC42" stroke="#5A3600" strokeWidth="1.2" />
          <circle cx="23.2" cy="7" r="1.2" fill="#1A120E" />
        </svg>
      );
    case 'cat':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <path d="M9 12l-1-7 7 5zM27 12l1-7-7 5z" fill="#F9AE57" stroke="#4A2C16" strokeWidth="1.8" />
          <circle cx="18" cy="19" r="11" fill="#F9B05C" stroke="#4A2C16" strokeWidth="2" />
          <path d="M15 9l1 4M21 9l-1 4" stroke="#B45E18" strokeWidth="2" strokeLinecap="round" />
          <circle cx="14" cy="18" r="2" fill="#15803D" />
          <circle cx="22" cy="18" r="2" fill="#15803D" />
          <path d="M16 22l2 2 2-2z" fill="#E65C71" />
          <path d="M6 21l7 1M23 22l7-1M6 24l7-1M23 23l7 1" stroke="#4A2C16" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );
    case 'dog':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <ellipse cx="7" cy="18" rx="4.5" ry="7.5" transform="rotate(14 7 18)" fill="#6E3E1F" stroke="#3B2314" strokeWidth="1.8" />
          <ellipse cx="29" cy="18" rx="4.5" ry="7.5" transform="rotate(-14 29 18)" fill="#6E3E1F" stroke="#3B2314" strokeWidth="1.8" />
          <circle cx="18" cy="18" r="10.5" fill="#D4925A" stroke="#3B2314" strokeWidth="2" />
          <ellipse cx="18" cy="22.5" rx="6.5" ry="4.8" fill="#F7D9B8" stroke="#3B2314" strokeWidth="1.5" />
          <circle cx="18" cy="20.5" r="2.2" fill="#23160E" />
          <circle cx="14" cy="15.5" r="1.8" fill="#1D120C" />
          <circle cx="22" cy="15.5" r="1.8" fill="#1D120C" />
          <rect x="11" y="27.5" width="14" height="3.5" rx="1.5" fill="#DC2626" />
        </svg>
      );
  }
}

export function ItemSvgIcon({ type, className = 'w-7 h-7' }: { type: ItemType; className?: string }) {
  switch (type) {
    case 'egg':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <ellipse cx="16" cy="17" rx="9" ry="11.5" fill="#FFF7E6" stroke="#5A391A" strokeWidth="2" />
          <ellipse cx="12.5" cy="12" rx="2.3" ry="4.2" transform="rotate(18 12.5 12)" fill="#FFFFFF" />
        </svg>
      );
    case 'powder':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="7" y="9" width="18" height="17" rx="4" fill="#FFF3C4" stroke="#5A391A" strokeWidth="2" />
          <rect x="7" y="15" width="18" height="5" fill="#EAB308" />
          <rect x="10" y="5" width="12" height="5" rx="2" fill="#A16207" stroke="#45230A" strokeWidth="1.6" />
        </svg>
      );
    case 'cake':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="6" y="15" width="20" height="11" rx="3" fill="#F2BE7D" stroke="#523113" strokeWidth="2" />
          <ellipse cx="16" cy="14" rx="11" ry="5.5" fill="#FF9AB8" stroke="#523113" strokeWidth="2" />
          <circle cx="16" cy="7.5" r="3.8" fill="#E11D48" stroke="#5A0B1E" strokeWidth="1.6" />
        </svg>
      );
    case 'meat':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <ellipse cx="16" cy="16" rx="11.5" ry="8.5" transform="rotate(-12 16 16)" fill="#C93A3A" stroke="#4C1414" strokeWidth="2" />
          <ellipse cx="16" cy="16" rx="8.5" ry="5.8" transform="rotate(-12 16 16)" fill="#F7CECE" />
          <ellipse cx="15" cy="16" rx="6" ry="3.8" transform="rotate(-12 15 16)" fill="#B82D2D" />
          <circle cx="19" cy="15.5" r="2.6" fill="#FFFDF5" stroke="#4C1414" strokeWidth="1.2" />
        </svg>
      );
    case 'smoked_meat':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <ellipse cx="16" cy="16" rx="12" ry="8.5" transform="rotate(-10 16 16)" fill="#7C2D12" stroke="#361408" strokeWidth="2" />
          <path d="M10 12l2 8M16 11l2 9M22 12l1.5 7" stroke="#FDBA74" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'milk':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="9" y="10" width="14" height="17" rx="3.5" fill="#FFFFFF" stroke="#334155" strokeWidth="2" />
          <rect x="9" y="16" width="14" height="5.5" fill="#38BDF8" />
          <rect x="11" y="5" width="10" height="6" rx="1.5" fill="#F8FAFC" stroke="#334155" strokeWidth="1.8" />
          <rect x="10.5" y="4" width="11" height="3" rx="1" fill="#0284C7" />
        </svg>
      );
    case 'cheese':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M5 23L7 12l18-5 2 16z" fill="#FACC15" stroke="#5A3C07" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="12" cy="18" r="2.3" fill="#CA8A04" />
          <circle cx="21" cy="19" r="1.9" fill="#CA8A04" />
          <circle cx="19" cy="13" r="1.6" fill="#CA8A04" />
        </svg>
      );
    case 'feather':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M7 25Q9 8 25 6Q23 20 9 23z" fill="#FFFBEB" stroke="#475569" strokeWidth="1.8" />
          <path d="M6 26Q15 16 24 7" stroke="#64748B" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </svg>
      );
    case 'fan':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M16 25L4 12a16 16 0 0124 0z" fill="#2DD4BF" stroke="#134E4A" strokeWidth="2" strokeLinejoin="round" />
          <path d="M16 25L8 16a10 10 0 0116 0z" fill="#F43F5E" />
          <circle cx="16" cy="24" r="3.5" fill="#FACC15" stroke="#713F12" strokeWidth="1.5" />
        </svg>
      );
    default: {
      const fill =
        type === 'bear_panda'
          ? '#F3F4F6'
          : type === 'bear_polar'
            ? '#E2E8F0'
            : type === 'bear_grizzly'
              ? '#5B3D28'
              : '#854D27';
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="6" y="7" width="20" height="18" rx="4" fill={fill} stroke="#1E293B" strokeWidth="2" />
          <path d="M11 6v20M16 6v20M21 6v20" stroke="#334155" strokeWidth="2.4" />
          <rect x="5" y="15" width="22" height="3" fill="#475569" />
        </svg>
      );
    }
  }
}

export function BonusSvgIcon({ id, className = 'w-7 h-7' }: { id: BonusId; className?: string }) {
  if (id === 'fertilizer') {
    return (
      <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
        <path d="M16 27V13" stroke="#15803D" strokeWidth="3" strokeLinecap="round" />
        <path d="M16 16c-6 0-9-4-9-9 5 0 9 3 9 9zM16 14c6 0 9-4 9-9-5 0-9 3-9 9z" fill="#4ADE80" stroke="#14532D" strokeWidth="1.8" />
        <ellipse cx="16" cy="27" rx="8" ry="2.5" fill="#92400E" />
      </svg>
    );
  }
  if (id === 'super_feed') {
    return (
      <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
        <path d="M8 10h16l2 17H6z" fill="#F59E0B" stroke="#78350F" strokeWidth="2" strokeLinejoin="round" />
        <path d="M11 10l2-5h6l2 5" fill="#FDE68A" stroke="#78350F" strokeWidth="1.8" />
        <path d="M16 14l1.6 3.2 3.5.5-2.5 2.4.6 3.5-3.2-1.7-3.2 1.7.6-3.5-2.5-2.4 3.5-.5z" fill="#FEF08A" stroke="#92400E" strokeWidth="1" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path d="M21 5a6 6 0 00-7.7 7.7L6 20l5 5 7.3-7.3A6 6 0 0026 10l-3.5 3.5-3-3z" fill="#94A3B8" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="9.5" cy="21.5" r="1.5" fill="#E2E8F0" />
    </svg>
  );
}

export function UpgradeSvgIcon({ id, className = 'w-7 h-7' }: { id: UpgradeId; className?: string }) {
  switch (id) {
    case 'warehouse':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M4 13L16 5l12 8v14H4z" fill="#B83E2F" stroke="#45150F" strokeWidth="2" strokeLinejoin="round" />
          <rect x="11" y="16" width="10" height="11" fill="#5A2C16" stroke="#F7DFB3" strokeWidth="1.5" />
        </svg>
      );
    case 'truck_speed':
    case 'truck_cargo':
      return <TruckSvgIcon className={className} />;
    case 'well':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M16 4C16 4 7 14 7 20a9 9 0 0018 0c0-6-9-16-9-16z" fill="#38BDF8" stroke="#075985" strokeWidth="2" />
          <path d="M12.5 19a4 4 0 003 4" stroke="#E0F2FE" strokeWidth="2" fill="none" strokeLinecap="round" />
        </svg>
      );
    case 'factories':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M4 27V15l7 4v-4l7 4V9h10v18z" fill="#E0A458" stroke="#4A2E14" strokeWidth="2" strokeLinejoin="round" />
          <rect x="20" y="4" width="4" height="6" fill="#64748B" stroke="#1E293B" strokeWidth="1.5" />
        </svg>
      );
  }
}
