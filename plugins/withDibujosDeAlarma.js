/**
 * Spec 062: lleva a los recursos de Android lo que la pantalla de la alarma (nativa) necesita y React Native no le puede
 * pasar: los dibujos de `assets/practicas` (`alarma_<nombre>`) y Nunito 700 y 800. También los protege del recorte de
 * recursos: se buscan por nombre.
 */
const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('@expo/config-plugins');

const FUENTES = {
  'Nunito_700Bold.ttf': 'alarma_nunito_bold.ttf',
  'Nunito_800ExtraBold.ttf': 'alarma_nunito_extrabold.ttf',
};

const nombreDelRecurso = archivo => `alarma_${path.parse(archivo).name.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;

/** Copia todo a `res` (la carpeta de recursos de la app). Devuelve los nombres de los dibujos. */
function copiarRecursos(raizDelProyecto, res) {
  const carpeta = path.join(raizDelProyecto, 'assets', 'practicas');
  const dibujos = fs.readdirSync(carpeta).filter(a => a.endsWith('.png')).sort();
  if (dibujos.length === 0) throw new Error('withDibujosDeAlarma: assets/practicas está vacío');
  const poner = (subcarpeta, nombre, origen) => {
    fs.mkdirSync(path.join(res, subcarpeta), { recursive: true });
    fs.copyFileSync(origen, path.join(res, subcarpeta, nombre));
  };
  for (const dibujo of dibujos) poner('drawable-nodpi', `${nombreDelRecurso(dibujo)}.png`, path.join(carpeta, dibujo));
  for (const [origen, destino] of Object.entries(FUENTES)) {
    poner('font', destino, path.join(raizDelProyecto, 'assets', 'fuentes', origen));
  }
  fs.mkdirSync(path.join(res, 'raw'), { recursive: true });
  fs.writeFileSync(
    path.join(res, 'raw', 'renaser_alarma_keep.xml'),
    '<?xml version="1.0" encoding="utf-8"?>\n' +
      '<resources xmlns:tools="http://schemas.android.com/tools" tools:keep="@drawable/alarma_*,@font/alarma_*" />\n',
  );
  return dibujos.map(nombreDelRecurso);
}

const withDibujosDeAlarma = config =>
  withDangerousMod(config, [
    'android',
    async cfg => {
      copiarRecursos(cfg.modRequest.projectRoot, path.join(cfg.modRequest.platformProjectRoot, 'app', 'src', 'main', 'res'));
      return cfg;
    },
  ]);

module.exports = withDibujosDeAlarma;
module.exports.copiarRecursos = copiarRecursos;
module.exports.nombreDelRecurso = nombreDelRecurso;
