// Création dans n'importe quelle resource : /products/create (?categoryId=3 préremplit le champ).
import { ResourceFormScreen } from '@bnc/native';

export default function CreateScreen() {
  return <ResourceFormScreen action="create" />;
}
