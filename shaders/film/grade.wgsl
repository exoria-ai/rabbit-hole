diagnostic(off, derivative_uniformity);
struct Film {
    axis:array<vec4f,4>, light:array<vec4f,8>, layout0:vec4f, jitter:vec4f,
    cameraFilm:vec4f, material:vec4f, processing:vec4f,
};
@binding(0) @group(0) var<uniform> io_f_0 : Film;
@binding(16) @group(0) var io_src_0 : texture_2d<f32>;

@binding(41) @group(0) var linear2D_0 : sampler;

@binding(19) @group(0) var io_veil_0 : texture_2d<f32>;

@binding(17) @group(0) var io_dest_0 : texture_storage_2d<rgba8unorm, write>;

const disk_0 : array<vec2<f32>, i32(16)> = array<vec2<f32>, i32(16)>( vec2<f32>(0.17700000107288361f, 0.0f), vec2<f32>(-0.22599999606609344f, 0.2070000022649765f), vec2<f32>(0.034000001847743988f, -0.39300000667572021f), vec2<f32>(0.28499999642372131f, 0.37099999189376831f), vec2<f32>(-0.5220000147819519f, -0.092000000178813934f), vec2<f32>(0.49399998784065247f, -0.31400001049041748f), vec2<f32>(-0.16599999368190765f, 0.61599999666213989f), vec2<f32>(-0.31099998950958252f, -0.60000002384185791f), vec2<f32>(0.66699999570846558f, 0.24400000274181366f), vec2<f32>(-0.68000000715255737f, 0.2800000011920929f), vec2<f32>(0.36899998784065247f, -0.70300000905990601f), vec2<f32>(0.27000001072883606f, 0.81699997186660767f), vec2<f32>(-0.75900000333786011f, -0.42399999499320984f), vec2<f32>(0.91600000858306885f, -0.16300000250339508f), vec2<f32>(-0.54900002479553223f, 0.74699997901916504f), vec2<f32>(-0.12999999523162842f, -0.94700002670288086f) );
fn hash31_0( x_0 : vec3<f32>) -> f32
{
    var _S1 : vec3<f32> = fract(x_0 * vec3<f32>(0.1031000018119812f, 0.10300000011920929f, 0.097300000488758087f));
    var _S2 : vec3<f32> = _S1 + vec3<f32>(dot(_S1, _S1.yzx + vec3<f32>(33.330001831054688f)));
    return fract((_S2.x + _S2.y) * _S2.z);
}

fn raise_0( c_0 : vec3<f32>,  e_0 : f32) -> vec3<f32>
{
    return pow(max(c_0, vec3<f32>(0.0f)), vec3<f32>(e_0));
}

fn choose_0( a_0 : vec3<f32>,  b_0 : vec3<f32>,  w_0 : vec3<bool>) -> vec3<f32>
{
    var _S3 : f32;
    if(w_0.x)
    {
        _S3 = b_0.x;
    }
    else
    {
        _S3 = a_0.x;
    }
    var _S4 : f32;
    if(w_0.y)
    {
        _S4 = b_0.y;
    }
    else
    {
        _S4 = a_0.y;
    }
    var _S5 : f32;
    if(w_0.z)
    {
        _S5 = b_0.z;
    }
    else
    {
        _S5 = a_0.z;
    }
    return vec3<f32>(_S3, _S4, _S5);
}

fn film_0( x_1 : vec3<f32>) -> vec3<f32>
{
    var _S6 : vec3<f32> = vec3<f32>(0.3449999988079071f);
    var y_0 : vec3<f32> = min(x_1, vec3<f32>(0.65499997138977051f)) + _S6 * (vec3<f32>(1.0f) - exp(- max(x_1 - vec3<f32>(0.65499997138977051f), vec3<f32>(0.0f)) / _S6));
    return choose_0(vec3<f32>(1.0549999475479126f) * raise_0(y_0, 0.4166666567325592f) - vec3<f32>(0.054999999701976776f), vec3<f32>(12.920000076293945f) * y_0, (y_0 < vec3<f32>(0.0031308000907301903f)));
}

fn photographicY_0( x_2 : vec3<f32>) -> f32
{
    return dot(x_2, vec3<f32>(0.2125999927520752f, 0.71520000696182251f, 0.072200000286102295f));
}

fn encodeSRGB_0( c_1 : vec3<f32>) -> vec3<f32>
{
    var _S7 : vec3<f32> = max(c_1, vec3<f32>(0.0f));
    return choose_0(vec3<f32>(1.0549999475479126f) * raise_0(_S7, 0.4166666567325592f) - vec3<f32>(0.054999999701976776f), vec3<f32>(12.920000076293945f) * _S7, (_S7 < vec3<f32>(0.0031308000907301903f)));
}

fn captureCurve_0( x_3 : vec3<f32>) -> vec3<f32>
{
    var y_1 : f32 = photographicY_0(x_3);
    var _S8 : f32 = x_3.x;
    var _S9 : f32 = x_3.y;
    var _S10 : f32 = x_3.z;
    var m_out_0 : vec3<f32> = x_3 * vec3<f32>(pow(max(0.0074999998323619366f, y_1) / 0.25600001215934753f, mix(0.15999999642372131f, 0.064999997615814209f, smoothstep(0.6600000262260437f, 1.6499999761581421f, (max(_S8, max(_S9, _S10)) - min(_S8, min(_S9, _S10))) / max(y_1, 0.0030000000260770321f)))));
    var _S11 : f32 = max(photographicY_0(m_out_0), 9.9999997473787516e-06f);
    var _S12 : f32 = max(0.0f, _S11 - 0.46700000762939453f);
    var m_out_1 : vec3<f32> = m_out_0 * vec3<f32>((1.0f - 0.0030000000260770321f / (_S11 + 0.0030000000260770321f))) * vec3<f32>(((min(_S11, 0.46700000762939453f) + _S12 / (1.0f + 1.9099999666213989f * _S12)) / _S11));
    var _S13 : vec3<f32> = max(vec3<f32>(0.0f), m_out_1 - vec3<f32>(0.59200000762939453f));
    return encodeSRGB_0(min(m_out_1, vec3<f32>(0.59200000762939453f)) + _S13 / (vec3<f32>(1.0f) + _S13 * vec3<f32>(2.2100000381469727f)));
}

fn noise3_0( p_0 : vec3<f32>) -> f32
{
    var _S14 : vec3<f32> = floor(p_0);
    var i_0 : vec3<f32> = _S14;
    var f_0 : vec3<f32> = fract(p_0);
    var f_1 : vec3<f32> = f_0 * f_0 * (vec3<f32>(3.0f) - vec3<f32>(2.0f) * f_0);
    const _S15 : vec3<f32> = vec3<f32>(1.0f, 0.0f, 0.0f);
    const _S16 : vec3<f32> = vec3<f32>(0.0f, 1.0f, 0.0f);
    const _S17 : vec3<f32> = vec3<f32>(1.0f, 1.0f, 0.0f);
    var a_1 : vec4<f32> = vec4<f32>(hash31_0(_S14), hash31_0(_S14 + _S15), hash31_0(_S14 + _S16), hash31_0(_S14 + _S17));
    i_0[i32(2)] = i_0[i32(2)] + 1.0f;
    var a_2 : vec4<f32> = mix(a_1, vec4<f32>(hash31_0(i_0), hash31_0(i_0 + _S15), hash31_0(i_0 + _S16), hash31_0(i_0 + _S17)), vec4<f32>(f_1.z));
    var _S18 : f32 = f_1.x;
    return mix(mix(a_2.x, a_2.y, _S18), mix(a_2.z, a_2.w, _S18), f_1.y);
}

fn response_0( _S19 : vec2<u32>,  _S20 : texture_2d<f32>,  _S21 : texture_2d<f32>) -> vec3<f32>
{
    var _S22 : vec2<i32> = vec2<i32>(_S19);
    var _S23 : vec3<i32> = vec3<i32>(_S22, i32(0));
    var col_0 : vec3<f32> = (textureLoad((_S20), ((_S23)).xy, ((_S23)).z)).xyz;
    var _S24 : vec2<f32> = vec2<f32>(_S19);
    var uv_0 : vec2<f32> = (_S24 + vec2<f32>(0.5f)) / io_f_0.layout0.xy;
    var _S25 : vec3<f32> = vec3<f32>(vec3<i32>(i32(0)));
    var glow_0 : vec3<f32>;
    if(((io_f_0.processing.z) > 0.0f))
    {
        var _S26 : vec2<f32> = vec2<f32>(io_f_0.layout0.y / io_f_0.layout0.x, 1.0f) * vec2<f32>(0.012799999676644802f);
        var _S27 : vec3<f32> = vec3<f32>(0.31999999284744263f) * (textureSampleLevel((_S21), (linear2D_0), (uv_0), (0.0f))).xyz;
        var i_1 : u32 = u32(0);
        glow_0 = _S27;
        loop
        {
            if((i_1 < u32(8)))
            {
            }
            else
            {
                break;
            }
            var glow_1 : vec3<f32> = glow_0 + vec3<f32>(0.085000000894069672f) * (textureSampleLevel((_S21), (linear2D_0), (uv_0 + _S26 * disk_0[u32(8) + i_1]), (0.0f))).xyz;
            i_1 = i_1 + u32(1);
            glow_0 = glow_1;
        }
    }
    else
    {
        glow_0 = _S25;
    }
    var Y_0 : f32 = photographicY_0(col_0);
    var detail_0 : f32;
    if(((io_f_0.processing.y) > 0.0010000000474974513f))
    {
        var j_0 : i32 = i32(0);
        detail_0 = 0.0f;
        loop
        {
            if((j_0 < i32(4)))
            {
            }
            else
            {
                break;
            }
            var off_0 : vec2<i32>;
            if(j_0 == i32(0))
            {
                off_0 = vec2<i32>(i32(1), i32(0));
            }
            else
            {
                if(j_0 == i32(1))
                {
                    off_0 = vec2<i32>(i32(-1), i32(0));
                }
                else
                {
                    if(j_0 == i32(2))
                    {
                        off_0 = vec2<i32>(i32(0), i32(-1));
                    }
                    else
                    {
                        off_0 = vec2<i32>(i32(0), i32(1));
                    }
                }
            }
            var _S28 : vec3<i32> = vec3<i32>(vec2<i32>(vec2<u32>(clamp(_S22 + off_0, vec2<i32>(i32(0)), vec2<i32>(io_f_0.layout0.xy) - vec2<i32>(i32(1))))), i32(0));
            var low_0 : f32 = detail_0 + photographicY_0((textureLoad((_S20), ((_S28)).xy, ((_S28)).z)).xyz) * 0.25f;
            j_0 = j_0 + i32(1);
            detail_0 = low_0;
        }
        detail_0 = 0.43000000715255737f * io_f_0.processing.y * tanh((Y_0 - detail_0) / (0.024000000208616257f + Y_0 + detail_0) * 1.6499999761581421f) * (0.15999999642372131f + 0.8399999737739563f * smoothstep(0.008999999612569809f, 0.090000003576278687f, Y_0));
    }
    else
    {
        detail_0 = 0.0f;
    }
    var c_2 : vec3<f32> = captureCurve_0(max(vec3<f32>(0.0f), mix(col_0, glow_0, vec3<f32>((0.021500000730156898f * io_f_0.processing.z))) * vec3<f32>((io_f_0.layout0.w * (1.0f + detail_0)))));
    return c_2 + vec3<f32>(((0.79000002145767212f - 0.2800000011920929f * c_2.y) * (0.00559999980032444f * (hash31_0(vec3<f32>(_S24, 11.463000297546387f)) - hash31_0(vec3<f32>(_S24, 34.909999847412109f))) + 0.008999999612569809f * (noise3_0(vec3<f32>(_S24 * vec2<f32>(0.61000001430511475f), 88.125f)) - 0.5f))));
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
    var _S29 : vec3<i32> = vec3<i32>(vec2<i32>(p_1), i32(0));
    var m_out_2 : vec3<f32> = film_0(max(vec3<f32>(0.0f), (textureLoad((io_src_0), ((_S29)).xy, ((_S29)).z)).xyz * vec3<f32>(io_f_0.layout0.w))) + vec3<f32>(((hash31_0(vec3<f32>(vec2<f32>(p_1), 17.0f)) - 0.5f) * 0.0040000001899898052f));
    var m_out_3 : vec3<f32>;
    if(((io_f_0.cameraFilm.x) > 0.0f))
    {
        m_out_3 = mix(m_out_2, response_0(p_1, io_src_0, io_veil_0), vec3<f32>(saturate(io_f_0.cameraFilm.x)));
    }
    else
    {
        m_out_3 = m_out_2;
    }
    textureStore((io_dest_0), (p_1), (vec4<f32>(m_out_3, 1.0f)));
    return;
}
