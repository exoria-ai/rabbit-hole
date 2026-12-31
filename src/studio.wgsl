// Rabbit Hole · @AIMachineDream · See LICENSE and NOTICE.md for reuse.
struct Frame {
  eye: vec4f,
  forward: vec4f,
  right: vec4f,
  up: vec4f,
  view: vec4f,  // frustum slopes and lens shift
  pixel: vec4f, // pixel dimensions, surface mode and pixel ratio
  rows: array<vec4f,264>,
  joint: array<vec4f,64>, // world position and parent
}
@group(0) @binding(0) var<uniform> frame: Frame;

fn project(p:vec3f) -> vec4f {
  let d=p-frame.eye.xyz;
  let z=dot(frame.forward.xyz,d);
  let xy=vec2f(dot(d,frame.right.xyz),dot(d,frame.up.xyz))/frame.view.xy;
  return vec4f(xy+frame.view.zw*z,z-0.04,z);
}

@vertex fn fullscreen(@builtin(vertex_index) i:u32) -> @builtin(position) vec4f {
  return vec4f(f32(i&1u)*4-1,f32(i>>1u)*4-1,0,1);
}

fn shadow(p:vec2f, joint:u32, size:vec2f) -> f32 {
  let point=frame.joint[joint].xyz;
  let h=max(0.,point.y-0.045);
  let q=(p-point.xz)/(size+0.3*h);
  return exp(-dot(q,q)-h*6.);
}

@fragment fn studio(@builtin(position) pix:vec4f) -> @location(0) vec4f {
  let ndc=pix.xy/frame.pixel.xy*vec2f(2,-2)+vec2f(-1,1);
  let uv=(ndc-frame.view.zw)*frame.view.xy;
  let ray=frame.forward.xyz+uv.x*frame.right.xyz+uv.y*frame.up.xyz;
  let glow=exp(-dot(uv-vec2f(0.05,0.05),uv-vec2f(0.05,0.05))*13.);
  var rgb=vec3f(.034,.052,.066)+vec3f(.096,.144,.16)*glow;
  let dist=-frame.eye.y / min(-.0002,ray.y);
  let p=frame.eye.xz+dist*ray.xz;
  let r=length(p);
  let aa=max(fwidth(r),0.001);
  let arc=1.-smoothstep(0.,aa*1.5,abs(r-1.24));
  let ticks=abs(fract(atan2(p.x,p.y)*19.0986+0.5)-0.5);
  let marks=(1.-smoothstep(0.0,max(0.07,fwidth(ticks)),ticks))
    *(1.-smoothstep(.006,.009+aa,abs(r-1.21)));
  let c=frame.joint[0].xz;
  let q=p-c-vec2f(.14,-.12);
  let broad=exp(-dot(q,q)*1.8);
  let a=shadow(p,58u,vec2f(.112,.123))+shadow(p,62u,vec2f(.112,.123));
  let b=shadow(p,59u,vec2f(.09,.125))+shadow(p,63u,vec2f(.09,.125));
  let falloff=exp(-r*r*.22)*smoothstep(0.,.14,-ray.y)*step(0.,dist);
  rgb+=falloff*(vec3f(.022,.040,.047)+vec3f(.08,.095,.10)*(arc+.64*marks));
  rgb*=1.-min(.89,.46*broad+.47*a+.51*b)*falloff;
  let grain=fract(52.982*fract(dot(pix.xy,vec2f(.06711,.005838))));
  return vec4f(rgb+(grain-.5)*.008,1);
}

struct Vertex {
  @location(0) p:vec3f, @location(1) n:vec3f, @location(2) dye:vec4f,
  @location(3) first:vec4u, @location(4) last:vec4u,
  @location(5) w:vec4f, @location(6) tail:vec2f,
}
struct Vary {
  @builtin(position) clip:vec4f,
  @location(0) world:vec3f,
  @location(1) normal:vec3f,
  @location(2) dye:vec4f,
}

@vertex fn skin(v:Vertex) -> Vary {
  let slots=array<u32,6>(v.first.x,v.first.y,v.first.z,v.first.w,v.last.x,v.last.y);
  let weights=array<f32,6>(v.w.x,v.w.y,v.w.z,v.w.w,v.tail.x,v.tail.y);
  var x=vec4f(0); var y=vec4f(0); var z=vec4f(0);
  for (var i=0u;i<6u;i++) {
    let t=weights[i];
    if (t<=0.) { break; }
    let b=slots[i]*3u;
    x+=frame.rows[b]*t;
    y+=frame.rows[b+1]*t;
    z+=frame.rows[b+2]*t;
  }
  let rest=vec4f(v.p,1);
  let p=vec3f(dot(x,rest),dot(y,rest),dot(z,rest));
  let n=normalize(vec3f(dot(x.xyz,v.n),dot(y.xyz,v.n),dot(z.xyz,v.n)));
  return Vary(project(p),p,n,v.dye);
}

fn film(c:vec3f) -> vec3f {
  let x=max(c,vec3f(0.));
  let d=(x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14);
  return pow(clamp(d,vec3f(0),vec3f(1)),vec3f(0.45455));
}

@fragment fn surface(input:Vary) -> @location(0) vec4f {
  let v=normalize(frame.eye.xyz-input.world);
  let n=normalize(input.normal);
  let l=normalize(-frame.right.xyz*.76+vec3f(.2,1.05,.22)-frame.forward.xyz*.52);
  let rim=normalize(frame.right.xyz*.78+vec3f(0,.64,0)+frame.forward.xyz*.6);
  let width=max(fwidth(input.dye)*.64,vec4f(.001));
  let panel=smoothstep(-width,width,input.dye);
  var dye=mix(vec4f(.008,.018,.026,.51),vec4f(.015,.105,.119,.38),panel.y);
  dye=mix(dye,vec4f(.72,.77,.74,.29),panel.x);
  dye=mix(dye,vec4f(.96,.21,.03,.26),panel.z);
  dye=mix(dye,vec4f(.003,.006,.009,.12),panel.w);
  let r=dye.w;
  let facing=clamp(dot(n,v),0.,1.);
  let diffuse=.105+.84*max(0.,dot(n,l))+.28*max(0.,dot(n,rim))+.07*n.y;
  let h=normalize(l+v);
  let spec=pow(max(0.,dot(h,n)),3./(r*r))*(.026+pow(1.-r,3.)*.28);
  let edge=pow(1.-facing,3.)*(.16+.45*max(0.,dot(n,rim)));
  let amb=vec3f(.48,.74,.84)*edge;
  let crest=pow(max(0.,dot(normalize(v+rim),n)),22.)*vec3f(.23,.37,.41);
  var rgb=film(dye.rgb*diffuse+vec3f(1.,.92,.78)*spec+amb+crest);
  if (frame.pixel.z>0.5) {
    let dim=select(.96,.42,frame.pixel.z>1.5);
    rgb=dim*(vec3f(.042,.082,.096)+vec3f(.050,.137,.17)*diffuse+amb*.52+crest*.27);
  }
  return vec4f(rgb,1);
}

@fragment fn wire(input:Vary) -> @location(0) vec4f {
  let n=normalize(input.normal);
  let strength=clamp(dot(n,normalize(frame.eye.xyz-input.world)),0.,1.);
  return vec4f(vec3f(.38,.85,.9)*(.55+.4*strength),.52);
}

// Camera-facing capsules use the projected segment length. No extra mesh is
// needed. Radius tracks the viewport, including high-DPI displays.
struct Link {
  @builtin(position) clip:vec4f,
  @location(0) coord:vec2f,
  @location(1) @interpolate(flat) size:vec2f,
  @location(2) @interpolate(flat) side:f32,
}
@vertex fn bones(@builtin(vertex_index) i:u32, @builtin(instance_index) id:u32) -> Link {
  let j=id+1u;
  let a=project(frame.joint[u32(frame.joint[j].w)].xyz);
  let b=project(frame.joint[j].xyz);
  let start=a.xy/a.w;
  let delta=(b.xy/b.w-start)*frame.pixel.xy*.5;
  let len=max(length(delta),.001);
  let d=select(delta/len,vec2f(1,0),len<.01);
  let corner=array<vec2f,6>(vec2f(0,-1),vec2f(1,-1),vec2f(1,1),vec2f(0,-1),vec2f(1,1),vec2f(0,1))[i];
  let small=(j>=12u && j<32u)||(j>=36u && j<56u)||j==6u||j==7u;
  let radius=select(4.2,1.5,small)*frame.pixel.w;
  let ext=radius+2.;
  let local=vec2f(mix(-ext,len+ext,corner.x),corner.y*ext);
  let p=start+(d*local.x+vec2f(-d.y,d.x)*local.y)*2./frame.pixel.xy;
  let warm=(j>=8u && j<32u)||(j>=56u && j<60u);
  return Link(vec4f(p,0,1),local,vec2f(len,radius),select(0.,1.,warm));
}
@fragment fn skeleton(link:Link) -> @location(0) vec4f {
  let p=link.coord; let len=link.size.x; let radius=link.size.y;
  let coord=vec2f(p.x-clamp(p.x,0.,len),p.y);
  let point=length(vec2f(min(abs(p.x),abs(len-p.x)),p.y));
  let sd=min(length(coord)-radius*.37,point-radius);
  let ink=mix(vec3f(.63,.96,1.),vec3f(1.,.5,.21),link.side);
  return vec4f(mix(ink,vec3f(1),1.-smoothstep(radius*.23,radius*.63,point)),1.-smoothstep(-.8,.8,sd));
}
