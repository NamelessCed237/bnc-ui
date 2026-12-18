import { expect, test, type Page } from '@playwright/test';

async function signIn(page: Page, email: string) {
  await page.goto('/login');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Mot de passe').fill('demo');
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page.getByRole('heading', { name: /Bonjour/ })).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  // Base de démo remise à zéro : chaque test part des mêmes données.
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('e2e-reset')) {
      localStorage.clear();
      sessionStorage.setItem('e2e-reset', '1');
    }
  });
});

test('un admin crée, filtre, modifie et supprime un produit', async ({ page }) => {
  await signIn(page, 'admin@demo.test');
  await page.goto('/products');
  const table = page.locator('.ant-table');
  await expect(table.getByRole('row')).toHaveCount(11);

  // Création dans le drawer en trois étapes, avec un SKU déjà pris refusé par le serveur.
  await page.getByRole('button', { name: 'Créer' }).click();
  const drawer = page.locator('.ant-drawer-open');
  await drawer.getByLabel('Nom').fill('Lampe e2e');
  await drawer.getByLabel('Référence (SKU)').fill('SKU-1154');
  await drawer.getByLabel('Catégorie').click();
  await page.locator('.ant-select-dropdown').getByText('Maison', { exact: true }).click();
  await drawer.getByRole('button', { name: 'Suivant' }).click();
  await drawer.getByLabel('Prix', { exact: true }).fill('49.9');
  await drawer.getByRole('button', { name: 'Suivant' }).click();
  await expect(drawer.getByRole('button', { name: 'Créer' })).toBeVisible();
  await drawer.getByRole('button', { name: 'Créer' }).click();
  await expect(drawer.getByText('Ce SKU est déjà utilisé par un autre produit.')).toBeVisible();
  await drawer.getByLabel('Référence (SKU)').fill('SKU-9999');
  await drawer.getByRole('button', { name: 'Suivant' }).click();
  await drawer.getByRole('button', { name: 'Suivant' }).click();
  await drawer.getByRole('button', { name: 'Créer' }).click();
  await expect(drawer).toBeHidden();
  await expect(page).toHaveURL(/\/products$/);

  // Recherche.
  await page.getByPlaceholder('Rechercher…').fill('Lampe e2e');
  await page.getByPlaceholder('Rechercher…').press('Enter');
  await expect(table.getByRole('row')).toHaveCount(2);
  const row = table.getByRole('row', { name: /Lampe e2e/ });
  await expect(row).toContainText('SKU-9999');
  await expect(row).toContainText('Maison');
  await expect(page).toHaveURL(/\/products\?q=Lampe/);

  // Modification.
  await row.getByRole('button', { name: 'Modifier' }).click();
  await expect(drawer.getByLabel('Nom')).toHaveValue('Lampe e2e');
  await drawer.getByLabel('Nom').fill('Lampe e2e modifiée');
  await drawer.getByRole('button', { name: 'Suivant' }).click();
  await drawer.getByRole('button', { name: 'Suivant' }).click();
  // « Valider » : traduction surchargée par le playground (bnc.config.tsx).
  await drawer.getByRole('button', { name: 'Valider' }).click();
  await expect(drawer).toBeHidden();
  await expect(table.getByRole('row', { name: /Lampe e2e modifiée/ })).toBeVisible();

  // Suppression.
  await table
    .getByRole('row', { name: /Lampe e2e modifiée/ })
    .getByRole('button', { name: 'Supprimer' })
    .click();
  await page.locator('.ant-popover').getByRole('button', { name: 'Supprimer' }).click();
  await expect(table.getByText('Lampe e2e modifiée')).toHaveCount(0);
});

test('un admin filtre les produits par statut', async ({ page }) => {
  await signIn(page, 'admin@demo.test');
  await page.goto('/products');
  await page
    .getByRole('columnheader', { name: /Statut/ })
    .getByRole('button')
    .click();
  const dropdown = page.locator('.ant-table-filter-dropdown');
  await dropdown.getByText('Archivé', { exact: true }).click();
  await dropdown.getByRole('button', { name: 'OK' }).click();
  await expect(page).toHaveURL(/f_status=/);

  // Filtre par relation : la liste déroulante s'ouvre dans le menu sans le refermer.
  await page
    .getByRole('columnheader', { name: /Catégorie/ })
    .getByRole('button')
    .click();
  const relationFilter = page.locator('.ant-table-filter-dropdown:visible');
  await relationFilter.getByRole('combobox').click();
  await relationFilter.getByText('Maison', { exact: true }).click();
  // La liste reste ouverte (choix multiple) : Échap la ferme sans fermer le menu.
  await relationFilter.getByRole('combobox').press('Escape');
  await relationFilter.getByRole('button', { name: 'Filtrer' }).click();
  await expect(page).toHaveURL(/f_categoryId=/);
  await expect(page.locator('.ant-table-tbody .ant-table-row').first()).toContainText('Maison');
  const statuses = page.locator('.ant-table-tbody .ant-tag');
  await expect(statuses.first()).toHaveText('Archivé');
  for (const text of await statuses.allTextContents()) expect(text).toBe('Archivé');
});

test('un lecteur voit les produits sans pouvoir les modifier', async ({ page }) => {
  await signIn(page, 'viewer@demo.test');
  await page.goto('/products');
  await expect(page.locator('.ant-table').getByRole('row').nth(1)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Créer' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Modifier' })).toHaveCount(0);
  await page.goto('/products/create');
  await expect(page.getByText('Accès refusé').first()).toBeVisible();
});

test('les colonnes et champs suivent les rôles', async ({ page }) => {
  // Lecteur : le stock n'apparaît ni dans le tableau, ni dans le choix des colonnes, ni en détail.
  await signIn(page, 'viewer@demo.test');
  await page.goto('/products');
  const table = page.locator('.ant-table');
  await expect(table.getByRole('columnheader', { name: 'Prix' })).toBeVisible();
  await expect(table.getByRole('columnheader', { name: 'Stock' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Colonnes' }).click();
  await expect(page.locator('.ant-popover').getByText('Stock')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await table.getByRole('row').nth(1).getByRole('cell').nth(1).click();
  await expect(page).toHaveURL(/\/products\/\d+/);
  await expect(page.locator('.ant-descriptions').getByText('Prix', { exact: true })).toBeVisible();
  await expect(page.locator('.ant-descriptions').getByText('Stock', { exact: true })).toHaveCount(
    0,
  );

  // Éditeur : il voit le stock, mais ne peut pas le modifier.
  await page.evaluate(() => localStorage.removeItem('playground-session'));
  await signIn(page, 'editor@demo.test');
  await page.goto('/products');
  await expect(table.getByRole('columnheader', { name: 'Stock' })).toBeVisible();
  await table.getByRole('row').nth(1).getByRole('button', { name: 'Modifier' }).click();
  const drawer = page.locator('.ant-drawer-open');
  await drawer.getByRole('button', { name: 'Suivant' }).click();
  await expect(drawer.getByLabel('Prix', { exact: true })).toBeEnabled();
  await expect(drawer.getByLabel('Stock')).toBeDisabled();
});

test("l'utilisateur choisit ses colonnes, et le choix est gardé", async ({ page }) => {
  await signIn(page, 'admin@demo.test');
  await page.goto('/products');
  const table = page.locator('.ant-table');
  // Le nom d'un en-tête filtrable se termine par « filter » (icône du filtre).
  const header = (name: string) =>
    table.getByRole('columnheader', { name: new RegExp(`^${name}`) });
  await expect(header('Mis en avant')).toHaveCount(0);

  await page.getByRole('button', { name: 'Colonnes' }).click();
  const chooser = page.locator('.ant-popover');
  await chooser.getByLabel('Prix').uncheck();
  await chooser.getByLabel('Mis en avant').check();
  await expect(header('Prix')).toHaveCount(0);
  await expect(header('Mis en avant')).toBeVisible();

  await page.reload();
  await expect(header('Mis en avant')).toBeVisible();
  await expect(header('Prix')).toHaveCount(0);

  await page.getByRole('button', { name: 'Colonnes' }).click();
  await chooser.getByRole('button', { name: 'Colonnes par défaut' }).click();
  await expect(header('Prix')).toBeVisible();
  await expect(header('Mis en avant')).toHaveCount(0);
});
