import { useEffect, useRef, useState } from 'react';

/**
 * The image trail from her original portfolio (components/ProjectCarousel.tsx), with the
 * same behaviour: her eight pictures in the same order and widths (550 / 350 on a 400 px
 * height, shown 340 px tall, 20 px apart, 24 px corners), drifting left at 0.8 px a frame
 * and easing to 0.2 while the pointer is over it (lerp 0.04), looping seamlessly.
 * On phones the whole trail is 30% smaller (her request).
 * Two differences, for speed only: her GIFs play as light video copies of the same frames
 * (public/latest/work/c*.mp4), and the trail rests while it's off screen.
 */

type Card = { src: string; width: number; video?: boolean };

const CARDS: Card[] = [
    { src: '/c1.jpg', width: 550 },
    { src: '/c9.jpg', width: 350 },
    { src: '/latest/work/c2.mp4', width: 350, video: true },
    { src: '/c4.jpg', width: 550 },
    { src: '/latest/work/c7.mp4', width: 550, video: true },
    { src: '/c5.jpg', width: 350 },
    { src: '/latest/work/c6.mp4', width: 350, video: true },
    { src: '/c8.jpg', width: 350 },
];

const CARD_HEIGHT = 340;
const CARD_GAP = 20;
const NORMAL_SPEED = 0.8;
const SLOW_SPEED = 0.2;
const LERP_FACTOR = 0.04;
const SCALE = CARD_HEIGHT / 400;
const TOTAL = CARDS.reduce((sum, c) => sum + c.width * SCALE + CARD_GAP, 0);
const PHONE = '(max-width: 639px)';
const PHONE_SIZE = 0.7;

/** 1 on larger screens, 0.7 on phones; follows the window as it's resized. */
function useSize() {
    const [k, setK] = useState(() => (window.matchMedia(PHONE).matches ? PHONE_SIZE : 1));
    useEffect(() => {
        const mq = window.matchMedia(PHONE);
        const on = () => setK(mq.matches ? PHONE_SIZE : 1);
        mq.addEventListener('change', on);
        return () => mq.removeEventListener('change', on);
    }, []);
    return k;
}

export default function ImageTrail() {
    const rootRef = useRef<HTMLElement>(null);
    const trackRef = useRef<HTMLDivElement>(null);
    const k = useSize();

    useEffect(() => {
        const total = TOTAL * k;
        const root = rootRef.current!;
        const track = trackRef.current!;
        let pos = 0;
        let speed = NORMAL_SPEED;
        let target = NORMAL_SPEED;
        let raf = 0;
        let visible = false;
        const step = () => {
            speed += (target - speed) * LERP_FACTOR;
            pos -= speed;
            if (Math.abs(pos) >= total) pos += total;
            track.style.transform = `translate3d(${pos}px, 0, 0)`;
            raf = visible ? requestAnimationFrame(step) : 0;
        };
        const videos = [...root.querySelectorAll('video')];
        const io = new IntersectionObserver(
            ([e]) => {
                visible = !!e?.isIntersecting;
                if (visible) {
                    if (!raf) raf = requestAnimationFrame(step);
                    videos.forEach((v) => void v.play().catch(() => {}));
                } else videos.forEach((v) => v.pause());
            },
            { rootMargin: '200px 0px' },
        );
        io.observe(root);
        const slow = () => (target = SLOW_SPEED);
        const normal = () => (target = NORMAL_SPEED);
        root.addEventListener('mouseenter', slow);
        root.addEventListener('mouseleave', normal);
        return () => {
            cancelAnimationFrame(raf);
            io.disconnect();
            root.removeEventListener('mouseenter', slow);
            root.removeEventListener('mouseleave', normal);
        };
    }, [k]);

    return (
        <section className="lt-trailstrip" ref={rootRef} aria-label="More of her work">
            <div className="lt-trailstrip-track" ref={trackRef}>
                {[0, 1, 2].flatMap((s) =>
                    CARDS.map((c, i) => (
                        <div key={`${s}-${i}`} className="lt-trailstrip-card" style={{ width: c.width * SCALE * k, height: CARD_HEIGHT * k, marginRight: CARD_GAP * k }} aria-hidden={s > 0 || undefined}>
                            {c.video ? <video src={c.src} muted loop playsInline autoPlay preload="auto" /> : <img src={c.src} alt="" loading="lazy" decoding="async" draggable={false} />}
                        </div>
                    )),
                )}
            </div>
        </section>
    );
}
