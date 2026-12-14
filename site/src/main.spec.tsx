import { act, fireEvent, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import site from '../plugin.site.json';

it('shows the Swift poster and keeps the capability explorer available', async () => {
  const host = document.createElement('div');
  host.id = 'root';
  document.body.append(host);
  vi.stubGlobal('ResizeObserver', class {
    observe = vi.fn();
    disconnect = vi.fn();
  });
  try {
    await act(async () => { await import('./main'); });
    const poster = screen.getByRole('img', { name: site.posterAlt });
    expect(poster).toHaveAttribute('src', '/identity/swift-developer.webp');
    fireEvent.click(screen.getByRole('button', { name: 'Capabilities' }));
    expect(poster).not.toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Illustration' }));
    expect(poster).toBeVisible();
    await act(async () => {
      window.history.pushState(null, '', '/docs#main-content');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(poster).not.toBeInTheDocument();
    await act(async () => {
      window.history.pushState(null, '', '/');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(screen.getByRole('img', { name: site.posterAlt })).toBeVisible();
  } finally {
    window.history.replaceState(null, '', '/');
    vi.unstubAllGlobals();
    host.remove();
  }
});
