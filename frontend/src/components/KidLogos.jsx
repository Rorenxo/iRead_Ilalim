import React from 'react';

export const PortalLogo = ({ className = '' }) => (
    <svg
        viewBox="0 0 220 220"
        className={className}
        aria-hidden="true"
        role="img"
    >
        <defs>
            <linearGradient id="portalSky" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fff6a8" />
                <stop offset="100%" stopColor="#ffb347" />
            </linearGradient>
            <linearGradient id="portalBook" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="100%" stopColor="#ffe6a3" />
            </linearGradient>
            <linearGradient id="portalCover" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#28c2ff" />
                <stop offset="100%" stopColor="#0a72d8" />
            </linearGradient>
        </defs>

        <circle cx="110" cy="110" r="92" fill="url(#portalSky)" />
        <circle cx="110" cy="110" r="92" fill="none" stroke="#ffffff" strokeWidth="10" />
        <circle cx="110" cy="110" r="78" fill="#ffffff" fillOpacity="0.22" />

        <path
            d="M52 132c15-18 37-28 58-28s43 10 58 28"
            fill="none"
            stroke="#ff8a00"
            strokeWidth="10"
            strokeLinecap="round"
        />

        <path
            d="M62 106c0-16 14-29 30-29 11 0 20 5 27 13 7-8 16-13 27-13 16 0 30 13 30 29v43c0 5-4 9-9 9H71c-5 0-9-4-9-9z"
            fill="url(#portalBook)"
            stroke="#ff8a00"
            strokeWidth="6"
            strokeLinejoin="round"
        />

        <path
            d="M110 86v72"
            stroke="#ffcf5b"
            strokeWidth="5"
            strokeLinecap="round"
        />

        <path
            d="M72 98c8-8 20-12 32-12v56c-12 0-24 4-32 12z"
            fill="url(#portalCover)"
        />
        <path
            d="M148 98c-8-8-20-12-32-12v56c12 0 24 4 32 12z"
            fill="#35d39d"
        />

        <circle cx="86" cy="52" r="16" fill="#ff6b6b" />
        <path d="M82 44h8v16h-8zM78 48h16v8H78z" fill="#ffffff" />

        <circle cx="144" cy="53" r="15" fill="#8b5cf6" />
        <path
            d="M144 43l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"
            fill="#ffffff"
        />

        <g transform="translate(102 120)">
            <circle cx="0" cy="0" r="13" fill="#ffd766" />
            <circle cx="-5" cy="-2" r="2.2" fill="#513100" />
            <circle cx="5" cy="-2" r="2.2" fill="#513100" />
            <path
                d="M-6 5c4 4 8 4 12 0"
                fill="none"
                stroke="#513100"
                strokeWidth="2.8"
                strokeLinecap="round"
            />
        </g>
    </svg>
);

export const StudentBadgeLogo = ({ className = '' }) => (
    <svg
        viewBox="0 0 140 140"
        className={className}
        aria-hidden="true"
        role="img"
    >
        <defs>
            <linearGradient id="studentBg" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ffdf75" />
                <stop offset="100%" stopColor="#ff8c42" />
            </linearGradient>
            <linearGradient id="studentBag" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#4facfe" />
                <stop offset="100%" stopColor="#1462d9" />
            </linearGradient>
        </defs>

        <rect x="10" y="10" width="120" height="120" rx="34" fill="url(#studentBg)" />
        <rect x="10" y="10" width="120" height="120" rx="34" fill="none" stroke="#ffffff" strokeWidth="7" />

        <path
            d="M44 56c0-14 12-26 26-26s26 12 26 26"
            fill="none"
            stroke="#7a3d00"
            strokeWidth="8"
            strokeLinecap="round"
        />
        <path
            d="M36 62c0-9 8-17 17-17h34c9 0 17 8 17 17v39c0 11-9 20-20 20H56c-11 0-20-9-20-20z"
            fill="url(#studentBag)"
            stroke="#0f3d91"
            strokeWidth="6"
            strokeLinejoin="round"
        />
        <rect x="49" y="73" width="42" height="22" rx="11" fill="#ffffff" fillOpacity="0.2" />
        <circle cx="61" cy="84" r="4" fill="#ffffff" />
        <circle cx="79" cy="84" r="4" fill="#ffffff" />
        <path
            d="M59 95c7 6 15 6 22 0"
            fill="none"
            stroke="#ffffff"
            strokeWidth="4.5"
            strokeLinecap="round"
        />
        <circle cx="101" cy="40" r="11" fill="#35d39d" />
        <path d="M101 31l2.5 5.5 6 1-4.2 4.1 1 5.9-5.3-2.8-5.3 2.8 1-5.9-4.2-4.1 6-1z" fill="#ffffff" />
    </svg>
);

export const TeacherBadgeLogo = ({ className = '' }) => (
    <svg
        viewBox="0 0 140 140"
        className={className}
        aria-hidden="true"
        role="img"
    >
        <defs>
            <linearGradient id="teacherBg" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#8fd3ff" />
                <stop offset="100%" stopColor="#4f7cff" />
            </linearGradient>
            <linearGradient id="teacherBook" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="100%" stopColor="#d9efff" />
            </linearGradient>
        </defs>

        <rect x="10" y="10" width="120" height="120" rx="34" fill="url(#teacherBg)" />
        <rect x="10" y="10" width="120" height="120" rx="34" fill="none" stroke="#ffffff" strokeWidth="7" />

        <circle cx="70" cy="48" r="20" fill="#ff5f57" />
        <path d="M60 40c4-8 16-8 20 0" fill="none" stroke="#2ea043" strokeWidth="6" strokeLinecap="round" />
        <rect x="44" y="64" width="52" height="38" rx="10" fill="url(#teacherBook)" stroke="#1d4ed8" strokeWidth="6" />
        <path d="M70 64v38" stroke="#93c5fd" strokeWidth="4" />
        <path d="M52 77h12M76 77h12M52 88h12M76 88h12" stroke="#1d4ed8" strokeWidth="4" strokeLinecap="round" />
        <circle cx="102" cy="96" r="10" fill="#ffd766" />
        <path d="M102 86l2.2 5 5.4.9-3.8 3.8.9 5.4-4.7-2.5-4.7 2.5.9-5.4-3.8-3.8 5.4-.9z" fill="#ffffff" />
    </svg>
);

export const MiniLearningBadge = ({ className = '' }) => (
    <svg
        viewBox="0 0 88 88"
        className={className}
        aria-hidden="true"
        role="img"
    >
        <circle cx="44" cy="44" r="38" fill="#ffffff" fillOpacity="0.22" />
        <circle cx="44" cy="44" r="34" fill="#fff8d8" />
        <circle cx="44" cy="44" r="34" fill="none" stroke="#ffffff" strokeWidth="5" />
        <path d="M26 53l10-16 11 11 14-22" fill="none" stroke="#22c55e" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="27" cy="53" r="6" fill="#ff7a59" />
        <circle cx="47" cy="48" r="6" fill="#38bdf8" />
        <circle cx="61" cy="26" r="6" fill="#fbbf24" />
    </svg>
);
