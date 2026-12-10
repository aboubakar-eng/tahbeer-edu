
import React from 'react';

export function BaraaLogo({
  className = "h-12 w-12",
  tealColor = "#225867",
  goldColor = "#D8962D",
}: {
  className?: string;
  tealColor?: string;
  goldColor?: string;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 300 300"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* 1. Golden Cross (Left Arm Intersecting) */}
      <g fill={goldColor}>
        {/* Top-Left to Bottom-Right Gold Arm */}
        <path d="M 60 96 L 146 182 L 164 164 L 78 78 Z" />
        {/* Bottom-Left to Top-Right Gold Arm */}
        <path d="M 88 194 L 164 118 L 146 100 L 70 176 Z" />
      </g>

      {/* 2. Main Dark Teal Rehal Structure & Kufic Typography */}
      <g fill={tealColor}>
        {/* Main Rehal Diagonal (Top-Left to Bottom-Right, bending down into right Alef pillar) */}
        <path d="M 76 16 L 218 158 L 218 250 L 198 250 L 198 168 L 96 16 Z" />

        {/* Crossing Rehal Diagonal (Top-Right to Bottom-Left) */}
        <path d="M 246 16 L 162 100 L 178 116 L 262 32 Z" />

        {/* Kufic Geometric Arabic Calligraphy: "البراء" */}
        {/* Alef (Right pillar, integrated into Rehal) */}
        <rect x="198" y="178" width="20" height="72" />

        {/* Lam */}
        <rect x="168" y="178" width="20" height="72" />

        {/* Baa */}
        <rect x="138" y="198" width="20" height="52" />
        {/* Baa Square Dot */}
        <rect x="138" y="262" width="16" height="16" />

        {/* Raa (Extends lower down) */}
        <path d="M 108 178 H 128 V 290 H 96 V 270 H 108 Z" />

        {/* Alef (Left) */}
        <rect x="76" y="178" width="20" height="72" />

        {/* Hamza (Kufic Style on the left) */}
        <path d="M 24 212 H 66 V 228 H 40 V 236 H 66 V 250 H 24 Z" />

        {/* Horizontal Baseline connecting the letters */}
        <rect x="76" y="236" width="142" height="14" />
      </g>
    </svg>
  );
}

export function BrandBadge() {
  return (
    <div className="flex items-center justify-center gap-2.5 my-4 pointer-events-none select-none">
      <div className="h-[1px] w-14 bg-gradient-to-l from-[#AE8E6F]/40 to-transparent" />
      <svg
        className="w-5 h-5"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M12 2 L22 12 L12 22 L2 12 Z"
          stroke="#304B68"
          strokeWidth="1.5"
        />
        <rect
          x="7"
          y="7"
          width="10"
          height="10"
          stroke="#304B68"
          strokeWidth="1"
          transform="rotate(45 12 12)"
        />
      </svg>
      <svg
        className="w-5 h-5 animate-pulse"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M12 2 L22 12 L12 22 L2 12 Z"
          stroke="#D9952C"
          strokeWidth="1.8"
        />
        <rect
          x="7"
          y="7"
          width="10"
          height="10"
          stroke="#D9952C"
          strokeWidth="1.2"
          transform="rotate(45 12 12)"
        />
      </svg>
      <svg
        className="w-5 h-5"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M12 2 L22 12 L12 22 L2 12 Z"
          stroke="#397767"
          strokeWidth="1.5"
        />
        <rect
          x="7"
          y="7"
          width="10"
          height="10"
          stroke="#397767"
          strokeWidth="1"
          transform="rotate(45 12 12)"
        />
      </svg>
      <div className="h-[1px] w-14 bg-gradient-to-r from-[#AE8E6F]/40 to-transparent" />
    </div>
  );
}

export function ComplexLogo({
  className = "w-10 h-10",
  fallbackClassName = "w-8 h-8",
  alt = "شعار المجمع",
}: {
  className?: string;
  fallbackClassName?: string;
  alt?: string;
}) {
  const [storedLogo, setStoredLogo] = React.useState<string>(() => {
    return typeof window !== 'undefined' ? (localStorage.getItem('sms_site_logo') || '') : '';
  });

  React.useEffect(() => {
    const handleStorage = () => {
      setStoredLogo(localStorage.getItem('sms_site_logo') || '');
    };
    window.addEventListener('storage', handleStorage);
    window.addEventListener('sms-settings-updated', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('sms-settings-updated', handleStorage);
    };
  }, []);

  if (storedLogo) {
    return (
      <img
        src={storedLogo}
        alt={alt}
        className={`${className} object-contain shrink-0`}
        onError={(e) => {
          e.currentTarget.style.display = 'none';
        }}
      />
    );
  }

  return <BaraaLogo className={`${fallbackClassName} shrink-0`} />;
}

