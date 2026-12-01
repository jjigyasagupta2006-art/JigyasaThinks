import { SITE } from '../neww/site';
import { LATEST_WORKS } from './works';

/**
 * What "Chat with Jigyasa" says. Not an AI: it answers from what her portfolio already
 * says (her bio, skills, Behance projects and links) and, for anything else, says it
 * doesn't know and points to her email. Replies are plain text with [label](url) links.
 */

export const GREETING = `Hey, I'm Jigyasa. Well, a little chat version of me. Ask me about my work, how I design, or how to reach me.`;

const link = (label: string, href: string) => `[${label}](${href})`;
const email = link(SITE.email, `mailto:${SITE.email}`);
const has = (q: string, ...words: string[]) => words.some((w) => new RegExp(`\\b${w}`, 'i').test(q));

export function reply(raw: string): string {
    const q = raw.trim();
    if (!q) return '';

    // A project by name.
    const named = LATEST_WORKS.find((w) => w.title.toLowerCase().split(/[\s.]+/).some((t) => t.length > 3 && q.toLowerCase().includes(t)));
    if (named) return `${named.title} is one of mine (${named.tag.toLowerCase()}). The whole story is on Behance: ${link('see it here', named.href)}.`;

    if (/^\s*(hi+|hey+|hello+|hiya|yo|namaste|heyy*)\b/i.test(q) && q.split(/\s+/).length <= 4) return `Hi! Nice to meet you. Want to see my work, or are you here to say hello properly? Either way, I'm all ears.`;
    if (has(q, 'thank', 'thx', 'ty\\b')) return `Anytime! If you'd like to talk properly, I'm at ${email}.`;
    if (has(q, 'work', 'project', 'portfolio', 'case stud', 'behance', 'show'))
        return `Here's a little tour of my work:\n${LATEST_WORKS.slice(0, 4)
            .map((w) => `• ${link(w.title, w.href)} (${w.tag.toLowerCase()})`)
            .join('\n')}\nThere's more on my ${link('Behance', SITE.links[0].href)}.`;
    if (has(q, 'skill', 'tool', 'good at', 'what do you do', 'what you do', 'do you do', 'service', 'speciali', 'disciplin'))
        return `I'm a ${SITE.role}. I work across ${SITE.disciplines.slice(0, 5).join(', ').toLowerCase()} and more, and I bring ${SITE.brings.slice(0, 4).join(', ').toLowerCase()} to the table.`;
    if (has(q, 'who', 'about', 'yourself', 'introduce', 'jigyasa'))
        return `${SITE.about} ${SITE.intro} You can ${link('read a little more about me', '/newabout')}.`;
    if (has(q, 'process', 'approach', 'how do you design', 'design'))
        return `${SITE.intro} It starts with curiosity: lots of questions, then sketches, prototypes and a lot of iterating until it feels right.`;
    if (has(q, 'hire', 'freelanc', 'available', 'availability', 'job', 'collab', 'work together', 'contact', 'reach', 'email', 'mail', 'talk'))
        return `I'd love to hear about it! Email me at ${email}, or find me on ${link('LinkedIn', SITE.links[1].href)}.`;
    if (has(q, 'linkedin', 'instagram', 'insta', 'social'))
        return `I'm on ${link('Behance', SITE.links[0].href)}, ${link('LinkedIn', SITE.links[1].href)} and ${link('Instagram', SITE.links[2].href)}.`;
    if (has(q, 'resume', 'cv')) return `My ${link('LinkedIn', SITE.links[1].href)} has the full story, and I'm happy to send my resume: ${email}.`;

    return `Hmm, that's past what this little version of me knows. Ask the real me at ${email}, I'll answer properly.`;
}

/** Splits a reply into text and links, for rendering. */
export function parts(text: string): { text: string; href?: string }[] {
    const out: { text: string; href?: string }[] = [];
    const re = /\[([^\]]+)\]\(([^)]+)\)/g;
    let last = 0;
    for (let m = re.exec(text); m; m = re.exec(text)) {
        if (m.index > last) out.push({ text: text.slice(last, m.index) });
        out.push({ text: m[1], href: m[2] });
        last = m.index + m[0].length;
    }
    if (last < text.length) out.push({ text: text.slice(last) });
    return out;
}
