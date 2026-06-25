interface Props {
  subtitle?: string;
  compact?: boolean;
  centered?: boolean;
}

export default function UniversityLogo({
  subtitle,
  compact = false,
  centered = false,
}: Props) {
  return (
    <div className={`university-brand ${compact ? 'compact' : ''} ${centered ? 'centered' : ''}`}>
      <img
        src="/logo.png"
        alt="جامعة ماري الخاصة — Mari Private University"
        className="university-logo-img"
      />
      {!compact && subtitle && (
        <div className="university-brand-text">
          <p className="university-subtitle">{subtitle}</p>
        </div>
      )}
    </div>
  );
}
