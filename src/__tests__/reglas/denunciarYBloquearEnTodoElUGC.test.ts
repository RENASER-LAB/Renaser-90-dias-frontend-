import { describe, expect, it } from '@jest/globals';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Denunciar y bloquear en TODO lugar que muestra contenido de otras personas (spec 061; AGENTS.md, regla 10: lo que se
 * repite se vuelve prueba). Apple (1.2) y Google Play exigen poder denunciar y bloquear desde donde se ve el contenido: una
 * pantalla nueva que muestre publicaciones, comentarios, mensajes o personas y no ofrezca «Más opciones» deja la app sin
 * ese requisito, y nadie lo nota hasta la revisión de la tienda.
 *
 * Cómo se arregla: en esa pantalla, dibuja `<BotonMasOpciones destino={…} />` (de `features/moderacion`) con el `tipo` que
 * corresponde, decidiendo con `veMasOpciones`; o, en un menú de mensaje, ofrece «denunciar». Si es un lugar nuevo, súmalo a
 * `LUGARES` con la marca que lo prueba. Si el lugar NO muestra contenido de otras personas, no entra en la lista.
 */

const RAIZ = path.resolve(__dirname, '..', '..');
const leer = (rel: string) => fs.readFileSync(path.join(RAIZ, rel), 'utf8');

const LUGARES: { lugar: string; archivo: string; debeTener: RegExp[] }[] = [
  {
    lugar: 'la publicación abierta y sus comentarios (Muro)',
    archivo: 'features/community/components/TarjetaPublicacionMuro.tsx',
    debeTener: [/BotonMasOpciones/, /tipo: 'PUBLICACION'/, /tipo: 'COMENTARIO'/, /veMasOpciones\(/],
  },
  {
    lugar: 'la fila de una publicación en la lista del Muro',
    archivo: 'features/community/components/FilaCompactaDelMuro.tsx',
    debeTener: [/BotonMasOpciones/, /tipo: 'PUBLICACION'/, /veMasOpciones\(/],
  },
  {
    lugar: 'un mensaje del chat (mantener presionado)',
    archivo: 'features/chat/components/MenuDelMensaje.tsx',
    debeTener: [/'denunciar'/, /sePuedeDenunciarElMensaje/],
  },
  {
    lugar: 'la info del chat: cada integrante y la otra persona de un 1 a 1',
    archivo: 'features/chat/components/InfoDelChat.tsx',
    debeTener: [/BotonMasOpciones/, /tipo: 'PERSONA'/],
  },
];

describe('denunciar y bloquear en todo lugar con contenido de personas (spec 061)', () => {
  for (const { lugar, archivo, debeTener } of LUGARES) {
    it(`${lugar} ofrece denunciar`, () => {
      const texto = leer(archivo);
      for (const re of debeTener) {
        if (!re.test(texto)) {
          throw new Error(
            `${archivo} (${lugar}) no cumple ${re}: ahí se ve contenido de otras personas y tiene que ofrecer «Denunciar» y «Bloquear» ` +
              'con <BotonMasOpciones /> (features/moderacion) o con la fila «Denunciar mensaje» del menú. Las tiendas lo exigen.',
          );
        }
      }
    });
  }

  it('la Comunidad monta las hojas y frena publicar, comentar y escribir hasta aceptar las normas', () => {
    const c = leer('screens/ComunidadScreen.tsx');
    expect(c).toMatch(/<HojasDeModeracion/);
    expect((c.match(/await pedirNormas\(\)/g) ?? []).length).toBeGreaterThanOrEqual(3);
    expect(c).toMatch(/alDenunciar=/);
    // El chat abierto tapa lo de quien se bloqueó, también en vivo (spec 061, FR-021).
    expect(c).toMatch(/taparMensajesDeBloqueados\(/);
    expect(c).toMatch(/abrirNormasYContacto/);
  });

  it('Administración tiene su bandeja «Denuncias»', () => {
    expect(leer('features/admin/screens/MasOpcionesScreen.tsx')).toMatch(/titulo: 'Denuncias'/);
    expect(leer('features/admin/screens/AdminScreen.tsx')).toMatch(/DenunciasAdminScreen/);
  });

  it('nada de lo que se denuncia o se bloquea se escribe en el registro del teléfono (la reserva de quien denuncia)', () => {
    const malos: string[] = [];
    const pila = [path.join(RAIZ, 'features/moderacion')];
    while (pila.length) {
      const d = pila.pop()!;
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        const p = path.join(d, e.name);
        if (e.isDirectory()) {
          if (e.name !== '__tests__') pila.push(p);
        } else if (/\.(ts|tsx)$/.test(e.name) && /console\.(log|warn|error|info|debug)\(/.test(fs.readFileSync(p, 'utf8'))) {
          malos.push(path.relative(RAIZ, p));
        }
      }
    }
    expect(malos).toEqual([]);
  });

  it('todas las filas de la hoja «Más opciones» llevan ícono (sin él, «Cancelar» queda desalineada con las demás)', () => {
    const hoja = leer('features/moderacion/components/HojaDeOpcionesDeModeracion.tsx');
    const filas = hoja.match(/<FilaDeOpcion[\s\S]*?(?:\/>)/g) ?? [];
    expect(filas.length).toBeGreaterThanOrEqual(3);
    for (const fila of filas) expect(fila).toMatch(/icono=/);
  });
});
