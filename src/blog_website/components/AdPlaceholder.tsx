import React, { useContext } from 'react';
import { ThemeContext } from '../App';

interface AdPlaceholderProps {
  height?: number;
  label?: string;
}

export default function AdPlaceholder({
  height = 120,
  label = 'Advertisement',
}: AdPlaceholderProps) {
  const { theme } = useContext(ThemeContext);

  return (
    <div
      style={{
        width: '100%',
        minHeight: height,
        borderRadius: 16,
        border: `1px dashed ${theme.grayBorderDarker}`,
        background: theme.whiteAlt,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        textAlign: 'center',
      }}
    >
      <span
        style={{
          fontSize: 11,
          fontWeight: 700,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          color: theme.muted,
          marginBottom: 8,
        }}
      >
        {label}
      </span>
      <span style={{ fontSize: 13, color: theme.muted }}>
        Reserved ad space for Google AdSense
      </span>
    </div>
  );
}
