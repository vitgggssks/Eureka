export function Logo({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <rect width="32" height="32" rx="7" fill="#2563EB" />
      <g stroke="#fff" strokeWidth="1.7" fill="none">
        <circle cx="16" cy="16" r="8.5" />
        <path d="M7.5 16h17M16 7.5c3 2.6 4.5 5.3 4.5 8.5s-1.5 5.9-4.5 8.5c-3-2.6-4.5-5.3-4.5-8.5s1.5-5.9 4.5-8.5z" />
      </g>
    </svg>
  );
}
