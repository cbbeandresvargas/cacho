import { render, fireEvent, cleanup } from '@solidjs/testing-library';
import { captureArtifact, expectNoDiagnostics } from '@solidjs/diagnostics';
import { flush } from 'solid-js';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import Home from './index';

describe('Anotador de Cacho (Home)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  test('scores a cell cleanly with zero Solid diagnostics', async () => {
    const { getAllByText, getByRole, getByText, queryByRole } = render(() => (
      <Home />
    ));

    expect(getAllByText('Balas')).toHaveLength(2);

    const { artifact } = await captureArtifact(
      () => {
        fireEvent.click(getAllByText('Balas')[0]!);
        flush();

        const dialog = getByRole('dialog');
        expect(dialog).toHaveTextContent('Balas (1)');

        fireEvent.click(getByText('3 dados'));
        flush();

        expect(queryByRole('dialog')).toBeNull();
        expect(getAllByText('3').length).toBeGreaterThanOrEqual(1);
      },
      { scenario: 'cacho-score-cell' },
    );

    expectNoDiagnostics(artifact);
  });

  test('supports scratching (0 pts), clearing, and Dormida badge', () => {
    const { getAllByText, getByText, queryByText } = render(() => <Home />);

    // Tachar Escalera del primer jugador desde el modal
    fireEvent.click(getAllByText('Escalera')[0]!);
    flush();
    fireEvent.click(getByText('Borrar casilla / Tachar (0 pts)'));
    flush();
    expect(getByText('(0)')).toBeInTheDocument();

    // Deshacer casilla tachada
    fireEvent.click(getAllByText('Escalera')[0]!);
    flush();
    fireEvent.click(getByText('Deshacer (dejar casilla libre)'));
    flush();
    expect(queryByText('(0)')).toBeNull();

    // Anotar Dormida en 1ª Grande
    fireEvent.click(getAllByText('1ª Grande')[0]!);
    flush();
    fireEvent.click(getByText('Dormida (Ganador)'));
    flush();
    expect(getByText('¡Dormida!')).toBeInTheDocument();
    expect(getAllByText('100').length).toBeGreaterThanOrEqual(1);
  });

  test('adds a new player and resets all scores via confirmation modal', () => {
    const {
      getAllByPlaceholderText,
      getAllByText,
      getByRole,
      getByText,
      getAllByLabelText,
    } = render(() => <Home />);

    // Añadir un tercer jugador
    const input = getAllByPlaceholderText('Nombre del jugador...')[0]!;
    fireEvent.input(input, { target: { value: 'Mateo' } });
    flush();
    fireEvent.submit(input.closest('form')!);
    flush();

    expect(getAllByText('Balas')).toHaveLength(3);
    expect(getByText('Todos (3)')).toBeInTheDocument();

    // Anotar 20 en Escalera del primer jugador
    fireEvent.click(getAllByText('Escalera')[0]!);
    flush();
    fireEvent.click(getByText('20 (Normal)'));
    flush();
    expect(getAllByText('20').length).toBeGreaterThanOrEqual(1);

    // Reiniciar todos los puntajes
    fireEvent.click(getAllByLabelText('Reiniciar puntajes de todos')[0]!);
    flush();

    const alertDialog = getByRole('alertdialog');
    expect(alertDialog).toHaveTextContent('Reiniciar partida');
    fireEvent.click(getByText('Reiniciar'));
    flush();

    expect(getAllByText('0/11')).toHaveLength(3);
  });
});
