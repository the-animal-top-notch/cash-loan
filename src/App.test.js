import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from './App';
import LoginPage from './pages/LoginPage';

test('renders instant path cash loan hero content', () => {
  render(<App />);
  expect(
    screen.getByRole('heading', {
      name: /instant funds for your next path/i,
    })
  ).toBeInTheDocument();
});

test('renders login page with username and password', () => {
  render(
    <MemoryRouter>
      <LoginPage />
    </MemoryRouter>
  );
  expect(screen.getByLabelText(/username/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
});
