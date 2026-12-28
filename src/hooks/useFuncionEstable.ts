import { useCallback, useLayoutEffect, useRef } from 'react';

/**
 * Una función que conserva su identidad entre dibujos y siempre llama a la ÚLTIMA versión de `funcion` (issue #368). Es para lo que se
 * pasa a un componente con `React.memo`: una flecha escrita en el JSX es nueva en cada dibujo y lo haría dibujarse siempre.
 *
 * Solo para lo que se llama DESPUÉS de dibujar (un toque, un temporizador): durante el dibujo todavía llamaría a la versión anterior.
 */
export function useFuncionEstable<A extends unknown[], R>(funcion: (...args: A) => R): (...args: A) => R {
  const ultima = useRef(funcion);
  useLayoutEffect(() => {
    ultima.current = funcion;
  });
  return useCallback((...args: A) => ultima.current(...args), []);
}
