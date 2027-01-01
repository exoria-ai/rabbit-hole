fn render(p:vec3f)->vec4f{
    let d=p-f.axis[3].xyz;
    let z=dot(d,f.axis[2].xyz);
    let w=f.axis[2].w-z;
    let extent=vec2f(f.axis[0].w,f.axis[1].w);
    var xy=vec2f(dot(d,f.axis[0].xyz),dot(d,f.axis[1].xyz))/extent*f.axis[2].w;
    xy+=f.jitter.zw*(f.axis[2].w*(w/f.film.w-1.))/extent;
    return vec4f(xy+f.jitter.xy*w,.5*w-z*.141,w);
}
fn panelEdge(a:vec3f,b:vec3f)->vec3f{
    let c=cross(a,b);
    let s=length(c);
    return c*atan2(s,dot(a,b))/max(s,.00001);
}
// Aim the softbox toward the face for a portrait and the pelvis for a figure.
fn lampTarget()->vec3f{
    return mix(room.mid.xyz,f.axis[3].xyz,f.axis[3].w);
}
fn panelFlux(p:vec3f)->vec3f{
    let box=f.box;
    let axis=f.light[2].xyz;
    if(box.w<.0001){return axis;}
    let mid=axis+(lampTarget()-p)*box.z;
    let u=f.light[0].xyz*box.x;
    let v=f.light[1].xyz*box.y;
    let a=normalize(mid-u-v);let b=normalize(mid+u-v);
    let c=normalize(mid+u+v);let d=normalize(mid-u+v);
    let flux=.5*(panelEdge(a,b)+panelEdge(b,c)+panelEdge(c,d)+panelEdge(d,a))*f.box.w;
    return mix(axis,flux,.68);
}
fn wrapped(v:vec3f,l:vec3f)->f32{return clamp((dot(v,l)+.36)/1.36,0.,1.);}
fn gauss(t:f32)->f32{return exp(-.5*t*t);}
fn hash(p:vec3f)->f32{
    var a=fract(p*vec3f(.1213,.2099,.2037));
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
}
