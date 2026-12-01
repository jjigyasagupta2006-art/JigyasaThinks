import { dottedArc, dottedPath, dottedRect, type DotSpec } from './dots';
import type { CompanionKind } from './types';

/**
 * Keepsake companions: the first discovery in each world adds a small dotted
 * figure that trails behind her (the reference's fish / light / block / gift …),
 * and they gather again on the atlas page. ~44 u across, centred on (0, 0).
 */

const D = (colors: number[], seed: number, spacing = 3.2) => ({ spacing, r: [0.8, 1.5] as [number, number], colors, alpha: [0.55, 0.95] as [number, number], seed, jitter: 0.3 });

export function companionDots(kind: CompanionKind): DotSpec[] {
    switch (kind) {
        case 'lily': {
            const out: DotSpec[] = [...dottedPath([[0, 20], [1, -2]], D([0, 2], 1))];
            for (let k = 0; k < 6; k++) {
                const a = -Math.PI / 2 + (k - 2.5) * 0.5;
                out.push(...dottedPath([[1, -4], [1 + Math.cos(a) * 14, -4 + Math.sin(a) * 14]], D([1, 4], 10 + k, 2.8)));
            }
            return out;
        }
        case 'phone':
            return [...dottedRect(-11, -20, 22, 40, D([0, 2], 2)), ...dottedPath([[-4, -16], [4, -16]], D([0], 3, 2.5)), ...dottedRect(-7, -11, 14, 22, D([5, 1], 4, 3.6))];
        case 'rosette': {
            const out: DotSpec[] = [];
            for (let k = 0; k < 8; k++) {
                const a = (k / 8) * Math.PI * 2;
                out.push(...dottedPath([[0, 0], [Math.cos(a) * 18, Math.sin(a) * 18]], D([k % 2 ? 1 : 4, 2], 20 + k, 3.4)));
            }
            return [...out, ...dottedArc(0, 0, 7, D([0], 30, 3))];
        }
        case 'block': {
            const out: DotSpec[] = [];
            for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2 === 0 || i === 1) out.push(...dottedRect(-15 + i * 10, -15 + j * 10, 9, 9, D([j === 1 ? 6 : 5, 0], 40 + i * 3 + j, 3)));
            return out;
        }
        case 'book':
            return [
                ...dottedPath([[-20, -10], [0, -6], [0, 14], [-20, 10], [-20, -10]], D([0, 2], 50)),
                ...dottedPath([[0, -6], [20, -10], [20, 10], [0, 14]], D([0, 2], 51)),
                ...dottedPath([[-15, -3], [-5, -1]], D([1], 52, 2.6)),
                ...dottedPath([[5, -1], [15, -3]], D([1], 53, 2.6)),
            ];
        case 'blossom': {
            const out: DotSpec[] = [];
            for (let k = 0; k < 5; k++) {
                const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
                out.push(...dottedArc(Math.cos(a) * 9, Math.sin(a) * 9, 7, D([1, 4], 60 + k, 2.8)));
            }
            return [...out, ...dottedArc(0, 0, 3, D([0], 70, 2))];
        }
    }
}
