fn foilMask(q:vec3f,style:f32)->f32 {
    let x=abs(q.x);
    let y=q.y-1604.;
    let fade=smoothstep(86.,113.,q.z);
    let p=vec2f(x-31.,y);
    var density=falloff(vec2f(x-48.,y+9.-.38*(x-48.)),vec2f(16.,5.));
    if(style>2.5) {
        let u=vec2f(x-48.,y+16.);
        let r=length(u);
        let rays=pow(abs(cos(2.*atan2(u.y,u.x+.0001)+.46)),5.);
        density=1.-smoothstep(4.+11.*rays,6.+13.*rays,r);
        density=max(density,falloff(vec2f(u.x+16.,u.y+1.),vec2f(4.5,2.1)));
    }else if(style>1.5) {
        let brow=13.-.015*p.x*p.x+.13*p.x;
        let lower=-11.+.012*p.x*p.x;
        let arch=vec2f(p.x,y-brow);
        density=max(falloff(arch,vec2f(24.,3.6)),.74*falloff(vec2f(p.x-6.,y-lower),vec2f(19.,2.9)));
    }else if(style>.5){
        density=falloff(vec2f(x-34.,y+25.-.12*(x-34.)),vec2f(33.,10.));
    }
    return fade*smoothstep(.18,.67,density);
}

// Each reflective facet stays on its bind-space coordinate. There is no clock.
fn grain4(p:vec2f,seed:f32)->vec4f {
    let s=vec3f(p,seed);
    return vec4f(seed3(s),hash(s));
}
fn foilDust(st:vec2f,mm:f32,pitch:f32,r:f32,density:f32,id:f32)->vec4f {
    let cell=floor(st/pitch);
    let s=grain4(cell,id);
    if(s.z>density){return vec4f(0.);}
    let seed=grain4(cell,id+34.);
    let radius=pitch*r*(.47+.83*seed.z);
    let d=st-pitch*(cell+.5+(s.xy-.5)*.59);
    let w=max(.039,.62*mm);
    if(max(abs(d.x),abs(d.y))>radius+w){return vec4f(0.);}
    let a=atan2(d.y,d.x+.000001);
    let arc=6.2831853/8.;
    let angle=(seed.z-.5)*.88;
    let axis=angle+arc*floor((a-angle)/arc+.5);
    let n=vec2f(cos(axis),sin(axis));
    let t=vec2f(-n.y,n.x);
    let x=dot(d,n);
    let dist=radius*.924-x;
    let cov=smoothstep(-w,w,dist)*min(1.,radius/w);
    let crown=smoothstep(.17,.61,x/radius);
    let bevel=1.-smoothstep(0.,.22*radius,abs(dist));
    let slope=(seed.xy-.5)*.93+crown*(.57*n+.155*t*sign(dot(d,t)))+.30*bevel*n;
    return vec4f(cov,slope,.26+.87*seed.w+.22*crown+.42*bevel);
}
fn foilReturn(piece:vec4f,tint:vec3f,n:vec3f,v:vec3f,shadowing:f32)->vec3f {
    let x=normalize(f.axis[0].xyz-n*dot(n,f.axis[0].xyz)+.00001);
    let m=normalize(n+x*piece.y+cross(n,x)*piece.z);
    let key=f.light[2].xyz;
    let fill=f.light[3].xyz;
    let rim=f.light[4].xyz;
    let k=f.light[5].xyz*shadowing*saturate(.15+dot(n,key));
    let b=f.light[6].xyz*saturate(.18+dot(n,fill));
    let r=f.light[7].xyz*saturate(.12+dot(n,rim));
    let reflected=reflect(-v,m);
    let band=smoothstep(.46,.69,dot(reflected,key))+.45*smoothstep(.73,.91,dot(reflected,fill));
    let h=dot(m,normalize(v+key))-1.;
    let side=dot(m,normalize(v+fill))-1.;
    let wide=(.16+.27*band)*(k+b+r)+.32*(k*exp2(6.*h)+b*exp2(8.*side));
    let mirror=k*exp2(157.*h)+b*exp2(108.*side)+r*exp2(156.*(dot(m,normalize(v+rim))-1.));
    return piece.w*(wide*tint+8.*mirror*mix(tint,vec3f(1.),.64));
}

fn sparkle(uv:vec2f,mm:f32,n:vec3f,v:vec3f,tint:vec3f,shadowing:f32,amount:f32,
           diffuse:ptr<function,vec3f>,shine:ptr<function,vec3f>){
    if(mm>.95 || amount<.001){return;}
    let diagonal=vec2f(.8*uv.x+.6*uv.y,.8*uv.y-.6*uv.x);
    let crosscut=vec2f(.47*uv.x-.883*uv.y,.47*uv.y+.883*uv.x);
    let fine=foilDust(diagonal,mm,.62,.172,.52,218.);
    let mid=foilDust(crosscut,mm,1.26,.171,.42,247.);
    let fleck=foilDust(uv,mm,1.86,.226,.29,283.);
    var cut=select(fine,mid,mid.x>fine.x);
    cut=select(cut,fleck,fleck.x>cut.x);
    let cover=cut.x*(1.-(1.-amount)*(1.-amount))*(1.-smoothstep(.36,.95,mm));
    if(cover<.001){return;}
    let ice=smoothstep(.42,.79,tint.b-tint.r);
    let hue=tint+ice*vec3f(-.085,.17,0.);
    let facet=vec4f(cut.x,cut.yz*.73,cut.w);
    let light=foilReturn(facet,hue,n,v,shadowing);
    let peak=max(light.r,max(light.g,light.b));
    let flash=smoothstep(.39,1.15,peak);
    let reflected=light*mix(.24+1.08*hue,vec3f(2.3),flash);
    let opacity=cover*mix(.12,.89,smoothstep(.06,.56,peak));
    *diffuse*=1.-opacity;
    *shine=*shine*(1.-opacity)+reflected*cover*(.74+.96*amount);
}
