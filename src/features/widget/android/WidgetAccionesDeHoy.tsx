import { FlexWidget, ImageWidget, OverlapWidget, TextWidget } from 'react-native-android-widget';

import type { AccionVisible, ContenidoDelWidget, MensajeDelWidget, ProgramaDelWidget } from '../utils/contenidoDelWidget';

/**
 * Spec 059: el widget de «Tus acciones de hoy» (Android), rediseñado el 27/11 (propuesta 2, aprobada por el dueño). Solo dibuja lo que
 * `contenidoDelWidget` ya decidió.
 *
 * Fondo: una imagen a sangre por tamaño y modo (`assets/widget/fondo-{ancho|cuadrado}-{claro|oscuro}.webp`) con el fénix y el sol
 * naciente; el widget no dibuja otro fénix. Los datos van en la zona lisa: en el ancho (4×2) el 60 % de la derecha; en el cuadrado
 * (2×2) la parte de abajo. Una capa de contraste en degradado entre la imagen y el texto lo mantiene legible con cualquier imagen.
 *
 * Ancho: «Hoy · Día N» y el chip del semáforo (círculo con su símbolo: ✓ verde, ! ámbar, × rojo, · sin dato), el título del estado y la
 * cuenta «N de 3», y una fila por acción con su eje (hecha con ✓ y apagada, la siguiente con anillo y en negrita, pendiente vacía).
 * Cuadrado: el chip, «N de 3», una barra con un tramo por acción y los ejes. Día cumplido: borde dorado brillante. Sin emojis.
 * La librería no tiene texto tachado: la acción hecha va apagada y con su ✓.
 */

export const NOMBRE_DEL_WIDGET_MEDIANO = 'AccionesDeHoy';
export const NOMBRE_DEL_WIDGET_PEQUENO = 'AccionesDeHoyPequeno';

type Color = `#${string}` | `rgba(${number}, ${number}, ${number}, ${number})`;
const c = (valor: string) => valor as Color;

/** Las imágenes se piden con `require` literal: Metro no resuelve rutas armadas con texto. */
const IMAGENES = {
  claro: {
    ancho: require('../../../../assets/widget/fondo-ancho-claro.webp'),
    cuadrado: require('../../../../assets/widget/fondo-cuadrado-claro.webp'),
  },
  oscuro: {
    ancho: require('../../../../assets/widget/fondo-ancho-oscuro.webp'),
    cuadrado: require('../../../../assets/widget/fondo-cuadrado-oscuro.webp'),
  },
};

type EstadoSemaforo = 'rojo' | 'ambar' | 'verde' | 'sinDatos';

interface Paleta {
  imagenes: (typeof IMAGENES)['claro'];
  /** El widget es alto (≥ 150 dp): todo se dibuja más grande. En los launchers de celdas chicas (~110 dp) va compacto. */
  holgado: boolean;
  /** Cuánto deja libre a la izquierda el ancho (dp): ahí está el fénix de la imagen. */
  izquierda: number;
  texto: string;
  suave: string;
  marca: string;
  oro: string;
  checkSobreOro: string;
  puntoVacioBorde: string;
  puntoVacioFondo: string;
  apagado: string;
  botonFondo: string;
  botonTexto: string;
  chipFondo: string;
  barraApagada: string;
  borde: string;
  capa: string;
  /** Color del círculo del chip y color de su texto, por estado. */
  circulo: Record<EstadoSemaforo, string>;
  tinta: Record<EstadoSemaforo, string>;
}

// Los colores de la vista previa aprobada: semáforo verde #2f8a4e, ámbar #c27c12, rojo #c2453e; en oscuro, los tonos claros para el texto.
const CLARA: Paleta = {
  imagenes: IMAGENES.claro, holgado: false, izquierda: 120,
  texto: '#1E1B18', suave: '#5B5448', marca: '#8A6D2F', oro: '#B08D4A', checkSobreOro: '#FFFFFF',
  puntoVacioBorde: '#C9B48A', puntoVacioFondo: 'rgba(255, 255, 255, 0.6)', apagado: 'rgba(30, 27, 24, 0.55)',
  botonFondo: '#B08D4A', botonTexto: '#FFFFFF', chipFondo: 'rgba(255, 255, 255, 0.75)', barraApagada: 'rgba(176, 141, 74, 0.25)',
  borde: 'rgba(0, 0, 0, 0)', capa: '255, 249, 236',
  circulo: { verde: '#2F8A4E', ambar: '#C27C12', rojo: '#C2453E', sinDatos: '#A39B8D' },
  tinta: { verde: '#2F8A4E', ambar: '#C27C12', rojo: '#C2453E', sinDatos: '#7A7366' },
};
const OSCURA: Paleta = {
  imagenes: IMAGENES.oscuro, holgado: false, izquierda: 120,
  texto: '#F6F4EE', suave: '#C5BEB3', marca: '#D6B26A', oro: '#D6B26A', checkSobreOro: '#1A1612',
  puntoVacioBorde: '#6E5D3C', puntoVacioFondo: 'rgba(0, 0, 0, 0.35)', apagado: 'rgba(246, 244, 238, 0.55)',
  botonFondo: '#D6B26A', botonTexto: '#1A1612', chipFondo: 'rgba(0, 0, 0, 0.45)', barraApagada: 'rgba(214, 178, 106, 0.25)',
  borde: 'rgba(0, 0, 0, 0)', capa: '6, 5, 3',
  circulo: { verde: '#2F8A4E', ambar: '#C27C12', rojo: '#C2453E', sinDatos: '#A39B8D' },
  tinta: { verde: '#6FD08F', ambar: '#F0B75A', rojo: '#F08A83', sinDatos: '#B7AFA3' },
};

type Tamano = 'ancho' | 'cuadrado';
type ConAcciones = Extract<ContenidoDelWidget, { tipo: 'CON_ACCIONES' }>;

const SIMBOLO: Record<EstadoSemaforo, string> = { verde: '✓', ambar: '!', rojo: '×', sinDatos: '·' };
const PALABRA: Record<EstadoSemaforo, string> = { verde: 'En verde', ambar: 'En ámbar', rojo: 'En rojo', sinDatos: 'Sin dato' };

/**
 * La base de todo: la imagen a sangre, la capa de contraste y las esquinas de 22 dp; el toque abre `enlace` (o la app). Con
 * `celebra` (día cumplido) lleva un borde dorado brillante.
 */
function Caja({ p, tamano, celebra, enlace, etiqueta, children }: { p: Paleta; tamano: Tamano; celebra?: boolean; enlace?: string; etiqueta: string; children: any }) {
  const ancho = tamano === 'ancho';
  return (
    <OverlapWidget
      accessibilityLabel={etiqueta}
      clickAction={enlace ? 'OPEN_URI' : 'OPEN_APP'}
      clickActionData={enlace ? { uri: enlace } : undefined}
      style={{ width: 'match_parent', height: 'match_parent', borderRadius: 22 }}
    >
      <ImageWidget
        image={ancho ? p.imagenes.ancho : p.imagenes.cuadrado}
        imageWidth={ancho ? 1000 : 600}
        imageHeight={ancho ? 500 : 600}
        radius={22}
        resizeMode="cover"
        style={{ width: 'match_parent', height: 'match_parent' }}
      />
      {/* Capa de contraste: transparente sobre el fénix y cada vez más densa hacia donde va el texto. */}
      <FlexWidget
        style={{
          width: 'match_parent',
          height: 'match_parent',
          borderRadius: 22,
          backgroundGradient: {
            from: c(`rgba(${p.capa}, 0)`),
            to: c(`rgba(${p.capa}, ${ancho ? 0.32 : 0.4})`),
            orientation: ancho ? 'LEFT_RIGHT' : 'TOP_BOTTOM',
          },
        }}
      />
      <FlexWidget
        style={{
          width: 'match_parent',
          height: 'match_parent',
          borderRadius: 22,
          borderWidth: celebra ? 2 : 0,
          borderColor: c(celebra ? (p === OSCURA || p.texto === OSCURA.texto ? '#D6B26A' : '#E2B85C') : p.borde),
          paddingVertical: ancho ? 10 : 8,
          paddingRight: ancho ? 12 : 8,
          paddingLeft: ancho ? 0 : 8,
        }}
      >
        {children}
      </FlexWidget>
    </OverlapWidget>
  );
}

/** Lo que lee el lector de pantalla del widget (y Maestro): «NaSer: Te faltan 2. 1 de 3. Hoy · Día 12. En verde». */
function etiquetaDelDia(contenido: ConAcciones): string {
  const { programa } = contenido;
  const semaforo = programa.semaforo ? `${programa.semaforo.palabra}` : 'Sin dato';
  return `NaSer: ${contenido.titulo}. ${contenido.cumplidas} de ${contenido.total}. ${programa.diaCorto ?? 'Hoy'}. Semáforo: ${semaforo}`;
}

/** Ancho: el fénix de la imagen queda a la izquierda; los datos van en la columna de la derecha (el 60 %). */
function Zona({ p, children }: { p: Paleta; children: any }) {
  return (
    <FlexWidget style={{ width: 'match_parent', height: 'match_parent', flexDirection: 'row' }}>
      <FlexWidget style={{ width: p.izquierda, height: 'match_parent' }} />
      <FlexWidget style={{ flex: 1, height: 'match_parent', justifyContent: 'center' }}>{children}</FlexWidget>
    </FlexWidget>
  );
}

/** Cuadrado: el fénix y el sol quedan arriba; los datos van abajo, centrados. */
function ZonaDeAbajo({ children }: { children: any }) {
  return <FlexWidget style={{ width: 'match_parent', height: 'match_parent', alignItems: 'center', justifyContent: 'flex-end' }}>{children}</FlexWidget>;
}

/** El chip del semáforo: círculo de color con su símbolo (✓ ! × ·) y la palabra; nunca solo color. Sin semáforo, «Sin dato». */
function Chip({ programa, p, soloCirculo }: { programa: ProgramaDelWidget; p: Paleta; soloCirculo?: boolean }) {
  const estado: EstadoSemaforo = programa.semaforo?.estado ?? 'sinDatos';
  const porcentaje = programa.semaforo?.porcentaje;
  const texto = estado !== 'sinDatos' && porcentaje != null ? `${PALABRA[estado]} · ${porcentaje} %` : PALABRA[estado];
  return (
    <FlexWidget
      accessibilityLabel={`Semáforo: ${texto}`}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingLeft: 3,
        paddingRight: soloCirculo ? 3 : 9,
        paddingVertical: 3,
        borderRadius: 14,
        backgroundColor: c(p.chipFondo),
      }}
    >
      <FlexWidget style={{ width: 17, height: 17, borderRadius: 9, backgroundColor: c(p.circulo[estado]), alignItems: 'center', justifyContent: 'center' }}>
        <TextWidget text={SIMBOLO[estado]} style={{ fontSize: 12, fontWeight: 'bold', color: c('#FFFFFF') }} />
      </FlexWidget>
      {soloCirculo ? null : <TextWidget text={PALABRA[estado]} style={{ marginLeft: 5, fontSize: 11, fontWeight: 'bold', color: c(p.tinta[estado]) }} />}
    </FlexWidget>
  );
}

/** Punto de una acción: hecha (relleno dorado con ✓), la siguiente (anillo dorado) o pendiente (vacío). */
function Punto({ a, p, lado }: { a: AccionVisible; p: Paleta; lado: number }) {
  return (
    <FlexWidget
      style={{
        width: lado,
        height: lado,
        borderRadius: lado / 2,
        borderWidth: 2,
        borderColor: c(a.cumplida || a.esSiguiente ? p.oro : p.puntoVacioBorde),
        backgroundColor: c(a.cumplida ? p.oro : p.puntoVacioFondo),
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {a.cumplida ? <TextWidget text="✓" style={{ fontSize: lado * 0.62, fontWeight: 'bold', color: c(p.checkSobreOro) }} /> : null}
    </FlexWidget>
  );
}

/** Una fila del ancho: punto, eje en dorado y la acción. Toca para abrir su hoja. */
function Fila({ a, p }: { a: AccionVisible; p: Paleta }) {
  const h = p.holgado;
  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: a.enlace }}
      accessibilityLabel={`${a.eje}: ${a.titulo}${a.hora ? `, ${a.hora}` : ''}${a.cumplida ? ', cumplida' : a.esSiguiente ? ', la siguiente' : ''}`}
      style={{ width: 'match_parent', height: h ? 26 : 21, flexDirection: 'row', alignItems: 'center' }}
    >
      <Punto a={a} p={p} lado={h ? 18 : 16} />
      <FlexWidget style={{ width: h ? 64 : 60, marginLeft: 6 }}>
        <TextWidget text={a.eje} maxLines={1} truncate="END" style={{ fontSize: 11, fontWeight: 'bold', color: c(p.marca) }} />
      </FlexWidget>
      <FlexWidget style={{ flex: 1 }}>
        <TextWidget
          text={a.titulo}
          maxLines={1}
          truncate="END"
          style={{ fontSize: h ? 13 : 12, fontWeight: a.esSiguiente ? 'bold' : 'normal', color: c(a.cumplida ? p.apagado : p.texto) }}
        />
      </FlexWidget>
    </FlexWidget>
  );
}

function Cuenta({ cumplidas, total, p, tamano }: { cumplidas: number; total: number; p: Paleta; tamano: number }) {
  return (
    <FlexWidget style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
      <TextWidget text={String(cumplidas)} style={{ fontSize: tamano, fontWeight: 'bold', color: c(p.texto) }} />
      <TextWidget text={` de ${total}`} style={{ marginBottom: 2, fontSize: Math.round(tamano * 0.55), fontWeight: 'bold', color: c(p.suave) }} />
    </FlexWidget>
  );
}

/** Barra de tramos (uno por acción): dorado lo hecho, apagado lo que falta. */
function Tramos({ cumplidas, total, p }: { cumplidas: number; total: number; p: Paleta }) {
  const piezas: any[] = [];
  for (let i = 0; i < Math.min(total, 8); i++) {
    piezas.push(
      <FlexWidget key={i} style={{ flex: 1, height: 5, marginLeft: i === 0 ? 0 : 4, borderRadius: 3, backgroundColor: c(i < cumplidas ? p.oro : p.barraApagada) }} />,
    );
  }
  return <FlexWidget style={{ width: 'match_parent', flexDirection: 'row' }}>{piezas}</FlexWidget>;
}

function Boton({ texto, p, chico }: { texto: string; p: Paleta; chico?: boolean }) {
  return (
    <FlexWidget style={{ paddingHorizontal: chico ? 11 : 13, paddingVertical: chico ? 5 : 7, borderRadius: 16, backgroundColor: c(p.botonFondo) }}>
      <TextWidget text={texto} style={{ fontSize: chico ? 11 : 12, fontWeight: 'bold', color: c(p.botonTexto) }} />
    </FlexWidget>
  );
}

/** «Hoy · Día 12» a la izquierda y el chip del semáforo a la derecha. */
function Cabecera({ programa, p, texto }: { programa: ProgramaDelWidget; p: Paleta; texto?: string }) {
  return (
    <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <TextWidget text={texto ?? (programa.diaCorto ? `Hoy · ${programa.diaCorto}` : 'Hoy')} style={{ fontSize: 11, fontWeight: 'bold', color: c(p.marca) }} />
      <Chip programa={programa} p={p} />
    </FlexWidget>
  );
}

/** Estados sin acciones (sin agendar, sin sesión, sin programa, sin datos): título, detalle y botón que abre la app o Plan. */
function Mensaje({ contenido, p, tamano }: { contenido: MensajeDelWidget & { tipo: string; programa?: ProgramaDelWidget }; p: Paleta; tamano: Tamano }) {
  const ancho = tamano === 'ancho';
  const sinAgendar = contenido.tipo === 'SIN_ACCIONES';
  const programa: ProgramaDelWidget = contenido.programa ?? { dia: null, diaCorto: null, racha: null, semaforo: null };
  if (ancho) {
    return (
      <Caja p={p} tamano="ancho" enlace={contenido.enlace} etiqueta={`NaSer: ${contenido.titulo}. ${contenido.detalle}`}>
        <Zona p={p}>
          {sinAgendar ? <Cabecera programa={programa} p={p} /> : <TextWidget text="NaSer" style={{ fontSize: 11, fontWeight: 'bold', color: c(p.marca) }} />}
          <TextWidget text={contenido.titulo} maxLines={2} style={{ marginTop: 6, fontSize: p.holgado ? 22 : 18, fontWeight: 'bold', color: c(p.texto) }} />
          <TextWidget text={contenido.detalle} maxLines={2} style={{ marginTop: 2, fontSize: 12, color: c(p.suave) }} />
          <FlexWidget style={{ marginTop: 8 }}>
            <Boton texto={contenido.boton} p={p} />
          </FlexWidget>
        </Zona>
      </Caja>
    );
  }
  return (
    <Caja p={p} tamano="cuadrado" enlace={contenido.enlace} etiqueta={`NaSer: ${contenido.titulo}. ${contenido.detalle}`}>
      <ZonaDeAbajo>
        {sinAgendar ? <Chip programa={programa} p={p} /> : null}
        <TextWidget
          text={contenido.titulo}
          maxLines={2}
          style={{ width: 'match_parent', marginTop: 4, marginBottom: 5, textAlign: 'center', fontSize: p.holgado ? 16 : 14, fontWeight: 'bold', color: c(p.texto) }}
        />
        <Boton texto={contenido.boton.split(' en ')[0]} p={p} chico />
      </ZonaDeAbajo>
    </Caja>
  );
}

function Mediano({ contenido, p }: { contenido: ContenidoDelWidget; p: Paleta }) {
  if (contenido.tipo !== 'CON_ACCIONES') return <Mensaje contenido={contenido} p={p} tamano="ancho" />;
  const { programa } = contenido;
  const h = p.holgado;
  return (
    <Caja p={p} tamano="ancho" celebra={contenido.todoCumplido} enlace={contenido.enlaceDelPlan} etiqueta={etiquetaDelDia(contenido)}>
      <Zona p={p}>
        <Cabecera programa={programa} p={p} />
        {h ? (
          <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4, marginBottom: 2 }}>
            <TextWidget text={contenido.titulo} maxLines={1} style={{ fontSize: 19, fontWeight: 'bold', color: c(p.texto) }} />
            <Cuenta cumplidas={contenido.cumplidas} total={contenido.total} p={p} tamano={22} />
          </FlexWidget>
        ) : (
          <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 }}>
            <TextWidget text={contenido.titulo} maxLines={1} style={{ fontSize: 14, fontWeight: 'bold', color: c(p.texto) }} />
            <Cuenta cumplidas={contenido.cumplidas} total={contenido.total} p={p} tamano={16} />
          </FlexWidget>
        )}
        {contenido.visibles.map(a => (
          <Fila key={a.id} a={a} p={p} />
        ))}
      </Zona>
    </Caja>
  );
}

function Pequeno({ contenido, p }: { contenido: ContenidoDelWidget; p: Paleta }) {
  if (contenido.tipo !== 'CON_ACCIONES') return <Mensaje contenido={contenido} p={p} tamano="cuadrado" />;
  const h = p.holgado;
  return (
    <Caja p={p} tamano="cuadrado" celebra={contenido.todoCumplido} enlace={contenido.enlaceDelPlan} etiqueta={etiquetaDelDia(contenido)}>
      <ZonaDeAbajo>
        <Chip programa={contenido.programa} p={p} />
        <FlexWidget style={{ marginTop: 3 }}>
          <Cuenta cumplidas={contenido.cumplidas} total={contenido.total} p={p} tamano={h ? 26 : 22} />
        </FlexWidget>
        <FlexWidget style={{ width: 'match_parent', paddingHorizontal: 12, marginTop: 4 }}>
          <Tramos cumplidas={contenido.cumplidas} total={contenido.total} p={p} />
        </FlexWidget>
        {h && contenido.ejes ? <TextWidget text={contenido.ejes} maxLines={1} truncate="END" style={{ marginTop: 4, fontSize: 10, color: c(p.suave) }} /> : null}
      </ZonaDeAbajo>
    </Caja>
  );
}

/**
 * Lo que el sistema pide pintar: claro y oscuro, él elige según el tema del teléfono. `alto` y `ancho`: el tamaño real del widget en dp
 * (lo informa el sistema); con poco alto se dibuja compacto, y el 60 % de la derecha del mediano se calcula con el ancho.
 */
export function widgetDeAccionesDeHoy(nombre: string, contenido: ContenidoDelWidget, alto = 0, ancho = 0) {
  const holgado = alto >= 150;
  const izquierda = ancho > 0 ? Math.round(ancho * 0.4) : 120;
  const Vista = nombre === NOMBRE_DEL_WIDGET_PEQUENO ? Pequeno : Mediano;
  return {
    light: <Vista contenido={contenido} p={{ ...CLARA, holgado, izquierda }} />,
    dark: <Vista contenido={contenido} p={{ ...OSCURA, holgado, izquierda }} />,
  };
}
