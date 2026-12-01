import { useEffect, useRef, useState } from 'react';

/**
 * App.tsx's cursor trail on the grid: soft pink squares snap to the 40 px grid behind the
 * pointer and fade out (same behaviour; About.tsx puts it on the page's fixed background).
 */
export function HeroTrail({ hidden }: { hidden: boolean }) {
    const trailRef = useRef<{ x: number; y: number; id: number; born: number }[]>([]);
    const [trail, setTrail] = useState<{ x: number; y: number; id: number }[]>([]);
    const TRAIL_LIFETIME = 600;

    // Fades squares out; runs only while there are squares (it used to run every frame, always).
    const decayRaf = useRef(0);
    const decay = useRef(() => {});
    useEffect(() => {
        decay.current = () => {
            const now = Date.now();
            const alive = trailRef.current.filter((t) => now - t.born < TRAIL_LIFETIME);
            if (alive.length !== trailRef.current.length) {
                trailRef.current = alive;
                setTrail(alive.map(({ x, y, id }) => ({ x, y, id })));
            }
            decayRaf.current = alive.length ? requestAnimationFrame(decay.current) : 0;
        };
        // If squares were left over (e.g. the effect ran again), start fading them now.
        if (trailRef.current.length && !decayRaf.current) decayRaf.current = requestAnimationFrame(decay.current);
        return () => {
            cancelAnimationFrame(decayRaf.current);
            // Mark the loop as stopped, so the next pointer move can start it again
            // (a cancelled loop that still looked "running" left squares stuck on screen).
            decayRaf.current = 0;
        };
    }, []);

    useEffect(() => {
        const gridSize = 40;
        const handleMouseMove = (e: MouseEvent) => {
            const snappedX = Math.floor(e.clientX / gridSize) * gridSize;
            const snappedY = Math.floor(e.clientY / gridSize) * gridSize;
            const last = trailRef.current[trailRef.current.length - 1];
            if (last && last.x === snappedX && last.y === snappedY) return;
            const entry = { x: snappedX, y: snappedY, id: Date.now(), born: Date.now() };
            const newTrail = [...trailRef.current, entry];
            trailRef.current = newTrail.length > 5 ? newTrail.slice(newTrail.length - 5) : newTrail;
            setTrail(trailRef.current.map(({ x, y, id }) => ({ x, y, id })));
            if (!decayRaf.current) decayRaf.current = requestAnimationFrame(decay.current);
        };
        const handleMouseLeave = () => {
            trailRef.current = [];
            setTrail([]);
        };
        window.addEventListener('mousemove', handleMouseMove);
        document.documentElement.addEventListener('mouseleave', handleMouseLeave);
        window.addEventListener('blur', handleMouseLeave);
        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            document.documentElement.removeEventListener('mouseleave', handleMouseLeave);
            window.removeEventListener('blur', handleMouseLeave);
        };
    }, []);

    const gridSize = 40;
    const r = '8px';
    const neighbors = new Set(trail.map((t) => `${t.x},${t.y}`));
    return (
        <div className="ab-hero-trail" style={{ opacity: hidden ? 0 : 1, transition: 'opacity 0.2s ease' }} aria-hidden="true">
            {trail.map((pos, index) => {
                const hasTop = neighbors.has(`${pos.x},${pos.y - gridSize}`);
                const hasBottom = neighbors.has(`${pos.x},${pos.y + gridSize}`);
                const hasLeft = neighbors.has(`${pos.x - gridSize},${pos.y}`);
                const hasRight = neighbors.has(`${pos.x + gridSize},${pos.y}`);
                const tl = !hasTop && !hasLeft ? r : '0';
                const tr = !hasTop && !hasRight ? r : '0';
                const bl = !hasBottom && !hasLeft ? r : '0';
                const br = !hasBottom && !hasRight ? r : '0';
                return (
                    <div
                        key={pos.id}
                        style={{
                            position: 'absolute',
                            left: `${pos.x}px`,
                            top: `${pos.y}px`,
                            width: '40px',
                            height: '40px',
                            background: '#ebb5cb',
                            pointerEvents: 'none',
                            transition: 'opacity 200ms',
                            opacity: (index + 1) / trail.length,
                            borderRadius: `${tl} ${tr} ${br} ${bl}`,
                        }}
                    />
                );
            })}
        </div>
    );
}
