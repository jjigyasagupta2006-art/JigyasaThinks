/**
 * ProjectsHeading — "Work Showcase"
 * SF Pro Semibold (590), 36px at 1920px reference.
 * Scaled to ~26px for the 1405px zoom wrapper.
 */
export default function ProjectsHeading() {
    return (
        <div style={{ margin: '0 auto', padding: '50px 40px 60px 40px', textAlign: 'center' }}>
            <h2
                style={{
                    fontFamily: '"SF Pro", "SF Pro Display", -apple-system, BlinkMacSystemFont, sans-serif',
                    fontWeight: 590,
                    fontSize: '36px',
                    lineHeight: '1.2',
                    color: '#000000',
                    margin: 0,
                    letterSpacing: '0.5px',
                }}
            >
                Work Showcase
            </h2>
        </div>
    );
}
