import { useState, useEffect } from 'react';
import EncryptedText from './EncryptedText';

interface SplashScreenProps {
    onComplete: () => void;
}

function SplashScreen({ onComplete }: SplashScreenProps) {
    const [animationComplete, setAnimationComplete] = useState(false);

    // Transition to main app after text reveals
    useEffect(() => {
        const timer = setTimeout(() => {
            setAnimationComplete(true);
            // Small delay after animation completes before transitioning
            setTimeout(onComplete, 500);
        }, 1500); // Text reveal takes ~650ms (13 chars * 50ms), plus extra time

        return () => clearTimeout(timer);
    }, [onComplete]);

    return (
        <div
            className='fixed inset-0 flex items-center justify-center z-40'
            style={{
                background: '#F4E4E2',
                opacity: animationComplete ? 0 : 1,
                transition: 'opacity 0.5s ease-out',
                pointerEvents: animationComplete ? 'none' : 'auto',
            }}
        >
            {/* Centered Encrypted Text */}
            <EncryptedText
                text="Come on in !"
                className="text-[14px] font-semibold text-black"
                style={{
                    fontFamily: '"SF Pro", "SF Pro Display", -apple-system, BlinkMacSystemFont, sans-serif',
                }}
                revealDelayMs={50}
                flipDelayMs={30}
            />
        </div>
    );
}

export default SplashScreen;
