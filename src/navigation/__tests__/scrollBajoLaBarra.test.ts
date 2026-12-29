/** Las listas pasan por detrás de la barra y lo último nunca queda tapado (dueño, 2026-12-29). */
import { describe, expect, it } from '@jest/globals';
import * as fs from 'fs';
import * as path from 'path';
import React from 'react';
import { ScrollView, StyleSheet, type ViewStyle } from 'react-native';
import TestRenderer, { act, type ReactTestRenderer } from 'react-test-renderer';

import { BarraInferiorProvider, useBarraInferior, type BarraInferior } from '../barraAlDesplazar/BarraInferior';
import { ScrollBajoLaBarra } from '../barraAlDesplazar/ScrollBajoLaBarra';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let barra: BarraInferior | null;
function Espia() {
  barra = useBarraInferior();
  return null;
}
function dibujar(props: React.ComponentProps<typeof ScrollBajoLaBarra>, conBarra = true): ReactTestRenderer {
  const lista = React.createElement(ScrollBajoLaBarra, props);
  let raiz!: ReactTestRenderer;
  act(() => void (raiz = TestRenderer.create(conBarra ? React.createElement(BarraInferiorProvider, null, React.createElement(Espia), lista) : lista)));
  return raiz;
}
const laLista = (raiz: ReactTestRenderer) => raiz.root.findAll(n => n.type === ScrollView)[0];
const medidas = (raiz: ReactTestRenderer) => {
  const { style, contentContainerStyle } = laLista(raiz).props as { style: ViewStyle; contentContainerStyle: ViewStyle };
  return { margen: Math.abs(Number(StyleSheet.flatten(style).marginBottom)), relleno: StyleSheet.flatten(contentContainerStyle).paddingBottom };
};

describe('la lista bajo la barra', () => {
  it('baja lo que tapa la barra y suma lo mismo a su relleno final, y sigue los cambios', () => {
    const raiz = dibujar({ contentContainerStyle: { paddingBottom: 36 } });
    act(() => barra!.fijarEspacio(72));
    expect(medidas(raiz)).toEqual({ margen: 72, relleno: 108 });
    act(() => barra!.fijarEspacio(0)); // la pantalla quitó la barra
    expect(medidas(raiz)).toEqual({ margen: 0, relleno: 36 });
  });

  it('respeta el relleno dicho de otra forma y el estilo propio', () => {
    const raiz = dibujar({ style: { flex: 1 }, contentContainerStyle: [{ padding: 20 }, { flexGrow: 1 }] });
    act(() => barra!.fijarEspacio(72));
    expect(medidas(raiz)).toEqual({ margen: 72, relleno: 92 });
    expect(StyleSheet.flatten(laLista(raiz).props.style as ViewStyle).flex).toBe(1);
  });

  it('con un pie fijo, o sin barra, es un ScrollView de siempre', () => {
    const conPie = dibujar({ conPie: true, contentContainerStyle: { paddingBottom: 36 } });
    act(() => barra!.fijarEspacio(72));
    expect(medidas(conPie)).toEqual({ margen: 0, relleno: 36 });
    expect(medidas(dibujar({ contentContainerStyle: { paddingBottom: 36 } }, false))).toEqual({ margen: 0, relleno: 36 });
  });

  it('ninguna lista que esconde la barra se corta en ella: usan ScrollBajoLaBarra o FlatListBajoLaBarra', () => {
    const cortadas: string[] = [];
    const recorrer = (carpeta: string) => {
      for (const e of fs.readdirSync(carpeta, { withFileTypes: true })) {
        const ruta = path.join(carpeta, e.name);
        if (e.isDirectory()) {
          if (e.name !== '__tests__') recorrer(ruta);
        } else if (e.name.endsWith('.tsx') && !ruta.includes('barraAlDesplazar')) {
          if (/<(ScrollView|FlatList|SectionList)\b[^<]*\{\.\.\.barraAlDesplazar\}/.test(fs.readFileSync(ruta, 'utf8'))) cortadas.push(e.name);
        }
      }
    };
    recorrer(path.join(__dirname, '../..'));
    expect(cortadas).toEqual([]);
  });
});
