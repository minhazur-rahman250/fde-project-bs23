import { QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, Route, Routes } from 'react-router';
import { createQueryClient } from './api/queries.js';
import type { User } from './api/types.js';
import { Layout } from './components/layout.js';
import { PageHeading } from './components/parts.js';
import { AccountPage } from './pages/account-page.js';
import { EditDealPage, NewDealPage } from './pages/deal-form-pages.js';
import { DealPage } from './pages/deal-page.js';
import { DealsPage } from './pages/deals-page.js';
import { MonthPage } from './pages/month-page.js';
import { ProductsPage } from './pages/products-page.js';
import { QuotationFormPage } from './pages/quotation-form-page.js';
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
  return (
    <QueryClientProvider client={queries}>
      <Routes>
        <Route element={<Layout user={user} />}>
          <Route path="/deals/:id" element={<DealPage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/account" element={<AccountPage />} />
          {user.role === 'DIRECTOR' ? (
            <>
              <Route index element={<MonthPage />} />
              <Route path="/deals" element={<DealsPage />} />
            </>
          ) : (
            <>
              <Route index element={<DealsPage />} />
              <Route path="/deals/new" element={<NewDealPage />} />
              <Route path="/deals/:id/edit" element={<EditDealPage />} />
              <Route path="/deals/:id/quotation" element={<QuotationFormPage />} />
            </>
          )}
          <Route path="*" element={<UnknownPage />} />
        </Route>
      </Routes>
    </QueryClientProvider>
  );
}
