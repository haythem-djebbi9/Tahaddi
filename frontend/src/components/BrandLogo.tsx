import { Link } from 'react-router-dom';
import { picSet } from '../pic';

// Real Tahaddi Academy Kids brand logo (extracted from the brand's own logo file).
// variant="white": white letters and dots (the brain keeps its colours) for dark backgrounds.
export function BrandLogo({ height = 44, className = '', to = '/' as string | null, variant = 'color' as 'color' | 'white' }) {
  const img = (
    <img {...picSet(variant === 'white' ? '/assets/logo-white.png' : '/assets/logo.png', `${Math.round(height * 1.85)}px`)} alt="Tahaddi Academy Kids" height={height}
      style={{ height, width: 'auto' }} className={className} />
  );
  return to ? <Link to={to} className="inline-flex items-center shrink-0">{img}</Link> : img;
}
