import { describe, expect, it } from '@jest/globals';
import appJson from '../../app.json';

const { conPantallaVerticalOpcional, FUNCION } = require('../../plugins/withPantallaVerticalOpcional');

/** Issue #252: la orientación fija no debe volver obligatoria la pantalla vertical en Play Console. */
describe('pantalla vertical opcional en Android', () => {
  const vertical = { $: { 'android:name': FUNCION, 'android:required': 'false' } };
  const camara = { $: { 'android:name': 'android.hardware.camera', 'android:required': 'false' } };

  it('app.json usa el plugin', () => {
    expect(appJson.expo.plugins).toContain('./plugins/withPantallaVerticalOpcional');
  });

  it('agrega la función como no obligatoria en un manifiesto sin funciones', () => {
    expect(conPantallaVerticalOpcional({ manifest: {} }).manifest['uses-feature']).toEqual([vertical]);
  });

  it('corrige la que venga obligatoria, conserva las demás y no repite', () => {
    const doc = { manifest: { 'uses-feature': [camara, { $: { 'android:name': FUNCION, 'android:required': 'true' } }] } };
    expect(conPantallaVerticalOpcional(conPantallaVerticalOpcional(doc)).manifest['uses-feature']).toEqual([camara, vertical]);
  });
});
