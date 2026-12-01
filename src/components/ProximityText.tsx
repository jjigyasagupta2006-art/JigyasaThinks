import { useRef, useEffect, useState } from 'react';
import type { CSSProperties, MutableRefObject } from 'react';

interface ProximityTextProps {
    children: string;
    containerRef: MutableRefObject<HTMLElement | null>;
    className?: string;
    style?: CSSProperties;
    radius?: number;
    baseWeight?: number;
    hoverWeight?: number;
    scale?: number; // CSS transform scale factor
}

function ProximityText({
    children,
    containerRef,
    className = '',
    style = {},
    radius = 100,
    baseWeight = 600,
    hoverWeight = 900,
    scale = 1,
}: ProximityTextProps) {
    const textRef = useRef<HTMLSpanElement>(null);
    const letterRefs = useRef<(HTMLSpanElement | null)[]>([]);
    const [, forceUpdate] = useState(0);
    const mousePos = useRef({ x: -1000, y: -1000 });
    const animationRef = useRef<number>(0);

    // Split text into words, keeping track of letter indices
    const words = children.split(' ');
    let globalLetterIndex = 0;

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (containerRef.current) {
                const rect = containerRef.current.getBoundingClientRect();
                // Account for scale when calculating relative position
                mousePos.current = {
                    x: (e.clientX - rect.left) / scale,
                    y: (e.clientY - rect.top) / scale,
                };
            }
        };

        const handleMouseLeave = () => {
            mousePos.current = { x: -1000, y: -1000 };
        };

        // Listen on window to capture mouse move everywhere
        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseleave', handleMouseLeave);

        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseleave', handleMouseLeave);
        };
    }, [containerRef, scale]);

    useEffect(() => {
        const animate = () => {
            if (!containerRef.current) {
                animationRef.current = requestAnimationFrame(animate);
                return;
            }

            const containerRect = containerRef.current.getBoundingClientRect();

            letterRefs.current.forEach((letterEl) => {
                if (!letterEl) return;

                const rect = letterEl.getBoundingClientRect();
                // Account for scale when calculating letter positions
                const letterCenterX = (rect.left + rect.width / 2 - containerRect.left) / scale;
                const letterCenterY = (rect.top + rect.height / 2 - containerRect.top) / scale;

                const dx = mousePos.current.x - letterCenterX;
                const dy = mousePos.current.y - letterCenterY;
                const distance = Math.sqrt(dx * dx + dy * dy);

                // Calculate effect intensity based on distance
                const normalized = Math.max(0, 1 - distance / radius);

                // Apply font-weight change (works on systems with variable fonts)
                const weight = baseWeight + (hoverWeight - baseWeight) * normalized;
                letterEl.style.fontWeight = String(Math.round(weight));

                // Also apply subtle scale for cross-platform visual feedback
                const scaleEffect = 1 + normalized * 0.08; // Max 8% larger
                letterEl.style.transform = `scale(${scaleEffect})`;
            });

            animationRef.current = requestAnimationFrame(animate);
        };

        animationRef.current = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(animationRef.current);
    }, [containerRef, radius, baseWeight, hoverWeight, scale]);

    // Force initial render
    useEffect(() => {
        forceUpdate(1);
    }, []);

    return (
        <span
            ref={textRef}
            className={className}
            style={{
                display: 'inline',
                ...style,
            }}
        >
            {words.map((word, wordIndex) => {
                const wordElement = (
                    <span key={wordIndex} style={{ display: 'inline-block', whiteSpace: 'nowrap' }}>
                        {word.split('').map((letter) => {
                            const letterIndex = globalLetterIndex++;
                            return (
                                <span
                                    key={letterIndex}
                                    ref={(el) => {
                                        letterRefs.current[letterIndex] = el;
                                    }}
                                    style={{
                                        display: 'inline-block',
                                        fontWeight: baseWeight,
                                        transition: 'font-weight 0.1s ease-out, transform 0.1s ease-out',
                                        transformOrigin: 'center center',
                                    }}
                                >
                                    {letter}
                                </span>
                            );
                        })}
                    </span>
                );

                // Add space after word (except last word) - this space is flexible for justify
                if (wordIndex < words.length - 1) {
                    return (
                        <span key={`word-${wordIndex}`}>
                            {wordElement}
                            <span> </span>
                        </span>
                    );
                }
                return wordElement;
            })}
        </span>
    );
}

export default ProximityText;
