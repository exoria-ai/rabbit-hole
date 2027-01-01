diagnostic(off, derivative_uniformity);
struct Scalar_axis_std140_0
{
    @align(16) value_0 : u32,
};

@binding(1) @group(0) var<uniform> io_axis_0 : Scalar_axis_std140_0;
struct Film {
    axis:array<vec4f,4>, light:array<vec4f,8>, layout0:vec4f, jitter:vec4f,
    cameraFilm:vec4f, material:vec4f, processing:vec4f,
};
@binding(0) @group(0) var<uniform> io_f_0 : Film;
@binding(16) @group(0) var io_src_0 : texture_2d<f32>;

@binding(17) @group(0) var io_m_out_0 : texture_storage_2d<rgba16float, write>;

@binding(41) @group(0) var linear2D_0 : sampler;

const offsetMM_0 : array<f32, i32(9)> = array<f32, i32(9)>( 0.0f, 0.093000002205371857f, 0.2199999988079071f, 0.44999998807907104f, 0.81000000238418579f, 1.3400000333786011f, 2.0799999237060547f, 3.1600000858306885f, 5.0999999046325684f );
const dermisWeight_0 : array<vec3<f32>, i32(9)> = array<vec3<f32>, i32(9)>( vec3<f32>(0.12950700521469116f, 0.24977199733257294f, 0.30784898996353149f), vec3<f32>(0.1014380007982254f, 0.18701000511646271f, 0.21690100431442261f), vec3<f32>(0.070334002375602722f, 0.097859002649784088f, 0.086171001195907593f), vec3<f32>(0.069536000490188599f, 0.04970100149512291f, 0.030530000105500221f), vec3<f32>(0.068492002785205841f, 0.021646000444889069f, 0.0078809997066855431f), vec3<f32>(0.059367001056671143f, 0.010405999608337879f, 0.0027940000873059034f), vec3<f32>(0.040559999644756317f, 0.0054640001617372036f, 0.0011909999884665012f), vec3<f32>(0.019378000870347023f, 0.0023380001075565815f, 0.00046999999904073775f), vec3<f32>(0.0061409999616444111f, 0.00069000001531094313f, 0.00013800000306218863f) );
@compute
@workgroup_size(8, 8, 1)
fn main(@builtin(global_invocation_id) rawId_0 : vec3<u32>)
{
    var axis_0 : u32 = io_axis_0.value_0;
    var p_0 : vec2<u32> = rawId_0.xy;
    if((any(((p_0 >= vec2<u32>(io_f_0.layout0.xy))))))
    {
        return;
    }
    var _S1 : vec3<i32> = vec3<i32>(vec2<i32>(p_0), i32(0));
    var mid_0 : vec4<f32> = (textureLoad((io_src_0), ((_S1)).xy, ((_S1)).z));
    var _S2 : f32 = mid_0.w;
    var _S3 : f32 = abs(_S2);
    var _S4 : bool;
    if((_S3 < 0.5f))
    {
        _S4 = true;
    }
    else
    {
        _S4 = ((io_f_0.material.x) < 0.0020000000949949026f);
    }
    if(_S4)
    {
        textureStore((io_m_out_0), (p_0), (mid_0));
        return;
    }
    var _S5 : vec2<f32> = (vec2<f32>(p_0) + vec2<f32>(0.5f)) / io_f_0.layout0.xy;
    var _S6 : vec2<f32>;
    if(axis_0 == u32(0))
    {
        _S6 = vec2<f32>(1.0f, 0.0f);
    }
    else
    {
        _S6 = vec2<f32>(0.0f, 1.0f);
    }
    var _S7 : vec2<f32> = _S6 * vec2<f32>(io_f_0.material.x) * vec2<f32>(io_f_0.axis[2].w) / vec2<f32>((2.0f * io_f_0.axis[1].w * _S3)) * vec2<f32>(io_f_0.layout0.y) / io_f_0.layout0.xy;
    var enamel_0 : bool = (_S2 < 0.0f);
    let warmth=io_f_0.material.w;

    var weight_0 : vec3<f32>;
    if(enamel_0)
    {
        weight_0 = vec3<f32>(0.28999999165534973f, 0.31499999761581421f, 0.34000000357627869f);
    }
    else
    {
        weight_0 = vec3<f32>(0.12950700521469116f, 0.24977199733257294f, 0.30784898996353149f);
    }
    var _S8 : vec3<f32> = mid_0.xyz * weight_0;
    var _S9 : vec3<f32>;
    if(enamel_0)
    {
        _S9 = vec3<f32>(1.3999999761581421f, 1.6499999761581421f, 1.9500000476837158f);
    }
    else
    {
        _S9 = vec3<f32>(0.85000002384185791f, 2.4800000190734863f, 4.6999998092651367f);
    }
    var a_0 : i32 = i32(1);
    var sum_0 : vec3<f32> = _S8;
    loop
    {
        var _S10 : i32;
        if(enamel_0)
        {
            _S10 = i32(6);
        }
        else
        {
            _S10 = i32(8);
        }
        if((a_0 <= _S10))
        {
        }
        else
        {
            break;
        }
        var t_0 : f32;
        if(enamel_0)
        {
            var _S11 : f32 = f32(a_0);
            t_0 = 0.087999999523162842f * _S11 * _S11;
        }
        else
        {
            t_0 = offsetMM_0[a_0];
        }
        var _S12 : vec3<f32>;
        if(enamel_0)
        {
            _S12 = exp(- _S9 * vec3<f32>(t_0)) * vec3<f32>((0.094999998807907104f + 0.059000000357627869f * f32(a_0)));
        }
        else
        {
            _S12 = dermisWeight_0[a_0];
            let squared=t_0*t_0;
            _S12*=1.+warmth*vec3f(1.42,.64,.24)*squared/(squared+.72);

        }
        var sign_0 : i32 = i32(-1);
        loop
        {
            if((sign_0 <= i32(1)))
            {
            }
            else
            {
                break;
            }
            var hit_0 : vec4<f32> = (textureSampleLevel((io_src_0), (linear2D_0), (_S5 + _S7 * vec2<f32>(t_0) * vec2<f32>(f32(sign_0))), (0.0f)));
            var _S13 : f32;
            if(enamel_0)
            {
                _S13 = 0.44999998807907104f;
            }
            else
            {
                _S13 = 1.6000000238418579f;
            }
            var _S14 : f32 = _S13 + t_0;
            var _S15 : f32;
            if(enamel_0)
            {
                _S15 = 1.6000000238418579f + 1.6499999761581421f * t_0;
            }
            else
            {
                _S15 = 3.7999999523162842f + 3.0f * t_0;
            }
            var q_0 : vec3<f32> = _S12 * vec3<f32>((1.0f - smoothstep(_S14, _S15, abs(hit_0.w - _S2))));
            var sum_1 : vec3<f32> = sum_0 + hit_0.xyz * q_0;
            var weight_1 : vec3<f32> = weight_0 + q_0;
            sign_0 = sign_0 + i32(2);
            sum_0 = sum_1;
            weight_0 = weight_1;
        }
        a_0 = a_0 + i32(1);
    }
    textureStore((io_m_out_0), (p_0), (vec4<f32>(sum_0 / weight_0, _S2)));
    return;
}
