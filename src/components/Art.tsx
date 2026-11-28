/**
 * Responsive painted artwork. Variants are pre-built by scripts/build-media.mjs
 * as <path>-320/-480 in AVIF + WebP; the browser picks the smallest that fits.
 */
type Props = {
  src: string; // relative media path, e.g. cards/jal-mahal/scene.webp
  alt: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
  width?: number;
  height?: number;
};

export const mediaBase = (src: string) => `/media/${src.replace(/\.webp$/, '')}`;

export default function Art({ src, alt, sizes = '(max-width: 640px) 50vw, (max-width: 1100px) 33vw, 22vw', priority, className, width = 480, height = 640 }: Props) {
  const b = mediaBase(src);
  return (
    <picture className={className}>
      <source type="image/avif" srcSet={`${b}-320.avif 320w, ${b}-480.avif 480w`} sizes={sizes} />
      <img
        src={`${b}-480.webp`}
        srcSet={`${b}-320.webp 320w, ${b}-480.webp 480w`}
        sizes={sizes}
        alt={alt}
        width={width}
        height={height}
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        fetchPriority={priority ? 'high' : undefined}
      />
    </picture>
  );
}
