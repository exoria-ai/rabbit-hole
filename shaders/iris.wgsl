fn irisField(original: vec3f, weave: vec4f, rho: f32, aperture: f32) -> vec3f {
    // rho starts at the pupil. Break up the collarette along the fibres
    // before applying the studio light, lid shadow and corneal reflection.
    let outer = f.irisOuter;
    let inner = f.irisInner;
    if (inner.w <= 0.) { return original; }
    let fold = .19 * (weave.y - .46) + .12 * (weave.w - .34);
    let edge = smoothstep(outer.w - .20, outer.w + .21, rho - fold);
    var dye = mix(inner.xyz, outer.xyz, edge);
    let rays = f.irisRays;
    if (rays.w > 0.) {
        let band = 1. - smoothstep(.025,.29,abs(rho - .43 - 1.6*fold));
        let ridge = smoothstep(.37,.84,weave.x + .33 * weave.w);
        dye = mix(dye,rays.xyz,rays.w * band * (.09 + .91 * ridge));
    }
    let dense = 1. - smoothstep(.031,.127,outer.y);
    let value = mix(weave.x, 1.285 * weave.z, dense * .64);
    let relief = .11 + .89 * pow(max(.061, 1.892 * value),1.16);
    let border = smoothstep(.79,1.055,rho + .04 * (weave.w - .34));
    let rim = .21 * outer.xyz + .016 * vec3f(1.,.91,.86);
    let pigment = mix(dye * relief,rim,border);
    return mix(original,pigment,inner.w * aperture);
}
fn studioWindow(ray:vec3f, light:vec3f, p:vec3f,
                  shadow:f32) -> vec3f {
    // Intersect the corneal reflection with the same finite emitter as skin.
    // Coordinates are in light distances. box.xy are half-width and half-height.
    let box = f.box;
    let centre = light + (lampTarget() - p) * box.z;
    let cosine = dot(ray,light);
    // Differentiate before the perspective divide. A ray parallel to the
    // diffuser would otherwise produce a bright arc along the iris.
    let hit = ray * dot(centre,light) - centre * cosine;
    let xy = vec2f(dot(hit,f.light[0].xyz),dot(hit,f.light[1].xyz))
             / max(box.xy,vec2f(.0001));
    let z = max(.001,cosine);
    let uv = xy / z;
    let corner = abs(xy) - vec2f(.94 * z);
    let edge = length(max(corner,vec2f(0.))) + min(0.,max(corner.x,corner.y)) - .06 * z;
    let aa = .024 * z + min(.38,.5 * fwidth(edge));
    let panel = (1. - smoothstep(-aa,aa,edge)) * step(.001,cosine);
    let diffuser = (.55 + .45 * exp(-1.7 * dot(uv,uv))) * (1. - .24 * smoothstep(-.21 * z,0.,edge));
    // The exposure correction makes the small, hard source more brilliant.
    let flux = f.light[5].w;
    let energy = min(155.,26. * flux * mix(.43,1.,smoothstep(.37,1.1,flux)));
    var source = f.light[5].xyz * (energy * panel * diffuser
                 * (.72 + .28 * shadow));
    return source;
}
