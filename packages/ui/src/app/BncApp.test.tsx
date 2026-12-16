import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { AuthProvider } from '../core/auth/types';
import { defineResource } from '../core/resources/defineResource';
import { useResourcePage } from '../core/resources/RegistryContext';
import { memoryDataProvider } from '../providers/memory';
import { reactRouter } from '../router/react-router';
import { BncApp } from './BncApp';
import { defineConfig, type BncConfig } from './config';

function fakeAuth(): AuthProvider {
  const users: Record<string, { name: string; roles: string[] }> = {
    'admin@test.dev': { name: 'Ada Admin', roles: ['admin'] },
    'viewer@test.dev': { name: 'Vic Viewer', roles: ['viewer'] },
  };
  let current: string | null = null;
  return {
    login: async ({ email, password }) => {
      if (password !== 'pw' || !users[email as string]) return { success: false };
      current = email as string;
      return { success: true };
    },
    logout: async () => {
      current = null;
    },
    check: async () => ({ authenticated: current !== null }),
    getIdentity: async () => (current ? { id: current, name: users[current]!.name } : null),
    getRoles: async () => (current ? users[current]!.roles : []),
  };
}

function CustomCategories() {
  const { resource, action } = useResourcePage();
  return (
    <p>
      custom {resource.name} {action}
    </p>
  );
}

const resources = [
  defineResource({ name: 'products', access: { create: ['admin'] } }),
  defineResource({ name: 'categories', list: CustomCategories }),
  defineResource({ name: 'users', access: { list: ['admin'], show: ['admin'] } }),
];

function makeConfig(initialPath: string, overrides: Partial<BncConfig> = {}) {
  return defineConfig({
    app: { name: 'Test app' },
    i18n: { defaultLocale: 'en', detectBrowserLocale: false },
    router: reactRouter({ mode: 'memory', initialPath }),
    resources,
    dataProvider: memoryDataProvider({ products: [{ id: 42, name: 'Widget' }] }),
    ...overrides,
  });
}

async function signIn(email: string) {
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText('Email'), email);
  await user.type(screen.getByLabelText('Password'), 'pw');
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
}

describe('BncApp', () => {
  it('redirige vers la connexion, puis revient sur la page demandée', async () => {
    render(<BncApp config={makeConfig('/products', { authProvider: fakeAuth() })} />);
    expect(await screen.findByRole('button', { name: 'Sign in' })).toBeTruthy();

    await signIn('viewer@test.dev');
    expect(await screen.findByRole('heading', { name: 'Products' })).toBeTruthy();
    expect(document.title).toBe('Products · Test app');
  });

  it('affiche une erreur sur des identifiants invalides', async () => {
    render(<BncApp config={makeConfig('/', { authProvider: fakeAuth() })} />);
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText('Email'), 'nobody@test.dev');
    await user.type(screen.getByLabelText('Password'), 'wrong');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Invalid credentials')).toBeTruthy();
  });

  it('filtre le menu par rôle et renvoie 403 sur une page interdite', async () => {
    render(<BncApp config={makeConfig('/users', { authProvider: fakeAuth() })} />);
    await signIn('viewer@test.dev');

    expect(await screen.findByText('Access denied')).toBeTruthy();
    const menu = screen.getByRole('menu');
    expect(menu.textContent).toContain('Products');
    expect(menu.textContent).not.toContain('Users');
    // Bouton Créer masqué : seul l'admin peut créer un produit.
    await userEvent.setup().click(screen.getByRole('menuitem', { name: /Products/ }));
    expect(await screen.findByRole('heading', { name: 'Products' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Create/ })).toBeNull();
  });

  it('montre tout à l’admin', async () => {
    render(<BncApp config={makeConfig('/users', { authProvider: fakeAuth() })} />);
    await signIn('admin@test.dev');
    expect(await screen.findByRole('heading', { name: 'Users' })).toBeTruthy();
    expect(screen.getByRole('menu').textContent).toContain('Users');
  });

  it('fonctionne sans authProvider, avec pages écrites à la main, détail et 404', async () => {
    const { unmount } = render(<BncApp config={makeConfig('/categories')} />);
    expect(await screen.findByText('custom categories list')).toBeTruthy();
    unmount();

    const detail = render(<BncApp config={makeConfig('/products/42/edit')} />);
    expect(await screen.findByRole('heading', { name: 'Edit “Widget”' })).toBeTruthy();
    // Fil d'Ariane : Home > Products > Widget > Edit
    await waitFor(() => expect(screen.getByRole('link', { name: 'Products' })).toBeTruthy());
    await waitFor(() => expect(screen.getByRole('link', { name: 'Widget' })).toBeTruthy());
    detail.unmount();

    render(<BncApp config={makeConfig('/nope')} />);
    expect((await screen.findAllByText('Page not found')).length).toBeGreaterThan(0);
  });

  it('enchaîne liste, création, détail et modification avec un vrai data provider', async () => {
    const user = userEvent.setup();
    const db = memoryDataProvider({ books: [{ id: 1, title: 'Dune', pages: 412 }] });
    render(
      <BncApp
        config={makeConfig('/books', {
          resources: [
            defineResource({
              name: 'books',
              fields: {
                title: { type: 'text', required: true, searchable: true },
                pages: { type: 'number' },
              },
            }),
          ],
          dataProvider: db,
        })}
      />,
    );
    expect(await screen.findByText('Dune')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: /Create/ }));
    await user.type(await screen.findByLabelText('Title'), 'Hyperion');
    // Le bouton d'envoi de la page de création s'appelle « Create ».
    const form = screen.getByLabelText('Title').closest('form')!;
    await user.click(within(form).getByRole('button', { name: 'Create' }));
    // Après création, on arrive sur la fiche du nouveau livre.
    expect(await screen.findByRole('heading', { name: 'Hyperion' })).toBeTruthy();
    expect((await db.getList({ resource: 'books' })).total).toBe(2);
    await user.click(screen.getByRole('button', { name: /Edit/ }));
    const title = await screen.findByLabelText('Title');
    await waitFor(() => expect((title as HTMLInputElement).value).toBe('Hyperion'));
    await user.clear(title);
    await user.type(title, 'Hyperion Cantos');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(async () =>
      expect((await db.getOne<{ title: string }>({ resource: 'books', id: 2 })).data.title).toBe(
        'Hyperion Cantos',
      ),
    );
  });
});
