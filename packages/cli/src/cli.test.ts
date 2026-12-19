import { mkdtempSync, readFileSync, writeFileSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { init } from './commands/init';
import { makeResource } from './commands/make-resource';
import { parseField, typeName } from './fields';
import { run } from './index';
import type { Logger } from './project';

const dirs: string[] = [];
function tempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'bnc-cli-'));
  dirs.push(dir);
  return dir;
}
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function logger() {
  const messages: string[] = [];
  const warnings: string[] = [];
  const log: Logger = { info: (m) => messages.push(m), warn: (m) => warnings.push(m) };
  return { log, messages, warnings };
}

const read = (root: string, file: string) => readFileSync(join(root, file), 'utf8');

describe('parseField', () => {
  it('lit le type, les valeurs et les options', () => {
    expect(parseField('status:select=draft|published:required')).toMatchObject({
      name: 'status',
      type: 'select',
      options: ['draft', 'published'],
      required: true,
      filterable: true,
    });
    expect(parseField('categoryId:relation')).toMatchObject({
      type: 'relation',
      target: 'categories',
    });
    expect(parseField('title!')).toMatchObject({ type: 'text', required: true });
    expect(parseField('price:money')).toMatchObject({ sortable: true, required: false });
  });

  it('refuse un type, une option ou un select sans valeurs', () => {
    expect(() => parseField('a:color')).toThrow(/Type inconnu/);
    expect(() => parseField('a:text:unique')).toThrow(/Option inconnue/);
    expect(() => parseField('a:select')).toThrow(/demande ses valeurs/);
  });

  it('nomme le type des enregistrements au singulier', () => {
    expect(typeName('categories')).toBe('Category');
    expect(typeName('blog-posts')).toBe('BlogPost');
    expect(typeName('addresses')).toBe('Address');
  });
});

describe('init', () => {
  it('crée un projet complet dans un dossier vide', () => {
    const root = join(tempDir(), 'mon-crm');
    const { log } = logger();
    init({ root, install: false, logger: log });

    const pkg = JSON.parse(read(root, 'package.json'));
    expect(pkg.name).toBe('mon-crm');
    expect(pkg.dependencies['@bncui/ui']).toMatch(/^\^\d/);
    expect(pkg.devDependencies['@bncui/cli']).toMatch(/^\^\d/);
    expect(read(root, 'vite.config.ts')).toContain('bnc({ theme })');
    expect(read(root, 'src/bnc.config.tsx')).toContain("app: { name: 'Mon crm' }");
    expect(read(root, 'src/main.tsx')).toContain('<BncApp config={config} />');
    // Resource d'exemple, enregistrée, traduite et avec des données.
    expect(read(root, 'src/resources/contacts.tsx')).toContain("name: 'contacts'");
    expect(read(root, 'src/resources/index.ts')).toMatch(
      /import \{ contacts \} from '\.\/contacts';[\s\S]* {2}contacts,/,
    );
    expect(read(root, 'src/locales/fr.ts')).toContain("lead: 'Prospect'");
    expect(read(root, 'src/locales/en.ts')).toContain("createdAt: 'Created at'");
    expect(read(root, 'src/data/seed.ts')).toContain('Camille Martin');
  });

  it("complète un projet créé par « npm create vite » sans écraser ce qu'il contient", () => {
    const root = tempDir();
    writeFileSync(
      join(root, 'package.json'),
      JSON.stringify({
        name: 'app',
        dependencies: { react: '^19.0.0' },
        devDependencies: { vite: '^8.0.0' },
      }),
    );
    writeFileSync(
      join(root, 'vite.config.ts'),
      "import { defineConfig } from 'vite'\nimport react from '@vitejs/plugin-react'\n\nexport default defineConfig({\n  plugins: [react()],\n})\n",
    );
    mkdirSync(join(root, 'src'));
    writeFileSync(
      join(root, 'src/main.tsx'),
      "import { createRoot } from 'react-dom/client'\nimport './index.css'\nimport App from './App.tsx'\n\ncreateRoot(document.getElementById('root')!).render(<App />)\n",
    );
    writeFileSync(join(root, 'index.html'), '<html>modèle</html>');
    writeFileSync(join(root, 'tsconfig.app.json'), '{}');

    const { log } = logger();
    init({ root, install: false, example: false, logger: log });

    const pkg = JSON.parse(read(root, 'package.json'));
    expect(pkg.dependencies.react).toBe('^19.0.0'); // version du projet gardée
    expect(pkg.dependencies.antd).toBeDefined();
    const vite = read(root, 'vite.config.ts');
    expect(vite).toContain("import { bnc } from '@bncui/ui/vite';");
    expect(vite).toContain('plugins: [bnc({ theme }), react()]');
    expect(read(root, 'src/main.tsx')).toContain('BncApp');
    expect(read(root, 'index.html')).toBe('<html>modèle</html>');
    expect(existsSync(join(root, 'tsconfig.json'))).toBe(false);
    expect(existsSync(join(root, 'src/resources/contacts.tsx'))).toBe(false);
  });

  it('relancé, ne change rien', () => {
    const root = tempDir();
    init({ root, install: false, logger: logger().log });
    const before = read(root, 'src/locales/fr.ts');
    const changes = init({ root, install: false, logger: logger().log });
    expect(changes.created).toEqual([]);
    expect(changes.updated).toEqual([]);
    expect(read(root, 'src/locales/fr.ts')).toBe(before);
  });

  it('ne remplace pas un main.tsx déjà modifié', () => {
    const root = tempDir();
    mkdirSync(join(root, 'src'));
    writeFileSync(join(root, 'src/main.tsx'), 'console.log("à moi")');
    const { log, warnings } = logger();
    init({ root, install: false, logger: log });
    expect(read(root, 'src/main.tsx')).toBe('console.log("à moi")');
    expect(warnings.join()).toMatch(/main\.tsx a été modifié/);
  });
});

describe('init --mobile', () => {
  it('ajoute une app Expo qui lit les mêmes resources que le web', () => {
    const root = join(tempDir(), 'mon-crm');
    const { log, warnings } = logger();
    init({ root, mobile: true, install: false, logger: log });

    const pkg = JSON.parse(read(root, 'package.json'));
    expect(pkg.main).toBe('expo-router/entry');
    expect(pkg.scripts.mobile).toBe('expo start');
    expect(pkg.scripts.dev).toBe('vite');
    expect(pkg.dependencies['@bncui/native']).toBe(pkg.dependencies['@bncui/ui']);
    expect(pkg.dependencies['@bncui/core']).toBe(pkg.dependencies['@bncui/ui']);
    expect(pkg.dependencies.react).toBe('19.3.0');
    expect(pkg.dependencies.expo).toBeDefined();
    // Configuration commune, puis une par plateforme.
    expect(read(root, 'src/shared.ts')).toContain('defineCoreConfig');
    expect(read(root, 'src/bnc.config.tsx')).toContain('...sharedConfig');
    expect(read(root, 'src/native.config.ts')).toContain('...sharedConfig');
    expect(read(root, 'app/_layout.tsx')).toContain('<BncNativeApp config={config}>');
    expect(read(root, 'app/(app)/[resource]/[id]/edit.tsx')).toContain('action="edit"');
    expect(JSON.parse(read(root, 'app.json')).expo.slug).toBe('mon-crm');
    expect(read(root, 'tsconfig.json')).toContain('expo/tsconfig.base');
    expect(read(root, '.gitignore')).toContain('.expo/');
    // Les resources ne dépendent ni d'Ant Design ni de React Native.
    const contacts = read(root, 'src/resources/contacts.ts');
    expect(contacts).toContain("import { defineResource } from '@bncui/core';");
    expect(contacts).toContain("icon: 'account-group',");
    expect(contacts).not.toContain('@ant-design');
    expect(read(root, 'src/resources/index.ts')).toContain("from '@bncui/core'");
    expect(read(root, 'src/locales/fr.ts')).toContain("from '@bncui/core'");
    expect(warnings).toEqual([]);
  });

  it('complète un .gitignore et signale les resources réservées au web', () => {
    const root = tempDir();
    init({ root, install: false, logger: logger().log });
    writeFileSync(join(root, '.gitignore'), 'node_modules\n.expo/\n');
    const { log, warnings } = logger();
    init({ root, mobile: true, install: false, logger: log });
    const gitignore = read(root, '.gitignore');
    expect(gitignore.match(/\.expo\//g)).toHaveLength(1);
    expect(gitignore).toContain('android/');
    expect(warnings.join()).toMatch(/bnc\.config\.tsx existait déjà/);
    expect(warnings.join()).toMatch(/réservées au web.*contacts\.tsx/);
  });

  it('make:resource écrit une resource commune, avec une icône neutre', () => {
    const root = tempDir();
    init({ root, mobile: true, example: false, install: false, logger: logger().log });
    makeResource({
      root,
      name: 'products',
      fields: ['name!'],
      icon: 'shopping',
      logger: logger().log,
    });
    const file = read(root, 'src/resources/products.ts');
    expect(file).toContain("import { defineResource } from '@bncui/core';");
    expect(file).toContain("icon: 'shopping',");
    expect(existsSync(join(root, 'src/resources/products.tsx'))).toBe(false);
    expect(() =>
      makeResource({
        root,
        name: 'orders',
        fields: [],
        icon: 'ShoppingOutlined',
        logger: logger().log,
      }),
    ).toThrow(/nom d'icône neutre/);
    expect(() =>
      makeResource({ root, name: 'products', fields: [], logger: logger().log }),
    ).toThrow(/existe déjà/);
  });
});

describe('make:resource', () => {
  function project() {
    const root = tempDir();
    init({ root, install: false, example: false, logger: logger().log });
    return root;
  }

  it('crée la resource, l’enregistre et la traduit', () => {
    const root = project();
    const { log, warnings } = logger();
    makeResource({
      root,
      name: 'products',
      fields: [
        'name!',
        'price:money:required',
        'status:select=draft|published',
        'categoryId:relation',
      ],
      icon: 'ShoppingOutlined',
      label: 'Produits',
      logger: log,
    });
    const file = read(root, 'src/resources/products.tsx');
    expect(file).toContain('export interface Product {');
    expect(file).toContain("status?: 'draft' | 'published';");
    expect(file).toContain(
      "categoryId: { type: 'relation', relation: 'category', filterable: true },",
    );
    expect(file).toContain(
      "category: { type: 'belongsTo', resource: 'categories', foreignKey: 'categoryId' },",
    );
    expect(file).toContain("create: { mode: 'drawer' },");
    expect(read(root, 'src/resources/index.ts')).toContain('  products,');
    // --label va dans la langue par défaut (fr) ; l'anglais reçoit le nom mis en forme.
    expect(read(root, 'src/locales/fr.ts')).toContain("label: 'Produits'");
    expect(read(root, 'src/locales/en.ts')).toContain("label: 'Products'");
    expect(read(root, 'src/locales/fr.ts')).toContain(
      "status: { draft: 'Draft', published: 'Published' },",
    );
    // La cible de la relation n'existe pas encore.
    expect(warnings.join()).toMatch(/« categories »/);
  });

  it('refuse de réécrire une resource existante', () => {
    const root = project();
    makeResource({ root, name: 'tags', fields: [], logger: logger().log });
    expect(() => makeResource({ root, name: 'tags', fields: [], logger: logger().log })).toThrow(
      /existe déjà/,
    );
  });

  it('accepte une icône neutre dans un projet web', () => {
    const root = project();
    makeResource({ root, name: 'tags', fields: [], icon: 'tag', logger: logger().log });
    const file = read(root, 'src/resources/tags.tsx');
    expect(file).toContain("icon: 'tag',");
    expect(file).not.toContain('@ant-design/icons');
    expect(() =>
      makeResource({
        root,
        name: 'notes',
        fields: [],
        icon: 'Pas une icône',
        logger: logger().log,
      }),
    ).toThrow(/--icon/);
  });

  it('explique quoi faire sans les marqueurs', () => {
    const root = project();
    writeFileSync(join(root, 'src/resources/index.ts'), 'export const resources = [];\n');
    const { log, warnings } = logger();
    makeResource({ root, name: 'tags', fields: [], logger: log });
    expect(warnings.join()).toMatch(/Ajoutez-la vous-même/);
  });
});

describe('bnc (ligne de commande)', () => {
  it('affiche l’aide et signale une commande inconnue', () => {
    const { log, messages, warnings } = logger();
    expect(run(['--help'], log)).toBe(0);
    expect(messages.join()).toContain('make:resource');
    expect(run(['deploy'], log)).toBe(1);
    expect(warnings.join()).toContain('Commande inconnue');
  });

  it('lance make:resource dans --cwd', () => {
    const root = tempDir();
    init({ root, install: false, example: false, logger: logger().log });
    const { log } = logger();
    expect(run(['make:resource', 'notes', 'title!', 'body:textarea', '--cwd', root], log)).toBe(0);
    expect(read(root, 'src/resources/notes.tsx')).toContain(
      "body: { type: 'textarea', listed: false },",
    );
  });
});
