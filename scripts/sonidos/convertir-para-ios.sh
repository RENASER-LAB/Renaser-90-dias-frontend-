#!/usr/bin/env bash
# Hace la versión de iPhone de cada sonido MP3 de los avisos (issue #340): `assets/sonidos/<x>.mp3` →
# `assets/sonidos-ios/<x>.caf`. iOS solo acepta Linear PCM, IMA4 (IMA/ADPCM), µLaw o aLaw, en AIFF, WAV o CAF, de menos
# de 30 s (documentación de Apple, `UNNotificationSound`); con un MP3 suena el sonido del sistema.
#
# IMA4 mono a 22 050 Hz: ~11,7 KB por segundo, la cuarta parte que PCM de 16 bits a la misma tasa. Los WAV
# (campana y aviso de mensaje) ya valen en iOS y no se convierten. Van en otra carpeta a propósito: en Android
# `res/raw` busca sin extensión, y `voz_habito.caf` junto a `voz_habito.mp3` rompe la compilación.
#
# Uso: ./scripts/sonidos/convertir-para-ios.sh   (lo llama también `generar-sonidos.sh`). Solo pide `ffmpeg`.
# Rehace todos y borra los `.caf` que ya no tienen su MP3. `plugins/withSonidosIos.js` los mete en el build de iOS.
set -euo pipefail

RAIZ="$(cd "$(dirname "$0")/../.." && pwd)"
ORIGEN="$RAIZ/assets/sonidos"
DESTINO="$RAIZ/assets/sonidos-ios"
mkdir -p "$DESTINO"
rm -f "$DESTINO"/*.caf

for mp3 in "$ORIGEN"/*.mp3; do
  ffmpeg -nostdin -loglevel error -y -i "$mp3" -map_metadata -1 -fflags +bitexact -flags:a +bitexact \
    -ac 1 -ar 22050 -c:a adpcm_ima_qt "$DESTINO/$(basename "$mp3" .mp3).caf"
done
echo "$(ls "$DESTINO" | wc -l) sonidos de iPhone en assets/sonidos-ios ($(cat "$DESTINO"/*.caf | wc -c) bytes)"
