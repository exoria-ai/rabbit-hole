import {bindGroup} from './optics.js'
// Rotate the FX sensor with the device, then centre-crop to fill the canvas.
export function sensorHeight(aspect){
  return aspect<1?Math.min(35.9,24/aspect):Math.min(24,35.9/aspect)
}

// H is the active sensor height. A shot specifies its coverage at the
// pivot, so v = D*H/span and 1/f = 1/v + 1/(D-z). Take the physical root.
export function lensDistance(span,H,f,z=0){
  const k=f*span/H
  const D=.5*(z+f+k+Math.hypot(z+f-k,2*Math.sqrt(f*k)))
  // At extreme magnification continue with a sensor crop before the
  // subject reaches the raster near plane or the lens touches the face.
  return Math.max(D,100,z/.75)
}
const F={up:4,front:8,layout:48,cameraFilm:56}
const turn=2*Math.PI
const plans=new Map()
export function apertureCell(layer,total){
  const key=total+'@'+layer
  if(plans.has(key))return plans.get(key)
  const count=total===1?24:total>5?20:12
  // Equal area central disc and annular sectors. Ray zero keeps the optical
  // centre for the pick buffer. Other cells use their area centroid.
  const inside=1/total
  const angle=layer?turn/(total-1):turn
  const mid=layer?(layer-1)*angle+.38:0
  const radius=layer?2*(1-inside**1.5)/(3*(1-inside))*Math.sin(.5*angle)/(.5*angle):0
  const x=radius*Math.cos(mid),y=radius*Math.sin(mid)
  const samples=new Float32Array(4*count)
  for(let j=0;j<count;j++){
    const r=(j+.5)/count
    const d=Math.sqrt(layer?inside+(1-inside)*r:inside*r)
    const az=mid+angle*((j*.61803398875+.25)%1-.5)
    // Screen Y points down, lens Y points up.
    samples[j*4]=d*Math.cos(az)-x
    samples[j*4+1]=y-d*Math.sin(az)
  }
  const cell={x,y,samples,count}
  plans.set(key,cell)
  return cell
}

const source=`
// The first surface is opaque. Fibres have their own transmission and
// projected inverse distance. The background remains an independent layer.
struct RayBundle {
  sensor:vec4f, // width, height, screen scale in pixels, D/s
  pupil:vec4f,  // D/1024, cell sample count, live, search radius in tiles
  ray:array<vec4f,24>
}
@group(0) @binding(0) var<uniform> lens:RayBundle;
@group(0) @binding(1) var depth:texture_depth_2d;
@group(0) @binding(2) var distances:texture_2d<f32>;
@group(0) @binding(3) var outputImage:texture_storage_2d<rgba16float,write>;
@group(0) @binding(4) var ranges:texture_2d<f32>;
@group(0) @binding(5) var surface:texture_2d<f32>;
@group(0) @binding(6) var fibres:texture_2d<f32>;
@group(0) @binding(7) var linearLight:sampler;
const sky=-30000.;
fn screen(p:vec2f)->vec2i{return vec2i(clamp(p,vec2f(.5),lens.sensor.xy-.5));}
// Match the four texels used by the linear colour sampler at a silhouette.
fn footprintTouches(p:vec2f,background:bool)->bool{
    let a=screen(p-.5); let b=screen(p+.5);
    return (textureLoad(depth,a,0)>=.99999)==background ||
           (textureLoad(depth,b,0)>=.99999)==background ||
           (textureLoad(depth,vec2i(a.x,b.y),0)>=.99999)==background ||
           (textureLoad(depth,vec2i(b.x,a.y),0)>=.99999)==background;
}
fn disparity(pixel:vec2i)->f32{
    let z=textureLoad(depth,pixel,0);
    var inverse=1.+(.5-z)/.141;
    // The optical image of the iris lies behind its occluding surface.
    // Keep ordinary skin, lids and hair on their own physical depths.
    // Avoid fetching material information when three millimetres of
    // optical depth near the focus plane would move a ray by < 0.1 px.
    if(lens.sensor.z*lens.sensor.w*lens.sensor.w>lens.pupil.x*32.){
        let path=max(0.,textureLoad(surface,pixel,0).w-1.);
        inverse/=1.+path*inverse/(1024.*lens.pupil.x);
    }
    return select((inverse-lens.sensor.w)*lens.sensor.z,sky,z>=.99999);
}
fn strand(r:vec4f)->f32{
    return (r.x*lens.pupil.x/max(.00001,r.w)-lens.sensor.w)*lens.sensor.z;
}

// An eight-pixel tile carries the nearest and farthest lens intersections,
// plus a coverage-weighted distance for fine geometry between opaque pixels.
@compute @workgroup_size(8,8)
fn measure(@builtin(global_invocation_id) tid:vec3u){
    let p=vec2i(tid.xy)*8;
    let size=vec2i(lens.sensor.xy);
    if(any(p>=size)){return;}
    var front=sky; var back=-sky;
    var hair=vec4f(0.);
    for(var y=0;y<8;y++){
      for(var x=0;x<8;x++){
        let q=min(p+vec2i(x,y),size-1);
        let d=disparity(q);
        front=max(front,d);if(d>sky){back=min(back,d);}
        hair+=textureLoad(distances,q,0);
      }
    }
    textureStore(outputImage,vec2i(tid.xy),vec4f(front,back,hair.x,hair.w));
}

// Dilate only tiles whose projected footprint can cross this tile. A
// foreground silhouette can cover the sky even when the centre ray cannot.
@compute @workgroup_size(8,8)
fn envelope(@builtin(global_invocation_id) tid:vec3u){
    let p=vec2i(tid.xy);
    let size=vec2i(textureDimensions(ranges));
    if(any(p>=size)){return;}
    let local=textureLoad(ranges,p,0);
    var front=local.x; var back=local.y;
    var hair=local.zw*3.;
    let r=i32(lens.pupil.w);
    for(var y=-r;y<=r;y++){
      for(var x=-r;x<=r;x++){
        let q=p+vec2i(x,y);
        if(any(q<vec2i(0))||any(q>=size)){continue;}
        let d=textureLoad(ranges,q,0);
        let travel=f32(max(abs(x),abs(y))-1)*8.;
        if(d.x>sky && travel<abs(d.x)+1.){front=max(front,d.x);}
        if(d.y< -sky && travel<abs(d.y)+1.){back=min(back,d.y);}
        if(d.w>.0001){hair+=d.zw/(1.+f32(x*x+y*y));}
      }
    }
    textureStore(outputImage,p,vec4f(front,back,strand(vec4f(hair.x,0.,0.,hair.y)),hair.y));
}

@compute @workgroup_size(8,8)
fn expose(@builtin(global_invocation_id) tid:vec3u){
    let p=vec2i(tid.xy);
    if(any(p>=vec2i(lens.sensor.xy))){return;}
    let at=vec2f(p)+.5;
    let bounds=textureLoad(ranges,p/8,0);
    let here=disparity(p);
    let transparent=textureLoad(distances,p,0);
    let hasStrands=bounds.w>.0001;
    let hairDepth=select(bounds.z,strand(transparent),transparent.w>.025);
    let rear=min(hairDepth,bounds.z);
    let nearest=bounds.x;
    let unlit=nearest<=sky;
    let scale=1./lens.sensor.xy;
    let main=textureLoad(surface,p,0).rgb;
    let strandCentre=textureLoad(fibres,p,0);
    let pinhole=main*(1.-strandCentre.a)+strandCentre.rgb;
    let foreground=select(0.,abs(nearest),!unlit);
    let radius=max(max(foreground,select(abs(here),0.,here<=sky)),select(0.,abs(hairDepth),hasStrands));
    if(radius<.31||(unlit&&!hasStrands)){
        textureStore(outputImage,p,vec4f(pinhole,1.));return;
    }
    // Query a ray at the nearest possible layer first. If it misses,
    // intersect its continuation with the next visible depth. The signed
    // displacement reverses on opposite sides of the plane of focus.
    let multiple=nearest-bounds.y>1.2||nearest-here>1.2;
    let seed=select(here,nearest,multiple);
    let disk=lens.pupil.z*6.2831853*fract(52.982*fract(dot(at,vec2f(.06711,.00584))));
    let rotate=mat2x2f(cos(disk),sin(disk),-sin(disk),cos(disk));
    var radiance=vec3f(0.);
    let n=i32(lens.pupil.y);
    for(var j=0;j<n;j++){
        let ray=rotate*lens.ray[j].xy;
        var d=here;
        var rgb=main;
        var opaque=at;
        if(!unlit){
            var q=at+ray*seed;
            if(multiple){
                d=disparity(screen(q));
                if(d>sky){
                    let hit=at+ray*d;
                    let check=disparity(screen(hit));
                    if(check==sky||abs(check-d)<max(.95,abs(d-seed))){q=hit;d=check;}
                }
                // A ray through the gap between cheek and shoulder may
                // miss the near surface yet still land on the far one.
                if(d<=sky&&bounds.y<nearest-1.2){
                    let behind=at+ray*bounds.y;
                    let far=disparity(screen(behind));
                    if(far>sky&&abs(far-bounds.y)<max(1.5,.45*(nearest-bounds.y))){
                        q=behind;d=far;
                    }
                }
            }
            // Even a tile with a single solid depth can contain sky. A
            // displaced sample there must allow hair behind the silhouette.
            if(!multiple&&hasStrands&&textureLoad(depth,screen(q),0)>=.99999){d=sky;}
            // Keep the studio backdrop out of a foreground hit in front of hair.
            if(hasStrands&&abs(d)>2.&&d>rear+1.5&&footprintTouches(q,true)){
                q=floor(q)+.5;
            }
            opaque=q;
            rgb=textureSampleLevel(surface,linearLight,q*scale,0.).rgb;
        }
        if(hasStrands){
            var q=at+ray*hairDepth;
            let t=textureLoad(distances,screen(q),0);
            if(t.w>.03){
                let offset=clamp(strand(t)-hairDepth,-2.5,2.5);
                q+=ray*offset;
            }
            var layer=textureSampleLevel(fibres,linearLight,q*scale,0.);
            // A ray can miss the shoulder but project its hair sample onto
            // the shoulder in the pinhole view. Carry the last visible fibre
            // across that gap, retaining its premultiplied coverage.
            if(d<=sky&&layer.a<.999){
                let visible=textureLoad(fibres,screen(opaque),0);
                if(visible.a>layer.a&&footprintTouches(q,false)){layer=visible;}
            }
            // These samples already have coverage. They must not be
            // multiplied by alpha a second time.
            let visibility=select(1.,smoothstep(-1.5,.2,strand(t)-d),t.w>.03);
            rgb+=(layer.rgb-rgb*layer.a)*visibility;
        }
        radiance+=rgb;
    }
    let response=mix(pinhole,radiance/f32(n),smoothstep(.31,.92,radius));
    textureStore(outputImage,p,vec4f(response,1.));
}`

export class Lens {
  static async make(device){
    const module=device.createShaderModule({code:source,label:'Finite aperture'})
    const pipelines=await Promise.all(['measure','envelope','expose'].map(entryPoint=>
      device.createComputePipelineAsync({label:'Lens '+entryPoint,layout:'auto',compute:{module,entryPoint}})))
    const lens=new Lens()
    lens.pipelines=pipelines
    lens.device=device
    lens.data=new Float32Array(8+24*4)
    lens.uniform=device.createBuffer({label:'Aperture rays',size:lens.data.byteLength,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})
    lens.light=device.createSampler({minFilter:'linear',magFilter:'linear'})
    return lens
  }
  sample(cmd,f,t,create,linear,i,layers,fibres=t.spec){
    const {device,pipelines,uniform,data,light}=this
    const w=f[F.layout],h=f[F.layout+1],tw=Math.ceil(w/8),th=Math.ceil(h/8)
    const sensor=f[F.cameraFilm+2]*h/(2*f[F.up+3]),distance=f[F.front+3]
    const cell=apertureCell(i,layers)
    const reach=Math.min(6,Math.max(1,Math.ceil(sensor*.15/8)))
    data.set([w,h,sensor,distance/f[F.cameraFilm+3],distance/1024,cell.count,+(layers===1),reach])
    data.set(cell.samples,8)
    device.queue.writeBuffer(uniform,0,data)
    t.coarseLens??=create('Pupil tiles','rgba16float',GPUTextureUsage.STORAGE_BINDING,tw,th)
    t.envelope??=create('Ray bounds','rgba16float',GPUTextureUsage.STORAGE_BINDING,tw,th)
    const dest=linear===t.skin?t.work:t.skin
    // The screen owns the views and this cache, so a resize drops both.
    const cache=t.lensGroups??=new Map()
    let set=cache.get(fibres)
    if(!set||set.linear!==linear||set.lens!==this){
      const group=(pipeline,bindings)=>{
        const entries=[{binding:0,resource:{buffer:uniform}},...Object.entries(bindings).map(([b,resource])=>({binding:+b,resource}))]
        return bindGroup(device,pipeline.label,pipeline.getBindGroupLayout(0),entries)
      }
      set={linear,lens:this,groups:[
        group(pipelines[0],{1:t.depth,2:t.flow,3:t.coarseLens,5:linear}),
        group(pipelines[1],{3:t.envelope,4:t.coarseLens}),
        group(pipelines[2],{1:t.depth,2:t.flow,3:dest,4:t.envelope,5:linear,6:fibres,7:light})
      ]}
      cache.set(fibres,set)
    }
    for(const [k,pipeline] of pipelines.entries()){
      const width=k===2?w:tw,height=k===2?h:th
      const pass=cmd.beginComputePass({label:pipeline.label})
      pass.setPipeline(pipeline);pass.setBindGroup(0,set.groups[k])
      pass.dispatchWorkgroups(Math.ceil(width/8),Math.ceil(height/8))
      pass.end()
    }
    return dest
  }
}
