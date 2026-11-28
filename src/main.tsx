import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router'
import { App } from './App'
import '@fontsource-variable/plus-jakarta-sans/wght.css'
import './index.css'

const queryClient = new QueryClient({
  defaultOptions: {
    // Data only changes through this app (single admin), so cached lists stay valid until a mutation invalidates them.
    queries: { retry: 1, refetchOnWindowFocus: false, staleTime: 60_000, gcTime: 5 * 60_000 },
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
)
