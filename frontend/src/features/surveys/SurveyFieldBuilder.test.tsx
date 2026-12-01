import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import SurveyFieldBuilder from './SurveyFieldBuilder';

vi.mock('@/hooks/useUnsavedChanges', () => ({
  useUnsavedChanges: () => async () => true,
}));

const field = {
  id: 1,
  label: 'Dlaczego?',
  field_type: 'textarea' as const,
  required: true,
  placeholder: '',
  options: [],
  is_active: true,
  is_system: false,
};

const renderBuilder = (overrides: Partial<React.ComponentProps<typeof SurveyFieldBuilder>> = {}) => render(
  <SurveyFieldBuilder
    title="Pytania"
    description="Opis"
    fields={[field]}
    isLoading={false}
    isSaving={false}
    canManage
    onSave={vi.fn()}
    {...overrides}
  />,
);

describe('SurveyFieldBuilder', () => {
  it('lists questions with readable type and marks basic fields', () => {
    renderBuilder({ fields: [{ ...field, is_system: true }] });

    expect(screen.getByText(/Długa odpowiedź · podstawowe/)).toBeInTheDocument();
    expect(screen.getByText('(wymagane)')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Zapisz zmiany' })).not.toBeInTheDocument();
  });

  it('edits a question in place and saves the draft in one request', () => {
    const onSave = vi.fn((_fields, onSuccess: () => void) => onSuccess());
    renderBuilder({ onSave });

    fireEvent.change(screen.getByLabelText('Treść pytania'), { target: { value: 'Nowe pytanie' } });
    expect(screen.getByText('Niezapisane zmiany')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz zmiany' }));

    expect(onSave).toHaveBeenCalledWith(
      [{
        id: 1, label: 'Nowe pytanie', field_type: 'textarea', required: true,
        placeholder: '', options: [], is_active: true,
      }],
      expect.any(Function),
    );
    expect(screen.queryByText('Niezapisane zmiany')).not.toBeInTheDocument();
  });

  it('blocks saving a question without text', () => {
    renderBuilder();

    fireEvent.change(screen.getByLabelText('Treść pytania'), { target: { value: '  ' } });

    expect(screen.getByRole('button', { name: 'Zapisz zmiany' })).toBeDisabled();
    expect(screen.getAllByText('Uzupełnij treść pytania').length).toBeGreaterThan(0);
  });

  it('adds a question, shows it in the preview and drops draft changes on cancel', async () => {
    renderBuilder();

    fireEvent.click(screen.getByRole('button', { name: '+ Dodaj pytanie' }));
    fireEvent.change(screen.getByLabelText('Treść pytania'), { target: { value: 'Czy masz auto?' } });
    fireEvent.click(screen.getByRole('button', { name: 'Podgląd ankiety' }));
    expect(screen.getByText(/Podgląd: tak formularz zobaczy/)).toBeInTheDocument();
    expect(screen.getAllByText('Czy masz auto?')).toHaveLength(2); // list entry + preview

    fireEvent.click(screen.getByRole('button', { name: 'Anuluj' }));
    await waitFor(() => expect(screen.queryByText('Czy masz auto?')).not.toBeInTheDocument());
  });

  it('reorders a question with the move buttons', () => {
    const onSave = vi.fn();
    renderBuilder({ fields: [field, { ...field, id: 2, label: 'Drugie' }], onSave });

    fireEvent.click(screen.getByRole('button', { name: /Drugie/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Przenieś wyżej' }));
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz zmiany' }));

    expect(onSave.mock.calls[0]?.[0].map((item: { id: number }) => item.id)).toEqual([2, 1]);
  });

  it('is read-only without manage permission', () => {
    renderBuilder({ canManage: false });

    expect(screen.queryByRole('button', { name: '+ Dodaj pytanie' })).not.toBeInTheDocument();
    expect(screen.getByLabelText('Treść pytania')).toHaveAttribute('readonly');
  });

  it('shows the share link behind a button', () => {
    renderBuilder({ shareLink: { heading: 'Link', description: 'Opis linku', url: 'https://x.test/a', isLoading: false } });

    fireEvent.click(screen.getByRole('button', { name: 'Udostępnij link' }));

    expect(screen.getByLabelText('Adres linku')).toHaveValue('https://x.test/a');
  });
});
