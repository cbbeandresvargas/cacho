import { Title } from '@solidjs/meta';
import { Loading } from 'solid-js';
import { Router } from './router';
import './App.css';

export default function App() {
  return (
    <Router>
      {(props) => (
        <>
          <Title>Anotador de Cacho</Title>
          <Loading
            fallback={
              <main class="min-h-dvh flex items-center justify-center text-slate-500 text-sm">
                Cargando tablero…
              </main>
            }
          >
            {props.children}
          </Loading>
        </>
      )}
    </Router>
  );
}
