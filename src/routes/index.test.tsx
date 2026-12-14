import { render, fireEvent, cleanup } from '@solidjs/testing-library';
import { captureArtifact, expectNoDiagnostics } from '@solidjs/diagnostics';
import { flush } from 'solid-js';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import Home from './index';

describe('Anotador de Cacho (Home)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove('dark');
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

  test('supports undo, dark mode toggle, and turn reordering', () => {
    const { getAllByText, getByText, queryByText, getByLabelText } = render(
      () => <Home />,
    );

    // Anotar 4 en Cuadras del primer jugador y luego deshacer
    fireEvent.click(getAllByText('Cuadras')[0]!);
    flush();
    fireEvent.click(getByText('1 dado'));
    flush();

    expect(getByText('Deshacer Cuadras (Jugador 1)')).toBeInTheDocument();
    fireEvent.click(getByText('Deshacer Cuadras (Jugador 1)'));
    flush();

    expect(queryByText('Deshacer Cuadras (Jugador 1)')).toBeNull();
    expect(getAllByText('0/11')).toHaveLength(2);

    // Cambiar a modo oscuro
    fireEvent.click(getByLabelText('Cambiar a modo oscuro'));
    flush();
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    // Reordenar jugadores (mover Jugador 1 después)
    fireEvent.click(getByLabelText('Mover a Jugador 1 después en el orden'));
    flush();
    const firstInput = document.querySelector(
      'article input[type="text"]',
    ) as HTMLInputElement;
    expect(firstInput.value).toBe('Jugador 2');
  });

  test('auto-opens game summary on Dormida, keeps win counter per player, and clears it with history', () => {
    const {
      getAllByText,
      getByRole,
      getByText,
      queryByRole,
      queryByText,
      getAllByLabelText,
    } = render(() => <Home />);

    // Anotar Dormida en 1ª Grande -> abre automáticamente el resumen
    fireEvent.click(getAllByText('1ª Grande')[0]!);
    flush();
    fireEvent.click(getByText('Dormida (Ganador)'));
    flush();

    const summaryDialog = getByRole('dialog');
    expect(summaryDialog).toHaveTextContent('¡Dormida! Partida ganada');
    expect(summaryDialog).toHaveTextContent('Ganador: Jugador 1');
    // No debe aparecer el botón de borrar todo el registro en el popup de la partida
    expect(
      queryByText('Borrar todo el registro y empezar de cero'),
    ).toBeNull();

    // Pulsar Revancha: suma victoria, limpia puntajes y cierra modal
    fireEvent.click(getByText('Revancha (nueva partida)'));
    flush();

    expect(queryByRole('dialog')).toBeNull();
    expect(getAllByText('0/11')).toHaveLength(2);
    // Contador de victorias visible en cada jugador mientras exista historial
    expect(
      document.querySelector('[title="1 victoria en la sesión"]'),
    ).not.toBeNull();
    expect(
      document.querySelector('[title="0 victorias en la sesión"]'),
    ).not.toBeNull();

    // Abrir resumen y borrar historial -> se borran también las victorias
    fireEvent.click(getAllByLabelText('Posiciones y resumen')[0]!);
    flush();
    expect(getByText('Victorias por jugador')).toBeInTheDocument();

    fireEvent.click(getByText('Borrar historial'));
    flush();
    fireEvent.click(getByText('Limpiar'));
    flush();

    expect(
      document.querySelector('[title="1 victoria en la sesión"]'),
    ).toBeNull();
    expect(queryByText('Victorias por jugador')).toBeNull();
  });

  test('adds a new player, resets only scores, and clears entire record', () => {
    const {
      getAllByPlaceholderText,
      getAllByText,
      getByRole,
      getByText,
      getAllByLabelText,
    } = render(() => <Home />);

    const input = getAllByPlaceholderText('Nombre del jugador...')[0]!;
    fireEvent.input(input, { target: { value: 'Mateo' } });
    flush();
    fireEvent.submit(input.closest('form')!);
    flush();

    expect(getAllByText('Balas')).toHaveLength(3);
    expect(getByText('Todos (3)')).toBeInTheDocument();

    fireEvent.click(getAllByText('Escalera')[0]!);
    flush();
    fireEvent.click(getByText('20 (Normal)'));
    flush();

    // Opción 1: Reiniciar solo puntajes (mantiene los 3 jugadores)
    fireEvent.click(getAllByLabelText('Reiniciar puntajes de todos')[0]!);
    flush();

    const alertDialog = getByRole('alertdialog');
    expect(alertDialog).toHaveTextContent('Reiniciar partida');
    fireEvent.click(getByText('Reiniciar solo puntajes'));
    flush();

    expect(getAllByText('0/11')).toHaveLength(3);

    // Opción 2: Borrar todo el registro (reinicia mesa completa desde cero)
    fireEvent.click(getAllByLabelText('Reiniciar puntajes de todos')[0]!);
    flush();
    fireEvent.click(getByText('Borrar todo el registro'));
    flush();

    expect(getAllByText('Balas')).toHaveLength(2);
    expect(getAllByText('0/11')).toHaveLength(2);
  });
});
