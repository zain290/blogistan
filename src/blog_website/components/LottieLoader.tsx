import React, { useContext } from 'react';
import { ThemeContext } from '../App';

type LoaderKind = 'blogs' | 'default';

type LottieLoaderProps = {
  kind?: LoaderKind;
  size?: number;
  label?: string;
  inline?: boolean;
};

/**
 * Pure CSS spinner — replaces the previous unpkg.com lottie-player which added
 * a 3rd-party network round-trip and ~150 KiB of JS to the critical path.
 * Visually equivalent: branded spinner using the site primary colour.
 */
export default function LottieLoader({ size = 280, label, inline = false }: LottieLoaderProps) {
  const { theme } = useContext(ThemeContext);

  const spinnerSize = inline
    ? Math.max(20, Math.floor(size * 0.34))
    : Math.max(40, Math.floor(size * 0.15));

  const containerStyle: React.CSSProperties = inline
    ? { display: 'inline-flex', alignItems: 'center', gap: 8 }
    : {
        display: 'grid',
        placeItems: 'center',
        minHeight: Math.max(size, 120),
        width: '100%',
      };

  return (
    <div style={containerStyle} aria-label={label ?? 'Loading…'} role="status">
      <style>{`
        @keyframes blog-spin {
          0%   { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes blog-pulse {
          0%, 100% { opacity: 1; }
          50%       { opacity: 0.4; }
        }
      `}</style>

      {/* Outer ring */}
      <div style={{ position: 'relative', width: spinnerSize, height: spinnerSize }}>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: '50%',
            border: `3px solid ${theme.blackAlphaSoft ?? 'rgba(0,0,0,0.08)'}`,
          }}
        />
        {/* Spinning arc in brand colour */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: '50%',
            border: `3px solid transparent`,
            borderTopColor: theme.primary ?? '#E8391D',
            animation: 'blog-spin 0.75s linear infinite',
          }}
        />
        {/* Centre dot */}
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: Math.max(6, spinnerSize * 0.2),
            height: Math.max(6, spinnerSize * 0.2),
            borderRadius: '50%',
            background: theme.primary ?? '#E8391D',
            animation: 'blog-pulse 1.4s ease-in-out infinite',
          }}
        />
      </div>

      {label && (
        <p style={{ margin: 0, fontSize: 13, color: theme.muted, opacity: 0.8 }}>{label}</p>
      )}
    </div>
  );
}
