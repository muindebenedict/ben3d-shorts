"""Blinking areas of a film: filled patches (not edges) that go lighter, darker, lighter within a few frames. Finds two surfaces at one height
(a light patch on a rug, a wall strip in a door) and shade that jumps; film_flicker.py misses those because they do not change on every other frame.
  py tools/film_blink.py <video> <folder for the pictures> [name]       one line per stretch, one small grey picture each with the patch in red
While the camera moves, the frame before and everything remembered about it are carried along the move (film_motion.py): a striped wall that slides past does not blink, and a swift move starts the count again.
Needs little memory. Harmless marks: a ringing clock, a shaken door, camera shakes, glitter, a face that moves. Look at every picture."""
import os, sys, subprocess, numpy as np
from PIL import Image
from film_motion import field, follow, shifts
W,H=480,270
def frames(p):
    q=subprocess.Popen(['ffmpeg','-v','error','-threads','2','-i',p,'-vf',f'scale={W}:{H}:flags=area','-f','rawvideo','-pix_fmt','gray','-'],stdout=subprocess.PIPE)
    while True:
        b=q.stdout.read(W*H)
        if len(b)<W*H: break
        yield np.frombuffer(b,np.uint8).reshape(H,W).astype(np.int16)
def er(m,r=2):
    for ax in (0,1):
        o=m.copy()
        for k in range(1,r+1): o&=np.roll(m,k,ax)&np.roll(m,-k,ax)
        m=o
    return m
def run(p,out,tag):
    os.makedirs(out,exist_ok=True)
    prev=None; ls=np.zeros((H,W),np.int8); lt=np.full((H,W),-99); cnt=np.zeros((H,W),np.int16); G=[]
    for t,f in enumerate(frames(p)):
        if prev is not None:
            d=f-prev
            if np.abs(d).mean()>1.2: # the camera may have moved: follow it if that explains the change
                F=field(shifts(prev[::2,::2].astype(np.float32),f[::2,::2].astype(np.float32))*2,H,W)
                if np.abs(F).max()>=1.5:
                    q,l2,t2,c2,new=follow(F,prev,ls,lt,cnt); d2=f-q; d2[new]=0; c2[new]=0; t2[new]=-99
                    if np.abs(d2).mean()<0.75*np.abs(d).mean():
                        d,ls,lt,cnt=d2,l2,t2,c2
                        if np.abs(F).max()>12: cnt[:]=0; lt[:]=-99; prev=f; continue # a swift move (over 0.75 picture widths a second): nobody sees a patch blink; swaps are the work of film_flicker.py
            if np.abs(d).mean()>12: cnt[:]=0; lt[:]=-99; prev=f; continue
            for sg in (1,-1):
                m=er(sg*d>=3)&(np.abs(d)<=60)
                if not m.any(): continue
                rev=m&(ls==-sg)&(t-lt<=4); cnt=np.where(rev,cnt+1,np.where(m&~rev&(ls!=sg),0,cnt)); ls[m]=sg; lt[m]=t
            cnt[t-lt>6]=0; k=cnt>=3; n=int(k.sum())
            if n>=20:
                if G and t-G[-1]['b']<=8: g=G[-1]; g['b']=t
                else: g=dict(a=t,b=t,n=0); G.append(g)
                if n>g['n']: g.update(n=n,t=t,k=k.copy(),f=f.copy())
        prev=f
    for g in G:
        y,x=np.where(g['k']); print(f"{tag} frames {g['a']}-{g['b']} ({g['a']/30:.2f}-{g['b']/30:.2f} s) {g['n']} px at {g['t']}, x {x.min()*4}-{x.max()*4} y {y.min()*4}-{y.max()*4}",flush=True)
        im=np.stack([g['f']]*3,-1).astype(np.uint8); im[g['k']]=[255,0,0]; Image.fromarray(im).save(os.path.join(out,f"blink_{tag}_{g['t']}.png"))
    print(f"{tag}: {len(G)} blinking stretches")
if __name__=="__main__": run(sys.argv[1],sys.argv[2],sys.argv[3] if len(sys.argv)>3 else os.path.splitext(os.path.basename(sys.argv[1]))[0])
