import { render, screen } from '@testing-library/react';
import App from './App';

test('トップページの見出しが表示される', () => {
  render(<App />);
  const heading = screen.getByRole('heading', {
    level: 1,
    name: /^スキルシートの\s*面倒くさいから解放$/,
  });
  expect(heading).toBeInTheDocument();
});
