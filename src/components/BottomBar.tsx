/**
 * BottomBar — Pink marquee bar at the very bottom.
 * Text: "///////// NEW CASE STUDY, COMING SOON" repeated.
 */
import { useRef, useEffect } from 'react';

export default function BottomBar() {
    const trackRef = useRef<HTMLDivElement>(null);
    const posRef = useRef(0);
    const rafRef = useRef(0);

    useEffect(() => {
        const animate = () => {
            posRef.current -= 0.5;
            if (trackRef.current) {
                const halfWidth = trackRef.current.scrollWidth / 2;
                if (Math.abs(posRef.current) >= halfWidth) posRef.current = 0;
                trackRef.current.style.transform = `translateX(${posRef.current}px)`;
            }
            rafRef.current = requestAnimationFrame(animate);
        };
        rafRef.current = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(rafRef.current);
    }, []);

    const text = '///////// NEW CASE STUDY, COMING SOON ';
    const repeated = text.repeat(12);

    return (
        <div
            style={{
                width: '100%',
                height: '38px',
                background: '#B83757',
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                position: 'relative',
            }}
        >
            <div
                ref={trackRef}
                style={{
                    display: 'flex',
                    whiteSpace: 'nowrap',
                    willChange: 'transform',
                }}
            >
                <span
                    style={{
                        fontFamily: '"SF Pro", -apple-system, sans-serif',
                        fontWeight: 510,
                        fontSize: '16.75px',
                        lineHeight: '27px',
                        color: 'rgba(255, 255, 255, 0.8)',
                    }}
                >
                    {repeated}
                </span>
                <span
                    style={{
                        fontFamily: '"SF Pro", -apple-system, sans-serif',
                        fontWeight: 510,
                        fontSize: '16.75px',
                        lineHeight: '27px',
                        color: 'rgba(255, 255, 255, 0.8)',
                    }}
                >
                    {repeated}
                </span>
            </div>
        </div>
    );
}
