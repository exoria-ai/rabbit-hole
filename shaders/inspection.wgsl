struct WireVertex {
  @builtin(position) xy:vec4f,
  @location(0) normal:vec4f,
  @location(1) pos:vec3f,
  @location(2) coord:vec3f,
}
// Width in pixels. Suppress sub-pixel cells at the silhouette so the
// whole head does not turn into a single solid patch at figure scale.
fn wire(x:vec3f,width:f32)->f32{
  let dx=dpdx(x);let dy=dpdy(x);
  let rate=sqrt(dx*dx+dy*dy)+.000001;
  let distance=x/rate;
  let ink=(1.-smoothstep(vec3f(.04),vec3f(width),distance))*(1.-smoothstep(vec3f(.08),vec3f(.64),rate));
  return max(ink.x,max(ink.y,ink.z));
}
@fragment fn gridFS(i:WireVertex)->Output{
  let tri=wire(i.coord,.86);
  let edge=tri;
  let v=normalize(f.axis[3].xyz+f.axis[2].xyz*f.axis[2].w-i.pos);
  let n=normalize(i.normal.xyz+vec3f(.00001));
  let key=wrapped(n,f.light[2].xyz);
  let reflection=pow(saturate(dot(normalize(v+f.light[2].xyz),n)),14.);
  let rim=pow(1.-saturate(dot(v,n)),2.3);
  let base=vec3f(.034,.047,.057)*(.39+1.15*key)+vec3f(.082,.092,.101)*reflection;
  let line=vec3f(.82,.53,.29)*(.18+.73*key);
  var diffuse=mix(base,line,.78*edge)+.19*rim*vec3f(.51,.74,.85);
  if(f.layout0.z==3.){
    let amount=i.normal.w/max(.01,f.processing.w);
    let ramp=select(vec3f(.012,.79,.78),vec3f(1.38,.38,.032),amount>0.);
    diffuse=(.46+.72*key)*mix(vec3f(.086,.091,.104),ramp,smoothstep(.035,1.,abs(amount)))
          +.041*rim+.026*tri;
  }
  return Output(vec4f(diffuse,0.),vec4f(0.,0.,0.,1.));
}

// Camera-facing joint controls from the joint graph. Rasterize their
// footprint analytically to keep sub-pixel links stable during movement.
struct GuideLink { a:vec4f, b:vec4f }
@group(0) @binding(27) var<storage,read> guideLinks:array<GuideLink>;
struct GuideVertex {
  @builtin(position) xy:vec4f,
  @location(0) @interpolate(linear) uv:vec2f,
  @location(1) @interpolate(flat) style:vec4f,
}
@vertex fn guideVS(@builtin(vertex_index) id:u32,@builtin(instance_index) index:u32)->GuideVertex{
  let rod=guideLinks[index];
  let a=render(rod.a.xyz);
  let b=render(rod.b.xyz);
  let viewport=.5*f.layout0.xy;
  let d=(b.xy/max(b.w,.1)-a.xy/max(a.w,.1))*viewport;
  let span=length(d);
  let ex=d/max(span,.0001);
  let radius=rod.a.w*viewport.y*f.axis[2].w/(f.axis[1].w*max(.1,(a.w+b.w)*.5));
  let r=clamp(radius,1.4*rod.b.w,8.5);
  let corners=array<vec2f,6>(vec2f(0.,-1.),vec2f(1.,-1.),vec2f(0.,1.),vec2f(0.,1.),vec2f(1.,-1.),vec2f(1.,1.));
  let corner=corners[id];
  let pad=r+1.7;
  let offset=vec2f((2.*corner.x-1.)*pad,corner.y*pad);
  let uv=offset+vec2f(span*corner.x,0.);
  let base=mix(a,b,corner.x);
  let xy=base.xy+(offset.x*ex+offset.y*vec2f(-ex.y,ex.x))*base.w/viewport;
  let fade=rod.b.w*smoothstep(.42,3.2,span)*smoothstep(.08,.65,radius);
  return GuideVertex(vec4f(xy,base.zw),uv,vec4f(span,r,fade,rod.b.w));
}
@fragment fn guideFS(i:GuideVertex)->Output{
  let p=i.uv;let span=i.style.x;let r=i.style.y;
  let u=clamp(p.x/max(.0001,span),0.,1.);
  let shaft=abs(p.y)-max(.66,r*mix(.22,.9,min(5.*u,1.25*(1.-u))));
  let knob=length(vec2f(min(abs(p.x),abs(p.x-span)),p.y))-r*.80;
  let sd=min(knob,max(shaft,max(-p.x,p.x-span)));
  let outer=1.-smoothstep(.28,1.51,sd);
  let ink=1.-smoothstep(-.55,.55,sd);
  let joint=1.-smoothstep(-.49,.45,knob);
  let ivory=vec3f(1.25,.685,.265)*mix(.48,1.,1.-smoothstep(-.14,.16,p.y));
  let jade=mix(vec3f(.19,.72,.75),vec3f(.65,1.19,1.1),smoothstep(-.38,.04,knob/r));
  let colour=mix(vec3f(.007,.016,.025),mix(ivory,jade,joint),ink);
  return Output(vec4f(colour,outer*.86*i.style.z),vec4f(0.));
}
