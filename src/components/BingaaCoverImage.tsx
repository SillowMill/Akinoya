/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import cover480Avif from '../assets/images/bingaa_comic_cover_480.avif';
import cover800Avif from '../assets/images/bingaa_comic_cover_800.avif';
import cover1200Avif from '../assets/images/bingaa_comic_cover_1200.avif';
import cover480Webp from '../assets/images/bingaa_comic_cover_480.webp';
import cover800Webp from '../assets/images/bingaa_comic_cover_800.webp';
import cover1200Webp from '../assets/images/bingaa_comic_cover_1200.webp';

export const BINGAA_COVER_FALLBACK_URL = cover800Webp;

const AVIF_SRC_SET = `${cover480Avif} 480w, ${cover800Avif} 800w, ${cover1200Avif} 1200w`;
const WEBP_SRC_SET = `${cover480Webp} 480w, ${cover800Webp} 800w, ${cover1200Webp} 1200w`;

export interface BingaaCoverImageProps {
  alt?: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
  pictureClassName?: string;
  onClick?: React.MouseEventHandler<HTMLImageElement>;
}

/**
 * Responsive, GPU-friendly Bingäa comic cover component.
 * Serves AVIF -> WebP across 480w / 800w / 1200w with explicit intrinsic
 * aspect ratio (800x1071) to eliminate layout shift and black loading delays.
 */
export const BingaaCoverImage: React.FC<BingaaCoverImageProps> = ({
  alt = "Sillow Mill — Bingäa (Collector's Graphic Novel) Cover",
  sizes = '(max-width: 639px) 280px, (max-width: 1023px) 320px, 330px',
  priority = false,
  className = 'w-full h-full object-cover object-center',
  pictureClassName = 'block w-full h-full',
  onClick,
}) => {
  return (
    <picture className={pictureClassName}>
      <source type="image/avif" srcSet={AVIF_SRC_SET} sizes={sizes} />
      <source type="image/webp" srcSet={WEBP_SRC_SET} sizes={sizes} />
      <img
        src={cover800Webp}
        srcSet={WEBP_SRC_SET}
        sizes={sizes}
        width={800}
        height={1071}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={priority ? 'high' : 'auto'}
        className={className}
        onClick={onClick}
      />
    </picture>
  );
};

export default BingaaCoverImage;
