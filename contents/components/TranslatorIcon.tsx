import React from 'react';
import '../styles/index.css';
import logoUrl from 'data-base64:~assets/logo.png';
import { useTheme } from '~lib/theme/theme';

interface TranslatorIconProps {
  x: number;
  y: number;
  text: string;
  onClick: () => void;
}

const TranslatorIcon: React.FC<TranslatorIconProps> = ({ x, y, onClick }) => {
  const { isDark } = useTheme();
  
  // 验证坐标值，如果无效则不渲染
  if (typeof x !== 'number' || typeof y !== 'number' || isNaN(x) || isNaN(y)) {
    return null;
  }

  return (
    <div
      className="translator-icon"
      style={{ 
        left: x,
        top: y,
        position: 'fixed',
        width: '32px',
        height: '32px',
        background: isDark ? '#2a2a2a' : '#ffffff',
        border: '2px solid #2386e1',
        borderRadius: '50%',
        cursor: 'pointer',
        zIndex: 2147483647,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: isDark ? '0 8px 24px rgba(0,0,0,0.3)' : '0 8px 24px rgba(0,0,0,0.15)',
        pointerEvents: 'auto',
        userSelect: 'none',
        transition: 'transform 0.1s ease-out, box-shadow 0.1s ease-out'
      }}
      tabIndex={0}
      onClick={e => {
        e.stopPropagation();
        e.preventDefault();
        onClick();
      }}
    >
      <img
        src={logoUrl}
        alt="TransFlow"
        draggable={false}
        style={{
          width: 20,
          height: 20,
          display: 'block',
          objectFit: 'contain',
          pointerEvents: 'none'
        }}
      />
    </div>
  );
};

export default TranslatorIcon; 