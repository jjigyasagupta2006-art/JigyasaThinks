import { StrictMode, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import BottomBlur from './BottomBlur.tsx'

// Each page is loaded only on its own path, so no page carries another's code.
const App = lazy(() => import('./App.tsx'))
const DevPage = lazy(() => import('./DevPage.tsx'))
const NewwPage = lazy(() => import('./NewwPage.tsx'))
const LatestPage = lazy(() => import('./latest/Latest.tsx'))
const NewAboutPage = lazy(() => import('./newabout/NewAbout.tsx'))

// No router. The portfolio (latest/Latest.tsx) is the home page: "/", "/latest" and any unknown path.
// /newabout is its About page; /old is the previous portfolio; /dev and /neww are earlier experiments.
// /neww/about is the Works page with its About open. vercel.json rewrites all paths to
// index.html so these also work on a direct load.
const path = window.location.pathname.replace(/\/+$/, '')
const isDevPage = path === '/dev'
const isNewwPage = path === '/neww' || path === '/neww/about'
const isOldPage = path === '/old'
const isNewAboutPage = path === '/newabout'
// The live site (home and About) gets the bottom-edge blur; the older pages are left as they were.
const hasBottomBlur = !isDevPage && !isNewwPage && !isOldPage

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isDevPage ? (
      <Suspense fallback={null}>
        <DevPage />
      </Suspense>
    ) : isNewwPage ? (
      <Suspense fallback={null}>
        <NewwPage />
      </Suspense>
    ) : isNewAboutPage ? (
      <Suspense fallback={null}>
        <NewAboutPage />
      </Suspense>
    ) : isOldPage ? (
      <Suspense fallback={null}>
        <App />
      </Suspense>
    ) : (
      <Suspense fallback={null}>
        <LatestPage />
      </Suspense>
    )}
    {hasBottomBlur && <BottomBlur />}
  </StrictMode>,
)
