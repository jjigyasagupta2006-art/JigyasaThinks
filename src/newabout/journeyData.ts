/**
 * Her journey on /newabout, in the words of her Figma design (2026-12-01). Six checkpoints, in
 * this order; the last is open-ended, just a heading. To update the journey, edit this list.
 */
/** Words and line breaks exactly as in her Figma frame (read from Figma); on narrow screens the lines flow together. */
export type Checkpoint = { title: string; when?: string; text?: string[] };

export const JOURNEY: Checkpoint[] = [
    {
        title: 'Finding Design',
        when: '2020',
        text: ['I explored different fields, connected my childhood hobbies', 'and interests, and gradually realised that design was where I', 'wanted to be.'],
    },
    {
        title: 'Design School',
        when: '2023',
        text: ['Completed my higher education and began my Bachelor of', 'Design at UID, taking my first steps into the design world.'],
    },
    {
        title: 'Product Design',
        when: '2025',
        text: ['Found my way into product Design. The problem-', 'solving side of it just clicked, and i knew it was made', 'for me.'],
    },
    {
        title: 'First Internship',
        when: 'May 2026',
        text: ['Started my first internship at Zee Entertainment Enterprises', 'Limited. Worked closely with PMs, collaborated with teams,', 'and shipped projects while learning how things work in the', 'industry'],
    },
    {
        title: 'First Config',
        when: 'October 2026',
        text: ['Attended my first ever Figma Config in India, in', 'Bengaluru. Met amazing designers, learned a', 'lot that day.'],
    },
    // Open-ended: just the heading, as in her Figma design (no date, no words under it).
    { title: 'What’s Next??' },
];

/**
 * Her Figma design (file "personal-website", frame "About / Journey — draft v1", 1200 wide),
 * read with the Figma MCP on 2026-12-01: her hand-drawn path exactly as she drew it, and where
 * each marker, heading block and date sits. Coordinates are in the frame's pixels.
 */
export const FIGMA = {
    frameW: 1200,
    /** Bottom of the intro text in the frame: the journey section starts here. Its text box is 460 wide. */
    introBottom: 195,
    introW: 460,
    /** The path vector's position in the frame, and its own path data (local coordinates). */
    path: {
        x: 471.688,
        y: 243.825,
        w: 267.585,
        h: 2241.174,
        d: 'M 128.31202697753906 20.175052642822266 C 124.31201171875 4.175239562988281 81.81201171875 -15.824928283691406 99.81201171875 20.175067901611328 C 106.81201171875 29.17523956298828 110.31202697753906 36.17505073547363 128.31202697753906 20.175052642822266 Z M 128.31202697753906 20.175052642822266 C 131.31201171875 15.675338745117188 144.31201171875 -15.824783325195312 156.31201171875 13.675216674804688 C 160.31201171875 17.675116539001465 160.31201171875 54.17523956298828 128.31202697753906 20.175052642822266 Z M 128.31202697753906 20.175052642822266 C 130.01202702522278 31.875051498413086 126.91202735900879 67.37506675720215 138.31202697753906 90.17506408691406 C 149.71202659606934 112.97506141662598 182.21200275421143 116.9749755859375 196.91200256347656 157.1749725341797 C 211.6120023727417 197.37496948242188 249.21202659606934 273.17493438720703 226.31202697753906 331.1749267578125 C 203.4120273590088 389.17491912841797 96.31204605102539 447.1747512817383 59.7120475769043 505.17474365234375 C 23.112049102783203 563.1747360229492 -16.08797788619995 621.1747512817383 6.812021732330322 679.1747436523438 C 29.61202096939087 737.1747360229492 145.23559188842773 792.17529296875 196.91200256347656 853.1747436523438 C 220.11275100708008 880.5611839294434 258.7120113372803 923.1753005981445 235.81201171875 981.17529296875 C 213.01201248168945 1039.1752853393555 102.2120475769043 1140.97505569458 59.7120475769043 1201.175048828125 C 17.212047576904297 1261.37504196167 -4.287965774536133 1325.875057220459 18.512033462524414 1388.175048828125 C 41.41203308105469 1450.475040435791 156.41200256347656 1516.875057220459 196.91200256347656 1575.175048828125 C 237.41200256347656 1633.475040435791 284.4119987487793 1683.875057220459 261.61199951171875 1738.175048828125 C 238.71199989318848 1792.475040435791 98.2120475769043 1854.4750518798828 59.7120475769043 1901.175048828125 C 21.212047576904297 1947.8750457763672 18.91202163696289 1961.4749336242676 30.312021255493164 2018.1749267578125 C 41.71202087402344 2074.8749198913574 112.01202774047852 2203.974075317383 128.31202697753906 2241.174072265625',
        /** Her stroke: 2 px, tiny square dots every 8 px; it fades out over the last 13.3% of its height. */
        weight: 2,
        gap: 8,
        fadeFrom: 0.867,
    },
    /** Each checkpoint: marker centre, heading block (top-left and width), date (top-left; none on the last). */
    stops: [
        { marker: [668.6, 401], text: [354, 371, 309], titleW: 103, date: [689, 394] },
        { marker: [619, 664], text: [643, 655, 322], titleW: 100, date: [559, 657] },
        { marker: [482, 929], text: [200, 885, 269], titleW: 106, date: [500, 922] },
        { marker: [713, 1182], text: [732, 1152, 304], titleW: 103, date: [617, 1176] },
        { marker: [507, 1485], text: [248, 1450, 232], titleW: 80, date: [528, 1478] },
        { marker: [649, 1796], text: [671, 1787, 300], titleW: 101 },
    ] as { marker: [number, number]; text: [number, number, number]; titleW: number; date?: [number, number] }[],
};
