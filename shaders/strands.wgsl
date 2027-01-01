// Root data comes from the template at startup. The optical and colour
// attachments are premultiplied and share coverage through the aperture pass.
struct Root { indices:vec4f, params:vec4f }
@group(0) @binding(19) var<storage,read> roots:array<Root>;
@group(0) @binding(24) var<storage,read> guides:array<vec4f>;
struct Ribbon {
    @builtin(position) pos:vec4f, @location(0) rgb:vec3f,
    @location(1) area:vec2f, @location(2) halfWidth:f32,
}
struct HairSample { @location(0) rgb:vec4f, @location(1) optical:vec4f }
fn hairline(p:vec3f)->f32 {
    let x=abs(p.x);
    let back=1521.+91.*smoothstep(-33.,7.,p.z);
    let temple=36.*smoothstep(38.,86.,p.z)+11.*smoothstep(85.,132.,p.z);
    let corner=9.*gauss((x-51.)/13.)*smoothstep(56.,107.,p.z);
    let point=18.*gauss((p.z-54.)/9.)*smoothstep(54.,76.,x);
    return p.y-(back+temple+corner-point)+smoothstep(72.,110.,p.z)*(.0054*x*x+1.9*cos(p.x*.14)-3.2);
}

// The longitudinal reflection and the coloured forward lobe of a fibre.
fn fibrePanel(n:vec3f,t:vec3f,v:vec3f,l:vec3f,rgb:vec3f,copper:vec3f,
              loft:f32,rough:f32,scale:f32,turn:f32)->vec3f{
    let incident=dot(l,t);
    let outgoing=dot(v,t);
    let ax=.5*(incident+outgoing);
    let sinL=sqrt(saturate(1.-incident*incident));
    let sinV=sqrt(saturate(1.-outgoing*outgoing));
    let c=clamp((dot(l,v)-outgoing*incident)/max(.08,sinL*sinV),-1.,1.);
    let halfAngle=sqrt(.5+.5*c);
    let forward=pow(saturate(1.-halfAngle),2.);
    let facing=saturate((dot(n,l)+.24)/1.24);
    let edge=pow(saturate(1.-abs(dot(n,v))),2.4);
    let energy=(.065+.935*loft)*(.14+.86*facing+.55*edge);
    let width=.056+.026*rough+.043*scale;
    let r=gauss((ax-.064+.026*turn)/width);
    let trt=gauss((ax+.099-.047*turn)/(width*1.54));
    let through=gauss((ax-.014)/(width*1.61));
    let spec=vec3f(.113,.105,.094)*r*(.29+.63*halfAngle+.88*edge)*(.073/width);
    let tint=copper*vec3f(.87,.67,.45);
    return rgb*energy*sinL*(spec+tint*(trt*.26+through*forward*2.1+.079*edge));
}
fn headVector(a:vec3f)->vec3f{
    return vec3f(dot(a,f.rows[15].xyz),dot(a,f.rows[16].xyz),dot(a,f.rows[17].xyz));
}
fn hairFlow(q:vec3f,n:vec3f)->vec3f {
    let a=headVector(vec3f(.38+.13*sin(q.x*.173),.62*smoothstep(43.,109.,q.z)-.25,-1.));
    return normalize(a-n*dot(a,n)+.0001);
}
@vertex fn filamentVS(@builtin(vertex_index) i:u32,@builtin(instance_index) j:u32)->Ribbon {
    let root=roots[j];
    let ix=vec4u(root.indices);
    let a=root.params.x;
    let b=root.params.y;
    let c=1.-a-b;
    let q=1000.*(source[ix.x].chart.xyz*c+source[ix.y].chart.xyz*a+source[ix.z].chart.xyz*b);
    let size=root.params.z;
    let variation=root.params.w;
    let brow=ix.w==0u;
    let lash=ix.w==1u;
    let scalp=ix.w==2u;
    let long=scalp&&f.surface.z>.5;
    let fade=smoothstep(-3.,6.,hairline(q)+4.*(variation-.5));
    if(scalp&&(fade<.003||(long&&q.y<1584.))){return Ribbon(vec4f(2.,2.,1.,1.),vec3f(0.),vec2f(0.),0.);}
    let anchor=live[ix.x].p.xyz*c+live[ix.y].p.xyz*a+live[ix.z].p.xyz*b;
    let n=normalize(normals[ix.x].xyz*c+normals[ix.y].xyz*a+normals[ix.z].xyz*b);
    let across=sign(q.x);
    let stroke=vec3f(across,.90-.025*(abs(q.x)-11.)+.41*(variation-.5),0.);
    let axis=headVector(stroke);
    let dir=select(normalize(axis-n*dot(n,axis)),hairFlow(q,n),scalp);
    let fly=normalize(dir+cross(n,dir)*(.43*(variation-.5)));
    let s=f32(i/2u)/select(3.,7.,long);
    let len=select(4.5+3.2*size,(7.+9.*size)*fade,scalp);
    let height=select(.42,2.8+size*2.4,scalp);
    var p=anchor+fly*(s*len)+n*(.12+height*s*(2.9-2.3*s));
    var t=normalize(fly*len+n*height*(2.9-4.6*s));
    var normal=n;
    if(long){
        let base=(j+arrayLength(&guides)/8u-arrayLength(&roots))*8u;
        let k=i/2u;
        let offset=guides[base+k].xyz;
        let curve=q+offset;
        p=anchor+headVector(offset);
        normal=normalize(headVector(vec3f(curve.x,max(curve.y-1606.,0.)*.78,curve.z-31.)));
        let axis=guides[base+min(7u,k+1u)].xyz-guides[base+max(k,1u)-1u].xyz;
        t=normalize(headVector(axis)+.0001);
    }
    if(lash){
        let d=vec3f(across*(.05+.48*smoothstep(24.,44.,abs(q.x))+.14*variation),.01+.42*s,1.-.41*s);
        p=anchor+headVector(d)*s*(4.5+3.5*size);
        t=normalize(headVector(d+vec3f(0.,.42,-.41)*s));
    }
    let view=normalize(f.axis[3].xyz+f.axis[2].xyz*f.axis[2].w-p);
    let rootDye=f.brow.rgb*(.60+.96*variation);
    let dye=select(rootDye,vec3f(.009,.007,.008),lash);
    let panel=fibrePanel(normal,t,view,f.light[2].xyz,f.light[5].xyz,dye,s,.5,.23,variation);
    let edge=fibrePanel(normal,t,view,f.light[4].xyz,f.light[7].xyz,dye,s,.7,.34,variation);
    let colour=(.25+.93*wrapped(normal,f.light[2].xyz))*dye*mix(.59,1.36,s)+(.86*panel+edge)*select(.25,1.,scalp);
    let width=mix(select(select(.080,.096,scalp),.222,long),.008,s*s)*(.65+.7*size);
    let mm=(f.axis[1].w*2./f.layout0.y)*(1.-dot(p-f.axis[3].xyz,f.axis[2].xyz)/f.axis[2].w);
    let halfW=width/max(.002,mm);
    let pad=halfW+.87;
    let side=select(-1.,1.,(i&1u)==1u);
    let offset=side*pad*mm*normalize(cross(t,view)+.00001);
    let envelope=select(1.,(.11+.89*smoothstep(-.41,.08,dot(normal,view)))*smoothstep(1584.,1630.,q.y),long);
    let opacity=select(select(.95,.68,brow),fade*.89*envelope,scalp);
    return Ribbon(render(p+offset),colour,vec2f(side*pad,opacity),halfW);
}
@fragment fn filament(i:Ribbon)->HairSample {
    let x=abs(i.area.x);
    let w=i.halfWidth;
    let coverage=saturate(min(.5,w-x)-max(-.5,-w-x))*i.area.y;
    return HairSample(vec4f(i.rgb*coverage,coverage),vec4f(coverage*1024.*i.pos.w,0.,0.,coverage));
}
