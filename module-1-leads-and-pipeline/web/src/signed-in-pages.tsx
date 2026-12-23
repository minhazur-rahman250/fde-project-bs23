import { QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, Route, Routes } from 'react-router';
import { createQueryClient } from './api/queries.js';
import type { User } from './api/types.js';
import { Layout } from './components/layout.js';
import { PageHeading } from './components/parts.js';
import { EditLeadPage } from './pages/edit-lead-page.js';
import { LeadPage } from './pages/lead-page.js';
import { LeadsPage } from './pages/leads-page.js';
import { NewLeadPage } from './pages/new-lead-page.js';

const UnknownPage = () => (
  <>
    <PageHeading>This page was not found.</PageHeading>
    <Link to="/">Go to the leads</Link>
  </>
);

/** Every page behind sign-in. What was loaded for one person is gone when this leaves the screen. */
export default function SignedInPages({ user }: { user: User }) {
  const [queries] = useState(createQueryClient);
  return (
    <QueryClientProvider client={queries}>
      <Routes>
        <Route element={<Layout user={user} />}>
          <Route index element={<LeadsPage />} />
          <Route path="/leads/new" element={<NewLeadPage />} />
          <Route path="/leads/:id" element={<LeadPage />} />
          <Route path="/leads/:id/edit" element={<EditLeadPage />} />
          <Route path="*" element={<UnknownPage />} />
        </Route>
      </Routes>
    </QueryClientProvider>
  );
}
