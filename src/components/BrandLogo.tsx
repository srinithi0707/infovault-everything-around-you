import { BRAND_LOGO_URL } from '../lib/defaults';

interface BrandLogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
}

export function BrandLogo({
  variant = 'light',
  size = 'md',
  showWordmark = true,
}: BrandLogoProps) {
  const iconSizes = {
    sm: 'w-10 h-10 sm:w-11 sm:h-11 rounded-xl',
    md: 'w-12 h-12 rounded-xl',
    lg: 'w-16 h-16 rounded-2xl',
  };

  const wordmarkSizes = {
    sm: 'text-lg sm:text-xl',
    md: 'text-xl',
    lg: 'text-2xl',
  };

  return (
    <span className="inline-flex items-center gap-2.5 sm:gap-3 shrink-0 select-none">
      <span
        className={`${iconSizes[size]} overflow-hidden bg-white border ${
          variant === 'dark' ? 'border-white/15' : 'border-[#E5E5E7]'
        } flex items-center justify-center shrink-0 p-1 shadow-xs`}
      >
        <img
          src={BRAND_LOGO_URL}
          alt="InfoVault official logo"
          width={64}
          height={64}
          decoding="async"
          className="w-full h-full object-contain"
          referrerPolicy="no-referrer"
        />
      </span>
      {showWordmark && (
        <span className={`font-display font-extrabold tracking-tight ${wordmarkSizes[size]} leading-none whitespace-nowrap`}>
          <span className="text-[#FF6B00]">INFO</span>
          <span className={variant === 'dark' ? 'text-white' : 'text-[#0D0D0D]'}>
            VAULT
          </span>
        </span>
      )}
    </span>
  );
}
