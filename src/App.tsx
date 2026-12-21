import { lazy, Suspense, useState } from 'react';
import { BuildProvider } from './build';
import Guide from './components/Guide';
import Intro from './components/Intro';
import Toast from './components/Toast';
import { SecretsProvider } from './secrets';
import About from './sections/About';
import Contact from './sections/Contact';
import Contributions from './sections/Contributions';
import Footer from './sections/Footer';
import Header from './sections/Header';
import Hero from './sections/Hero';
import Log from './sections/Log';
import Projects from './sections/Projects';
import Skills from './sections/Skills';

// three.js only loads after the page itself, so the first paint stays fast.
const VoxelDog = lazy(() => import('./components/VoxelDog'));

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function App() {
  const [reduced] = useState(reducedMotion);

  return (
    <SecretsProvider>
      <BuildProvider>
        <a
          href="#projects"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-cream focus:px-4 focus:py-2 focus:text-ink"
        >
          Skip to content
        </a>
        <Suspense fallback={null}>
          <VoxelDog reduced={reduced} />
        </Suspense>
        <Intro />
        <Header />
        <main className="relative z-[1] overflow-x-clip">
          <Hero />
          <Projects />
          <About />
          <Skills />
          <Contributions />
          <Log />
          <Contact />
        </main>
        <div className="relative z-[1]">
          <Footer />
        </div>
        <Guide />
        <Toast />
      </BuildProvider>
    </SecretsProvider>
  );
}
