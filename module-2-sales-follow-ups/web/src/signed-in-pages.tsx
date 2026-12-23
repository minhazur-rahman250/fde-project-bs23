import { QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, Route, Routes } from 'react-router';
import { createQueryClient } from './api/queries.js';
import type { User } from './api/types.js';
import { Layout } from './components/layout.js';
import { PageHeading } from './components/parts.js';
import { AccountPage } from './pages/account-page.js';
import { CallsPage } from './pages/calls-page.js';
import { EditLeadPage, NewLeadPage } from './pages/lead-form-pages.js';
import { LeadPage } from './pages/lead-page.js';
import { LeadsPage } from './pages/leads-page.js';
import { SalespeoplePage } from './pages/salespeople-page.js';
import { TeamPage } from './pages/team-page.js';
import { useWords } from './words/words.js';

function UnknownPage() {
  const { t } = useWords();
  return (
    <>
      <PageHeading>{t('notFound')}</PageHeading>
      <Link to="/">{t('toStart')}</Link>
    </>
  );
}

/** Every page behind sign-in. What was loaded for one person is gone when this leaves the screen. */
export default function SignedInPages({ user }: { user: User }) {
  const [queries] = useState(createQueryClient);
  const isManager = user.role === 'MANAGER';
  return (
    <QueryClientProvider client={queries}>
      <Routes>
        <Route element={<Layout user={user} />}>
          <Route index element={isManager ? <TeamPage /> : <CallsPage />} />
          <Route path="/leads" element={<LeadsPage />} />
          <Route path="/leads/new" element={<NewLeadPage />} />
          <Route path="/leads/:id" element={<LeadPage />} />
          <Route path="/account" element={<AccountPage />} />
          {isManager ? (
            <>
              <Route path="/calls" element={<CallsPage />} />
              <Route path="/salespeople" element={<SalespeoplePage />} />
            </>
          ) : (
            <Route path="/leads/:id/edit" element={<EditLeadPage />} />
          )}
          <Route path="*" element={<UnknownPage />} />
        </Route>
      </Routes>
    </QueryClientProvider>
  );
}
