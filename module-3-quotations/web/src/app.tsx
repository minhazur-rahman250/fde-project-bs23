import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { Faults } from './components/faults.js';
import { Loading } from './components/parts.js';
import { session } from './lib/session.js';
import { useStore } from './lib/store.js';
import { SignInPage } from './pages/sign-in-page.js';

// Loaded apart, so that a first visit on a slow phone gets the sign-in page sooner.
const loadPages = () => import('./signed-in-pages.js');
const SignedInPages = lazy(loadPages);

function SignIn() {
  // Fetched while the person types. If this fails, signing in tries it again.
  useEffect(() => void loadPages().catch(() => undefined), []);
  return <SignInPage />;
}

function SignedInOnly() {
  const current = useStore(session);
  if (!current) return <Navigate to="/sign-in" replace />;
  return (
    <Suspense fallback={<Loading />}>
      <SignedInPages key={current.token} user={current.user} />
    </Suspense>
  );
}

export const App = () => (
  <Faults>
    <BrowserRouter>
      <Routes>
        <Route path="/sign-in" element={<SignIn />} />
        <Route path="*" element={<SignedInOnly />} />
      </Routes>
    </BrowserRouter>
  </Faults>
);
