import { render } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';

// Simple render function that includes BrowserRouter
// Don't include AuthProvider here as it's often mocked in tests
export function renderWithProviders(ui, options = {}) {
  function Wrapper({ children }) {
    return (
      <BrowserRouter>
        {children}
      </BrowserRouter>
    );
  }

  return render(ui, { wrapper: Wrapper, ...options });
}

// Re-export everything from React Testing Library
export * from '@testing-library/react';
export { renderWithProviders as render };
