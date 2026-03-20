import React, { useContext, useEffect, useState } from 'react';
import { ThemeContext } from '../App';

type LoaderKind = 'blogs' | 'default';

type LottieLoaderProps = {
  kind?: LoaderKind;
  size?: number;
  label?: string;
  inline?: boolean;
};

const animationByKind: Record<LoaderKind, string> = {
  blogs: '/animations/loading-files.json',
  default: '/animations/sandy-loading-light.json',
};

export default function LottieLoader({ kind = 'default', size = 280, label, inline = false }: LottieLoaderProps) {
  const { mode } = useContext(ThemeContext);
  const [viewportWidth, setViewportWidth] = useState<number>(() => (typeof window === 'undefined' ? 1200 : window.innerWidth));
  const [playerAvailable, setPlayerAvailable] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return Boolean(window.customElements?.get('lottie-player'));
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let frame = 0;
    const onResize = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        setViewportWidth(window.innerWidth);
        frame = 0;
      });
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.customElements?.get('lottie-player')) {
      setPlayerAvailable(true);
      return;
    }

    const scriptId = 'lottie-player-web-component';
    if (document.getElementById(scriptId)) return;

    const script = document.createElement('script');
    script.id = scriptId;
    script.src = 'https://unpkg.com/@lottiefiles/lottie-player@2.0.12/dist/lottie-player.js';
    script.onload = () => setPlayerAvailable(Boolean(window.customElements?.get('lottie-player')));
    script.async = true;
    document.body.appendChild(script);
  }, []);

  const isMobile = viewportWidth < 768;
  const isTablet = viewportWidth >= 768 && viewportWidth < 1024;
  const effectiveSize = inline
    ? (isMobile ? Math.min(size, 36) : size)
    : (isMobile ? Math.min(size, 220) : isTablet ? Math.min(size, 320) : size);
  const spinnerSize = inline ? Math.max(16, Math.floor(effectiveSize * 0.34)) : Math.max(24, Math.floor(effectiveSize * 0.12));

  return (
    <div style={{ display: inline ? 'inline-flex' : 'grid', placeItems: 'center', gap: 8, minHeight: inline ? 0 : Math.max(effectiveSize, 120) }}>
      <style>
        {`@keyframes loader-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}
      </style>
      {playerAvailable
        ? React.createElement('lottie-player', {
            src: kind === 'default'
              ? (mode === 'dark' ? '/animations/sandy-loading-dark.json' : '/animations/sandy-loading-light.json')
              : animationByKind[kind],
            background: 'transparent',
            speed: '1',
            loop: true,
            autoplay: true,
            style: { width: `${effectiveSize}px`, height: `${effectiveSize}px` },
          })
        : (
          <div
            style={{
              width: spinnerSize,
              height: spinnerSize,
              borderRadius: '50%',
              border: '2px solid rgba(0,0,0,0.15)',
              borderTopColor: 'rgba(0,0,0,0.45)',
              animation: 'loader-spin 0.8s linear infinite',
            }}
          />
        )}
      {label ? <p style={{ margin: 0, fontSize: 13, opacity: 0.7 }}>{label}</p> : null}
    </div>
  );
}
