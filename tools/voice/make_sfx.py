#!/usr/bin/env python3
"""Synthesizes the SFX set (no downloads needed). usage: make_sfx.py outdir. All peak at -3 dBFS; the video mixes them at -10..-20 dB."""
import numpy as np, wave, sys, os
SR=48000; out=sys.argv[1]; os.makedirs(out,exist_ok=True); rng=np.random.default_rng(7)
def t(d): return np.arange(int(SR*d))/SR
def save(name,x):
    x=x/np.max(np.abs(x))*0.708; n=int(0.004*SR); x[:n]*=np.linspace(0,1,n); x[-n:]*=np.linspace(1,0,n)
    w=wave.open(f'{out}/{name}.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x*32767).astype(np.int16).tobytes()); w.close()
def bp(x,lo,hi):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); X[(f<lo)|(f>hi)]=0; return np.fft.irfft(X,len(x))
# pop: soft bubble
x=t(.16); f=260+900*np.exp(-x*30); ph=2*np.pi*np.cumsum(f)/SR; save('pop',np.sin(ph)*np.exp(-x*26)+0.25*np.sin(2*ph)*np.exp(-x*40))
# tick: tiny click
x=t(.035); save('tick',bp(rng.standard_normal(len(x)),1800,6000)*np.exp(-x*160)+np.sin(2*np.pi*1500*x)*np.exp(-x*220))
# whoosh: swept noise
x=t(.55); n=rng.standard_normal(len(x)); y=np.zeros_like(n); seg=len(x)//6
for i in range(6):
    lo=300+i*i*90; hi=lo*2.2; y[i*seg:(i+1)*seg]=bp(n[i*seg:(i+1)*seg],lo,hi)
env=np.sin(np.pi*np.clip(x/.55,0,1))**2; save('whoosh',y*env)
# draw: quick rising swish for wires
x=t(.30); n=bp(rng.standard_normal(len(x)),2500,9000); save('draw',n*np.sin(np.pi*np.clip(x/.30,0,1))**1.5)
# impact: low thump + transient
x=t(.6); f=48+90*np.exp(-x*18); ph=2*np.pi*np.cumsum(f)/SR; save('impact',np.sin(ph)*np.exp(-x*7)+0.5*bp(rng.standard_normal(len(x)),200,2500)*np.exp(-x*40))
# ding: coin/cash chime
x=t(.75); save('ding',(np.sin(2*np.pi*1318*x)+0.6*np.sin(2*np.pi*1760*x)+0.3*np.sin(2*np.pi*2637*x))*np.exp(-x*7))
# stamp: slam
x=t(.35); f=70+180*np.exp(-x*40); ph=2*np.pi*np.cumsum(f)/SR; save('stamp',np.sin(ph)*np.exp(-x*12)+0.6*bp(rng.standard_normal(len(x)),800,5000)*np.exp(-x*60))

def note(y,f,st,dec,amp=1.0,dur=1.0):
    x=t(dur); n=np.sin(2*np.pi*f*x)*np.exp(-x*dec)*amp; i=int(st*SR); L=min(len(y)-i,len(n)); 
    if L>0: y[i:i+L]+=n[:L]
# chime: soft two-note bell
y=np.zeros(int(SR*1.3)); note(y,880,0,5,1,1.3); note(y,1318,0.09,6,0.55,1.2); note(y,2637,0.09,10,0.2,1.2); save('chime',y)
# sparkle: rising bell arpeggio
y=np.zeros(int(SR*1.0))
for k,fr in enumerate([1568,2093,2637,3136,3951]): note(y,fr,k*0.055,9,0.8,0.9)
save('sparkle',y)
# click: UI click
x=t(.05); save('click',bp(rng.standard_normal(len(x)),1500,6000)*np.exp(-x*200)+np.sin(2*np.pi*1900*x)*np.exp(-x*140))
# typing burst: soft keys
y=np.zeros(int(SR*1.0)); tt=0.0
while tt<0.88:
    k=t(.03); c=bp(rng.standard_normal(len(k)),1200,5500)*np.exp(-k*170)*rng.uniform(.5,1)+np.sin(2*np.pi*rng.uniform(150,230)*k)*np.exp(-k*90)*.5
    i=int(tt*SR); y[i:i+len(c)]+=c; tt+=rng.uniform(.06,.11)
save('typing',y)
# roll: odometer ratchet slowing down
y=np.zeros(int(SR*1.0)); tt=0.0; rate=48.0
while tt<0.95:
    k=t(.012); c=bp(rng.standard_normal(len(k)),2200,7000)*np.exp(-k*380)+np.sin(2*np.pi*1100*k)*np.exp(-k*300)*.4
    i=int(tt*SR); y[i:i+len(c)]+=c*(0.5+0.5*(1-tt)); tt+=1.0/rate; rate=max(9,rate*0.965)
save('roll',y)
# ping: radar
x=t(1.2); save('ping',(np.sin(2*np.pi*1250*x)+0.3*np.sin(2*np.pi*2500*x))*np.exp(-x*4.5))
# lock: thunk + short metallic ring
x=t(.45); save('lock',np.sin(2*np.pi*(110+60*np.exp(-x*40))*x)*np.exp(-x*22)+0.5*np.sin(2*np.pi*1750*x)*np.exp(-x*16)*(x>0.01)+bp(rng.standard_normal(len(x)),1000,4000)*np.exp(-x*120)*.4)
# swing: soft low whoosh
x=t(.65); save('swing',bp(rng.standard_normal(len(x)),160,1100)*np.sin(np.pi*np.clip(x/.65,0,1))**2)
# riser: filtered swell
x=t(.9); n=rng.standard_normal(len(x)); y=np.zeros_like(n); seg=len(x)//8
for i in range(8): y[i*seg:(i+1)*seg]=bp(n[i*seg:(i+1)*seg],400+i*i*70,1200+i*i*160)
save('riser',y*(np.clip(x/.9,0,1)**2)*np.exp(-np.clip(x-.8,0,1)*30))
# glass: tap
x=t(.5); save('glass',(np.sin(2*np.pi*2093*x)+.6*np.sin(2*np.pi*3136*x)+.3*np.sin(2*np.pi*4186*x))*np.exp(-x*13))
# success: three rising notes
y=np.zeros(int(SR*1.0)); note(y,1047,0,7,1,1.0); note(y,1319,0.07,7,.9,1.0); note(y,1568,0.14,6,.9,1.0); save('success',y)
# sand: soft shh
x=t(1.0); save('sand',bp(rng.standard_normal(len(x)),900,4200)*(np.sin(np.pi*np.clip(x/1.0,0,1))**1.5))
# heart: double thump
y=np.zeros(int(SR*0.7))
for st,am in [(0,1.0),(0.24,0.7)]:
    k=t(.3); th=np.sin(2*np.pi*(62+40*np.exp(-k*30))*k)*np.exp(-k*16)*am; i=int(st*SR); y[i:i+len(th)]+=th
save('heart',y)
# slash: quick blade swipe
x=t(.3); save('slash',bp(rng.standard_normal(len(x)),2500,9000)*np.exp(-x*14)*np.clip(x/.02,0,1)+np.sin(2*np.pi*3200*x)*np.exp(-x*30)*.25)
# --- harbour / sea set (v10.1) ---
def nz(x): return x/(np.std(x)+1e-9)
# siren: civil-defence wail (rise, hold, fall) with a faint delayed echo
x=t(3.2); u=np.clip(x/1.4,0,1); f=280+440*(1-(1-u)**2.2)
f=np.where(x>2.2,720-330*np.clip((x-2.2)/1.0,0,1)**1.3,f)+6*np.sin(2*np.pi*5.5*x)*(x>1.3)*(x<2.3)
ph=2*np.pi*np.cumsum(f)/SR; y=(np.sin(ph)+0.45*np.sin(2*ph)+0.22*np.sin(3*ph)+0.1*np.sin(5*ph))*np.clip(x/0.3,0,1)*np.clip((3.2-x)/0.9,0,1)**1.2
d=int(0.16*SR); y[d:]+=0.35*y[:-d]; save('siren',bp(y,180,4500))
# engine: diesel rev-up, combustion pulses + grit
x=t(2.3); u=np.clip(x/1.5,0,1); f0=20+30*(1-(1-u)**2); ph=2*np.pi*np.cumsum(f0)/SR
tone=sum(np.sin(k*ph+rng.uniform(0,6.28))/k for k in range(1,9)); grit=nz(bp(rng.standard_normal(len(x)),90,1400))*(0.5+0.5*np.sin(ph))**5
save('engine',bp((0.7*nz(tone)+0.8*grit+0.4*np.sin(ph*0.5))*np.clip(x/0.12,0,1)*np.clip((2.3-x)/0.6,0,1),30,3000))
# rumble: deep approaching swell (brown noise)
x=t(3.2); y=nz(bp(np.cumsum(rng.standard_normal(len(x))),28,420))*np.sin(np.pi*np.clip(x/3.2,0,1))**1.6*(1+0.3*np.sin(2*np.pi*5.3*x)*np.sin(2*np.pi*0.7*x)); save('rumble',y)
# crash: wave slam + long foamy wash + boom
x=t(3.2); body=nz(bp(rng.standard_normal(len(x)),60,4800))*np.clip(x/0.025,0,1)*np.exp(-x*1.3)
hiss=nz(bp(rng.standard_normal(len(x)),2500,9000))*np.exp(-np.clip(x-0.15,0,9)*2.2)*np.clip(x/0.2,0,1)*0.45
f=40+60*np.exp(-x*9); boom=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-x*3.5)*1.4; save('crash',body+hiss+boom)
# radio: VHF squelch open, fluttering static, squelch tail
x=t(0.75); y=nz(bp(rng.standard_normal(len(x)),350,3400))*(0.6+0.4*np.abs(np.sin(2*np.pi*13*x+3*np.sin(2*np.pi*3.1*x))))*np.clip(x/0.01,0,1)*np.where(x<0.6,1.0,np.exp(-(x-0.6)*40))*0.55
m=int(0.012*SR); y[:m]+=nz(bp(rng.standard_normal(m),800,6000))*1.2
k=int(0.6*SR); m=int(0.08*SR); y[k:k+m]+=nz(bp(rng.standard_normal(m),1200,7000))*np.exp(-np.arange(m)/SR*45)*0.9; save('radio',y)
# splash: water burst + bubbles
x=t(0.9); y=nz(bp(rng.standard_normal(len(x)),250,6500))*np.clip(x/0.012,0,1)*np.exp(-x*5.5)
for i in range(14):
    st=rng.uniform(0.02,0.55); fr=rng.uniform(380,1300); k=t(0.06); b=np.sin(2*np.pi*fr*(1+3*k)*k)*np.exp(-k*60)*rng.uniform(0.6,1.4)
    j=int(st*SR); y[j:j+len(b)]+=b
save('splash',y)
# wash: gentle open-sea swell
x=t(2.8); e=np.sin(np.pi*np.clip(x/2.8,0,1)); save('wash',nz(bp(rng.standard_normal(len(x)),180,1600))*e**2.2+0.6*nz(bp(np.cumsum(rng.standard_normal(len(x))),40,260))*e**2)
# gull: two distant 'kee-ow' cries
y=np.zeros(int(SR*1.0))
for st,sc in [(0.0,1.0),(0.42,0.8)]:
    k=t(0.32); f=1250+700*np.exp(-k*9)-250*k; ph=2*np.pi*np.cumsum(f)/SR
    c=(np.sin(ph)+0.5*np.sin(2*ph)+0.25*np.sin(3*ph))*np.sin(np.pi*np.clip(k/0.32,0,1))**0.7*sc; j=int(st*SR); y[j:j+len(c)]+=c
save('gull',bp(y,600,7000))
print('sfx ok')
