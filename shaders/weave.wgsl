fn weaveNoise(p:vec3f)->f32{
    let a=floor(p);let t=smoothstep(vec3f(.0),vec3f(1.),fract(p));
    let x=vec3f(1.,0.,0.);let y=x.zxy;let z=y.zxy;
    let b=mix(mix(hash(a),hash(a+x),t.x),mix(hash(a+y),hash(a+x+y),t.x),t.y);
    let v=mix(mix(hash(a+z),hash(a+x+z),t.x),mix(hash(a+y+z),hash(a+x+y+z),t.x),t.y);
    return mix(b,v,t.z)-.5;
}
fn clothBump(p:vec3f,n:vec3f,h:f32)->vec3f {
    let x=dpdx(p);let y=dpdy(p);
    let a=cross(y,n);let b=cross(n,x);let d=dot(x,a);
    return normalize(n-sign(d)*(dpdx(h)*a+dpdy(h)*b)/max(.00001,abs(d)));
}
struct KnitLight {dye:f32,shine:f32}
fn knitLight(N:vec3f,B:vec3f,T:vec3f,V:vec3f,L:vec3f,tilt:vec2f,mass:f32)->KnitLight{
    let nl=dot(N,L);
    let soft=max(0.,nl+.18);
    let nd=select(soft*soft/.72,nl,nl>.18);
    let scatter=1.+.79*tanh(dot(tilt,vec2f(dot(B,L),dot(T,L)))/max(.43,nd));
    let H=normalize(V+L);
    let spin=vec2f(dot(B,H),dot(T,H))-.47*tilt;
    let edge=1.-saturate(dot(N,V));
    let fuzz=edge*edge*smoothstep(-.26,.38,nl);
    let gloss=.0065*exp(-3.78*spin.x*spin.x-8.67*spin.y*spin.y)+.040*fuzz;
    return KnitLight(nd*scatter*max(.1,mass),gloss*min(1.,nd*3.)+.010*fuzz);
}
struct KnitBand {on:f32,near:f32,tilt:vec2f,mass:f32}
fn seamLine(d:f32,at:f32,w:f32,px:f32)->f32{let s=sqrt(w*w+.36*px*px);let x=(d-at)/s;return w/s*exp(-x*x);}
fn knitBand(raw:vec4f,p:vec3f,N:vec3f,B:vec3f,T:vec3f)->KnitBand{
    let d=(raw.w*255.-10.)/9.6;
    let dx=dpdx(d);let dy=dpdy(d);let x=dpdx(p);let y=dpdy(p);
    let a=cross(y,N);let b=cross(N,x);let det=dot(x,a);
    let g=(dx*a+dy*b)*sign(det);let inward=g/max(length(g),1e-12);
    let px=max(abs(dx)+abs(dy),.02);
    let width=8.5;
    let on=1.-smoothstep(width-.5*max(.4,px),width+.5*max(.4,px),d);
    let c=raw.xy*2.-1.;let turn=atan2(c.y,c.x);let seen=smoothstep(.35,.8,length(c))*on*(1.-smoothstep(.25,.8,px));
    // three ridges: 3.6, 2.9 and 2 mm wide
    let r=select(select(vec3f(6.5,2.,.92),vec3f(3.6,2.9,1.05),d<6.5),vec3f(0.,3.6,1.10),d<3.6);
    let ridge=r.z*cos(3.14159*saturate((d-r.x)/r.y))/(1.+1.3*px*px);
    let up=ridge*on-.55*seamLine(d,width,.5,px)+.30*seamLine(d,width+1.1,.55,px);
    let thread=.5+.5*cos(2.*turn);
    let mass=.17*on-.66*seamLine(d,3.6,.34,px)-.70*seamLine(d,6.5,.34,px)-.80*seamLine(d,width+.2,.46,px)-.55*exp(-max(d,0.)/(.45+.5*px))*.45/(.45+.5*px)
        +.26*thread*seen*(seamLine(d,3.6,.30,px)+seamLine(d,6.5,.30,px));
    return KnitBand(on,(1.-smoothstep(width,width+4.5,d))*(1.-on),vec2f(dot(-up*inward,B),dot(-up*inward,T)),mass);
}
// The yarn itself: loops under a millimetre and the fuzz on them, and where the dye took a little more or less. In millimetres on the unposed body, so it stays on the cloth.
fn yarn(q:vec3f,px:f32)->vec2f{
    let near=1.-smoothstep(.22,.75,px);let mid=1.-smoothstep(.8,2.6,px);
    let loops=weaveNoise(q*2.1)*near;let fuzz=weaveNoise(q*4.7+31.)*(1.-smoothstep(.10,.34,px));let clumps=weaveNoise(q*.62+7.)*mid;
    return vec2f(.04+.26*loops+.24*fuzz+.08*clumps,.10*clumps+.08*loops+.08*weaveNoise(q*.09+3.));
}
fn satinGlint(N:vec3f,T:vec3f,B:vec3f,V:vec3f,L:vec3f,dye:vec3f,spread:f32)->vec3f{
    let H=normalize(L+V);
    let u=dot(H,T);let w=dot(H,B);
    let nh=saturate(dot(N,H));
    let nl=saturate(dot(N,L));
    let dark=1.-saturate(dot(H,V));
    let fresnel=1.+3.4*dark*dark*dark;
    // Broaden each axis separately. Long floats carry a ribbon of colour
    // along a pleat, with a thin, less coloured glint across the thread.
    let box=spread*spread;
    let across=.43+.57*box;
    let along=.81+.19*box;
    let warp=exp(-18.*u*u/across-5.1*w*w/along);
    let weft=exp(-5.4*u*u/along-29.*w*w/across);
    let crest=exp((-56.*u*u-21.*w*w)/across);
    let floats=(.42*warp+.19*weft)*dye*inverseSqrt(across*along);
    let surface=(.118*dye+.021)*crest/across;
    return fresnel*nh*nh*sqrt(nl)*(floats+surface);
}
fn coatLamp(N:vec3f,V:vec3f,L:vec3f,sheen:f32)->vec2f{
    let nl=dot(N,L);let edge=1.-saturate(dot(N,V));
    let lit=saturate((nl+.10)/1.10);
    return vec2f(lit*lit*(1.6-.6*lit),sheen*pow(edge,3.2)*smoothstep(-.2,.5,nl));
}
fn coatNoise(p:vec3f)->f32{return weaveNoise(p)+.5;}          // 0 to 1
// Fine wrinkles where the cloth is squeezed: long shallow ridges across the way it gives. Six fixed ways, each as strong as the squeeze points along it, so nothing swims when the way turns.
// Returns the slope along the two directions of the cut and the height
fn coatWrinkles(at:vec2f,s:vec2f,size:f32,px:f32)->vec3f{
    let much=length(s);if(much<.03||px>size*.45){return vec3f(0.);}
    var o=vec3f(0.);let seen=1.-smoothstep(.18,.45,px/size);
    for(var k=0;k<6;k++){
        let a=f32(k)*.5235988;let g=vec2f(cos(a),sin(a));let fit=max(dot(s/much,vec2f(cos(2.*a),sin(2.*a))),0.);let w=fit*fit*fit;if(w<.02){continue;}
        let u=dot(at,g)/size;let v=dot(at,vec2f(-g.y,g.x))/(size*4.6);let bend=1.3*coatNoise(vec3f(v*.9,u*.12,f32(k)*5.));let e=.12;
        let h0=coatNoise(vec3f(u+bend,v,f32(k)*3.1));let h1=coatNoise(vec3f(u+bend+e,v,f32(k)*3.1));let ridge=1.-abs(2.*h0-1.);
        o+=w*vec3f(g*(h1-h0)/e,ridge-.5);
    }
    return o*much*seen;
}
// A tuft returns height and the analytic slope in the two cut directions.
// Deform a pair of oblique, unequal grains so they never form a regular grid.
fn tuft(q:vec2f,seed:f32)->vec3f{
    let p=vec3f(floor(q),seed);let f=fract(q);
    let t=f*f*(3.-2.*f);
    let a=hash(p);let b=hash(p+vec3f(1.,0.,0.));
    let c=hash(p+vec3f(0.,1.,0.));let d=hash(p+vec3f(1.,1.,0.));
    let dx=mix(b-a,d-c,t.y);let dy=mix(c-a,d-b,t.x);
    return vec3f(mix(mix(a,b,t.x),mix(c,d,t.x),t.y)-.5,6.*f*(1.-f)*vec2f(dx,dy));
}
fn woolNap(p:vec2f,px:f32)->vec3f{
    let drift=tuft(p*.09,4.1);
    let s=p+vec2f(drift.x*2.7,drift.y*1.1);
    let a=vec2f(.80,.60);let b=vec2f(-a.y,a.x);
    let c=vec2f(.93,-.368);let d=vec2f(-c.y,c.x);
    let tuftA=tuft(vec2f(dot(s,a)*.62,dot(s,b)*.20),.58);
    let tuftB=tuft(vec2f(dot(s,c)*.41,dot(s,d)*.148),1.93);
    let locks=1.-smoothstep(.87,3.5,px);
    let scatter=1.-smoothstep(1.75,5.4,px);
    var tone=.05*drift.x+.54*locks*tuftA.x+.32*scatter*tuftB.x;
    var slope=.10*locks*(a*tuftA.y+.32*b*tuftA.z)+.066*scatter*(c*tuftB.y+.36*d*tuftB.z);
    if(px<2.85){
        // Brushed fibres cluster in arcs a few millimetres long. Filter
        // their light tips separately from the shadow at each root.
        let strand=tuft(vec2f(dot(s,a)*1.02+tuftB.x*.84,dot(s,b)*.29),5.7);
        let focus=1.-smoothstep(.46,2.85,px);
        let tip=smoothstep(.035,.36,strand.x);
        tone+=focus*(.50*strand.x+1.05*(tip-.21));
        slope+=focus*.115*(a*strand.y+.28*b*strand.z);
    }
    if(px<1.12){
        let fine=tuft(vec2f(dot(s,c)*2.70+tuftA.x*.9,dot(s,d)*.58),11.7);
        let focus=1.-smoothstep(.16,1.12,px);
        tone+=focus*(.34*fine.x+.67*(smoothstep(.025,.35,fine.x)-.22));
        slope+=focus*.09*c*fine.y;
    }
    if(px<.60){
        let end=tuft(vec2f(dot(s,a)*6.5+tuftA.x*2.2,dot(s,b)*.74),7.31);
        let focus=1.-smoothstep(.09,.60,px);
        slope+=focus*.09*a*end.y;
        tone+=focus*.83*end.x;
    }
    return vec3f(tone,slope);
}
fn pileLight(n:vec3f,v:vec3f,l:vec3f)->f32{
    let h=normalize(l+v);
    let nh=clamp(dot(n,h),0.,1.);
    let side=1.-nh*nh;
    return side*side*smoothstep(-.22,.42,dot(n,l));
}
