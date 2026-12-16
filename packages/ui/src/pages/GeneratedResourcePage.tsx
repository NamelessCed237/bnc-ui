import { useResourcePage } from '../core/resources/RegistryContext';
import { FormPage } from './crud/FormPage';
import { ListPage } from './crud/ListPage';
import { ShowPage } from './crud/ShowPage';

/** Page générée à partir de la config de la resource, selon l'action de la route. */
export function GeneratedResourcePage() {
  const { action } = useResourcePage();
  switch (action) {
    case 'list':
      return <ListPage />;
    case 'create':
    case 'edit':
      return <FormPage />;
    case 'show':
      return <ShowPage />;
  }
}
