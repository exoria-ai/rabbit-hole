// An opaque suit covers the figure below the collar. Its pattern is
// sampled in the original template so changing the pose never repaints it.
fn fabric(i:Vertex,n:vec3f,v:vec3f,shade:f32,px:f32)->Output {
    let q=i.chart*1000.;
    let k=f.light[2].xyz;
    let b=f.light[3].xyz;
    let r=f.light[4].xyz;
    let key=f.light[5].xyz;
    let fill=f.light[6].xyz;
    let edge=f.light[7].xyz;
    let spread=clamp(f.light[2].w/1.145,.22,2.5);
    let w=max(fwidth(i.dye)*.65,vec4f(.001));
    let panel=smoothstep(-w,w,i.dye);
    let hem=abs(q.y-1430.+.055*min(110.,abs(q.x)));
    let cuff=1.-smoothstep(6.,7.5+px,hem);
    let accent=max(panel.z,cuff);
    let body=mix(.28*f.textile.rgb+vec3f(.004,.009,.012),f.textile.rgb,panel.y);
    let base=mix(body,f.trim.rgb,panel.x);
    let dye=mix(base,vec3f(.95,.328,.057),accent);
    let T=normalize(cross(n,select(vec3f(0.,1.,0.),vec3f(0.,0.,1.),abs(n.y)>.94)));
    let B=cross(n,T);
    let d=min(min(abs(i.dye.x),abs(i.dye.y)),abs(i.dye.z))*1000.;
    let turn=vec2f(cos(q.x+q.y),sin(q.x+q.y));
    let band=knitBand(vec4f(.5+.5*turn,0.,(10.+d*9.6)/255.),i.p,n,B,T);
    let thread=yarn(q,px);
    let near=1.-smoothstep(.48,1.95,px);
    let grooves=cos(3.98*q.x+1.43*q.z+.25*cos(2.43*q.y))*near;
    let tilt=band.tilt+.12*vec2f(grooves,thread.y);
    let mass=clamp(.97+band.mass+thread.x+.083*grooves,.3,1.75);
    let main=knitLight(n,B,T,v,k,tilt,mass);
    let side=knitLight(n,B,T,v,b,tilt,mass);
    let back=knitLight(n,B,T,v,r,tilt,mass);
    let ambient=vec3f(.166,.169,.182)*(.88+.17*n.y)*mix(1.,mass,.78);
    let light=key*(.05+.95*shade)*main.dye+fill*.86*side.dye+edge*.52*back.dye+ambient;
    let cool=mix(vec3f(1.),dye/max(.001,max(dye.x,max(dye.y,dye.z))),.42);
    let shine=cool*(key*shade*main.shine+fill*.86*side.shine+edge*.80*back.shine);
    if(f.material.z>1.5){
        let cut=vec2f(q.x+.53*q.z,q.y-.29*q.z);
        let nap=woolNap(cut,px);
        let squeeze=clamp(1.-length(cross(dpdx(i.p),dpdy(i.p)))/max(.00001,length(cross(dpdx(q),dpdy(q)))),-.42,.42);
        let folds=coatWrinkles(cut,vec2f(squeeze,.47*squeeze),8.,px);
        let woolN=normalize(n+T*(nap.y+.33*folds.x)+B*(nap.z+.33*folds.y));
        let front=coatLamp(woolN,v,k,.28);
        let sideLight=coatLamp(woolN,v,b,.21);
        let backLight=coatLamp(woolN,v,r,.36);
        let reflectance=front.x*key*shade+sideLight.x*fill+backLight.x*edge+ambient;
        let brushed=key*shade*(front.y+.047*pileLight(woolN,v,k))+sideLight.y*fill+backLight.y*edge;
        let dyed=dye*reflectance*(1.+nap.x+.13*folds.z+.39*band.mass);
        return Output(vec4f(dyed,0.),vec4f(brushed*cool,1.));
    }
    let warp=satinGlint(n,T,B,v,k,dye,spread)*key*shade+satinGlint(n,T,B,v,b,dye,1.)*fill
        +satinGlint(n,T,B,v,r,dye,.9)*edge;
    let satin=max(accent*.7,f.textile.w);
    let rgb=dye*(1.+thread.y)*light*mix(1.,.79,satin);
    return Output(vec4f(rgb,0.),vec4f(shine+warp*satin,1.));
}

fn glass(i:Vertex,n:vec3f,v:vec3f,shade:f32,px:f32)->Output {
    let centre=select(f.eyeR,f.eyeL,i.chart.x>0.);
    let orbit=(i.chart-centre.xyz)*1000.;
    let uv=orbit.xy-f.expression.w*vec2f(1.35,.32);
    let radius=length(uv);
    let aa=max(.09,px*.72);
    let iris=1.-smoothstep(5.62-aa,5.88+aa,radius);
    let pupil=1.-smoothstep(2.02-aa,2.21+aa,radius);
    let rho=clamp((radius-2.05)/3.8,0.,1.);
    let angle=atan2(uv.y,uv.x+.0001)/6.2831853+.5;
    let tex=vec2f(angle,mix(.003,.997,rho));
    let lod=max(0.,log2(88.*px));
    let weave=select(textureSampleLevel(fibres,skinSampler,tex,lod),
                     textureSampleLevel(secondIris,skinSampler,tex,lod),i.chart.x>0.);
    let pigment=irisField(vec3f(.09,.16,.18),weave,rho,1.);
    let sclera=vec3f(.55,.59,.57)*(1.-.25*smoothstep(5.,13.,radius));
    let base=mix(mix(sclera,1.52*pigment,iris),vec3f(.002,.003,.006),pupil);
    let light=f.light[2].xyz;
    let ray=reflect(-v,n);
    let glint=studioWindow(ray,light,i.p,shade);
    let lid=1.-.71*smoothstep(-.3,4.9,orbit.y+.021*orbit.x*orbit.x);
    let diff=(.15+.78*wrapped(n,light)*(.26+.74*shade))*lid;
    let shine=f.surface.w*(.086*glint+.037*vec3f(.7,.84,1.)*smoothstep(.14,.68,ray.y));
    return Output(vec4f(base*diff,0.),vec4f(shine,select(1.,-2.55*iris,iris>.05)));
}

fn ceramic(i:Vertex,n:vec3f,v:vec3f,shade:f32,px:f32)->Output {
    let q=i.chart*1000.;
    let x=abs(q.x);
    let mask=smoothstep(.12,.82,abs(i.mask.y));
    let browY=1621.+3.1*gauss((x-36.)/12.)-.13*(x-26.);
    let brow=gauss((q.y-browY)/1.90)*smoothstep(9.,17.,x)*(1.-smoothstep(43.,55.,x))*smoothstep(80.,111.,q.z);
    let mouth=vec2f(q.x,q.y-1533.);
    let wrinkle=textureSampleLevel(vermilion,skinSampler,clamp(mouth/vec2f(56.,26.)+.5,vec2f(.005),vec2f(.995)),max(0.,log2(28.*px)));
    let pixelSkin=cuticle(i.p,n,i.chart);
    let m=clothBump(i.p,pixelSkin.n,mask*(wrinkle.z-.5)*.094);
    let waterPoint=q-vec3f(0.,500.*(f.eyeL.y+f.eyeR.y),44.);
    let wetness=moisture(waterPoint,f.surface.x,.5+weaveNoise(q*.26));
    let k=f.light[2].xyz;
    let b=f.light[3].xyz;
    let r=f.light[4].xyz;
    let lamp=f.light[5].xyz;
    let fill=f.light[6].xyz;
    let rim=f.light[7].xyz;
    let diffuseKey=wrapped(m,normalize(i.flux))*(.15+.85*shade);
    let cheek=.27*i.mask.z*gauss((x-44.)/24.);
    let blush=mix(pixelSkin.pigment,pixelSkin.pigment*vec3f(1.14,.90,.84),cheek);
    let glaze=mix(blush,f.lip.rgb*(.93+.18*wrinkle.w),f.lip.w*mask);
    let painted=mix(glaze,f.brow.rgb,brow*.52);
    let hair=f.surface.y*smoothstep(-2.5,3.7,hairline(q)+weaveNoise(q*.35)*2.25);
    let strand=hairFlow(q,n);
    let scale=weaveNoise(vec3f(q.x*.46,q.y*.15,q.z*.12));
    let roots=f.brow.rgb*(.49+.26*scale);
    let glazeLight=fibrePanel(n,strand,v,k,lamp,f.brow.rgb,.45,.33,.48,.5);
    let socket=falloff(vec2f(x-31.,q.y-1604.),vec2f(23.,14.))*smoothstep(87.,107.,q.z);
    let shadowing=(1.-.32*socket)*(1.-.10*pixelSkin.pore)*(1.+.35*min(0.,i.mask.w));
    let ceiling=.129+.046*m.y;
    var diffuse=painted*(ceiling+lamp*diffuseKey+.68*fill*wrapped(m,b)+rim*wrapped(n,r)*.58)*shadowing;
    let fresnel=pow(1.-saturate(dot(m,v)),4.);
    let reflected=reflect(-v,m);
    let halfLight=normalize(k+v);
    let spread=clamp(f.light[2].w,.20,2.9);
    let gloss=pow(saturate(dot(halfLight,m)),54./(.47+.53*spread));
    let rimGlow=pow(saturate(dot(normalize(v+r),m)),14.);
    let coat=.035+.055*mask+.096*wetness;
    var shine=lamp*shade*(coat+.18*fresnel)*gloss*pixelSkin.oil+.083*rimGlow*rim;
    shine+=studioWindow(reflected,k,i.p,shade)*(.00047+.0013*mask);
    shine+=.31*wetness*sweatFilm(n,m-n,v,f.surface.x,lamp*shade,fill,rim);
    diffuse*=1.-.091*wetness;
    let mark=foilMask(q,f.brow.w);
    sparkle(q.xy,px,m,v,f.foil.rgb,shade,max(f.foil.w*mark,f.trim.w*mask),&diffuse,&shine);
    diffuse=mix(diffuse,roots*(.18+diffuseKey*lamp+wrapped(n,b)*fill),hair);
    shine=mix(shine,glazeLight*.34,hair);
    return Output(vec4f(diffuse,select(1./i.clip.w,0.,hair>.5)),vec4f(shine,1.));
}

@fragment fn beauty(i:Vertex)->Output {
    let n=normalize(i.n);
    let v=normalize(f.axis[3].xyz+f.axis[2].xyz*f.axis[2].w-i.p);
    let px=max(.01,1000.*max(length(dpdx(i.chart)),length(dpdy(i.chart))));
    let shade=bodyShade(i.p,n,clamp(f.light[2].w*7.,2.4,21.));
    let part=materialId.x;
    if(part==1u){return glass(i,n,v,shade,px);}
    if(part==2u){
        let enamel=i.mask.x>2.5 && i.mask.x<3.5;
        let rgb=select(vec3f(.025,.009,.011),vec3f(.62,.58,.50),enamel);
        return Output(vec4f(rgb*(.14+.52*shade*wrapped(n,f.light[2].xyz)),select(0.,-1./i.clip.w,enamel)),vec4f(0.,0.,0.,1.));
    }
    if(part==0u){return fabric(i,n,v,shade,px);}
    let face=ceramic(i,n,v,shade,px);
    if(part==4u){
        let suit=fabric(i,n,v,shade,px);
        let line=i.chart.y*1000.-1435.+.055*min(110.,abs(i.chart.x)*1000.);
        let a=smoothstep(-.26-px*.65,.26+px*.65,line);
        return Output(vec4f(mix(suit.diffuse.rgb,face.diffuse.rgb,a),select(0.,face.diffuse.w,a>.8)),mix(suit.spec,face.spec,a));
    }
    return face;
}
