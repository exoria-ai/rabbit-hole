// Rabbit Hole · Studio. Frame and Film share the first seventeen 16-byte slots.
// The rig works in metres. Camera, surface detail and shadow functions use mm.
struct Frame {
    axis:array<vec4f,4>, light:array<vec4f,8>, layout0:vec4f, jitter:vec4f,
    film:vec4f, material:vec4f, processing:vec4f,
    irisOuter:vec4f, irisInner:vec4f, irisRays:vec4f,
    textile:vec4f, trim:vec4f, lip:vec4f, clay:vec4f, box:vec4f, foil:vec4f,
    brow:vec4f, eyeL:vec4f, eyeR:vec4f,
    mood:vec4f, expression:vec4f, surface:vec4f,
    rows:array<vec4f,264>
}
struct Source {
    rest:vec4f, normal:vec4f, panel:vec4f, chart:vec4f,
    weight:vec4f, tail:vec2f, joints:vec2u
}
struct Live { p:vec4f, n:vec4f }
struct Output { @location(0) diffuse:vec4f, @location(1) spec:vec4f }
@group(0) @binding(0) var<uniform> f:Frame;
@group(0) @binding(1) var<storage,read> source:array<Source>;
@group(0) @binding(2) var<storage,read_write> posed:array<Live>;
@group(0) @binding(3) var<storage,read> live:array<Live>;
@group(0) @binding(4) var<storage,read> triangles:array<u32>;
@group(0) @binding(9) var<uniform> materialId:vec4u;
@group(0) @binding(5) var fibres:texture_2d<f32>;
@group(0) @binding(6) var melanin:texture_2d<f32>;
@group(0) @binding(7) var vermilion:texture_2d<f32>;
@group(0) @binding(8) var secondIris:texture_2d<f32>;

fn falloff(d:vec2f, radius:vec2f)->f32 {
    let r=d/radius;
    return exp(-dot(r,r));
}

// A handful of broad, overlapping movements on the mean. Deform before
// skinning. The material coordinates and the anchors stay in the bind pose.
fn expressionDelta(v:Source)->vec3f{
    let q=v.chart.xyz*1000.;
    let part=v.rest.w;
    if(q.y<1440. || q.z<60. || part==1. || part==3. || part==4.){return vec3f(0.);}
    let m=f.mood;
    let e=f.expression;
    let a=abs(q.x);
    let x=vec2f(a,q.y);
    let front=smoothstep(65.,105.,q.z)*(1.-smoothstep(52.,76.,a));
    let corners=falloff(x-vec2f(23.,1533.),vec2f(14.,16.));
    let cheek=falloff(x-vec2f(42.,1561.),vec2f(19.,19.));
    let brow=falloff(x-vec2f(33.,1624.),vec2f(27.,13.));
    let inner=1.-smoothstep(8.,38.,a);
    let jaw=(1.-smoothstep(1503.,1534.,q.y))*smoothstep(1452.,1490.,q.y);
    let lower=v.panel.w;
    let mouth=falloff(x-vec2f(4.,1533.),vec2f(26.,15.))*(1.-smoothstep(10.,24.,a));
    let smile=m.y+1.15*m.z-.68*e.y;
    let partLip=.94*m.z+e.z;
    let eye=falloff(x-vec2f(31.,1604.),vec2f(11.,7.));
    let upper=smoothstep(-1.,2.,q.y-1604.);
    let pinch=m.x*1.1+m.z*1.9+e.x*1.35+1.2*m.y-1.5*e.z;
    let height=(5.4*smile-.9*e.x)*corners+3.1*cheek*(m.z+m.y)
       +brow*(5.4*m.w*step(0.,q.x)+6.5*e.z+4.7*e.y*inner-4.6*e.x*inner)
       -5.*jaw*partLip+mouth*partLip*mix(2.7,-5.8,lower)+eye*mix(.75,-1.,upper)*pinch;
    return front*vec3f(sign(q.x)*corners*(3.7*smile-2.1*e.z),height,cheek*smile*1.4-mouth*partLip)*.001;
}

@compute @workgroup_size(128)
fn deform(@builtin(global_invocation_id) id:vec3u){
    let i=id.x;
    if(i>=arrayLength(&source)){return;}
    let v=source[i];
    let shift=vec4u(0u,8u,16u,24u);
    let a=(vec4u(v.joints.x)>>shift)&vec4u(255u);
    let b=(vec4u(v.joints.y)>>shift)&vec4u(255u);
    let slots=array<u32,6>(a.x,a.y,a.z,a.w,b.x,b.y);
    let weights=array<f32,6>(v.weight.x,v.weight.y,v.weight.z,v.weight.w,v.tail.x,v.tail.y);
    var x=vec4f(0.);var y=vec4f(0.);var z=vec4f(0.);
    for(var k=0u;k<6u;k++){
        let t=weights[k];
        if(t<=0.){break;}
        let row=slots[k]*3u;
        x+=f.rows[row]*t;
        y+=f.rows[row+1u]*t;
        z+=f.rows[row+2u]*t;
    }
    let p=vec4f(v.rest.xyz+expressionDelta(v),1.);
    let n=v.normal.xyz;
    let normal=normalize(vec3f(dot(x.xyz,n),dot(y.xyz,n),dot(z.xyz,n)));
    posed[i]=Live(vec4f(1000.*vec3f(dot(x,p),dot(y,p),dot(z,p)),1.),vec4f(normal,0.));
}

@group(0) @binding(20) var<storage,read> offsets:array<u32>;
@group(0) @binding(21) var<storage,read> ring:array<vec2u>;
@group(0) @binding(22) var<storage,read_write> built:array<vec4f>;
@group(0) @binding(23) var<storage,read> normals:array<vec4f>;

// Rebuild normals after the skin and expression pass. The signed bend
// is bounded at sharp folds and has a characteristic radius of 5 mm.
@compute @workgroup_size(128)
fn buildNormals(@builtin(global_invocation_id) tid:vec3u){
    let id=tid.x;
    if(id>=arrayLength(&live)){return;}
    let p=live[id].p.xyz;
    var sum=vec3f(0.);
    var laplace=vec3f(0.);
    var span2=0.;
    var reference2=0.;
    let inspect=f.layout0.z==3.;
    for(var k=offsets[id];k<offsets[id+1u];k++){
        let pair=ring[k];
        let a=live[pair.x].p.xyz-p;
        let b=live[pair.y].p.xyz-p;
        sum+=cross(a,b);
        laplace+=a+b;
        span2+=dot(a,a)+dot(b,b);
        if(inspect){
            let r=source[id].rest.xyz;
            let u=source[pair.x].rest.xyz-r;
            let v=source[pair.y].rest.xyz-r;
            reference2+=dot(u,u)+dot(v,v);
        }
    }
    let n=normalize(select(live[id].n.xyz,sum,dot(sum,sum)>.000001));
    let h=-10.*dot(laplace,n)/max(.001,span2);
    // Fractional change of the RMS edge length in this vertex's one-ring.
    let strain=sqrt(span2/max(.00001,1e6*reference2))-1.;
    built[id]=vec4f(n,select(h*inverseSqrt(1.+h*h),strain,inspect));
}

@vertex fn shadow(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
    return lightView(live[i].p.xyz);
}

struct Vertex {
    @builtin(position) clip:vec4f,
    @location(0) p:vec3f, @location(1) n:vec3f, @location(2) chart:vec3f,
    @location(3) dye:vec4f, @location(4) mask:vec4f, @location(5) flux:vec3f,
};
@vertex fn figure(@builtin(vertex_index) i:u32)->Vertex{
    let v=source[i];
    let p=live[i].p.xyz;
    return Vertex(render(p),p,normals[i].xyz,v.chart.xyz,v.panel,
      vec4f(v.rest.w,v.normal.w,v.chart.w,normals[i].w),panelFlux(p));
}

@vertex fn cage(@builtin(vertex_index) id:u32)->WireVertex {
    let v=live[triangles[id]];
    var bary=vec3f(0.);
    bary[id%3u]=1.;
    return WireVertex(render(v.p.xyz),normals[triangles[id]],v.p.xyz,bary);
}
