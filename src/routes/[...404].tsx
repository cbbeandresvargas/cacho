import { Title } from '@solidjs/meta';
import type { RouteDefinition } from '@solidjs/router';
import { httpStatus } from '@solidjs/web';
import { paths } from '../router';

export const route = {
  preload: () => httpStatus(404),
} satisfies RouteDefinition;

export default function NotFound() {
  return (
    <main class="min-h-dvh flex flex-col items-center justify-center p-6 text-center bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-white">
      <Title>No encontrado - Anotador de Cacho</Title>
      <h1 class="text-xl font-extrabold">Página no encontrada</h1>
      <a
        href={paths()}
        class="mt-4 px-4 py-2.5 bg-slate-900 dark:bg-amber-500 text-white text-sm font-semibold rounded-xl"
      >
        Volver al tablero
      </a>
    </main>
  );
}
