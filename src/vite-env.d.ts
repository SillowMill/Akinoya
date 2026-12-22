/// <reference types="vite/client" />

declare module '*.PNG' {
  const src: string;
  export default src;
}

declare module '*.JPG' {
  const src: string;
  export default src;
}

declare module '*.JPEG' {
  const src: string;
  export default src;
}

declare module '*.mov' {
  const src: string;
  export default src;
}

declare module '*.MOV' {
  const src: string;
  export default src;
}

declare module '*.webp' {
  const src: string;
  export default src;
}

declare module '*.WEBP' {
  const src: string;
  export default src;
}

declare module '*.avif' {
  const src: string;
  export default src;
}

declare module '*.AVIF' {
  const src: string;
  export default src;
}

declare module '*.mp4' {
  const src: string;
  export default src;
}

declare module '*.MP4' {
  const src: string;
  export default src;
}

declare module 'virtual:environment-shorts' {
  export interface RawEnvironmentShortFile {
    filename: string;
    posterFilename: string | null;
    webFilename?: string | null;
  }
  export const ENVIRONMENT_SHORT_FILES: RawEnvironmentShortFile[];
}
