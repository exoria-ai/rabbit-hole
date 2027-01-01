// Water spreads across connected patches. The resting chart is centred
// at the midpoint of the eyes, with a neutral forward offset.
fn moisture(q:vec3f,dial:f32,variation:f32)->f32{
    let x=abs(q.x);
    let y=q.y;
    let front=smoothstep(38.,76.,q.z);
    let brow=smoothstep(14.,28.,y)*(1.-smoothstep(60.,79.,y))*front;
    let lip=gauss((y+55.)/7.6)*gauss(x/24.)*front;
    let nose=(.83*gauss(x/8.)*gauss((y+18.)/18.)+.51*gauss(x/14.)*gauss((y+35.)/6.))*front;
    let side=gauss((x-61.)/11.)*gauss((y-6.)/28.)*smoothstep(12.,48.,q.z);
    let chin=gauss(x/25.)*gauss((y+93.)/10.)*front;
    let neck=smoothstep(87.,125.,-y)*(1.-smoothstep(49.,80.,q.z));
    let cheek=gauss((x-40.)/23.)*gauss((y+27.)/19.)*front;
    let t=dial-.11*(variation-.5);
    let early=(brow+lip)*smoothstep(0.,.28,t);
    let middle=(nose+side+neck)*smoothstep(.05,.35,t);
    let late=(chin+.29*front)*smoothstep(.11,.4,t)+cheek*smoothstep(.14,.49,t);
    let islands=.19+.81*smoothstep(.39-.16*dial,.73-.13*dial,variation);
    return saturate(early+middle+late)*islands*saturate(10.*dial);
}
fn sweatFilm(n:vec3f,grain:vec3f,v:vec3f,dial:f32,key:vec3f,fill:vec3f,rim:vec3f)->vec3f{
    let sheet=smoothstep(.15,.97,dial);
    let water=normalize(n+grain*(1.1+.53*sheet));
    let ray=reflect(-v,water);
    let panel=clamp(f.box.xy,vec2f(.14),vec2f(.85));
    let dist=abs(vec2f(dot(ray,f.light[0].xyz),dot(ray,f.light[1].xyz)))/panel;
    let d=max(dist.x,dist.y);
    let core=1.-smoothstep(.12+.14*sheet,.26+.23*sheet,d);
    let main=((.065+.21*sheet)*(1.-smoothstep(.62,1.19,d))+(1.65+1.74*sheet)*core)
        *smoothstep(.45,.88,dot(ray,f.light[2].xyz));
    let side=pow(saturate(dot(ray,f.light[3].xyz)),126.-72.*sheet);
    let back=pow(saturate(dot(ray,f.light[4].xyz)),142.-68.*sheet);
    let fresnel=1.+2.2*pow(1.-saturate(dot(water,v)),2.);
    let sky=.023+.075*saturate(ray.y+.29);
    return fresnel*(key*main+fill*(sky+(.86+1.37*sheet)*side+.19*sqrt(side))+rim*(.44+sheet)*back);
}
