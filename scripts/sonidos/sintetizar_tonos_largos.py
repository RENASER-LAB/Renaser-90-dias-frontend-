"""Los tonos de alarma largos (27 a 28 s), síntesis propia: sin muestras ni grabaciones de nadie (decisión del 2026-12-22).

  navidad_cascabeles.mp3     «Cascabeles»: melodía de «Jingle Bells» (James Lord Pierpont, 1857; dominio público).
  navidad_noche_de_paz.mp3   «Noche de paz»: melodía de Franz Xaver Gruber (1818; dominio público).
  alertar_arranque.mp3       «Arranque»: original.
  alertar_nuevo_dia.mp3      «Nuevo día»: original (en el encargo se llamaba «Amanecer»).
  alertar_imparable.mp3      «Imparable»: original.

Los arreglos, los instrumentos y la mezcla son propios.

Uso, desde la raíz del repo (pide `ffmpeg` del sistema), y después la versión de iPhone:

    uv run --with numpy python scripts/sonidos/sintetizar_tonos_largos.py assets/sonidos
    ./scripts/sonidos/convertir-para-ios.sh

El WAV de trabajo es estéreo y sale más fuerte que los demás avisos; el MP3 de la app es mono, a 96 kb/s y con el
volumen de los que ya había (-16,4 LUFS; «Noche de paz», suave, -18,4 como los de relajar). Solo se baja: los picos
quedan lejos del techo y no hace falta limitador.

Semilla fija: da lo mismo cada vez con las mismas versiones de numpy y ffmpeg. «Noche de paz» sigue la tirada de
números de «Cascabeles», así que las dos se generan juntas.
"""
import re, subprocess, sys, tempfile, wave
from pathlib import Path
import numpy as np

# --- Instrumentos, efectos y las dos de Navidad -------------------------------------------------------------------
SR=44100; SEMILLA=20261222; rng=np.random.default_rng(SEMILLA)
N={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def hz(n,tr=0):
    a=1 if '#' in n else 0; return 440*2**((N[n[0]]+a+12*(int(n[-1])+1)+tr-69)/12)
def T(d): return np.arange(int(d*SR))/SR
class Pista:
    def __init__(s,d): s.b=np.zeros((int(d*SR)+SR*2,2)); 
    def pon(s,t,x,g=1,pan=0):
        i=int(t*SR); j=min(len(s.b),i+len(x)); x=x[:j-i]*g; s.b[i:j,0]+=x*np.cos((pan+1)*np.pi/4)*1.414; s.b[i:j,1]+=x*np.sin((pan+1)*np.pi/4)*1.414
def campana(f,d=1.6,br=1.):
    t=T(d); x=np.zeros_like(t)
    for r,a,k in((1,1,3),(2.0,.35,4.5),(3.0,.18*br,7),(4.16,.16*br,9),(5.43,.10*br,13),(6.8,.05*br,17)):
        if f*r<17000: x+=a*np.sin(2*np.pi*f*r*t)*np.exp(-k*t)
    return x*np.minimum(1,t/.0015)*.5
def marimba(f,d=.6):
    t=T(d); return (np.sin(2*np.pi*f*t)*np.exp(-7*t)+.3*np.sin(2*np.pi*f*3.93*t)*np.exp(-22*t))*np.minimum(1,t/.002)*.6
def lp(x,fc):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); return np.fft.irfft(X/(1+(f/fc)**4)**.5,len(x))
def hp(x,fc):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); r=(f/fc)**2; return np.fft.irfft(X*r/(1+r),len(x))
def sierra(f,d,det=.006,v=5):
    t=T(d); x=np.zeros_like(t)
    for q in np.linspace(-det,det,v): x+=2*((f*(1+q)*t+rng.random())%1)-1
    return x/v
def pluck(f,d=.35,fc=3200):
    t=T(d); return lp(sierra(f,d),fc)*np.exp(-9*t)*np.minimum(1,t/.003)*.7
def cuerdas(fs,d,fc=1500,at=.5,re=.8):
    t=T(d+re); x=sum(sierra(f,d+re,.004,4) for f in fs)/len(fs); e=np.minimum(1,t/at)*np.minimum(1,np.maximum(0,(d+re-t)/re)); return lp(x,fc)*e*(1+.04*np.sin(2*np.pi*4.6*t))
def bajo(f,d):
    t=T(d); return (np.sin(2*np.pi*f*t)+.35*np.sin(4*np.pi*f*t)+.12*np.sin(6*np.pi*f*t))*np.minimum(1,t/.006)*np.minimum(1,np.maximum(0,(d-t)/.04))*np.exp(-1.6*t)*.6
def bombo():
    t=T(.32); return np.sin(2*np.pi*(48*t+28*(1-np.exp(-32*t))/8))*np.exp(-9*t)*1.1+.25*rng.standard_normal(len(t))*np.exp(-300*t)
def palma():
    t=T(.22); r=hp(lp(rng.standard_normal(len(t)),6500),1100); e=sum(np.where(t>=o,np.exp(-np.maximum(0,t-o)*(130 if o<.02 else 24)),0) for o in(0,.010,.021)); return r*e*.45
def cascabel(d=.16):
    t=T(d); x=sum(np.sin(2*np.pi*f*t+rng.random()*6) for f in(5230,6170,7040,8210,9480,10900))/6; return (x*.7+hp(rng.standard_normal(len(t)),7000)*.3)*np.exp(-26*t)*np.minimum(1,t/.004)
def plato(d=1.8):
    t=T(d); return hp(rng.standard_normal(len(t)),5200)*np.exp(-2.6*t)*.35
def subida(d):
    t=T(d); return hp(rng.standard_normal(len(t)),2500)*(t/d)**2.4*.3
def reverb(b,d,mez):
    n=int(d*SR); t=np.arange(n)/SR; L=len(b)+n; o=np.zeros_like(b)
    for c in(0,1):
        ir=lp(rng.standard_normal(n),5200)*np.exp(-6.5*t/d); ir[:int(.012*SR)]=0; ir/=np.sqrt((ir**2).sum()); o[:,c]=np.fft.irfft(np.fft.rfft(b[:,c],L)*np.fft.rfft(ir,L),L)[:len(b)]
    return b+mez*o
def fin(b,dur,nombre,entra,obj):
    b=b[:int(dur*SR)]; n=len(b); t=np.arange(n)/SR; b=b*(np.minimum(1,.45+.55*t/entra) if entra else 1)[...,None] if entra else b
    b=b*np.minimum(1,(dur-t)/1.2)[:,None]; b=np.tanh(b/np.percentile(abs(b),99.7)*.95*obj); b*=.89/abs(b).max()
    with wave.open(nombre,'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((b*32767).astype('<i2').tobytes())
def jingle(sal):
    q=60/160; dur=28.; p=Pista(dur); bat=Pista(dur)
    M="E5 E5 E5:2|E5 E5 E5:2|E5 G5 C5:1.5 D5:.5|E5:4|F5 F5 F5:1.5 F5:.5|F5 E5 E5 E5:.5 E5:.5|E5 D5 D5 E5|D5:2 G5:2|E5 E5 E5:2|E5 E5 E5:2|E5 G5 C5:1.5 D5:.5|E5:4|F5 F5 F5:1.5 F5:.5|F5 E5 E5 E5:.5 E5:.5|G5 G5 F5 D5|C5:4".split('|')
    A={'C':('C4','E4','G4'),'F':('C4','F4','A4'),'D':('C4','D4','F#4'),'G':('B3','D4','G4')}; R={'C':'C2','F':'F2','D':'D2','G':'G2'}
    ac="C C C C F C D G C C C C F C G C".split(); intro=2; t0=intro*4*q
    for c in range(intro):
        for k in range(8): p.pon((c*4+k*.5)*q,marimba(hz(A['C'][k%3],12)),.38+.05*(c*8+k)/2,(-.4,.4)[k%2])
        for k in range(4): p.pon((c*4+k)*q,cascabel(),.30+.05*c)
    bat.pon(4*q,subida(4*q),.8)
    for i,(m,a) in enumerate(zip(M,ac)):
        b=t0+i*4*q; seg=i>=8; x=0.
        for tok in m.split():
            n,_,d=tok.partition(':'); d=float(d or 1); T0=b+x*q
            p.pon(T0,campana(hz(n,12),1.5),.50,.12); p.pon(T0,marimba(hz(n)),.55,-.12); p.pon(T0,pluck(hz(n),.12+d*q*.8,3600),.34)
            if seg:
                ter={'C5':'E4','D5':'B4','E5':'C5','F5':'A4','G5':'E5'}[n]; p.pon(T0,pluck(hz(ter),.12+d*q*.7,2800),.26,.35); p.pon(T0,campana(hz(n,24),.9,.5),.16,-.4)
            x+=d
        for k in range(4):
            bat.pon(b+k*q,bombo(),.85); p.pon(b+(k+.5)*q,bajo(hz(R[a],12 if k==3 else 0),q*.46),.62); 
            for f in A[a]: p.pon(b+(k+.5)*q,pluck(hz(f),.16,2400 if seg else 1700),.15,(.5,-.5)[k%2])
            bat.pon(b+k*q,cascabel(),.42,.25); bat.pon(b+(k+.5)*q,cascabel(.1),.26,-.25)
            if k%2: bat.pon(b+k*q,palma(),.62)
        p.pon(b,cuerdas([hz(f) for f in A[a]],4*q,1300 if seg else 900,.05,.15),.20)
        if i in(0,8): bat.pon(b,plato(),.7)
        if i==7: 
            for k in range(4): bat.pon(b+(3+k*.25)*q,palma(),.35+.1*k)
    f=t0+64*q
    for k,n in enumerate(('C5','E5','G5','C6')): p.pon(f+k*.07,campana(hz(n,12),2.4),.42,(-.4,-.1,.2,.5)[k])
    p.pon(f,bajo(hz('C2'),.9),.7); bat.pon(f,bombo(),.8); bat.pon(f,plato(1.6),.6)
    fin(reverb(p.b,1.3,.30)+reverb(bat.b,.7,.12)*.85,min(dur,f+1.9),sal,2.5,.72)
def noche(sal):
    q=.52; dur=28.; p=Pista(dur)
    M="G4:1.5 A4:.5 G4|E4:3|G4:1.5 A4:.5 G4|E4:3|D5:2 D5|B4:3|C5:2 C5|G4:3|D5:2 D5|F5:1.5 D5:.5 B4|C5:3|E5:3|C5 G4 E4|G4:1.5 F4:.5 D4|C4:3|C4:3".split('|')
    A={'C':('C3','G3','C4','E4','G4','E4'),'G':('G2','D3','B3','D4','F4','D4')}; ac="C C C C G G C C G G C C C G C C".split(); t0=.9
    for i,(m,a) in enumerate(zip(M,ac)):
        b=t0+i*3*q; x=0.; g=.62+.38*min(1,i/9)
        for tok in m.split():
            n,_,d=tok.partition(':'); d=float(d or 1)
            if i==15: break
            p.pon(b+x*q,campana(hz(n,12),2.6,.45),.62*g,.1); p.pon(b+x*q,marimba(hz(n),.9),.28*g,-.1)
            if i>=8: p.pon(b+x*q,cuerdas([hz(n)],d*q,2100,.12,.5),.20*g,-.15)
            x+=d
        for k,n in enumerate(A[a]): p.pon(b+k*.5*q+rng.random()*.008,campana(hz(n),1.5,.2),.24*g,-.5+k*.2)
        p.pon(b,cuerdas([hz(n) for n in A[a][1:4]],3*q,700+90*i,.45,.7),.34*g)
        if i%4==0: p.pon(b,cascabel(.3),.08,.5)
    f=t0+48*q
    for k,n in enumerate(('C4','G4','C5','E5','G5')): p.pon(f-3*q+.10*k+1.0,campana(hz(n,12),2.6,.4),.26,-.5+.25*k)
    fin(reverb(p.b,2.4,.50),min(dur,f+1.6),sal,9,.62)

# --- Los tres con energía, originales ----------------------------------------------------------------------------
def piano(f,d=1.2,v=1.):
    t=T(d); x=np.zeros_like(t)
    for h in range(1,10):
        fh=f*h*np.sqrt(1+.0004*h*h)
        if fh<14000: x+=np.sin(2*np.pi*fh*t+h)*np.exp(-(1.6+.75*h)*t*(f/260)**.35)/h**(1.15+.5*(1-v))
    return x*np.minimum(1,t/.002)*np.minimum(1,np.maximum(0,(d-t)/.06))*.55
def hat(d=.05): t=T(d); return hp(rng.standard_normal(len(t)),8000)*np.exp(-(3.2/d)*t)*.5
def ac(s): return [hz(n) for n in s.split()]
def bombeo(b,t0,q,n,prof=.55):
    t=np.arange(len(b))/SR; f=((t-t0)/q)%1; g=np.where((t>=t0)&(t<t0+n*q),1-prof*np.exp(-6*f),1); return b*g[:,None]
def arranque(sal): # house alegre, 124
    q=60/124; B=4*q; dur=14*B+1.0; p=Pista(dur); s=Pista(dur); d=Pista(dur)
    C=[('A2',"A3 C4 E4 G4"),('F2',"A3 C4 F4 G4"),('C3',"G3 C4 E4 G4"),('G2',"G3 B3 D4 A4")]; golpes=(0,.75,1.5,2.5,3.25)
    frase=[(0,'E5',.5),(.75,'G5',.5),(1.5,'A5',.9),(2.5,'G5',.5),(3.25,'E5',.6)],[(0,'C5',.5),(.75,'E5',.5),(1.5,'G5',.9),(2.5,'E5',.5),(3.25,'D5',.6)],[(0,'E5',.5),(.75,'G5',.5),(1.5,'C6',.9),(2.5,'B5',.5),(3.25,'G5',.6)],[(0,'D5',.5),(.75,'G5',.5),(1.5,'B5',1.),(2.75,'A5',.4),(3.25,'B5',.6)]
    for i in range(14):
        b=i*B; r,a=C[i%4]; fz=(.55 if i<2 else .8 if i<6 else 1)
        for g in golpes:
            for k,f in enumerate(ac(a)): p.pon(b+g*q,piano(f,.75,.9),.27*fz,-.35+.22*k)
        if i>=2:
            for k in range(4): d.pon(b+k*q,bombo(),.95*fz); d.pon(b+(k+.5)*q,hat(.09),.32*fz,.2)
            for g in (.5,1.5,2.25,3.5): s.pon(b+g*q,bajo(hz(r),.42*q),.75*fz)
        if i>=4:
            for k in (1,3): d.pon(b+k*q,palma(),.7)
            for k in range(16): d.pon(b+k*q/4,hat(.03),.12,-.3)
        if i>=6:
            for g,n,l in frase[i%4]: p.pon(b+g*q,pluck(hz(n),.2+l*q,4200),.42,.1); p.pon(b+g*q,campana(hz(n),1.1,.5),.22,-.25)
        s.pon(b,cuerdas(ac(a),B,900+200*i,.05,.1),.30*fz)
        if i in(2,6,10): d.pon(b,plato(),.7)
        if i==5: d.pon(b,subida(B),.9); [d.pon(b+(2+k*.25)*q,palma(),.2+.06*k) for k in range(8)]
    for k,f in enumerate(ac("A3 C4 E4 A4 E5")): p.pon(14*B,piano(f,1.,.9),.34,-.4+.2*k)
    d.pon(14*B,bombo(),.9)
    fin(reverb(p.b,1.1,.22)+bombeo(s.b,2*B,q,48)+reverb(d.b,.5,.08)*.8,dur,sal,2.2,.78)
def amanecer(sal): # tropical luminoso, 104
    q=60/104; B=4*q; dur=11*B+1.9; p=Pista(dur); s=Pista(dur); d=Pista(dur)
    C=[('D2',"D4 F#4 A4"),('B1',"D4 F#4 B4"),('G2',"D4 G4 B4"),('A1',"C#4 E4 A4")]
    M=[(0,'F#5'),(.5,'A5'),(1.25,'F#5'),(2,'E5'),(2.5,'D5'),(3.25,'E5')],[(0,'F#5'),(.5,'B5'),(1.25,'A5'),(2,'F#5'),(3,'E5')],[(0,'D5'),(.5,'G5'),(1.25,'B5'),(2,'A5'),(2.5,'G5'),(3.25,'F#5')],[(0,'E5'),(.5,'A5'),(1.25,'C#6'),(2,'B5'),(3,'A5')]
    for i in range(11):
        b=i*B; r,a=C[i%4]; fz=.6+.4*min(1,i/6); A_=ac(a)
        for k in range(8): p.pon(b+k*.5*q,marimba(A_[(0,2,1,2,0,2,1,2)[k]]*(2 if k%4==3 else 1),.7),.42*fz,(-.4,.4)[k%2])
        s.pon(b,cuerdas(A_,B,800+220*i,.25,.4),.36*fz)
        if i>=1:
            for g,n in M[i%4]: p.pon(b+g*q,campana(hz(n),1.5,.45),.40*fz,.1); (i>=5) and p.pon(b+g*q,pluck(hz(n),.5,3000),.30,-.15)
        if i>=3:
            for g in (0,1.5,2,3.5): d.pon(b+g*q,bombo(),.7*fz)
            for g in (0,1.5,2.5): s.pon(b+g*q,bajo(hz(r,12),.8*q),.7*fz)
            for k in range(8): d.pon(b+k*.5*q,cascabel(.07),.12,.35)
        if i>=5:
            for g in (1,3): d.pon(b+g*q,palma(),.45)
        if i==4: d.pon(b,subida(B),.6)
        if i in(5,9): d.pon(b,plato(),.5)
    for k,n in enumerate(('D5','F#5','A5','D6')): p.pon(11*B+.08*k,campana(hz(n),2.2,.5),.42,-.4+.25*k)
    s.pon(11*B,cuerdas(ac("D4 F#4 A4"),.9,2200,.05,.7),.4)
    fin(reverb(p.b,1.9,.36)+s.b+reverb(d.b,.6,.10)*.85,dur,sal,5,.72)
def imparable(sal): # synth con empuje, 128
    q=60/128; B=4*q; dur=14*B+1.2; p=Pista(dur); s=Pista(dur); d=Pista(dur)
    C=[('E2',"E4 G4 B4"),('C2',"E4 G4 C5"),('G2',"D4 G4 B4"),('D2',"D4 F#4 A4")]
    M=[(0,'B4',1),(1,'E5',.75),(1.75,'F#5',.75),(2.5,'G5',1.4)],[(0,'G5',.75),(.75,'F#5',.75),(1.5,'E5',1),(2.5,'C5',1.4)],[(0,'B4',1),(1,'D5',.75),(1.75,'G5',.75),(2.5,'B5',1.4)],[(0,'A5',.75),(.75,'F#5',.75),(1.5,'D5',1),(2.5,'F#5',1.4)]
    for i in range(14):
        b=i*B; r,a=C[i%4]; A_=ac(a); fz=.6 if i<2 else .85 if i<6 else 1
        for k in range(16): p.pon(b+k*q/4,pluck(A_[(0,1,2,1,0,2,1,2)[k%8]]*(2 if k%8 in(3,6) else 1),.16,1200+230*i),.30*fz,(-.5,.5)[k%2])
        for k in range(8): (i>=2) and s.pon(b+k*.5*q,bajo(hz(r,12 if k%2 else 0),.44*q),.72*fz)
        s.pon(b,cuerdas(A_,B,900+160*i,.03,.08),.30*fz)
        if i>=2:
            for k in range(4): d.pon(b+k*q,bombo(),.95*fz)
        if i>=4:
            for k in range(4): d.pon(b+(k+.5)*q,hat(.10),.34,.15)
            for k in(1,3): d.pon(b+k*q,palma(),.75)
        if i>=6:
            for g,n,l in M[i%4]:
                x=cuerdas([hz(n)],l*q,3600,.01,.12); p.pon(b+g*q,x,.55,0); p.pon(b+g*q,x*0+cuerdas([hz(n,12)],l*q,4200,.01,.12),.16,.3); p.pon(b+g*q,campana(hz(n),.9,.6),.16,-.3)
        if i==5: d.pon(b,subida(B),.95); [d.pon(b+(2+k*.25)*q,palma(),.2+.07*k) for k in range(8)]
        if i in(2,6,10): d.pon(b,plato(),.7)
    f=14*B; s.pon(f,cuerdas(ac("E3 B3 E4 G4 B4"),.5,2600,.01,.6),.6); d.pon(f,bombo(),1); d.pon(f,plato(1.2),.5); s.pon(f,bajo(hz('E2'),.7),.8)
    fin(reverb(p.b,1.0,.24)+bombeo(s.b,2*B,q,48,.6)+reverb(d.b,.45,.08)*.8,dur,sal,2.2,.78)

# --- Volumen, MP3 y orden ------------------------------------------------------------------------------------------
KBPS=96
LUFS_VIVOS=-16.4
LUFS_SUAVES=-18.4

def sembrar():
    global rng
    rng=np.random.default_rng(SEMILLA)

def sonoridad(filtro,wav):
    r=subprocess.run(['ffmpeg','-nostats','-hide_banner','-i',str(wav),'-af',filtro+',ebur128','-f','null','-'],capture_output=True,text=True,check=True)
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS',r.stderr)[-1])

def a_mp3(wav,mp3,lufs):
    """Dos pasadas: el MP3 ya codificado mide algo menos que el WAV mono, así que se mide y se corrige."""
    mono='aformat=channel_layouts=mono'
    ganancia=lufs-sonoridad(mono,wav)
    for _ in range(2):
        subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-y','-i',str(wav),'-af',f'{mono},volume={ganancia:.2f}dB','-map_metadata','-1',
                        '-fflags','+bitexact','-flags:a','+bitexact','-codec:a','libmp3lame','-b:a',f'{KBPS}k','-ac','1','-ar',str(SR),str(mp3)],check=True)
        ganancia+=lufs-sonoridad('anull',mp3)
    print(f'{mp3.name}: {mp3.stat().st_size} bytes, {sonoridad("anull",mp3):.1f} LUFS')

def main(destino):
    destino=Path(destino); destino.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        t=Path(tmp)
        sembrar(); jingle(str(t/'cascabeles.wav')); noche(str(t/'noche.wav'))
        a_mp3(t/'cascabeles.wav',destino/'navidad_cascabeles.mp3',LUFS_VIVOS)
        a_mp3(t/'noche.wav',destino/'navidad_noche_de_paz.mp3',LUFS_SUAVES)
        for funcion,nombre in ((arranque,'alertar_arranque'),(amanecer,'alertar_nuevo_dia'),(imparable,'alertar_imparable')):
            sembrar(); funcion(str(t/f'{nombre}.wav'))
            a_mp3(t/f'{nombre}.wav',destino/f'{nombre}.mp3',LUFS_VIVOS)

if __name__=='__main__':
    if len(sys.argv)!=2: sys.exit('Uso: sintetizar_tonos_largos.py <carpeta de los MP3>')
    main(sys.argv[1])
