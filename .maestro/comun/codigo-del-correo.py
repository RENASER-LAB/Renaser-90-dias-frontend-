#!/usr/bin/env python3
"""codigo-del-correo.py <carpeta de .eml>: imprime el código de 6 cifras del correo más nuevo que guardó el SMTP de mentira del backend LOCAL.

Uso (sin dejar el código a la vista): maestro test -e CODIGO="$(python3 -I .maestro/comun/codigo-del-correo.py <carpeta>)" <flujo>
"""
import email
import glob
import os
import re
import sys
from email import policy

correos = sorted(glob.glob(os.path.join(sys.argv[1], '*.eml')), key=os.path.getmtime)
if not correos:
    sys.exit('no hay correos en ' + sys.argv[1])
with open(correos[-1], 'rb') as archivo:
    mensaje = email.message_from_binary_file(archivo, policy=policy.default)
texto = ' '.join(p.get_content() for p in mensaje.walk() if p.get_content_type() in ('text/plain', 'text/html'))
texto = re.sub(r'<style.*?</style>|<[^>]+>', ' ', texto, flags=re.S)
codigos = re.findall(r'(?<![#\d])\d{6}(?!\d)', (mensaje['subject'] or '') + ' ' + texto)
if not codigos:
    sys.exit('el último correo no trae un código de 6 cifras')
print(codigos[0])
