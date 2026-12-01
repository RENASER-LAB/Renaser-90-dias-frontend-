import { describe, expect, it } from '@jest/globals';

import { LocationService, deducirDepartamento } from '../../../../services/locationService';
import { INITIAL_FICHA_DATA } from '../chaptersConfig';
import { reconstruirFichaDesdeRespuestas } from '../mapaPreguntas';
import type { RespuestaAgrupadaApi, RespuestasAgrupadasApi } from '../../types/onboarding.types';

/**
 * Ficha Inicial: al retomarla desde el servidor, el departamento sale de la ciudad (#247). `departamento` nunca se manda (el catálogo de
 * `identidad_operativa` solo tiene `city` y `district`), así que quien retomaba sin borrador local —otro teléfono, app reinstalada— veía
 * «Depto / Estado: Seleccionar» con la ciudad y el distrito llenos: una ciudad sin su departamento, que además se vaciaban al tocarlo (#239).
 * Ahora el departamento se deduce de la ciudad con el catálogo que ya trae la app; si no se puede decir con certeza (la ciudad no está en el
 * catálogo o está en más de un departamento) no se inventa: el departamento queda vacío, como antes, y la ciudad y el distrito se CONSERVAN tal
 * como vienen del servidor (quien vive fuera del catálogo o eligió con Google no pierde su ciudad cada vez que retoma la ficha).
 */

let n = 0;
const respuesta = (questionKey: string, textValue: string): RespuestaAgrupadaApi => {
  n += 1;
  return {
    questionId: n, questionKey, type: 'TEXTO', textValue, numberValue: null, booleanValue: null, scaleValue: null, jsonValue: null,
    mediaId: null, acceptedAt: null, answeredAt: null, updatedAt: null,
  };
};
const desdeElServidor = (...respuestas: RespuestaAgrupadaApi[]): RespuestasAgrupadasApi => ({
  flow: 'ficha_inicial',
  sections: [{ sectionKey: 'identidad_operativa', title: 'Identidad', answers: respuestas }],
});
const retomar = (...respuestas: RespuestaAgrupadaApi[]) => reconstruirFichaDesdeRespuestas(desdeElServidor(...respuestas), INITIAL_FICHA_DATA).identidad;

describe('retomar la ficha desde el servidor: el departamento sale de la ciudad (#247)', () => {
  it('Lima Metropolitana › Miraflores en Perú vuelve con el departamento Lima', () => {
    const identidad = retomar(respuesta('country', 'Perú'), respuesta('city', 'Lima Metropolitana'), respuesta('district', 'Miraflores'));
    expect(identidad).toMatchObject({ pais: 'Perú', departamento: 'Lima', ciudad: 'Lima Metropolitana', distrito: 'Miraflores' });
  });

  it('con el país escrito sin tilde o en otras mayúsculas también', () => {
    const identidad = retomar(respuesta('country', 'peru'), respuesta('city', 'Trujillo'), respuesta('district', 'Víctor Larco'));
    expect(identidad).toMatchObject({ departamento: 'La Libertad', ciudad: 'Trujillo', distrito: 'Víctor Larco' });
  });

  it('funciona en los demás países del catálogo (Colombia)', () => {
    const identidad = retomar(respuesta('country', 'Colombia'), respuesta('city', 'Medellín'), respuesta('district', 'El Poblado'));
    expect(identidad).toMatchObject({ departamento: 'Antioquia (Medellín)', ciudad: 'Medellín', distrito: 'El Poblado' });
  });

  it('un distrito que no está en la lista (lo escribió la persona) se conserva si la ciudad sí se reconoce', () => {
    const identidad = retomar(respuesta('country', 'Perú'), respuesta('city', 'Arequipa'), respuesta('district', 'Urbanización Los Álamos'));
    expect(identidad).toMatchObject({ departamento: 'Arequipa', ciudad: 'Arequipa', distrito: 'Urbanización Los Álamos' });
  });

  it('una ciudad que no está en el catálogo no inventa departamento, y la ciudad y el distrito se conservan', () => {
    const identidad = retomar(respuesta('country', 'Perú'), respuesta('city', 'Surco'), respuesta('district', 'Monterrico'));
    expect(identidad).toMatchObject({ departamento: '', ciudad: 'Surco', distrito: 'Monterrico' });
  });

  it('una ciudad ambigua (Callao es ciudad de Lima y también departamento) tampoco inventa, y se conserva', () => {
    const identidad = retomar(respuesta('country', 'Perú'), respuesta('city', 'Callao'), respuesta('district', 'Bellavista'));
    expect(identidad).toMatchObject({ departamento: '', ciudad: 'Callao', distrito: 'Bellavista' });
  });

  it('un país sin catálogo de ciudades no inventa departamento, y la ciudad y el distrito se conservan', () => {
    const identidad = retomar(respuesta('country', 'Japón'), respuesta('city', 'Osaka'), respuesta('district', 'Namba'));
    expect(identidad).toMatchObject({ pais: 'Japón', departamento: '', ciudad: 'Osaka', distrito: 'Namba' });
  });

  it('una ciudad escrita o elegida con Google (que el catálogo no tiene) se conserva con su distrito', () => {
    const identidad = retomar(respuesta('country', 'Perú'), respuesta('city', 'Lima'), respuesta('district', 'San Isidro'));
    expect(identidad).toMatchObject({ departamento: '', ciudad: 'Lima', distrito: 'San Isidro' });
  });

  it('sin país en el servidor se usa el de la ficha (Perú) y se deduce igual', () => {
    const identidad = retomar(respuesta('city', 'Cusco'), respuesta('district', 'Wanchaq'));
    expect(identidad).toMatchObject({ pais: 'Perú', departamento: 'Cusco', ciudad: 'Cusco', distrito: 'Wanchaq' });
  });

  it('sin ciudad en el servidor no se deduce nada y el distrito que venga se conserva como antes', () => {
    const identidad = retomar(respuesta('full_name', 'Ana Quispe'), respuesta('district', 'Miraflores'), respuesta('address_reference', 'Av. Ejército 710'));
    expect(identidad).toMatchObject({ nombre: 'Ana Quispe', departamento: '', ciudad: '', distrito: 'Miraflores', direccion: 'Av. Ejército 710' });
  });

  it('la dirección que la persona escribió se conserva siempre', () => {
    const identidad = retomar(respuesta('city', 'Surco'), respuesta('district', 'Monterrico'), respuesta('address_reference', 'Calle Mercaderes 123'));
    expect(identidad).toMatchObject({ departamento: '', ciudad: 'Surco', distrito: 'Monterrico', direccion: 'Calle Mercaderes 123' });
  });

  it('un departamento que la ficha ya traía (lo eligió la persona) no se pisa con la deducción', () => {
    const base = { ...INITIAL_FICHA_DATA, identidad: { ...INITIAL_FICHA_DATA.identidad, departamento: 'Cusco' } };
    const identidad = reconstruirFichaDesdeRespuestas(desdeElServidor(respuesta('city', 'Lima Metropolitana')), base).identidad;
    expect(identidad).toMatchObject({ departamento: 'Cusco', ciudad: 'Lima Metropolitana' });
  });

  it('sin nada de ubicación en el servidor la ficha queda como estaba (vacía)', () => {
    expect(retomar(respuesta('full_name', 'Ana Quispe'))).toMatchObject({ pais: 'Perú', departamento: '', ciudad: '', distrito: '' });
  });
});

describe('LocationService.departamentoDeLaCiudad: solo con el catálogo y solo si es seguro', () => {
  it('devuelve el departamento de una ciudad del catálogo', () => {
    expect(LocationService.departamentoDeLaCiudad('Perú', 'Lima Metropolitana')).toBe('Lima');
    expect(LocationService.departamentoDeLaCiudad('Perú', 'Arequipa')).toBe('Arequipa');
    expect(LocationService.departamentoDeLaCiudad('España', 'Madrid Capital')).toBe('Madrid');
    expect(LocationService.departamentoDeLaCiudad('Montenegro', 'Budva Centar')).toBe('Budva');
  });

  it('devuelve null si la ciudad no está en el catálogo, es ambigua o el país no tiene ciudades en el catálogo', () => {
    expect(LocationService.departamentoDeLaCiudad('Perú', 'Surco')).toBeNull();
    expect(LocationService.departamentoDeLaCiudad('Perú', 'Lima')).toBeNull();
    expect(LocationService.departamentoDeLaCiudad('Perú', 'Callao')).toBeNull();
    expect(LocationService.departamentoDeLaCiudad('Perú', 'Ayacucho Centro')).toBeNull();
    expect(LocationService.departamentoDeLaCiudad('Chile', 'Santiago')).toBeNull();
    expect(LocationService.departamentoDeLaCiudad('Perú', '')).toBeNull();
  });

  it('el departamento que devuelve es uno de la lista de departamentos que la cascada ofrece (para que salga marcado con ✓)', () => {
    for (const [pais, ciudad] of [['Perú', 'Lima Metropolitana'], ['Perú', 'Trujillo'], ['Colombia', 'Cali'], ['España', 'Barcelona Capital'], ['Bolivia', 'El Alto']]) {
      const departamento = LocationService.departamentoDeLaCiudad(pais, ciudad);
      expect(departamento).not.toBeNull();
      expect(LocationService.getStates(pais)).toContain(departamento);
      expect(LocationService.getCities(pais, departamento!)).toContain(ciudad);
    }
  });
});

describe('deducirDepartamento (la regla pura)', () => {
  const ciudades = { Norte: ['Alfa', 'Beta'], Sur: ['Beta', 'Gamma'], Centro: ['Delta'] };
  const departamentos = ['Norte', 'Sur', 'Centro', 'Oeste (Capital)'];

  it('una ciudad en un solo departamento lo da, sin importar tildes ni mayúsculas', () => {
    expect(deducirDepartamento(ciudades, departamentos, 'alfa')).toBe('Norte');
    expect(deducirDepartamento(ciudades, departamentos, ' GAMMA ')).toBe('Sur');
  });

  it('una ciudad en más de un departamento es ambigua: null', () => {
    expect(deducirDepartamento(ciudades, departamentos, 'Beta')).toBeNull();
  });

  it('una ciudad que no está en el catálogo da null', () => {
    expect(deducirDepartamento(ciudades, departamentos, 'Épsilon')).toBeNull();
    expect(deducirDepartamento(ciudades, departamentos, '')).toBeNull();
  });

  it('una ciudad que además es el nombre de otro departamento sin catálogo propio es ambigua: null', () => {
    expect(deducirDepartamento({ ...ciudades, Norte: [...ciudades.Norte, 'Oeste'] }, departamentos, 'Oeste')).toBeNull();
  });
});
