import { useRef, useEffect, useCallback } from 'react';

/**
 * ProjectCarousel — Horizontal auto-scrolling with real project images.
 * Mixed card widths (331px / 534px) per Figma, 400px tall, 24px radius.
 */

interface CarouselCard {
    src: string;
    width: number;
}

const CARDS: CarouselCard[] = [
    { src: '/c1.jpg', width: 550 },
    { src: '/c9.jpg', width: 350 },
    { src: '/c2.gif', width: 350 },
    { src: '/c4.jpg', width: 550 },
    { src: '/c7.gif', width: 550 },
    { src: '/c5.jpg', width: 350 },
    { src: '/c6.gif', width: 350 },
    { src: '/c8.jpg', width: 350 },
];

const CARD_HEIGHT = 340;
const CARD_GAP = 20;
const NORMAL_SPEED = 0.8;
const SLOW_SPEED = 0.2;
const LERP_FACTOR = 0.04;

export default function ProjectCarousel() {
    const trackRef = useRef<HTMLDivElement>(null);
    const positionRef = useRef(0);
    const speedRef = useRef(NORMAL_SPEED);
    const targetSpeedRef = useRef(NORMAL_SPEED);
    const animationRef = useRef<number>(0);

    // Total width of one set of cards
    const totalWidth = CARDS.reduce((sum, c) => sum + c.width * (CARD_HEIGHT / 400) + CARD_GAP, 0);

    const animate = useCallback(() => {
        speedRef.current += (targetSpeedRef.current - speedRef.current) * LERP_FACTOR;
        positionRef.current -= speedRef.current;

        if (Math.abs(positionRef.current) >= totalWidth) {
            positionRef.current += totalWidth;
        }

        if (trackRef.current) {
            trackRef.current.style.transform = `translateX(${positionRef.current}px)`;
        }

        animationRef.current = requestAnimationFrame(animate);
    }, [totalWidth]);

    useEffect(() => {
        animationRef.current = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(animationRef.current);
    }, [animate]);

    const handleMouseEnter = () => { targetSpeedRef.current = SLOW_SPEED; };
    const handleMouseLeave = () => { targetSpeedRef.current = NORMAL_SPEED; };

    // Render 3 sets for seamless loop
    const renderCards = () => {
        const sets = [];
        for (let s = 0; s < 3; s++) {
            sets.push(
                ...CARDS.map((card, i) => {
                    const scale = CARD_HEIGHT / 400;
                    const w = card.width * scale;
                    return (
                        <div
                            key={`${s}-${i}`}
                            style={{
                                flexShrink: 0,
                                width: `${w}px`,
                                height: `${CARD_HEIGHT}px`,
                                borderRadius: '24px',
                                overflow: 'hidden',
                                marginRight: `${CARD_GAP}px`,
                            }}
                        >
                            <img
                                src={card.src}
                                alt=""
                                style={{
                                    width: '100%',
                                    height: '100%',
                                    objectFit: 'cover',
                                    borderRadius: '24px',
                                    display: 'block',
                                }}
                                loading="eager"
                            />
                        </div>
                    );
                })
            );
        }
        return sets;
    };

    return (
        <section
            style={{ width: '100%', overflow: 'hidden', padding: '40px 0' }}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
        >
            <div
                ref={trackRef}
                style={{
                    display: 'flex',
                    willChange: 'transform',
                }}
            >
                {renderCards()}
            </div>
        </section>
    );
}
