import { useRef, useEffect, useState, useMemo, useId } from 'react';
import type { FC, PointerEvent } from 'react';

interface CurvedLoopProps {
    marqueeText?: string;
    speed?: number;
    className?: string;
    curveAmount?: number;
    direction?: 'left' | 'right';
    interactive?: boolean;
}

const CurvedLoop: FC<CurvedLoopProps> = ({
    marqueeText = '',
    speed = 2,
    className,
    curveAmount = 0,
    direction = 'left',
    interactive = true
}) => {
    const text = useMemo(() => {
        const hasTrailing = /\s|\u00A0$/.test(marqueeText);
        return (hasTrailing ? marqueeText.replace(/\s+$/, '') : marqueeText) + '\u00A0';
    }, [marqueeText]);

    const measureRef = useRef<SVGTextElement | null>(null);
    const textPathRef = useRef<SVGTextPathElement | null>(null);
    const pathRef = useRef<SVGPathElement | null>(null);
    const [spacing, setSpacing] = useState(0);
    const [offset, setOffset] = useState(0);
    const uid = useId();
    const pathId = `curve-${uid}`;
    // Path centered at y=19 within a viewBox of height 38 (matching bar height)
    const pathD = `M-100,19 Q720,${19 + curveAmount} 1540,19`;

    const dragRef = useRef(false);
    const lastXRef = useRef(0);
    const dirRef = useRef<'left' | 'right'>(direction);
    const velRef = useRef(0);
    const momentumRef = useRef(0);
    const isMomentumActiveRef = useRef(false);

    const textLength = spacing;
    // Create enough copies to cover 2x the path width for seamless looping
    const totalText = textLength
        ? Array(Math.ceil(3600 / textLength) + 4)
            .fill(text)
            .join('')
        : text;
    const ready = spacing > 0;

    useEffect(() => {
        if (measureRef.current) setSpacing(measureRef.current.getComputedTextLength());
    }, [text, className]);

    useEffect(() => {
        if (!spacing) return;
        if (textPathRef.current) {
            const initial = -spacing;
            textPathRef.current.setAttribute('startOffset', initial + 'px');
            setOffset(initial);
        }
    }, [spacing]);

    useEffect(() => {
        if (!spacing || !ready) return;
        let frame = 0;
        let lastTime = performance.now();
        const friction = 0.95;
        const minMomentum = 0.5;

        const step = (currentTime: number) => {
            const deltaTime = currentTime - lastTime;
            lastTime = currentTime;

            if (textPathRef.current) {
                let delta = 0;

                if (dragRef.current) {
                    // During drag, handled by pointer move
                } else if (isMomentumActiveRef.current) {
                    // Apply momentum with decay
                    momentumRef.current *= friction;
                    delta = momentumRef.current * (deltaTime / 16.67);

                    if (Math.abs(momentumRef.current) < minMomentum) {
                        isMomentumActiveRef.current = false;
                        dirRef.current = momentumRef.current >= 0 ? 'right' : 'left';
                    }
                } else {
                    // Normal auto-scroll
                    const pixelsPerMs = speed / 16.67;
                    delta = dirRef.current === 'right' ? pixelsPerMs * deltaTime : -pixelsPerMs * deltaTime;
                }

                if (delta !== 0) {
                    const currentOffset = parseFloat(textPathRef.current.getAttribute('startOffset') || '0');
                    let newOffset = currentOffset + delta;
                    const wrapPoint = spacing;
                    if (newOffset <= -wrapPoint) newOffset += wrapPoint;
                    if (newOffset > 0) newOffset -= wrapPoint;
                    textPathRef.current.setAttribute('startOffset', newOffset + 'px');
                    setOffset(newOffset);
                }
            }
            frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
        return () => cancelAnimationFrame(frame);
    }, [spacing, speed, ready]);

    const onPointerDown = (e: PointerEvent) => {
        if (!interactive) return;
        dragRef.current = true;
        isMomentumActiveRef.current = false;
        lastXRef.current = e.clientX;
        velRef.current = 0;
        momentumRef.current = 0;
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
        if (!interactive || !dragRef.current || !textPathRef.current) return;
        const dx = e.clientX - lastXRef.current;
        lastXRef.current = e.clientX;
        velRef.current = dx;
        const currentOffset = parseFloat(textPathRef.current.getAttribute('startOffset') || '0');
        let newOffset = currentOffset + dx;
        const wrapPoint = spacing;
        if (newOffset <= -wrapPoint) newOffset += wrapPoint;
        if (newOffset > 0) newOffset -= wrapPoint;
        textPathRef.current.setAttribute('startOffset', newOffset + 'px');
        setOffset(newOffset);
    };

    const endDrag = () => {
        if (!interactive) return;
        dragRef.current = false;
        // Set direction based on drag velocity, then return to constant speed
        dirRef.current = velRef.current >= 0 ? 'right' : 'left';
        isMomentumActiveRef.current = false;
    };

    const cursorStyle = interactive ? (dragRef.current ? 'grabbing' : 'grab') : 'auto';

    return (
        <div
            className="h-full flex items-center justify-center w-full overflow-hidden"
            style={{ visibility: ready ? 'visible' : 'hidden', cursor: cursorStyle }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerLeave={endDrag}
        >
            <svg
                className="select-none w-full h-full block"
                viewBox="0 0 1440 38"
                preserveAspectRatio="xMidYMid slice"
            >
                <text
                    ref={measureRef}
                    style={{
                        visibility: 'hidden',
                        opacity: 0,
                        pointerEvents: 'none',
                        fontFamily: '"SF Pro", "SF Pro Display", -apple-system, BlinkMacSystemFont, sans-serif',
                        fontSize: '12px',
                        fontWeight: '400'
                    }}
                >
                    {text}
                </text>
                <defs>
                    <path ref={pathRef} id={pathId} d={pathD} fill="none" stroke="transparent" />
                </defs>
                {ready && (
                    <text
                        style={{
                            fontFamily: '"SF Pro", "SF Pro Display", -apple-system, BlinkMacSystemFont, sans-serif',
                            fontSize: '12px',
                            fontWeight: '400',
                            letterSpacing: '0px',
                            fill: 'white',
                            dominantBaseline: 'middle'
                        }}
                        className={className ?? ''}
                    >
                        <textPath ref={textPathRef} href={`#${pathId}`} startOffset={offset + 'px'}>
                            {totalText}
                        </textPath>
                    </text>
                )}
            </svg>
        </div>
    );
};

export default CurvedLoop;
