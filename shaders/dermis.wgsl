@group(0) @binding(16) var relief:texture_2d<f32>;
@group(0) @binding(17) var wells:texture_2d<f32>;
@group(0) @binding(18) var skinSampler:sampler;
fn seed3(c:vec3f)->vec3f{
    var h=vec3u(vec3i(c));
    h=h*1664525u+1013904223u;
    h+=h.yzx*h.zxy;
    h^=h>>vec3u(16u);
    h+=h.yzx*h.zxy;
    return vec3f(h)*2.32830643654e-10;
}
// Nonuniform sizes and depths. The footprint preserves the energy of distant
// freckles without a noisy checkerboard or a field of sparkling pores.
fn macule(mm:vec3f,span:f32,r:f32,fill:f32,pixel:f32)->f32{
    let a=mm/span;
    let anchor=floor(a);
    let row=seed3(anchor+vec3f(137.,182.,313.));
    let attrs=seed3(anchor.yzx+vec3f(531.,374.,112.));
    let delta=(fract(a)-.5-(row-.5)*.575)*span;
    let radius=r*(.26+attrs.y*attrs.y*.84);
    let size=radius*radius;
    let area=size+.199*pixel*pixel;
    return select(0.,exp(-dot(delta,delta)/area)*size/area*(.36+.89*attrs.z),attrs.x<fill);
}
// Section through the same two scales of softened cell boundaries as
// the face (Cells.metal). Differentiate analytically in the resting skin
// frame so a grazing highlight responds to light as the neck turns.
fn platelets(point:vec3f,seed:vec3f,softness:f32)->vec4f{
    let corner=floor(point);let uv=fract(point);
    var sum=1.e-15;var second=0.;var slope=vec3f(0.);
    for(var z=-1;z<=1;z++){
      for(var y=-1;y<=1;y++){
        for(var x=-1;x<=1;x++){
          let tile=vec3f(f32(x),f32(y),f32(z));
          let rnd=seed3(corner+tile+seed);
          let d=uv-(tile+.5+.836*(rnd-.5));
          let s=dot(d,d)+.088*(fract(dot(rnd,vec3f(13.1,7.7,2.41)))-.5);
          let w=exp2(-softness*s);
          sum+=w;second+=w*w;slope+=d*w;
        }
      }
    }
    return vec4f(2.*slope/sum,1.-second/(sum*sum));
}
fn skinPatch(uv:vec2f)->vec4f{
    let uv2=vec2f(.887*uv.x-.36*uv.y,.49*uv.x+.93*uv.y);
    let a=textureSample(relief,skinSampler,uv/27.);
    let b=textureSample(wells,skinSampler,uv2/27.);
    let gradients=(a.xy*2.-1.)*.66;
    let pits=(b.xy*2.-1.)*.269;
    return vec4f(dot(dpdx(uv),gradients)+dot(dpdx(uv2),pits),
                 dot(dpdy(uv),gradients)+dot(dpdy(uv2),pits),a.w+.5*b.w,b.w);
}
// Fine, broken flexion lines curve in a transverse direction, sweep up
// towards the ear, then die away behind the muscle. Use rest millimetres
// for their position and local area change for their visibility.
fn cervicalLine(distance:f32,scale:f32,pixel:f32)->f32{
    let variance=scale*scale+.14*pixel*pixel;
    let groove=exp(-.5*distance*distance/variance);
    let ridge=exp(-.5*(distance+.63)*(distance+.63)/(1.55*variance));
    return (.43*ridge-groove)*scale*inverseSqrt(variance);
}
fn collarLines(q:vec3f,w:f32,bend:f32,px:f32)->f32{
    let lateral=q.x;
    let sweep=3.64*sin(.025*lateral+.27)-.054*(q.z-32.)-.00215*lateral*lateral;
    let y=q.y-1456.+sweep+.85*w+.21*bend;
    let a=y-12.4+1.84*sin(.040*lateral+.23);
    let b=y+12.8+1.03*sin(.061*lateral+.35);
    let c=y+29.-1.05*sin(.047*lateral+.16);
    let bands=cervicalLine(a,.22,px)+.76*cervicalLine(b,.28,px)+.42*cervicalLine(c,.20,px);
    let fine=.23*cervicalLine(a-2.1+w,.13,px)+.27*cervicalLine(b+1.42+bend,.124,px);
    let persistence=saturate(.46+1.25*w+.63*bend+.23*sin(.13*lateral));
    return (bands+fine)*persistence*smoothstep(-18.,44.,q.z);
}
struct Cuticle{n:vec3f,pigment:vec3f,oil:f32,pore:f32}
fn cuticle(p:vec3f,n:vec3f,pos:vec3f)->Cuticle{
    let pixel=max(.018,1000.*max(length(dpdx(pos)),length(dpdy(pos))));
    let x=abs(pos.x);
    let y=pos.y;
    let millimetres=pos*1000.;
    let a=millimetres+vec3f(107.,-132.,-12.);
    let coarse=weaveNoise(a*.0365);
    let med=weaveNoise(a.yzx*.111+7.);
    let fine=weaveNoise(a.zxy*.183-4.);
    let bent=a+vec3f(1.72*med-.27*coarse,1.31*fine-.98*coarse,.95*med);
    let small=1.-smoothstep(.41,2.3,pixel);
    let cell=small*weaveNoise(bent*.55+vec3f(.7,.52,.28));
    let blush=.29*coarse-.21*med+.166*fine+.17*cell;
    let derm=weaveNoise(bent*.921)*(1.-smoothstep(.26,1.03,pixel));
    let mm=bent*vec3f(.97,.861,1.073);
    let a0=skinPatch(mm.zy+vec2f(-.082,.12)*mm.x);
    let a1=skinPatch(mm.xz+vec2f(-.093,-.053)*mm.y);
    let a2=skinPatch(mm.xy+vec2f(.11,.215)*mm.z);
    let cx=dpdx(p);let cy=dpdy(p);
    let restN=cross(dpdx(millimetres),dpdy(millimetres));
    let weight=abs(restN)+.0000001;
    let w2=weight*weight;
    let area=max(1.e-8,length(restN));
    let compress=clamp(1.-length(cross(cx,cy))/area,-.39,.41);
    let height=(w2.x*a0+w2.y*a1+w2.z*a2)/(w2.x+w2.y+w2.z);
    let throat=smoothstep(1.379,1.44,y)*(1.-smoothstep(.065,.117,x));
    let folds=collarLines(millimetres,coarse,med,pixel);
    let ax=millimetres*vec3f(1.8,3.3,2.1)+.52*bent;
    let fineGrain=weaveNoise(ax+1.7*vec3f(cell,med,fine));
    let reliefHeight=throat*(.088*folds*(1.+.75*compress)+.007*small*fineGrain);
    var gradient=height.xy*(1.+.34*throat)+vec2f(dpdx(reliefHeight),dpdy(reliefHeight));
    let rx=dpdx(millimetres);let ry=dpdy(millimetres);
    let resolve=(1.-smoothstep(.185,.47,pixel))*throat;
    var channel=0.;
    if(resolve>.001){
        let flow=vec3f(.87*a.x,1.25*a.y+.063*a.x+.113*a.z,.975*a.z);
        let mapped=flow+.090*vec3f(cell,fineGrain,derm);
        let broad=platelets(mapped/.693,vec3f(31.,74.,967.),14.);
        let close=1.-smoothstep(.067,.221,pixel);
        var slope=broad.xyz*.090;
        var groove=(broad.w-.217)*.79;
        if(close>.001){
            let fineCell=platelets(mapped.yzx/.302+.124*broad.yzx,vec3f(174.,279.,1381.),12.3);
            slope+=close*.095*fineCell.zxy;
            groove+=close*.62*(fineCell.w-.216);
        }
        slope*=vec3f(.87,1.25,.975)*resolve*(1.+compress*.49);
        gradient+=vec2f(dot(slope,rx),dot(slope,ry));
        channel=groove*resolve;
    }
    let A=cross(cy,n);let B=cross(n,cx);
    let det=dot(cx,A);
    let bump=(gradient.x*A+gradient.y*B)*(-sign(det)/max(.0000001,abs(det)));
    let grain=.55+.45*small;
    let rough=f.material.y*(.78+.69*small)*(.96+.87*compress);
    let N=normalize(n+clamp(bump*rough,vec3f(-.47),vec3f(.47)));

    let cloud=textureSampleLevel(melanin,skinSampler,millimetres.xy/vec2f(184.,122.),max(0.,log2(pixel*8.)));
    let grainMap=macule(a,3.9,.32,.19,pixel)+.62*macule(a.zxy,7.2,.59,.18,pixel);
    let oxide=clamp(.3*grainMap+.31*cloud.x+.05*height.z,0.,.54);
    let clay=f.clay.rgb*(1.+blush*.19+derm*.07+channel*.11)*(1.-f.clay.w*oxide);
    return Cuticle(N,clay,.96+.1*grain+.14*height.w,clamp(height.w,0.,1.));
}
