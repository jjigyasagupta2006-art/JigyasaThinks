import NewwSite from './neww/NewwSite';

/**
 * NewwPage — served at /neww (Works) and /neww/about.
 * The earlier Works gallery hall (neww/WorksGallery.tsx with engine.ts) is kept, unused:
 * render <WorksGallery /> here instead to bring it back.
 */
export default function NewwPage() {
    return <NewwSite />;
}
