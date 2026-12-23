import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router';
import { Faults, Layout } from './components/layout.js';
import { PageHeading } from './components/parts.js';
import { session } from './lib/session.js';
import { useStore } from './lib/store.js';
import { EditLeadPage } from './pages/edit-lead-page.js';
import { LeadPage } from './pages/lead-page.js';
import { LeadsPage } from './pages/leads-page.js';
import { NewLeadPage } from './pages/new-lead-page.js';
import { SignInPage } from './pages/sign-in-page.js';

function SignedInOnly() {
  const current = useStore(session);
  return current ? <Layout user={current.user} /> : <Navigate to="/sign-in" replace />;
}

const UnknownPage = () => (
  <>
    <PageHeading>This page was not found.</PageHeading>
    <Link to="/">Go to the leads</Link>
  </>
);

export const App = ({ queries }: { queries: QueryClient }) => (
  <Faults>
    <QueryClientProvider client={queries}>
      <BrowserRouter>
        <Routes>
          <Route path="/sign-in" element={<SignInPage />} />
          <Route element={<SignedInOnly />}>
            <Route index element={<LeadsPage />} />
            <Route path="/leads/new" element={<NewLeadPage />} />
            <Route path="/leads/:id" element={<LeadPage />} />
            <Route path="/leads/:id/edit" element={<EditLeadPage />} />
            <Route path="*" element={<UnknownPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  </Faults>
);
