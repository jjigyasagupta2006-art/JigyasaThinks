/**
 * AboutSection — Pixel-perfect match to the Figma CSS dump.
 * All positions are absolute within the 1647×784 Frame 43 coordinate system.
 * A zoom factor of 1405/1920 maps the 1920px Figma coords into the 1405px wrapper.
 */

// ── Pill: shadow (dark pink) + front (light pink) with offset ────────────────

interface PillProps {
    x: number;       // left in Frame 43
    y: number;       // top in Frame 43
    rotate: number;
    label: string;
    wide: boolean;   // narrow=202px, wide=237-238px
    shadowX: number; // shadow left offset within frame
    shadowY: number; // shadow top offset within frame
    frontX: number;  // front left offset within frame
    frontY: number;  // front top offset within frame
}

const Pill = ({ x, y, rotate, label, wide, shadowX, shadowY, frontX, frontY }: PillProps) => {
    const pillW = wide ? 238 : 202;
    const frontW = wide ? 237 : 202;
    const frameW = wide ? 240 : 205;
    const frameH = wide ? 62 : 66;
    const H = 62;

    return (
        <div style={{
            position: 'absolute',
            left: `${x}px`,
            top: `${y}px`,
            width: `${frameW}px`,
            height: `${frameH}px`,
            ...(rotate !== 0 ? { transform: `rotate(${rotate}deg)` } : {}),
        }}>
            {/* Shadow (dark pink, offset) */}
            <div style={{
                position: 'absolute',
                left: `${shadowX}px`,
                top: `${shadowY}px`,
                width: `${pillW}px`,
                height: `${H}px`,
                background: '#B83757',
                border: '0.5px solid #000',
                borderRadius: '40px',
                boxSizing: 'border-box',
            }} />
            {/* Front (light pink, on top) */}
            <div style={{
                position: 'absolute',
                left: `${frontX}px`,
                top: `${frontY}px`,
                width: `${frontW}px`,
                height: `${H}px`,
                background: '#F4E4E2',
                border: '0.5px solid #000',
                borderRadius: '40px',
                boxSizing: 'border-box',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
            }}>
                <span style={{
                    fontFamily: '"SF Pro", -apple-system, sans-serif',
                    fontWeight: 510,
                    fontSize: '25px',
                    lineHeight: '60px',
                    color: '#B83757',
                    textAlign: 'center',
                    whiteSpace: 'nowrap',
                }}>
                    {label}
                </span>
            </div>
        </div>
    );
};

// ── Pill data (positions relative to Frame 43) ──────────────────────────────

const PILLS: PillProps[] = [
    // Left column
    { x: 325, y: 258, rotate: 8, label: 'Process', wide: false, shadowX: 8, shadowY: 7, frontX: 3.53, frontY: 0.42 },
    { x: 179, y: 439, rotate: 0, label: 'Good vibes', wide: true, shadowX: 10, shadowY: 0, frontX: 3, frontY: 0 },
    { x: 276, y: 588, rotate: -8, label: 'prototyping', wide: false, shadowX: 9, shadowY: 6, frontX: 2.97, frontY: 0 },
    // Right column
    { x: 1133, y: 249, rotate: -8, label: 'Teamwork', wide: false, shadowX: -2, shadowY: 8, frontX: 2.97, frontY: 0 },
    { x: 1259, y: 430, rotate: 0, label: 'Problem Solving', wide: true, shadowX: -5, shadowY: 0, frontX: 3, frontY: 0 },
    { x: 1161, y: 580, rotate: 8, label: 'Visual Design', wide: true, shadowX: -4, shadowY: 6, frontX: 2.97, frontY: 0.42 },
];

// ─────────────────────────────────────────────────────────────────────────────

export default function AboutSection() {
    // Zoom: maps 1920px Figma coords → 1405px wrapper
    const FIGMA_ZOOM = 1405 / 1920;

    return (
        <section style={{
            width: '100%',
            display: 'flex',
            justifyContent: 'center',
            padding: '40px 0',
            background: 'transparent',
        }}>
            {/* Frame 43: 1647×784 root container */}
            <div style={{
                position: 'relative',
                width: '1647px',
                height: '784px',
                zoom: FIGMA_ZOOM,
                flexShrink: 0,
            }}>

                {/* Pink shadow card (Rectangle 253) */}
                <div style={{
                    position: 'absolute',
                    left: '0px',
                    top: '32px',
                    width: '1617px',
                    height: '752px',
                    background: '#FFC1D0',
                    border: '1px solid #000',
                    borderRadius: '40px',
                    boxSizing: 'border-box',
                }} />

                {/* White card (Rectangle 242) */}
                <div style={{
                    position: 'absolute',
                    left: '30px',
                    top: '0px',
                    width: '1617px',
                    height: '752px',
                    background: '#FFFFFF',
                    border: '1px solid #000',
                    borderRadius: '40px',
                    boxSizing: 'border-box',
                }} />

                {/* Heading (Frame 41) */}
                <div style={{
                    position: 'absolute',
                    left: '397px',
                    top: '53px',
                    width: '852px',
                    textAlign: 'center',
                }}>
                    <span style={{
                        fontFamily: '"SF Pro", "SF Pro Display", -apple-system, BlinkMacSystemFont, sans-serif',
                        fontWeight: 590,
                        fontSize: '45px',
                        lineHeight: '50px',
                        color: '#000000',
                    }}>
                        Designer by day,<br />
                        curious human the rest of the time.<br />
                        <span style={{ color: '#666666', fontWeight: 500, fontSize: '30px' }}>
                            The person behind the portfolio.
                        </span>
                    </span>
                </div>

                {/* ── Pills ── */}
                {PILLS.map((p) => (
                    <Pill key={p.label} {...p} />
                ))}

                {/* "What I bring to the table.." — curved text arc above character */}
                <svg
                    style={{
                        position: 'absolute',
                        left: '620px',
                        top: '290px',
                        width: '440px',
                        height: '120px',
                        overflow: 'visible',
                        zIndex: 4,
                    }}
                    viewBox="0 0 440 120"
                    fill="none"
                >
                    <defs>
                        <path
                            id="curvedTextPath"
                            d="M 30,110 Q 220,-10 410,110"
                            fill="none"
                        />
                    </defs>
                    <text
                        fontFamily='"SF Pro", -apple-system, sans-serif'
                        fontWeight={590}
                        fontSize="26"
                        fill="#000000"
                        textAnchor="middle"
                    >
                        <textPath href="#curvedTextPath" startOffset="50%">
                            What i bring to the table..
                        </textPath>
                    </text>
                </svg>

                {/* Character illustration */}
                <img
                    src="/character2.png"
                    alt="Jigyasa character"
                    style={{
                        position: 'absolute',
                        left: '686px',
                        top: '376.8px',
                        width: '306px',
                        height: '301px',
                        objectFit: 'contain',
                        zIndex: 3,
                        filter: 'drop-shadow(0 8px 20px rgba(0,0,0,0.12))',
                    }}
                    loading="lazy"
                />

            </div>
        </section>
    );
}
