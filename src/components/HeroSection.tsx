/**
 * HeroSection — Hero area with tagline and large character illustration.
 * All sizing uses px or vw — NO vh units — so CSS zoom scales everything uniformly.
 * Reference dimensions: 1405 × 760px. vh was converted to px at that reference.
 *   1vh @ 760px = 7.6px
 */
import { useEffect, useRef, useState, Fragment } from 'react';
import { motion } from 'motion/react';
import AutoPointerHighlight from './AutoPointerHighlight';

// Tagline split into animated words. Last 2 words ("Feel Right.") get the highlight.
// Pre-capitalized so we don't need text-transform: capitalize (which breaks per-letter spans).
const TAGLINE_PART_1 = [
    'Driven', 'By', 'Curiosity,', 'I', 'Transform', 'Messy', 'Ideas',
    'Into', 'Clear,', 'Effortless', 'Digital', 'Experiences', 'That', 'Just...',
];
const TAGLINE_PART_2 = ['Feel', 'Right.'];
const WORD_STAGGER = 90; // ms between each word
const WORD_DURATION = 700; // ms each word fades in
const TOTAL_WORDS = TAGLINE_PART_1.length + TAGLINE_PART_2.length;
const SMOOTH_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

// Animation timeline:
// Phase 1: Doodle 1 ("Hi I'm Jigyasa" + curve) fades in
const DOODLE1_DURATION = 700;
// Phase 2: Tagline starts after doodle 1 finishes
const TAGLINE_START_AT = DOODLE1_DURATION + 100;
const TAGLINE_DURATION = (TOTAL_WORDS - 1) * WORD_STAGGER + WORD_DURATION;
const TAGLINE_DONE_AT = TAGLINE_START_AT + TAGLINE_DURATION;
// Phase 3: Doodle 2 ("Let's Chat") + character fade in after tagline
const REST_START_AT = TAGLINE_DONE_AT + 100;
const REST_DURATION = 1000;
// Pointer highlight starts after everything has faded in
const HIGHLIGHT_START_DELAY = REST_START_AT + REST_DURATION;

export default function HeroSection({
    onContactClick,
    startAnimation = true,
    onTaglineHoverChange,
}: {
    onContactClick?: () => void;
    startAnimation?: boolean;
    onTaglineHoverChange?: (hovering: boolean) => void;
}) {
    const sectionRef = useRef<HTMLElement>(null);
    const [leftFlower, setLeftFlower] = useState(false);
    const [rightFlower, setRightFlower] = useState(false);
    const [doodle1Visible, setDoodle1Visible] = useState(false);
    const [taglineMounted, setTaglineMounted] = useState(false);
    const [restVisible, setRestVisible] = useState(false);

    // Per-letter hover state for the tagline
    const [hoveredKey, setHoveredKey] = useState<string | null>(null);
    const [hoverColors, setHoverColors] = useState<Record<string, string>>({});

    const getRandomColor = () => {
        const hue = Math.floor(Math.random() * 360);
        return `hsl(${hue}, 78%, 55%)`;
    };

    const handleLetterEnter = (key: string) => {
        setHoveredKey(key);
        setHoverColors(prev => ({ ...prev, [key]: getRandomColor() }));
    };

    const handleLetterLeave = () => setHoveredKey(null);

    const renderWord = (word: string, wordIndex: number, animIndex: number) => (
        <span key={`w-${wordIndex}`} style={wordStyle(animIndex)}>
            {word.split('').map((char, charIndex) => {
                const key = `${wordIndex}-${charIndex}`;
                const isHovered = hoveredKey === key;
                const seed = wordIndex * 31 + charIndex * 7;
                const randomY = (seed % 2 === 0 ? -1 : 1) * 8;
                const randomR = ((seed * 3) % 2 === 0 ? -1 : 1) * 8;
                return (
                    <motion.span
                        key={charIndex}
                        onMouseEnter={() => handleLetterEnter(key)}
                        onMouseLeave={handleLetterLeave}
                        animate={{
                            y: isHovered ? randomY : 0,
                            rotate: isHovered ? randomR : 0,
                            color: isHovered ? (hoverColors[key] || '#000000') : '#000000',
                        }}
                        transition={{
                            type: 'spring',
                            stiffness: isHovered ? 220 : 130,
                            damping: isHovered ? 30 : 32,
                            mass: 1,
                        }}
                        style={{ display: 'inline-block', cursor: 'pointer' }}
                    >
                        {char}
                    </motion.span>
                );
            })}
        </span>
    );

    // Sequenced animation: doodle 1 → tagline words → doodle 2 + character
    useEffect(() => {
        if (!startAnimation) return;
        const raf = requestAnimationFrame(() => setDoodle1Visible(true));
        const t1 = setTimeout(() => setTaglineMounted(true), TAGLINE_START_AT);
        const t2 = setTimeout(() => setRestVisible(true), REST_START_AT);
        return () => {
            cancelAnimationFrame(raf);
            clearTimeout(t1);
            clearTimeout(t2);
        };
    }, [startAnimation]);

    const wordStyle = (index: number): React.CSSProperties => ({
        display: 'inline-block',
        whiteSpace: 'nowrap',
        opacity: taglineMounted ? 1 : 0,
        transform: taglineMounted ? 'translate3d(0,0,0)' : 'translate3d(0,24px,0)',
        transition: `opacity ${WORD_DURATION}ms ${SMOOTH_EASE}, transform ${WORD_DURATION}ms ${SMOOTH_EASE}`,
        transitionDelay: `${index * WORD_STAGGER}ms`,
        willChange: 'opacity, transform',
    });

    // Phase 1: doodle 1
    const doodle1Style: React.CSSProperties = {
        opacity: doodle1Visible ? 1 : 0,
        transform: doodle1Visible ? 'translate3d(0,0,0)' : 'translate3d(0,16px,0)',
        transition: `opacity ${DOODLE1_DURATION}ms ${SMOOTH_EASE}, transform ${DOODLE1_DURATION}ms ${SMOOTH_EASE}`,
        willChange: 'opacity, transform',
    };

    // Phase 3: doodle 2 + character
    const restStyle: React.CSSProperties = {
        opacity: restVisible ? 1 : 0,
        transform: restVisible ? 'translate3d(0,0,0)' : 'translate3d(0,16px,0)',
        transition: `opacity ${REST_DURATION}ms ${SMOOTH_EASE}, transform ${REST_DURATION}ms ${SMOOTH_EASE}`,
        willChange: 'opacity, transform',
    };

    // For elements that already have their own transform (e.g. centered character)
    const restOpacityOnly: React.CSSProperties = {
        opacity: restVisible ? 1 : 0,
        transition: `opacity ${REST_DURATION}ms ${SMOOTH_EASE}`,
        willChange: 'opacity',
    };

    useEffect(() => {
        const EDGE_THRESHOLD = 80;

        const handleMouseMove = (e: MouseEvent) => {
            if (!sectionRef.current) return;
            const rect = sectionRef.current.getBoundingClientRect();
            const heroInView = rect.top < window.innerHeight && rect.bottom > 0;
            const inHeroZone =
                (rect.top <= 0 && rect.bottom > window.innerHeight * 0.2) ||
                rect.top > 0;

            if (!heroInView || !inHeroZone) {
                setLeftFlower(false);
                setRightFlower(false);
                return;
            }

            setLeftFlower(e.clientX < EDGE_THRESHOLD);
            setRightFlower(e.clientX > window.innerWidth - EDGE_THRESHOLD);
        };

        const handleMouseLeave = () => {
            setLeftFlower(false);
            setRightFlower(false);
        };

        const handleScroll = () => {
            if (!sectionRef.current) return;
            const rect = sectionRef.current.getBoundingClientRect();
            if (rect.bottom < 0) {
                setLeftFlower(false);
                setRightFlower(false);
            }
        };

        window.addEventListener('mousemove', handleMouseMove);
        document.documentElement.addEventListener('mouseleave', handleMouseLeave);
        window.addEventListener('scroll', handleScroll, { passive: true });

        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            document.documentElement.removeEventListener('mouseleave', handleMouseLeave);
            window.removeEventListener('scroll', handleScroll);
        };
    }, []);

    return (
        <section
            ref={sectionRef}
            style={{
                position: 'relative',
                width: '100%',
                // 125vh @ 760px reference = 950px. Fixed so zoom scales it correctly.
                height: '950px',
                overflow: 'visible',
            }}
        >
            {/* ── Left Flower (fixed to viewport, unaffected by zoom) ── */}
            <div
                style={{
                    position: 'fixed',
                    left: 0,
                    top: '50%',
                    transform: `translateY(-50%) translateX(${leftFlower ? '-48%' : '-100%'})`,
                    transition: 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)',
                    zIndex: 45,
                    pointerEvents: 'none',
                    willChange: 'transform',
                }}
            >
                <img
                    src="/flowerleft.png"
                    alt=""
                    style={{ width: 'clamp(120px, 14vw, 200px)', height: 'auto', display: 'block' }}
                />
            </div>

            {/* ── Right Flower ── */}
            <div
                style={{
                    position: 'fixed',
                    right: 0,
                    top: '50%',
                    transform: `translateY(-50%) translateX(${rightFlower ? '48%' : '100%'})`,
                    transition: 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)',
                    zIndex: 45,
                    pointerEvents: 'none',
                    willChange: 'transform',
                }}
            >
                <img
                    src="/flowerright.png"
                    alt=""
                    style={{ width: 'clamp(120px, 14vw, 200px)', height: 'auto', display: 'block' }}
                />
            </div>

            {/* ── Text area — centered between top of section and character below ── */}
            <div
                style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: '100%',
                    boxSizing: 'border-box',
                    paddingBottom: '350px', // reserve space for character area
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 5,
                    pointerEvents: 'none',
                }}
            >
                <div style={{ position: 'relative', width: 'clamp(320px, 45vw, 640px)', pointerEvents: 'auto', zoom: 0.9 }}>
                    {/* "Hi, i'm jigyasa" + curve doodle (Phase 1) */}
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        marginBottom: '8px',
                        marginLeft: '-180px',
                        ...doodle1Style,
                    }}>
                        <span style={{
                            marginBottom: '19px',   // 2.5vh @ 760px = 19px
                            marginRight: '3.8px',   // 0.5vh @ 760px = 3.8px
                            fontFamily: '"Caveat", cursive',
                            fontWeight: 400,
                            fontSize: 'clamp(20px, 2vw, 30px)',
                            lineHeight: '1',
                            textTransform: 'capitalize',
                            color: '#000000',
                        }}>
                            Hi, i'm jigyasa
                        </span>
                        <img
                            src="/curve, .png"
                            alt=""
                            style={{
                                width: 'clamp(26px, 2.8vw, 43px)',
                                height: 'auto',
                                transform: 'rotate(-10.28deg)',
                                position: 'relative',
                                top: '11.4px', // 1.5vh @ 760px = 11.4px
                            }}
                        />
                    </div>

                    {/* Tagline — words animate in one-by-one */}
                    <div
                        onMouseEnter={() => onTaglineHoverChange?.(true)}
                        onMouseLeave={() => onTaglineHoverChange?.(false)}
                        style={{
                        marginBottom: '0px',
                        fontFamily: '"SF Pro", "SF Pro Display", -apple-system, BlinkMacSystemFont, sans-serif',
                        fontWeight: 590,
                        fontSize: 'clamp(22px, 2.4vw, 35px)',
                        lineHeight: '33px',
                        textAlign: 'justify',
                        color: '#000000',
                    }}>
                        {TAGLINE_PART_1.map((word, i) => (
                            <Fragment key={`p1-${i}`}>
                                {renderWord(word, i, i)}
                                {i < TAGLINE_PART_1.length - 1 ? ' ' : ''}
                            </Fragment>
                        ))}
                        <AutoPointerHighlight startDelay={HIGHLIGHT_START_DELAY}>
                            {TAGLINE_PART_2.map((word, i) => (
                                <Fragment key={`p2-${i}`}>
                                    {renderWord(word, TAGLINE_PART_1.length + i, TAGLINE_PART_1.length + i)}
                                    {i < TAGLINE_PART_2.length - 1 ? ' ' : ''}
                                </Fragment>
                            ))}
                        </AutoPointerHighlight>
                    </div>
                    {/* ── "Let's Chat" + doodle — locked to THIS text wrapper ── */}
                    <div
                        onClick={onContactClick}
                        style={{
                            position: 'absolute',
                            // Position it to the right and down relative to the text block
                            top: '95%',
                            right: '-25%',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            zIndex: 5,
                            pointerEvents: 'auto',
                            cursor: 'pointer',
                            ...restStyle,
                        }}
                    >
                        <img
                            src="/doodle 2 .png"
                            alt=""
                            style={{ width: 'clamp(35px, 4.5vw, 67px)', height: 'auto', transform: 'rotate(10.28deg)' }}
                        />
                        <img
                            src="/Lets Chat.png"
                            alt="Lets Chat"
                            style={{ width: 'clamp(70px, 8.5vw, 127px)', height: 'auto', marginTop: '15px' }} // 2vh @ 760 = 15.2px
                        />
                        <img
                            src="/doodleheart.png"
                            alt=""
                            style={{ width: '19px', height: 'auto', marginLeft: '3.8px', marginTop: '15px' }} // 2.5vh, 0.5vh, 2vh @ 760
                        />
                    </div>
                </div>
            </div>

            {/* ── Character group — anchored 76px (=10vh@760) from section bottom ── */}
            <div
                style={{
                    position: 'absolute',
                    bottom: '0px',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    pointerEvents: 'none',
                    zIndex: 3,
                    ...restOpacityOnly,
                }}
            >
                {/* Animated outlines — behind */}
                <img
                    src="/Home page animation outlines grey .gif"
                    alt=""
                    style={{
                        position: 'absolute',
                        top: '0',
                        left: '50%',
                        transform: 'translateX(-50%)',
                        width: 'clamp(1050px, 127.5vw, 2400px)',
                        height: 'auto',
                        zIndex: 1,
                    }}
                />

                {/* Character illustration */}
                <img
                    src="/Jigyasa character.png"
                    alt="Jigyasa"
                    style={{
                        width: 'clamp(480px, 63vw, 975px)',
                        height: 'auto',
                        position: 'relative',
                        zIndex: 2,
                        display: 'block',
                        marginTop: '15px', // 2vh @ 760px = 15.2px
                    }}
                />

                {/* Shadow ellipse */}
                <div
                    style={{
                        marginRight: '30px',     // 4vh @ 760px = 30px (approx)
                        width: 'clamp(250px, 18vw, 350px)',
                        height: 'clamp(20px, 2.5vw, 45px)',
                        background: 'rgba(184, 53, 86, 0.32)',
                        filter: 'blur(8.65px)',
                        borderRadius: '50%',
                        transform: 'rotate(-1.25deg)',
                        // -40vw keeps it scaling with character width (no vh)
                        marginTop: 'clamp(-390px, -40vw, -160px)',
                        position: 'relative',
                        zIndex: 3,
                        marginBottom: '10px',
                    }}
                />
            </div>
        </section>
    );
}
