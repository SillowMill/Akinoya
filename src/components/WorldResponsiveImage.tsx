/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  resolveResponsiveWorldAsset,
  notifyAvifSupportObserved,
} from '../data/pioneerWorldAssets';

export type WorldImageVariant = 'orb' | 'thumb' | 'stage';

export interface WorldResponsiveImageProps {
  src?: string | null;
  alt: string;
  /**
   * 'orb'   -> 24px–64px circular planet orbs (loads 320w AVIF/WebP ~12 KB, 3x Retina crisp)
   * 'thumb' -> filmstrip & gallery thumbnails (loads 320w/768w AVIF/WebP)
   * 'stage' -> large detail view / modal hero (loads 768w on mobile/tablet, 1376w on desktop)
   */
  variant?: WorldImageVariant;
  sizes?: string;
  /** Above-the-fold priority: loading="eager", fetchPriority="high", immediate display */
  priority?: boolean;
  /** Smooth fade-in on decode for off-screen assets (auto-skipped if already cached) */
  fadeIn?: boolean;
  className?: string;
  pictureClassName?: string;
  style?: React.CSSProperties;
  draggable?: boolean;
  ariaHidden?: boolean;
  onClick?: React.MouseEventHandler<HTMLImageElement>;
}

const DEFAULT_SIZES: Record<WorldImageVariant, string> = {
  orb: '(max-width: 767px) 64px, 96px',
  thumb: '(max-width: 639px) 46vw, (max-width: 1023px) 24vw, 180px',
  stage: '(max-width: 639px) 96vw, (max-width: 1023px) 90vw, 1100px',
};

/**
 * High-performance responsive world image component:
 * - Serves modern AVIF -> WebP via <picture> + srcset for all 5 Pioneer Worlds
 * - Reserves intrinsic dimensions (1376x768) to eliminate layout shift (CLS = 0)
 * - Supports eager + fetchPriority="high" for above-the-fold Pioneer thumbnails
 * - Applies smooth GPU opacity fade-in for off-screen assets without flicker on cache hits
 */
export const WorldResponsiveImage: React.FC<WorldResponsiveImageProps> = React.memo(({
  src,
  alt,
  variant = 'stage',
  sizes,
  priority = false,
  fadeIn,
  className = 'w-full h-full object-cover',
  pictureClassName = 'block w-full h-full',
  style,
  draggable = false,
  ariaHidden = false,
  onClick,
}) => {
  const asset = resolveResponsiveWorldAsset(src);
  const resolvedSrc = asset
    ? variant === 'orb' || variant === 'thumb'
      ? asset.thumbWebp
      : asset.src
    : src || '';

  const shouldFade = fadeIn ?? !priority;
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [isLoaded, setIsLoaded] = useState<boolean>(!shouldFade);

  useEffect(() => {
    if (!shouldFade) {
      setIsLoaded(true);
      return;
    }
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setIsLoaded(true);
    } else {
      setIsLoaded(false);
    }
  }, [resolvedSrc, shouldFade]);

  if (!resolvedSrc) return null;

  const resolvedSizes = sizes || DEFAULT_SIZES[variant];
  const avifSrcSet = asset
    ? variant === 'orb' || variant === 'thumb'
      ? asset.thumbAvifSrcSet
      : asset.avifSrcSet
    : undefined;
  const webpSrcSet = asset
    ? variant === 'orb' || variant === 'thumb'
      ? asset.thumbWebpSrcSet
      : asset.webpSrcSet
    : undefined;

  const handleLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const current = e.currentTarget.currentSrc || '';
    if (current.includes('.avif')) {
      notifyAvifSupportObserved(true);
    }
    setIsLoaded(true);
  };

  const fadeClasses = shouldFade
    ? `transition-opacity duration-300 ease-out ${isLoaded ? '' : '!opacity-0'}`
    : '';

  const imgElement = (
    <img
      ref={imgRef}
      src={resolvedSrc}
      srcSet={webpSrcSet}
      sizes={webpSrcSet ? resolvedSizes : undefined}
      width={asset ? asset.width : 1376}
      height={asset ? asset.height : 768}
      alt={ariaHidden ? '' : alt}
      aria-hidden={ariaHidden || undefined}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={priority ? 'high' : 'auto'}
      draggable={draggable}
      onLoad={handleLoad}
      onError={() => setIsLoaded(true)}
      onClick={onClick}
      style={style}
      className={`${className} ${fadeClasses}`.trim()}
    />
  );

  if (!asset) {
    return imgElement;
  }

  return (
    <picture className={pictureClassName}>
      {avifSrcSet && <source type="image/avif" srcSet={avifSrcSet} sizes={resolvedSizes} />}
      {webpSrcSet && <source type="image/webp" srcSet={webpSrcSet} sizes={resolvedSizes} />}
      {imgElement}
    </picture>
  );
});

WorldResponsiveImage.displayName = 'WorldResponsiveImage';

export default WorldResponsiveImage;
