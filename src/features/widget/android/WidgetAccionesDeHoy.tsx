import { FlexWidget, ImageWidget, TextWidget } from 'react-native-android-widget';

import type { AccionVisible, ContenidoDelWidget } from '../utils/contenidoDelWidget';

/**
 * Spec 059: el widget de «Tus acciones de hoy» (Android), con el diseño aprobado por el dueño el 26/11: la ruta del día en chico.
 * Solo dibuja lo que `contenidoDelWidget` ya decidió. Claro: crema, dorado oscuro. Oscuro: negro y oro (los tonos oscuros de
 * `tokens.ts`). Dos tamaños: mediano 4×2 (fénix, contador grande y la ruta de hasta 3 nodos con su nombre) y pequeño 2×2 (la mini
 * ruta y la siguiente). Sin emojis: el check es el signo ✓ del texto.
 */

export const NOMBRE_DEL_WIDGET_MEDIANO = 'AccionesDeHoy';
export const NOMBRE_DEL_WIDGET_PEQUENO = 'AccionesDeHoyPequeno';

type Color = `#${string}` | `rgba(${number}, ${number}, ${number}, ${number})`;
const c = (valor: string) => valor as Color;

const FENIX = require('../../../../assets/widget/fenix.png');

interface Paleta {
  fondoDesde: string;
  fondoHasta: string;
  borde: string;
  marca: string;
  contador: string;
  suave: string;
  texto: string;
  oro: string;
  checkSobreOro: string;
  siguienteFondo: string;
  siguienteBorde: string;
  siguienteHora: string;
  faltaFondo: string;
  faltaHora: string;
  lineaApagada: string;
  rotulo: string;
}

// Los valores del diseño aprobado; el oro y los oscuros son los de `tokens.ts` (`gold`, `onGold`, `goldInk`).
const CLARA: Paleta = {
  fondoDesde: '#FDFBF6', fondoHasta: '#F3EBDA', borde: '#D8CAAE', marca: '#7E6531', contador: '#7E6531', suave: '#6A6358', texto: '#1E1B18', oro: '#B2924F',
  checkSobreOro: '#FFFFFF', siguienteFondo: '#FFFFFF', siguienteBorde: '#B2924F', siguienteHora: '#1E1B18', faltaFondo: '#EFE8DA',
  faltaHora: '#8A8276', lineaApagada: '#E6DCC8', rotulo: '#6A6358',
};
const OSCURA: Paleta = {
  fondoDesde: '#1F1A12', fondoHasta: '#0E0C09', borde: '#5C4B2A', marca: '#D9BC82', contador: '#E6C67F', suave: '#9C8A68', texto: '#F3EBDA', oro: '#B2924F',
  checkSobreOro: '#1A1509', siguienteFondo: '#1A1610', siguienteBorde: '#E6C67F', siguienteHora: '#E6C67F', faltaFondo: '#241F17',
  faltaHora: '#9C8A68', lineaApagada: '#3A3226', rotulo: '#9C8A68',
};

/** El fénix a color de la marca (no el ícono negro de la app). */
function Fenix({ tamano }: { tamano: number }) {
  return <ImageWidget image={FENIX} imageWidth={tamano} imageHeight={tamano} style={{ width: tamano, height: tamano }} />;
}

function Nodo({ a, p, pequeno }: { a: AccionVisible; p: Paleta; pequeno: boolean }) {
  const lado = a.esSiguiente ? (pequeno ? 26 : 46) : pequeno ? 20 : 34;
  const borde = a.esSiguiente ? (pequeno ? 2 : 3) : 0;
  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: a.enlace }}
      accessibilityLabel={`${a.titulo}${a.hora ? `, ${a.hora}` : ''}${a.cumplida ? ', cumplida' : ''}`}
      style={{
        width: lado,
        height: lado,
        borderRadius: lado / 2,
        borderWidth: borde,
        borderColor: c(a.esSiguiente ? p.siguienteBorde : p.oro),
        backgroundColor: c(a.cumplida ? p.oro : a.esSiguiente ? p.siguienteFondo : p.faltaFondo),
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {a.cumplida ? (
        <TextWidget text="✓" style={{ fontSize: pequeno ? 11 : 16, fontWeight: 'bold', color: c(p.checkSobreOro) }} />
      ) : !pequeno && a.hora ? (
        <TextWidget text={a.hora} style={{ fontSize: 10, fontWeight: 'bold', color: c(a.esSiguiente ? p.siguienteHora : p.faltaHora) }} />
      ) : null}
    </FlexWidget>
  );
}

/** La ruta: nodos unidos por una línea, dorada hasta lo hecho y apagada después. */
function Ruta({ acciones, p, pequeno, ancho }: { acciones: AccionVisible[]; p: Paleta; pequeno: boolean; ancho?: number }) {
  const piezas: any[] = [];
  acciones.forEach((a, i) => {
    if (i > 0) {
      piezas.push(
        <FlexWidget
          key={`l${a.id}`}
          style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: c(acciones[i - 1].cumplida ? p.oro : p.lineaApagada) }}
        />,
      );
    }
    piezas.push(<Nodo key={a.id} a={a} p={p} pequeno={pequeno} />);
  });
  return (
    <FlexWidget style={{ flexDirection: 'row', alignItems: 'center', width: ancho ?? 'match_parent', marginTop: pequeno ? 8 : 10 }}>
      {piezas}
    </FlexWidget>
  );
}

function Rotulo({ a, p, alinear }: { a: AccionVisible; p: Paleta; alinear: 'left' | 'center' | 'right' }) {
  return (
    <FlexWidget clickAction="OPEN_URI" clickActionData={{ uri: a.enlace }} style={{ flex: 1 }}>
      <TextWidget
        text={a.titulo}
        maxLines={1}
        truncate="END"
        style={{ width: 'match_parent', textAlign: alinear, fontSize: 11, fontWeight: a.esSiguiente ? 'bold' : 'normal', color: c(a.esSiguiente ? p.texto : p.rotulo) }}
      />
    </FlexWidget>
  );
}

function Caja({ p, children, enlace, justificar = 'center', relleno = 12 }: { p: Paleta; children: any; enlace?: string; justificar?: 'center' | 'space-between'; relleno?: number }) {
  return (
    <FlexWidget
      clickAction={enlace ? 'OPEN_URI' : 'OPEN_APP'}
      clickActionData={enlace ? { uri: enlace } : undefined}
      style={{
        width: 'match_parent',
        height: 'match_parent',
        padding: relleno,
        borderRadius: 22,
        backgroundGradient: { from: c(p.fondoDesde), to: c(p.fondoHasta), orientation: 'TL_BR' },
        borderWidth: 1,
        borderColor: c(p.borde),
        justifyContent: justificar,
      }}
    >
      {children}
    </FlexWidget>
  );
}

function Contador({ cumplidas, total, p, grande }: { cumplidas: number; total: number; p: Paleta; grande: boolean }) {
  if (!grande) return <TextWidget text={`${cumplidas}/${total}`} style={{ fontSize: 15, fontWeight: 'bold', color: c(p.contador) }} />;
  return (
    <FlexWidget style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
      <TextWidget text={String(cumplidas)} style={{ fontSize: 26, fontWeight: 'bold', color: c(p.contador) }} />
      <TextWidget text={` de ${total}`} style={{ marginBottom: 4, fontSize: 12, fontWeight: 'bold', color: c(p.suave) }} />
    </FlexWidget>
  );
}

function Mensaje({ contenido, p }: { contenido: Extract<ContenidoDelWidget, { texto: string }>; p: Paleta }) {
  return (
    <Caja p={p} enlace={contenido.enlace}>
      <FlexWidget style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Fenix tamano={26} />
        <TextWidget text={contenido.tipo === 'SIN_ACCIONES' ? 'NaSer · hoy' : 'NaSer'} style={{ marginLeft: 6, fontSize: 13, fontWeight: 'bold', color: c(p.marca) }} />
      </FlexWidget>
      <TextWidget text={contenido.texto} maxLines={3} style={{ marginTop: 8, fontSize: 18, fontWeight: 'bold', color: c(p.texto) }} />
      {contenido.tipo === 'SIN_ACCIONES' ? (
        <TextWidget text="Toca para ir a Plan ›" style={{ marginTop: 4, fontSize: 12, fontWeight: 'bold', color: c(p.marca) }} />
      ) : null}
    </Caja>
  );
}

function DiaCumplido({ contenido, p, pequeno }: { contenido: Extract<ContenidoDelWidget, { tipo: 'CON_ACCIONES' }>; p: Paleta; pequeno: boolean }) {
  const resumen = `${contenido.cumplidas} de ${contenido.total}${contenido.manana ? `. Mañana te esperan ${contenido.manana}.` : ''}`;
  return (
    <Caja p={p} enlace={contenido.enlaceDelPlan}>
      <FlexWidget style={{ flexDirection: pequeno ? 'column' : 'row', alignItems: pequeno ? 'flex-start' : 'center' }}>
        <Fenix tamano={pequeno ? 40 : 62} />
        <FlexWidget style={{ flex: pequeno ? undefined : 1, marginLeft: pequeno ? 0 : 12, marginTop: pequeno ? 4 : 0 }}>
          <TextWidget text="Día cumplido" maxLines={1} style={{ fontSize: pequeno ? 17 : 20, fontWeight: 'bold', color: c(p.texto) }} />
          <TextWidget text={resumen} maxLines={2} style={{ marginTop: 2, fontSize: 12, color: c(p.suave) }} />
          <Ruta acciones={contenido.visibles} p={p} pequeno ancho={pequeno ? 90 : 150} />
        </FlexWidget>
      </FlexWidget>
    </Caja>
  );
}

function Mediano({ contenido, p }: { contenido: ContenidoDelWidget; p: Paleta }) {
  if (contenido.tipo !== 'CON_ACCIONES') return <Mensaje contenido={contenido} p={p} />;
  if (contenido.todoCumplido) return <DiaCumplido contenido={contenido} p={p} pequeno={false} />;
  const v = contenido.visibles;
  return (
    <Caja p={p} enlace={contenido.enlaceDelPlan} relleno={13}>
      <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <FlexWidget style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Fenix tamano={28} />
          <TextWidget text="NaSer · hoy" style={{ marginLeft: 6, fontSize: 13, fontWeight: 'bold', color: c(p.marca) }} />
        </FlexWidget>
        <Contador cumplidas={contenido.cumplidas} total={contenido.total} p={p} grande />
      </FlexWidget>
      <Ruta acciones={v} p={p} pequeno={false} />
      <FlexWidget style={{ flexDirection: 'row', width: 'match_parent', marginTop: 8 }}>
        {v.map((a, i) => (
          <Rotulo key={a.id} a={a} p={p} alinear={i === 0 ? 'left' : i === v.length - 1 ? 'right' : 'center'} />
        ))}
      </FlexWidget>
    </Caja>
  );
}

function Pequeno({ contenido, p }: { contenido: ContenidoDelWidget; p: Paleta }) {
  if (contenido.tipo !== 'CON_ACCIONES') return <Mensaje contenido={contenido} p={p} />;
  if (contenido.todoCumplido) return <DiaCumplido contenido={contenido} p={p} pequeno />;
  const s = contenido.siguiente;
  return (
    <Caja p={p} enlace={s ? s.enlace : contenido.enlaceDelPlan} justificar="space-between" relleno={11}>
      <FlexWidget style={{ width: 'match_parent' }}>
        <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Fenix tamano={24} />
          <Contador cumplidas={contenido.cumplidas} total={contenido.total} p={p} grande={false} />
        </FlexWidget>
        <Ruta acciones={contenido.visibles} p={p} pequeno />
      </FlexWidget>
      <FlexWidget style={{ width: 'match_parent' }}>
        <TextWidget text={s?.hora ? `Sigue · ${s.hora}` : 'Sigue'} style={{ fontSize: 10, fontWeight: 'bold', color: c(p.marca) }} />
        <TextWidget text={s?.titulo ?? ''} maxLines={1} truncate="END" style={{ width: 'match_parent', fontSize: 19, fontWeight: 'bold', color: c(p.texto) }} />
      </FlexWidget>
    </Caja>
  );
}

/** Lo que el sistema pide pintar: claro y oscuro, él elige según el tema del teléfono. */
export function widgetDeAccionesDeHoy(nombre: string, contenido: ContenidoDelWidget) {
  const Vista = nombre === NOMBRE_DEL_WIDGET_PEQUENO ? Pequeno : Mediano;
  return { light: <Vista contenido={contenido} p={CLARA} />, dark: <Vista contenido={contenido} p={OSCURA} /> };
}
