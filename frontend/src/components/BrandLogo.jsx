export default function BrandLogo({ size = 34, variant = "badge", className = "" }) {
  const iconSize = variant === "hero" ? size : Math.round(size * 0.64);
  const svg = (
    <svg
      width={iconSize}
      height={iconSize}
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Clean geometric graduation cap */}
      <path
        d="M14 4.2L2.5 10.2L14 16.2L25.5 10.2L14 4.2Z"
        fill="#FFFFFF"
      />
      <path
        d="M6.8 13.7V18.4C6.8 20.1 10.1 22.1 14 22.1C17.9 22.1 21.2 20.1 21.2 18.4V13.7L14 17.5L6.8 13.7Z"
        fill={variant === "hero" ? "#DBEAFE" : "#EFF6FF"}
      />
      <path
        d="M23.5 11.4V18.2"
        stroke="#FFFFFF"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <circle cx="23.5" cy="19.3" r="1.5" fill="#FFFFFF" />
    </svg>
  );

  if (variant === "hero") {
    return (
      <span className={`brand-cap-hero ${className}`} style={{ display: "inline-flex", alignItems: "center", justifyContent: "center" }} aria-hidden="true">
        {svg}
      </span>
    );
  }

  return (
    <span
      className={`brand-mark ${className}`}
      style={{ width: size, height: size, borderRadius: Math.round(size * 0.24) }}
      aria-hidden="true"
    >
      {svg}
    </span>
  );
}
