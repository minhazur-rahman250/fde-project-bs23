import { QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { Navigate, RouterProvider, type RouteObject } from 'react-router';
import { createQueryClient } from './api/queries';
import { Layout } from './components/Layout';
import { ApplyPage } from './pages/ApplyPage';
import { ApprovalsPage } from './pages/ApprovalsPage';
import { EmployeeBalancesPage, MyBalancesPage } from './pages/BalancePages';
import { EmployeesPage } from './pages/EmployeesPage';
import { LeaveTypesPage } from './pages/LeaveTypesPage';
import { FaultPage, MessagePage } from './pages/MessagePage';
import { RequestDetailPage } from './pages/RequestDetailPage';
import { AllRequestsPage, MyRequestsPage } from './pages/RequestListPages';
import { SignInPage } from './pages/SignInPage';
import { TeamsPage } from './pages/TeamsPage';
import { firstPage } from './session/pages';
import { useUser } from './session/session';

const FirstPage = () => <Navigate to={firstPage(useUser().role)} replace />;

export const routes: RouteObject[] = [
  { path: '/sign-in', element: <SignInPage />, errorElement: <FaultPage /> },
  {
    element: <Layout />,
    errorElement: <FaultPage />,
    children: [
      {
        // A page that fails leaves the navigation in place.
        errorElement: <FaultPage />,
        children: [
          { path: '/', element: <FirstPage /> },
          { path: '/apply', element: <ApplyPage /> },
          { path: '/my-requests', element: <MyRequestsPage /> },
          { path: '/requests/:id', element: <RequestDetailPage /> },
          { path: '/my-balances', element: <MyBalancesPage /> },
          { path: '/approvals', element: <ApprovalsPage /> },
          { path: '/all-requests', element: <AllRequestsPage /> },
          { path: '/employees', element: <EmployeesPage /> },
          { path: '/employees/:id/balances', element: <EmployeeBalancesPage /> },
          { path: '/teams', element: <TeamsPage /> },
          { path: '/leave-types', element: <LeaveTypesPage /> },
          { path: '*', element: <MessagePage title="Page not found." /> },
        ],
      },
    ],
  },
];

type Router = Parameters<typeof RouterProvider>[0]['router'];

export function App({ router }: { router: Router }) {
  const [queries] = useState(createQueryClient);
  return (
    <QueryClientProvider client={queries}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}
