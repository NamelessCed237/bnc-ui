import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { BncApp } from '../app/BncApp';
import { defineConfig } from '../app/config';
import { reactRouter } from '../router/react-router';

it('affiche le layout flottant avec son action, ses compteurs et son pied de sidebar', async () => {
  const onCreate = vi.fn();
  render(
    <BncApp
      config={defineConfig({
        app: { name: 'Test app' },
        i18n: { defaultLocale: 'en', detectBrowserLocale: false },
        router: reactRouter({ mode: 'memory', initialPath: '/inbox' }),
        routes: [{ path: '/inbox', component: () => <p>content</p>, label: 'Inbox' }],
        layout: {
          variant: 'floating',
          siderAction: { label: 'Create', onClick: onCreate },
          siderFooter: [{ label: 'Get help', path: '/help' }],
          menuBadges: { '/inbox': 15 },
        },
      })}
    />,
  );
  expect(await screen.findByText('content')).toBeTruthy();
  expect(screen.getByText('15')).toBeTruthy();
  expect(screen.getByText('Get help')).toBeTruthy();
  expect(screen.getByText('Settings')).toBeTruthy();
  await userEvent.click(screen.getByText('Create'));
  expect(onCreate).toHaveBeenCalledOnce();
});
