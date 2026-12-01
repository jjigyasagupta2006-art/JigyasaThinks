/**
 * PressableButton — 3D layered button with press animation and shine sweep.
 * Renders a pink shadow layer + white front layer; on press the front animates
 * down to "meet" the shadow, and a translucent shine sweeps across the face.
 */
import { useState, type ReactNode, type CSSProperties } from 'react';
import { motion } from 'motion/react';

interface PressableButtonProps {
  width: number;
  height: number;
  shadowOffset?: number;
  borderRadius: number;
  bgColor?: string;
  shadowColor?: string;
  borderColor?: string;
  href?: string;
  target?: string;
  rel?: string;
  onClick?: () => void;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** Custom content layout inside the front face */
  innerStyle?: CSSProperties;
}

export default function PressableButton({
  width,
  height,
  shadowOffset = 5,
  borderRadius,
  bgColor = '#FFFFFF',
  shadowColor = '#FFC1D0',
  borderColor = '#000',
  href,
  target,
  rel,
  onClick,
  children,
  className,
  style,
  innerStyle,
}: PressableButtonProps) {
  const [pressed, setPressed] = useState(false);

  const press = () => setPressed(true);
  const release = () => setPressed(false);

  const wrapperStyle: CSSProperties = {
    position: 'relative',
    width: `${width}px`,
    height: `${height + shadowOffset}px`,
    cursor: 'pointer',
    display: 'block',
    textDecoration: 'none',
    color: 'inherit',
    ...style,
  };

  const inner = (
    <>
      {/* Shadow layer */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: `${shadowOffset}px`,
          width: `${width}px`,
          height: `${height}px`,
          background: shadowColor,
          border: `0.5px solid ${borderColor}`,
          borderRadius: `${borderRadius}px`,
          boxSizing: 'border-box',
          pointerEvents: 'none',
        }}
      />

      {/* Front layer — animates down on press */}
      <motion.div
        onMouseDown={press}
        onMouseUp={release}
        onMouseLeave={release}
        onTouchStart={press}
        onTouchEnd={release}
        animate={{ y: pressed ? shadowOffset : 0 }}
        transition={{ type: 'spring', stiffness: 700, damping: 30, mass: 0.6 }}
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: `${width}px`,
          height: `${height}px`,
          background: bgColor,
          border: `0.5px solid ${borderColor}`,
          borderRadius: `${borderRadius}px`,
          boxSizing: 'border-box',
          overflow: 'hidden',
          willChange: 'transform',
          ...innerStyle,
        }}
      >
        {/* Shine sweep */}
        <motion.div
          initial={false}
          animate={{ x: pressed ? '260%' : '-160%' }}
          transition={{ duration: pressed ? 0.55 : 0, ease: [0.22, 1, 0.36, 1] }}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '45%',
            height: '100%',
            background:
              'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.85) 50%, rgba(255,255,255,0) 100%)',
            transform: 'skewX(-20deg)',
            pointerEvents: 'none',
            zIndex: 1,
          }}
        />
        {/* Children render above the shine */}
        <div style={{ position: 'relative', zIndex: 2, width: '100%', height: '100%' }}>
          {children}
        </div>
      </motion.div>
    </>
  );

  if (href) {
    return (
      <a
        href={href}
        target={target}
        rel={rel}
        onClick={onClick}
        className={className}
        style={wrapperStyle}
      >
        {inner}
      </a>
    );
  }

  return (
    <div onClick={onClick} className={className} style={wrapperStyle}>
      {inner}
    </div>
  );
}
