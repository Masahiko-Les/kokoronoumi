/** アジの形の小さな印 */
export function FishIcon({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <path
        d="M24.5 14c-4-5.4-11-6.2-16.2-.6L3.5 9.6 5.4 14l-1.9 4.4 4.8-3.8c5.2 5.6 12.2 4.8 16.2-.6z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <circle cx="19.6" cy="13" r="1" fill="currentColor" />
    </svg>
  );
}
