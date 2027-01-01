export function bindGroup(device,label,layout,entries){
  try{return device.createBindGroup({label,layout,entries})}
  catch(err){throw Error(label+' · '+(err.message||err),{cause:err})}
}
export const color=(view,loadOp='clear')=>({view,loadOp,storeOp:'store',clearValue:[0,0,0,0]})
export const depth=(view,depthLoadOp='clear')=>({view,depthLoadOp,depthClearValue:1,depthStoreOp:'store'})
// Single-frame edge coverage for expression edits. Follow a contour to
// its nearest bend and shift only the short side of a stair step. The
// low-contrast path leaves skin grain and in-focus texture untouched.
const edgeGate=`
fn luma(p:vec2f)->f32 {
  return dot(textureSampleLevel(picture,light,p,0).rgb,vec3f(.25,.65,.10));
}
fn along(p:vec2f,d:vec2f,mid:f32,cut:f32)->vec2f {
  let span=array<f32,7>(1.,2.,3.,4.5,6.5,9.5,14.);
  for(var i=0u;i<7u;i++){
    let delta=luma(p+span[i]*d)-mid;
    if(abs(delta)>cut){return vec2f(span[i],delta);}
  }
  return vec2f(19.,0.);
}
@fragment fn fs(v:Vertex)->@location(0) vec4f {
  let p=v.uv;
  let c=textureSampleLevel(picture,light,p,0);
  let m=dot(c.rgb,vec3f(.25,.65,.10));
  let pixel=1./vec2f(textureDimensions(picture));
  let x=vec2f(pixel.x,0.);let y=vec2f(0.,pixel.y);
  let n=luma(p-y);let s=luma(p+y);let e=luma(p+x);let w=luma(p-x);
  let high=max(m,max(max(n,s),max(e,w)));
  let low=min(m,min(min(n,s),min(e,w)));
  let contrast=high-low;
  if(contrast<max(.044,.135*high)){return c;}
  let nw=luma(p-x-y);let ne=luma(p+x-y);let sw=luma(p-x+y);let se=luma(p+x+y);
  let h=2.*abs(n+s-2.*m)+abs(ne+se-2.*e)+abs(nw+sw-2.*w);
  let vertical=2.*abs(w+e-2.*m)+abs(nw+ne-2.*n)+abs(sw+se-2.*s);
  let flat=h>=vertical;
  let a=select(w,n,flat);let b=select(e,s,flat);
  let positive=abs(m-b)>abs(m-a);
  let next=select(a,b,positive);
  let normal=select(x,y,flat)*select(-1.,1.,positive);
  let tangent=select(y,x,flat);
  let mid=.5*(m+next);let cut=.24*abs(m-next);
  let left=along(p+.5*normal,-tangent,mid,cut);
  let right=along(p+.5*normal,tangent,mid,cut);
  let near=select(left,right,left.x>right.x);
  let coverage=select(0.,.5-near.x/(left.x+right.x),near.y*(m-mid)<0.);
  let mean=(2.*(w+n+s+e)+nw+ne+sw+se)/12.;
  let point=smoothstep(.21,.84,abs(mean-m)/contrast);
  return textureSampleLevel(picture,light,p+normal*max(coverage,.33*point),0);
}`
export function quad(device,format,edges=false){
  const module=device.createShaderModule({label:'Film',code:
    '@group(0) @binding(0) var picture: texture_2d<f32>;\n'+
    '@group(0) @binding(1) var light: sampler;\n'+
    'struct Vertex { @builtin(position) p: vec4f, @location(0) uv: vec2f };\n'+
    '@vertex fn vs(@builtin(vertex_index) i:u32) -> Vertex {\n'+
    '  let x=f32((i<<1u)&2u); let y=f32(i&2u);\n'+
    '  return Vertex(vec4f(2*x-1,1-2*y,0,1),vec2f(x,y)); }\n'+
    (edges?edgeGate:'@fragment fn fs(v: Vertex)->@location(0) vec4f { return textureSampleLevel(picture,light,v.uv,0); }')})
  const pipeline=device.createRenderPipeline({label:'Print',layout:'auto',
    vertex:{module,entryPoint:'vs'},fragment:{module,entryPoint:'fs',targets:[{format}]}})
  const sampler=device.createSampler({magFilter:'linear',minFilter:'linear'})
  const layout=pipeline.getBindGroupLayout(0)
  let source,group
  return (cmd,input,output)=>{
    const pass=cmd.beginRenderPass({label:'Film gate',colorAttachments:[color(output)]})
    pass.setPipeline(pipeline)
    if(source!==input){
      group=bindGroup(device,cmd.label||'Film gate',layout,[
        {binding:0,resource:input},{binding:1,resource:sampler}
      ])
      source=input
    }
    pass.setBindGroup(0,group)
    pass.draw(3);pass.end()
  }
}
