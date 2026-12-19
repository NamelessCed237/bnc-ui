import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { HttpError, type StandardSchema } from '../index';
import { renderWithBnc } from '../test-utils/render';
import { FormBuilder } from './FormBuilder';

const definitions = {
  name: { type: 'text', required: true },
  sku: { type: 'text' },
  featured: { type: 'boolean' },
  promoPrice: {
    type: 'number',
    visibleWhen: (values: Record<string, unknown>) => !!values.featured,
  },
} as const;

describe('FormBuilder', () => {
  it('valide les champs requis puis envoie les valeurs', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderWithBnc(<FormBuilder definitions={definitions} onSubmit={onSubmit} />);
    await user.click(await screen.findByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Please enter Name')).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText('Name'), 'Lamp');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0]![0]).toMatchObject({ name: 'Lamp' });
  });

  it('affiche un champ seulement quand sa condition est remplie', async () => {
    const user = userEvent.setup();
    renderWithBnc(<FormBuilder definitions={definitions} onSubmit={() => {}} />);
    await screen.findByLabelText('Name');
    expect(screen.queryByLabelText('Promo price')).toBeNull();
    await user.click(screen.getByRole('switch'));
    expect(await screen.findByLabelText('Promo price')).toBeTruthy();
  });

  it('avance par étapes, en validant chaque étape', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderWithBnc(
      <FormBuilder
        definitions={definitions}
        steps={[
          { title: 'General', fields: ['name'] },
          { title: 'Details', fields: ['sku'] },
        ]}
        onSubmit={onSubmit}
      />,
    );
    await user.click(await screen.findByRole('button', { name: 'Next' }));
    expect(await screen.findByText('Please enter Name')).toBeTruthy();
    await user.type(screen.getByLabelText('Name'), 'Lamp');
    await user.click(screen.getByRole('button', { name: 'Next' }));
    // Le bouton Suivant ne doit pas soumettre le formulaire en devenant « Save ».
    const save = await screen.findByRole('button', { name: 'Save' });
    expect(onSubmit).not.toHaveBeenCalled();
    await user.type(screen.getByLabelText('Sku'), 'SKU-1');
    await user.click(save);
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Lamp', sku: 'SKU-1' }),
      ),
    );
  });

  it('affiche les erreurs du schéma et du serveur sur les champs', async () => {
    const user = userEvent.setup();
    const schema: StandardSchema = {
      '~standard': {
        version: 1,
        vendor: 'test',
        validate: (value) =>
          (value as { name?: string }).name === 'bad'
            ? { issues: [{ message: 'Name is not allowed', path: ['name'] }] }
            : { value },
      },
    };
    const onSubmit = vi.fn(async () => {
      throw new HttpError('Invalid', 422, { errors: { sku: 'SKU already used' } });
    });
    renderWithBnc(<FormBuilder definitions={definitions} schema={schema} onSubmit={onSubmit} />);
    await user.type(await screen.findByLabelText('Name'), 'bad');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Name is not allowed')).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText('Name'));
    await user.type(screen.getByLabelText('Name'), 'Lamp');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('SKU already used')).toBeTruthy();
  });
});
