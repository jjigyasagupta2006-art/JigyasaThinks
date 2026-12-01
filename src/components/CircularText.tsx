interface CircularTextProps {
    text: string;
    radius: number;
    fontSize?: number;
    className?: string;
}

function CircularText({ text, radius, fontSize = 10, className = '' }: CircularTextProps) {
    const characters = text.split('');
    const degreesPerChar = 360 / characters.length;

    return (
        <div
            className={className}
            style={{
                position: 'absolute',
                width: radius * 2,
                height: radius * 2,
                left: '50%',
                top: '50%',
                transform: 'translate(-50%, -50%)',
            }}
        >
            {characters.map((char, i) => {
                const rotation = degreesPerChar * i - 90; // Start from top
                const angleRad = (rotation * Math.PI) / 180;

                // Position each character on the circle
                const x = radius + Math.cos(angleRad) * radius;
                const y = radius + Math.sin(angleRad) * radius;

                return (
                    <span
                        key={i}
                        style={{
                            position: 'absolute',
                            left: `${x}px`,
                            top: `${y}px`,
                            fontSize: `${fontSize}px`,
                            fontFamily: '"SF Pro", "SF Pro Display", -apple-system, BlinkMacSystemFont, sans-serif',
                            fontWeight: 300,
                            transform: `translate(-50%, -50%) rotate(${rotation + 90}deg)`,
                            display: 'inline-block',
                        }}
                    >
                        {char}
                    </span>
                );
            })}
        </div>
    );
}

export default CircularText;
