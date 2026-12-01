import React, { useState, useRef, useEffect } from 'react';

/** Hook: returns a ref + style for fade-in on scroll */
function useFadeIn(): [React.RefObject<HTMLDivElement | null>, React.CSSProperties] {
    const ref = useRef<HTMLDivElement>(null);
    const [visible, setVisible] = useState(false);
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const observer = new IntersectionObserver(
            ([entry]) => { if (entry.isIntersecting) { setVisible(true); observer.disconnect(); } },
            { threshold: 0.05 }
        );
        observer.observe(el);
        return () => observer.disconnect();
    }, []);
    return [ref, {
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateY(0)' : 'translateY(40px)',
        transition: 'opacity 0.7s ease-out, transform 0.7s ease-out',
    }];
}

/**
 * BentoBox — white rounded card with 15px inner padding.
 * Content fills the padded area with rounded corners.
 * Hover: Aceternity WobbleCard effect — container shifts toward cursor,
 * inner content shifts opposite + scales up slightly for parallax wobble.
 */
const BentoBox = ({
    left, top, width, height, children, noHover = false, bg = "#FFFFFF", zIndex = 1, noPad = false, href
}: {
    left: number, top: number, width: number, height: number,
    children: React.ReactNode, noHover?: boolean, bg?: string, zIndex?: number, noPad?: boolean, href?: string
}) => {
    const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
    const [hovering, setHovering] = useState(false);

    const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
        if (noHover) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const x = (e.clientX - (rect.left + rect.width / 2)) / 20;
        const y = (e.clientY - (rect.top + rect.height / 2)) / 20;
        setMousePos({ x, y });
    };

    return (
        <div
            onClick={href ? () => window.open(href, '_blank') : undefined}
            onMouseMove={handleMouseMove}
            onMouseEnter={() => { if (!noHover) setHovering(true); }}
            onMouseLeave={() => {
                if (noHover) return;
                setHovering(false);
                setMousePos({ x: 0, y: 0 });
            }}
            style={{
                position: 'absolute',
                left: `${left}px`,
                top: `${top}px`,
                width: `${width}px`,
                height: `${height}px`,
                borderRadius: '12px',
                overflow: 'hidden',
                cursor: (href || !noHover) ? 'pointer' : 'default',
                zIndex: hovering ? 10 : zIndex,
                // Outer container shifts toward cursor
                transform: hovering
                    ? `translate3d(${mousePos.x}px, ${mousePos.y}px, 0) scale3d(1, 1, 1)`
                    : 'translate3d(0px, 0px, 0) scale3d(1, 1, 1)',
                transition: 'transform 0.1s ease-out',
                willChange: 'transform',
            }}
        >
            {/* Inner content — shifts opposite + scales up for parallax wobble */}
            <div
                style={{
                    width: '100%',
                    height: '100%',
                    backgroundColor: bg,
                    borderRadius: '12px',
                    border: '0.5px solid #E0D6D9',
                    overflow: 'hidden',
                    padding: noPad ? '0px' : '15px',
                    boxSizing: 'border-box',
                    transform: hovering
                        ? `translate3d(${-mousePos.x}px, ${-mousePos.y}px, 0) scale3d(1.03, 1.03, 1)`
                        : 'translate3d(0px, 0px, 0) scale3d(1, 1, 1)',
                    transition: 'transform 0.1s ease-out',
                    boxShadow: hovering
                        ? '0 10px 32px rgba(34,42,53,0.12), 0 1px 1px rgba(0,0,0,0.05), 0 0 0 1px rgba(34,42,53,0.05), 0 4px 6px rgba(34,42,53,0.08), 0 24px 108px rgba(47,48,55,0.10)'
                        : 'none',
                }}
            >
                {children}
            </div>
        </div>
    );
};

/** Standard image that fills the padded content area */
const BoxImg = ({ src, alt, objectPosition }: { src: string; alt: string; objectPosition?: string }) => (
    <img
        src={src}
        alt={alt}
        style={{
            width: '100%', height: '100%', objectFit: 'cover', borderRadius: '8px', display: 'block',
            objectPosition: objectPosition || 'center',
        }}
        loading={src.endsWith('.gif') ? undefined : "lazy"}
    />
);

/** Arrow link box — uses padding like other boxes, bigger icon */
const ArrowBox = ({ left, top, width, height, href }: { left: number; top: number; width: number; height: number; href: string }) => (
    <BentoBox left={left} top={top} width={width} height={height}>
        <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}
        >
            <svg
                className="arrow-icon"
                width="44" height="44" viewBox="0 0 24 24"
                fill="none" stroke="#000" strokeWidth="2"
                strokeLinecap="round" strokeLinejoin="round"
                style={{ transition: 'transform 0.4s ease' }}
            >
                <path d="M7 17L17 7M7 7h10v10" />
            </svg>
        </a>
    </BentoBox>
);

/** Title + description block */
const TextContent = ({
    left, top, width, title, desc
}: { left: number; top: number; width: number; title: string; desc: string }) => (
    <div style={{ position: 'absolute', left: `${left}px`, top: `${top}px`, width: `${width}px`, zIndex: 1 }}>
        <h3 style={{
            fontFamily: '"SF Pro", "Inter", sans-serif',
            fontWeight: 700, fontSize: '20px', lineHeight: '24px',
            color: '#102737', margin: '0 0 10px 0',
        }}>
            {title}
        </h3>
        <p style={{
            fontFamily: '"SF Pro", sans-serif',
            fontWeight: 400, fontSize: '16px', lineHeight: '22px',
            color: '#47525A', margin: 0,
        }}>
            {desc}
        </p>
    </div>
);

// ─────────────────────────────────────────────────────────────────────────────

export default function ProjectsShowcase() {
    const [ref1, fade1] = useFadeIn();
    const [ref2, fade2] = useFadeIn();
    const [ref3, fade3] = useFadeIn();
    const [ref4, fade4] = useFadeIn();
    const [refMore, fadeMore] = useFadeIn();

    return (
        <section style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '0 24px 40px 24px' }}>
            {/* Master container — 965px Figma grid */}
            <div style={{ position: 'relative', width: '965px', height: '2881px' }}>

                {/* ════════════ 1. ELYSIAN (top: 0) ════════════ */}
                <div ref={ref1} style={{ ...fade1, position: 'absolute', left: '4px', top: '0', width: '959px', height: '513px' }}>
                    {/* Left — large frame (video) */}
                    <BentoBox left={0} top={0} width={537} height={364} href="https://www.figma.com/proto/doiZYURdkE9sm2ukA6JV7o/Discovery-Commerce-UX-case-study?page-id=0%3A1&node-id=2-54&viewport=-7487%2C-34%2C0.24&t=ninC0jtFmWkNupJR-1&scaling=contain&content-scaling=fixed">
                        <video
                            src="/pj13.mp4"
                            autoPlay loop muted playsInline
                            preload="auto"
                            style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '8px' }}
                        />
                    </BentoBox>

                    {/* Right top — pj12 + pj1 side by side */}
                    <BentoBox left={550} top={0} width={409} height={257} href="https://www.figma.com/proto/doiZYURdkE9sm2ukA6JV7o/Discovery-Commerce-UX-case-study?page-id=0%3A1&node-id=2-54&viewport=-7487%2C-34%2C0.24&t=ninC0jtFmWkNupJR-1&scaling=contain&content-scaling=fixed">
                        <div style={{ width: '100%', height: '100%', display: 'flex', gap: '16px', alignItems: 'center', justifyContent: 'center' }}>
                            <img src="/pj12.png" alt="Discovery Commerce 1"
                                style={{ flex: 1, height: '100%', objectFit: 'contain', objectPosition: 'right', display: 'block' }} loading="lazy" />
                            <img src="/pj1.png" alt="Discovery Commerce 2"
                                style={{ flex: 1, height: '100%', objectFit: 'contain', objectPosition: 'left', display: 'block' }} loading="lazy" />
                        </div>
                    </BentoBox>
                    {/* Right bottom — text: Context / Over Curation */}
                    <BentoBox left={550} top={270} width={195} height={94} href="https://www.figma.com/proto/doiZYURdkE9sm2ukA6JV7o/Discovery-Commerce-UX-case-study?page-id=0%3A1&node-id=2-54&viewport=-7487%2C-34%2C0.24&t=ninC0jtFmWkNupJR-1&scaling=contain&content-scaling=fixed">
                        <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'center', textAlign: 'left' }}>
                            <span style={{
                                fontFamily: '"Lora", serif',
                                fontWeight: 600,
                                fontSize: '22px',
                                lineHeight: '1.1',
                                color: '#000000',
                            }}>Context</span>
                            <span style={{
                                fontFamily: '"Lora", serif',
                                fontStyle: 'italic',
                                fontSize: '22px',
                                lineHeight: '1.1',
                                color: '#DE4F14',
                            }}>Over Curation</span>
                        </div>
                    </BentoBox>
                    {/* Right bottom — arrow (bigger) */}
                    <ArrowBox left={758} top={270} width={201} height={94} href="https://www.figma.com/proto/doiZYURdkE9sm2ukA6JV7o/Discovery-Commerce-UX-case-study?page-id=0%3A1&node-id=2-54&viewport=-7487%2C-34%2C0.24&t=ninC0jtFmWkNupJR-1&scaling=contain&content-scaling=fixed" />

                    <TextContent
                        left={0} top={400} width={957}
                        title="Discovery Commerce UX"
                        desc="A conceptual exploration of improving curated commerce by transforming passive browsing into structured, intent-driven discovery through sub-curation."
                    />
                </div>

                {/* ════════════ 2. KALIEDO (top: 683) ════════════ */}
                <div ref={ref2} style={{ ...fade2, position: 'absolute', left: '0', top: '683px', width: '961px', height: '643px' }}>
                    {/* Col 1 — tall home page (object-position: top so image starts from the top) */}
                    <BentoBox left={0} top={0} width={374} height={507} href="https://www.behance.net/gallery/239344859/Kaleido-Website">
                        <BoxImg src="/home page .jpg" alt="Kaliedo Home Page" objectPosition="top" />
                    </BentoBox>

                    {/* Col 2 top — chat frame */}
                    <BentoBox left={384} top={0} width={363} height={262} href="https://www.behance.net/gallery/239344859/Kaleido-Website">
                        <BoxImg src="/chat frame .jpg" alt="Kaliedo Chat" />
                    </BentoBox>
                    {/* Col 2 bottom — kaliedo animation */}
                    <BentoBox left={384} top={276} width={364} height={230} href="https://www.behance.net/gallery/239344859/Kaleido-Website">
                        <img src="/kaliedo.gif" alt="Kaliedo Animation"
                            style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '8px', display: 'block' }} />
                    </BentoBox>

                    {/* Col 3 top — myth (same 15px padding as all other boxes via BentoBox) */}
                    <BentoBox left={758} top={0} width={201} height={238} href="https://www.behance.net/gallery/239344859/Kaleido-Website">
                        <BoxImg src="/myth.jpg" alt="Myth vs Fact" objectPosition="top" />
                    </BentoBox>
                    {/* Col 3 mid — counsellor */}
                    <BentoBox left={758} top={249} width={201} height={150} href="https://www.behance.net/gallery/239344859/Kaleido-Website">
                        <BoxImg src="/counsellor 2.jpg" alt="Counsellor" />
                    </BentoBox>
                    {/* Col 3 bottom — arrow (bigger, with padding) */}
                    <ArrowBox left={758} top={411} width={201} height={95} href="https://www.behance.net/gallery/239344859/Kaleido-Website" />

                    <TextContent
                        left={0} top={540} width={952}
                        title="Kaliedo - An Autism Support College Portal"
                        desc="Kaliedo is a campus-focused digital platform designed to improve awareness and support for autistic students. By combining educational resources, myth-busting content, and counselor connectivity in a simple and approachable interface, the platform aims to foster understanding and create a more inclusive college ecosystem."
                    />
                </div>

                {/* ════════════ 3. VC DEPARTMENT (top: 1496) ════════════ */}
                <div ref={ref3} style={{ ...fade3, position: 'absolute', left: '4px', top: '1496px', width: '959px', height: '702px' }}>
                    {/* Col 1 — vc first box + 4vc with 15px gap */}
                    <BentoBox left={0} top={0} width={304} height={506} href="https://www.behance.net/gallery/244551185/From-Chaos-to-Clarity-Visual-Communication-Identity">
                        <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', gap: '15px' }}>
                            <img src="/vc first box.jpg" alt="VC First Box"
                                style={{ width: '100%', flex: '1', objectFit: 'cover', borderRadius: '8px', display: 'block', minHeight: 0 }} loading="lazy" />
                            <img src="/4 vc .jpg" alt="VC branding"
                                style={{ width: '100%', flex: '0 0 auto', height: 'auto', borderRadius: '6px', display: 'block' }} loading="lazy" />
                        </div>
                    </BentoBox>

                    {/* Col 2 top — Green-1.png + Green.png stacked with 15px gap */}
                    <BentoBox left={313} top={0} width={223} height={200} href="https://www.behance.net/gallery/244551185/From-Chaos-to-Clarity-Visual-Communication-Identity">
                        <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', gap: '15px', alignItems: 'center', justifyContent: 'center' }}>
                            <img src="/Green-1.png" alt="VC Green 1"
                                style={{ width: '60%', height: 'auto', objectFit: 'contain', display: 'block' }} loading="lazy" />
                            <img src="/Green.png" alt="VC Green 2"
                                style={{ width: '60%', height: 'auto', objectFit: 'contain', display: 'block' }} loading="lazy" />
                        </div>
                    </BentoBox>
                    {/* Col 2 bottom — IMG_8673 (converted from HEIC to JPG) */}
                    <BentoBox left={313} top={211} width={222} height={296} href="https://www.behance.net/gallery/244551185/From-Chaos-to-Clarity-Visual-Communication-Identity">
                        <BoxImg src="/IMG_8673.jpg" alt="VC Materials" />
                    </BentoBox>

                    {/* Col 3 — vc box right */}
                    <BentoBox left={545} top={0} width={414} height={401} href="https://www.behance.net/gallery/244551185/From-Chaos-to-Clarity-Visual-Communication-Identity">
                        <BoxImg src="/vc box right.jpg" alt="VC Poster" />
                    </BentoBox>
                    {/* Bottom row — gif + arrow (bigger arrow) */}
                    <BentoBox left={545} top={411} width={203} height={95} href="https://www.behance.net/gallery/244551185/From-Chaos-to-Clarity-Visual-Communication-Identity">
                        <img src="/colour vc post gif.gif" alt="VC Animation"
                            style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '6px' }} />
                    </BentoBox>
                    <ArrowBox left={758} top={411} width={201} height={95} href="https://www.behance.net/gallery/244551185/From-Chaos-to-Clarity-Visual-Communication-Identity" />

                    <TextContent
                        left={0} top={540} width={952}
                        title="VC Department Identity"
                        desc="Designed a visual identity for the Visual Communication Department that reflects its culture of listening, ideating, and creating through a playful yet structured visual language. The identity was developed for applications such as screen-printed tote bags and department T-shirts, creating a recognizable and expressive visual presence for the department."
                    />
                </div>

                {/* ════════════ 4. KLQUE.AI (top: 2368) ════════════ */}
                <div ref={ref4} style={{ ...fade4, position: 'absolute', left: '4px', top: '2368px', width: '959px', height: '513px' }}>
                    {/* Left — large frame */}
                    <BentoBox left={0} top={0} width={537} height={364} href="https://www.behance.net/gallery/245325549/Klqueai-Brand-Guidelines">
                        <video
                            src="/compresses brandbook.mov"
                            autoPlay loop muted playsInline
                            preload="auto"
                            style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '8px' }}
                        />
                    </BentoBox>

                    {/* Right top — book mockup */}
                    <BentoBox left={550} top={0} width={409} height={257} href="https://www.behance.net/gallery/245325549/Klqueai-Brand-Guidelines">
                        <BoxImg src="/Free_Book_Mockup_2.jpg" alt="Klque Book" />
                    </BentoBox>
                    {/* Right bottom — logo (with padding, fitted inside) */}
                    <BentoBox left={550} top={270} width={195} height={94} href="https://www.behance.net/gallery/245325549/Klqueai-Brand-Guidelines">
                        <div style={{ width: '100%', height: '100%', background: '#000000', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <img src="/klque logo.png" alt="Klque Logo"
                                style={{ width: '70%', height: '70%', objectFit: 'contain', display: 'block' }} loading="lazy" />
                        </div>
                    </BentoBox>
                    {/* Right bottom — arrow (bigger) */}
                    <ArrowBox left={758} top={270} width={201} height={94} href="https://www.behance.net/gallery/245325549/Klqueai-Brand-Guidelines" />

                    <TextContent
                        left={0} top={400} width={952}
                        title="Klque.ai - Brand Guidelines"
                        desc="Developed the brandbook layout and defined a framework for the consistent use of the existing brand assets across platforms. The project focused on organizing guidelines for applying the identity across digital and print touchpoints."
                    />
                </div>

            </div>

            {/* "More to come soon..." — SF Pro Semibold 590, 20px at 1920 → ~15px */}
            <p ref={refMore} style={{ ...fadeMore,
                fontFamily: '"SF Pro", "SF Pro Display", -apple-system, BlinkMacSystemFont, sans-serif',
                fontWeight: 590,
                fontSize: '15px',
                lineHeight: '1.4',
                color: '#000000',
                textAlign: 'center',
                margin: '40px 0 0 0',
            }}>
                More to come soon...
            </p>
        </section>
    );
}
