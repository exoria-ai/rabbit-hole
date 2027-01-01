struct Room {x:vec4f,y:vec4f,z:vec4f,mid:vec4f,left:vec4f,right:vec4f,paper:vec4f,seat:vec4f,support:vec4f,hands:array<vec4f,24>}
@group(0) @binding(11) var<uniform> room:Room;
@group(0) @binding(12) var backdrop:texture_depth_2d;
@group(0) @binding(13) var pcf:sampler_comparison;
fn lightView(p:vec3f)->vec4f{
    let q=p-room.mid.xyz;
    return vec4f(dot(q,f.light[0].xyz)/1340.,dot(q,f.light[1].xyz)/1340.,.5-dot(q,f.light[2].xyz)/3500.,1.);
}
fn bodyShade(p:vec3f,n:vec3f,r:f32)->f32 {
    let h=lightView(p+n*2.);
    let uv=h.xy*vec2f(.5,-.5)+.5;
    if(any(abs(uv-.5)>vec2f(.5))){return 1.;}
    let g=vec2f(dot(n,f.light[0].xyz),-dot(n,f.light[1].xyz))/max(.32,abs(dot(n,f.light[2].xyz)));
    var v=0.;var disk=vec2f(.34,.94);
    for(var k=0;k<16;k++){
        disk=vec2f(-.737369*disk.x-.675490*disk.y,.675490*disk.x-.737369*disk.y);
        let a=disk*r*sqrt((f32(k)+.5)*.0625);
        let z=h.z+clamp(dot(g,a)/3500.,-.009,.009)-.00146;
        v+=textureSampleCompareLevel(backdrop,pcf,uv+a/2680.,z);
    }
    let margin=max(abs(h.z-.5)*2.,max(abs(h.x),abs(h.y)));
    return mix(v*.0625,1.,smoothstep(.78,.998,margin));
}
struct Stage{@builtin(position) pos:vec4f,@location(0) uv:vec2f}
@vertex fn sheet(@builtin(vertex_index) i:u32)->Stage{
    let uv=vec2f(f32((i<<1u)&2u),f32(i&2u))*2.-1.;
    return Stage(vec4f(uv,.999,1.),uv);
}
fn spot(v:vec2f)->f32{return exp(-dot(v,v));}
fn foot(q:vec3f,a:vec4f)->f32{

        let delta=q.xz-a.xz;
        let fall=max(a.y,0.);
        return exp(-fall/81.)*(.58*spot(delta/(vec2f(53.,65.)+fall*.48))
                              +.33*spot(delta/(vec2f(120.,134.)+fall*.76)));
    }
@fragment fn floorLight(i:Stage)->Output{
    let a=f.axis;
    let r=i.uv-f.jitter.xy;
    let origin=a[3].xyz+a[2].xyz*a[2].w;
    let ray=a[0].xyz*r.x*a[0].w+a[1].xyz*r.y*a[1].w-a[2].xyz*a[2].w;
    let up=room.y.xyz;
    let t=-(dot(origin,up)+room.y.w)/min(-.01,dot(ray,up));
    let p=origin+ray*t;
    let hit=vec3f(dot(p,room.x.xyz)+room.x.w,0.,dot(p,room.z.xyz)+room.z.w);
    let halo=spot((i.uv-vec2f(.09,.12))/vec2f(1.15,1.26));
    var paper=room.paper.xyz*(.693+.365*halo+.082*i.uv.x-.114*i.uv.y);
    if(t>0.&&dot(ray,up)<0.){paper=paperFloor(p,hit,paper,halo,i.pos.xy);}
    paper*=.96/max(f.layout0.w,.001);
    return Output(vec4f(paper,0.),vec4f(0.,0.,0.,1.));
}
fn castOnPaper(p:vec3f,up:vec3f,reach:f32,pixel:vec2f)->f32{
    let key=f.light[2];
    let amount=dot(key.xyz,up);
    if(amount<=.025){return 0.;}
    let h=lightView(p);
    let edge=max(abs(h.x),abs(h.y));
    if(edge>=1.){return 0.;}
    let uv=h.xy*vec2f(.5,-.5)+.5;
    let slope=vec2f(dot(up,f.light[0].xyz),-dot(up,f.light[1].xyz))/max(.12,amount);
    let radius=5.+min(192.,clamp(.38*key.w,.043,.53)*reach);
    let angle=6.2831853*fract(52.982*fract(dot(pixel+f.jitter.xy*f.layout0.xy,vec2f(.06711,.00584))));
    var disk=vec2f(cos(angle),sin(angle));
    var visibility=0.;
    for(var i=0;i<20;i++){
        disk=vec2f(-.737369*disk.x-.675490*disk.y,.675490*disk.x-.737369*disk.y);
        let offset=disk*radius*sqrt((f32(i)+.5)*.05);
        let z=min(.9999,h.z+(dot(slope,offset)-3.)/3500.);
        visibility+=textureSampleCompareLevel(backdrop,pcf,uv+offset/2680.,z);
    }
    return (1.-visibility*.05)*smoothstep(.025,.27,amount)*(1.-smoothstep(.83,1.,edge));
}
fn paperShadow(hit:vec3f,sole:vec4f)->f32{
    let height=max(0.,sole.y);
    let centre=sole.xz;
    let delta=hit.xz-centre;
    let weight=exp(-height/154.);
    return weight*(.68*spot(delta/(vec2f(113.,153.)+.49*height))+
                   .46*spot(delta/(vec2f(289.,335.)+.83*height)));
}
fn paperFloor(p:vec3f,hit:vec3f,paper:vec3f,halo:f32,pixel:vec2f)->vec3f{
    let delta=hit.xz-room.support.xz;
    let distanceToBody=length(delta);
    if(distanceToBody>5200.){return paper;}
    let a=hit.xz-room.left.xz;
    let b=hit.xz-room.right.xz;
    let rise=max(vec2f(room.left.y,room.right.y),vec2f(0.));
    var reach=min(length(vec3f(a,rise.x)),length(vec3f(b,rise.y)));
    if(room.seat.w>0.){reach=min(reach,length(hit.xz-room.seat.yz));}
    for(var j=0u;j<24u;j+=12u){
        let hand=room.hands[j];
        if(hand.w>0.){reach=min(reach,length(hit.xz-hand.xy));}
    }
    let shadeKey=castOnPaper(p,room.y.xyz,reach+63.,pixel);
    let feet=paperShadow(hit,room.left)+paperShadow(hit,room.right);
    let contact=foot(hit,room.left)+foot(hit,room.right);
    let rest=seatShadow(hit)+handShade(hit);
    let bounce=spot(delta/vec2f(566.,477.))*clamp(1.32-room.support.y*.00081,.13,1.);
    let light=room.paper.xyz*(.84+.13*halo);
    let shade=1.28*contact+feet+1.84*rest+.55*bounce;
    let ambient=.16*(1.-smoothstep(.03,.25,room.paper.y));
    let floor=light*mix(exp(-shade)*mix(vec3f(1.),vec3f(.37,.386,.406),shadeKey),vec3f(1.),ambient);
    return mix(floor,paper,smoothstep(1640.,5200.,distanceToBody));
}

fn seatShadow(hit:vec3f)->f32{
    if(room.seat.w<=0.){return 0.;}
    let offset=hit.xz-room.seat.yz;
    let right=vec2f(.9181,.3963);
    let forward=vec2f(-.3963,.9181);
    let p=vec2f(abs(dot(offset,right)),dot(offset,forward));
    let level=min(1.,room.seat.w);
    let broad=spot((p-vec2f(66.,67.))/vec2f(129.,211.));
    let close=spot((p-vec2f(75.,-12.))/vec2f(89.,94.));
    return level*(.246*broad+.465*level*close);
}

fn handShade(hit:vec3f)->f32{
    return palmShade(hit,0u)+palmShade(hit,12u);
}
fn palmShade(hit:vec3f,start:u32)->f32{
    let base=room.hands[start];
    if(base.w<=0.){return 0.;}
    let r=hit.xz-base.xy;
    if(dot(r,r)>72900.){return 0.;}
    var amount=0.;
    for(var i=0u;i<6u;i++){
        let centre=room.hands[start+2u*i];
        let coeff=room.hands[start+2u*i+1u].xyz;
        let u=hit.xz-centre.xy;
        let q=max(0.,dot(coeff,vec3f(u.x*u.x,u.x*u.y,u.y*u.y)));
        let contact=select(.52,.50,i==0u)*exp(-.29*q);
        let soft=select(.075,.19,i==0u)*exp(-.078*q);
        amount+=centre.w*(contact+soft);
    }
    return min(.78,amount);
}
