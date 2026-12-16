import type { Id, PageAction, Resource } from './types';

// Les resources sont typées par enregistrement : le registre les manipule sans connaître ce type.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyResource = Resource<any>;

export interface ResourceRegistry {
  all: AnyResource[];
  get: (name: string) => AnyResource | undefined;
  /** URL d'une page de resource, ex. `pathTo('products', 'edit', 12)` → `/products/12/edit`. */
  pathTo: (name: string, action: PageAction, id?: Id) => string;
}

export function createResourceRegistry(resources: AnyResource[] = []): ResourceRegistry {
  const byName = new Map<string, AnyResource>();
  for (const resource of resources) {
    if (byName.has(resource.name)) {
      throw new Error(`[bnc-ui] Resource déclarée deux fois : "${resource.name}".`);
    }
    byName.set(resource.name, resource);
  }
  for (const resource of resources) {
    const parent = resource.menu?.parent;
    if (parent && !byName.has(parent)) {
      throw new Error(`[bnc-ui] menu.parent "${parent}" de "${resource.name}" n'existe pas.`);
    }
  }

  const pathTo = (name: string, action: PageAction, id?: Id): string => {
    const resource = byName.get(name);
    if (!resource) throw new Error(`[bnc-ui] Resource inconnue : "${name}".`);
    const encoded = id === undefined ? ':id' : encodeURIComponent(String(id));
    switch (action) {
      case 'list':
        return resource.path;
      case 'create':
        return `${resource.path}/create`;
      case 'show':
        return `${resource.path}/${encoded}`;
      case 'edit':
        return `${resource.path}/${encoded}/edit`;
    }
  };

  return { all: resources, get: (name) => byName.get(name), pathTo };
}
