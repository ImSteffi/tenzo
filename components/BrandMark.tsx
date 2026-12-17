export default function BrandMark({ size = 64 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      <path d="M32 5 8 19v26l24 14z" fill="#B0FC38" />
      <path
        d="M37 10.5 54 20.5v23L37 53.5z"
        stroke="#B0FC38"
        strokeWidth="5"
        strokeLinejoin="round"
      />
    </svg>
  );
}
