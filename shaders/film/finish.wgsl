diagnostic(off, derivative_uniformity);
struct Film {
    axis:array<vec4f,4>, light:array<vec4f,8>, layout0:vec4f, jitter:vec4f,
    cameraFilm:vec4f, material:vec4f, processing:vec4f,
};
@binding(0) @group(0) var<uniform> io_f_0 : Film;
@binding(17) @group(0) var io_s_0 : texture_2d<f32>;

@binding(16) @group(0) var io_d_0 : texture_2d<f32>;

@binding(18) @group(0) var io_dest_0 : texture_storage_2d<rgba16float, write>;

fn hash31_0( x_0 : vec3<f32>) -> f32
{
    var _S1 : vec3<f32> = fract(x_0 * vec3<f32>(0.1031000018119812f, 0.10300000011920929f, 0.097300000488758087f));
    var _S2 : vec3<f32> = _S1 + vec3<f32>(dot(_S1, _S1.yzx + vec3<f32>(33.330001831054688f)));
    return fract((_S2.x + _S2.y) * _S2.z);
}

fn noise3_0( p_0 : vec3<f32>) -> f32
{
    var _S3 : vec3<f32> = floor(p_0);
    var i_0 : vec3<f32> = _S3;
    var f_0 : vec3<f32> = fract(p_0);
    var f_1 : vec3<f32> = f_0 * f_0 * (vec3<f32>(3.0f) - vec3<f32>(2.0f) * f_0);
    const _S4 : vec3<f32> = vec3<f32>(1.0f, 0.0f, 0.0f);
    const _S5 : vec3<f32> = vec3<f32>(0.0f, 1.0f, 0.0f);
    const _S6 : vec3<f32> = vec3<f32>(1.0f, 1.0f, 0.0f);
    var a_0 : vec4<f32> = vec4<f32>(hash31_0(_S3), hash31_0(_S3 + _S4), hash31_0(_S3 + _S5), hash31_0(_S3 + _S6));
    i_0[i32(2)] = i_0[i32(2)] + 1.0f;
    var a_1 : vec4<f32> = mix(a_0, vec4<f32>(hash31_0(i_0), hash31_0(i_0 + _S4), hash31_0(i_0 + _S5), hash31_0(i_0 + _S6)), vec4<f32>(f_1.z));
    var _S7 : f32 = f_1.x;
    return mix(mix(a_1.x, a_1.y, _S7), mix(a_1.z, a_1.w, _S7), f_1.y);
}

fn sq_0( x_1 : f32) -> f32
{
    return x_1 * x_1;
}

fn gauss_0( x_2 : f32,  radius_0 : f32) -> f32
{
    return exp(-0.5f * sq_0(x_2 / radius_0));
}

fn backplate_0( _S8 : vec2<f32>) -> vec3<f32>
{
    var paper_0 : f32 = io_f_0.cameraFilm.y;
    var q_0 : vec2<f32> = _S8 - vec2<f32>(0.49000000953674316f + 0.12999999523162842f * dot(io_f_0.light[2].xyz, io_f_0.axis[0].xyz), 0.76999998092651367f);
    var roll_0 : f32 = exp(- dot(q_0, q_0) * 2.4300000667572021f);
    var dark_0 : f32 = 1.0f - smoothstep(0.039999999105930328f, 0.16300000250339508f, paper_0);
    var grain_0 : f32 = noise3_0(vec3<f32>(_S8 * vec2<f32>(19.200000762939453f), 0.81000000238418579f)) - 0.5f;
    var colour_0 : vec3<f32> = mix(vec3<f32>(1.0329999923706055f, 0.98500001430511475f, 0.98900002241134644f), vec3<f32>(0.95399999618530273f, 0.99099999666213989f, 1.0f), vec3<f32>(dark_0)) * vec3<f32>(paper_0) * vec3<f32>((mix(0.95999997854232788f + 0.2199999988079071f * roll_0, 0.47499999403953552f + 1.1100000143051147f * roll_0, dark_0) + 0.024000000208616257f * grain_0));
    var colour_1 : vec3<f32>;
    if(((io_f_0.jitter.w) > 0.0f))
    {
        colour_1 = mix(colour_0, vec3<f32>((paper_0 * (0.23000000417232513f + 0.12999999523162842f * roll_0 + 0.020999999716877937f * grain_0 + 2.4800000190734863f * (gauss_0(_S8.x - 0.70999997854232788f, 0.34000000357627869f) * gauss_0(_S8.y - 0.62999999523162842f, 0.51999998092651367f))))) * vec3<f32>(0.84200000762939453f, 1.0f, 1.128000020980835f), vec3<f32>(0.74500000476837158f));
    }
    else
    {
        colour_1 = colour_0;
    }
    return colour_1;
}

@compute
@workgroup_size(8, 8, 1)
fn main(@builtin(global_invocation_id) rawId_0 : vec3<u32>)
{
    var p_1 : vec2<u32> = rawId_0.xy;
    if((any(((p_1 >= vec2<u32>(io_f_0.layout0.xy))))))
    {
        return;
    }
    var _S9 : vec3<i32> = vec3<i32>(vec2<i32>(p_1), i32(0));
    var spec_0 : vec4<f32> = (textureLoad((io_s_0), ((_S9)).xy, ((_S9)).z));
    var _S10 : f32 = select(spec_0.w, 1.0f, spec_0.w < 0.0f);
    textureStore((io_dest_0), (p_1), (vec4<f32>(max(vec3<f32>(0.0f), mix(backplate_0((vec2<f32>(p_1) + vec2<f32>(0.5f)) / io_f_0.layout0.xy), (textureLoad((io_d_0), ((_S9)).xy, ((_S9)).z)).xyz * vec3<f32>(_S10) + spec_0.xyz, vec3<f32>(step(0.0010000000474974513f, _S10)))), 1.0f - min(0.0f, spec_0.w))));
    return;
}
