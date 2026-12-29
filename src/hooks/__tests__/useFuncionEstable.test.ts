import { expect, it } from '@jest/globals';
import React from 'react';
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer';

import { useFuncionEstable } from '../useFuncionEstable';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

it('conserva su identidad entre dibujos y llama siempre a la última versión, con sus argumentos y su resultado (#368)', () => {
  const vistas: Array<(x: number) => string> = [];
  function Sonda({ version }: { version: string }) {
    vistas.push(useFuncionEstable((x: number) => `${version}${x}`));
    return null;
  }
  let raiz!: ReactTestRenderer;
  act(() => { raiz = TestRenderer.create(React.createElement(Sonda, { version: 'a' })); });
  act(() => raiz.update(React.createElement(Sonda, { version: 'b' })));
  expect(vistas[1]).toBe(vistas[0]);
  expect(vistas[0](7)).toBe('b7'); // la primera que se entregó también usa lo vigente
  act(() => raiz.unmount());
});
