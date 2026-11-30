import { RouterProvider, createBrowserRouter, createRoutesFromElements } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import AppDialogProvider from './components/ui/AppDialogProvider';
import { queryClient } from './lib/queryClient';
import { buildRoutes } from './routes';

const router = createBrowserRouter(createRoutesFromElements(buildRoutes()));

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppDialogProvider>
        <RouterProvider router={router} />
      </AppDialogProvider>
    </QueryClientProvider>
  );
}

export default App;
