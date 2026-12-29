import { describe, expect, it } from '@jest/globals';

import { textoPlanoDesdeCuerpo } from '../academyMappers';

const texto = (html: string) => textoPlanoDesdeCuerpo(html, null);

describe('el texto plano de una lección', () => {
  it('lo de siempre: párrafos, saltos, listas y símbolos', () => {
    expect(texto('<p>Respira&nbsp;hondo &amp; suelta</p><p>Tres<br/>veces</p>')).toBe('Respira hondo & suelta\n\nTres\nveces');
    expect(texto('<ul><li>Uno</li><li>Dos</li></ul>')).toBe('Uno\n\nDos');
    expect(texto('<p>5 &lt; 6 &gt; 4, &quot;sí&quot; y &#39;no&#39;</p>')).toBe('5 < 6 > 4, "sí" y \'no\'');
  });

  it('un símbolo escrito como texto se convierte UNA vez', () => {
    expect(texto('<p>Usa &amp;lt;b&amp;gt;</p>')).toBe('Usa &lt;b&gt;');
    expect(texto('<p>&amp;amp;nbsp;</p>')).toBe('&amp;nbsp;');
  });

  it('no queda ninguna etiqueta, aunque al quitar una se forme otra', () => {
    expect(texto('Antes <scr<b>ipt>alerta()</scr<b>ipt> después')).not.toMatch(/<\s*\/?\s*script/i);
    expect(texto('<script>alerta()</script>Texto<style>p{}</style>')).toBe('Texto');
    expect(texto('<script>alerta()</script >Texto')).toBe('Texto');
    expect(texto('Antes <<b>script>después')).not.toMatch(/<\s*script/i);
    expect(texto('Antes <!-- nota -->después')).toBe('Antes después');
  });

  it('una etiqueta sin cerrar no se lleva el texto, y un «<» suelto se queda', () => {
    expect(texto('<p>Primera parte</p><script segunda parte')).toBe('Primera parte\n\nscript segunda parte');
    expect(texto('<p>5 < 6 y sigue</p>')).toBe('5 < 6 y sigue');
  });

  it('sin HTML usa el Markdown, y sin nada queda vacío', () => {
    expect(textoPlanoDesdeCuerpo(null, '# Hola\n**mundo**')).toBe('Hola\nmundo');
    expect(textoPlanoDesdeCuerpo('', null)).toBe('');
  });
});
