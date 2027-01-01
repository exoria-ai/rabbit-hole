diagnostic(off, derivative_uniformity);
struct Scalar_seed_std140_0
{
    @align(16) value_0 : u32,
};

@binding(0) @group(0) var<uniform> io_seed_0 : Scalar_seed_std140_0;
@binding(16) @group(0) var io_m_out_0 : texture_storage_2d<rgba16float, write>;

fn rnd_0( c_0 : vec2<i32>,  key_0 : u32) -> vec4<f32>
{
    var x_0 : vec4<u32> = vec4<u32>(u32(c_0.x)) * vec4<u32>(u32(1202488059), u32(1998982865), u32(2273952285), u32(2234473165)) + vec4<u32>(u32(c_0.y)) * vec4<u32>(u32(2654435761), u32(1869186003), u32(960593883), u32(2135587861)) + vec4<u32>(key_0) * vec4<u32>(u32(1547463607), u32(582861761), u32(355675165), u32(1164436275));
    var _S1 : vec4<u32> = vec4<u32>(u32(16));
    var x_1 : vec4<u32> = ((x_0 ^ (((x_0 >> (_S1)))))) * vec4<u32>(u32(2146121005));
    var x_2 : vec4<u32> = ((x_1 ^ (((x_1 >> (vec4<u32>(u32(15)))))))) * vec4<u32>(u32(2221713035));
    return vec4<f32>((((x_2 ^ (((x_2 >> (_S1)))))) >> (vec4<u32>(u32(8))))) * vec4<f32>(5.9604644775390625e-08f);
}

fn lattice_0( t_0 : vec2<f32>,  key_1 : u32,  period_0 : vec2<i32>) -> vec4<f32>
{
    var u_0 : vec2<f32> = fract(t_0);
    var u_1 : vec2<f32> = u_0 * u_0 * (vec2<f32>(3.0f) - vec2<f32>(2.0f) * u_0);
    var a_0 : vec2<i32> = (vec2<i32>(floor(t_0)) + period_0 * vec2<i32>(i32(4))) % period_0;
    var b_0 : vec2<i32> = (a_0 + vec2<i32>(i32(1))) % period_0;
    var _S2 : vec4<f32> = vec4<f32>(u_1.x);
    return mix(mix(rnd_0(a_0, key_1), rnd_0(vec2<i32>(b_0.x, a_0.y), key_1), _S2), mix(rnd_0(vec2<i32>(a_0.x, b_0.y), key_1), rnd_0(b_0, key_1), _S2), vec4<f32>(u_1.y)) - vec4<f32>(0.5f);
}

fn tileNoise_0( uv_0 : vec2<f32>,  n_0 : i32,  key_2 : u32) -> vec4<f32>
{
    var _S3 : vec4<f32> = lattice_0(uv_0 * vec2<f32>(f32(n_0)), key_2, vec2<i32>(n_0));
    return _S3;
}

fn sq_0( x_3 : f32) -> f32
{
    return x_3 * x_3;
}

fn gauss_0( x_4 : f32,  radius_0 : f32) -> f32
{
    return exp(-0.5f * sq_0(x_4 / radius_0));
}

fn fieldSize_0() -> vec2<f32>
{
    var w_0 : u32;
    var h_0 : u32;
    {var dim = textureDimensions((io_m_out_0));((w_0)) = dim.x;((h_0)) = dim.y;};
    return vec2<f32>(f32(w_0), f32(h_0));
}

fn fieldUV_0( _S4 : vec2<u32>) -> vec2<f32>
{
    return (vec2<f32>(_S4) + vec2<f32>(0.5f)) / fieldSize_0();
}

@compute
@workgroup_size(8, 8, 1)
fn main(@builtin(global_invocation_id) rawId_0 : vec3<u32>)
{
    var seed_0 : u32 = io_seed_0.value_0;
    var i_0 : vec2<u32> = rawId_0.xy;
    var _S5 : vec2<f32> = fieldUV_0(i_0);
    var _S6 : vec4<f32> = tileNoise_0(_S5, i32(144), io_seed_0.value_0);
    var _S7 : vec2<f32> = vec2<f32>(0.028999999165534973f) * _S6.xy;
    var _S8 : vec4<f32> = tileNoise_0(_S5, i32(361), seed_0 + u32(4));
    var _S9 : vec2<f32> = _S5 + (_S7 + vec2<f32>(0.013000000268220901f) * _S8.zw) / vec2<f32>(27.0f);
    var occl_0 : f32 = 0.0f;
    var k_0 : i32 = i32(0);
    var h_1 : f32 = 0.0f;
    loop
    {
        if((k_0 < i32(3)))
        {
        }
        else
        {
            break;
        }
        var _S10 : bool = k_0 == i32(2);
        var count_0 : i32;
        if(_S10)
        {
            count_0 = i32(22);
        }
        else
        {
            if(bool(k_0))
            {
                count_0 = i32(31);
            }
            else
            {
                count_0 = i32(37);
            }
        }
        var _S11 : f32 = f32(count_0);
        var uv_1 : vec2<f32> = _S9 * vec2<f32>(_S11);
        var _S12 : vec2<i32> = vec2<i32>(floor(uv_1));
        var _S13 : vec2<f32> = fract(uv_1);
        var y_0 : i32 = i32(-1);
        loop
        {
            if((y_0 < i32(2)))
            {
            }
            else
            {
                break;
            }
            var occl_1 : f32 = occl_0;
            var x_5 : i32 = i32(-1);
            var h_2 : f32 = h_1;
            loop
            {
                if((x_5 < i32(2)))
                {
                }
                else
                {
                    break;
                }
                var offset_0 : vec2<i32> = vec2<i32>(x_5, y_0);
                var id_0 : vec2<i32> = (_S12 + offset_0 + vec2<i32>(count_0)) % vec2<i32>(count_0);
                var a_1 : vec4<f32> = rnd_0(id_0, seed_0 + u32(133) * u32(k_0));
                var d_0 : vec2<f32> = (_S13 - vec2<f32>(offset_0) - a_1.xy) * vec2<f32>((27.0f / _S11));
                var _S14 : f32 = dot(d_0, d_0);
                var _S15 : f32;
                if(_S10)
                {
                    _S15 = 1.0f;
                }
                else
                {
                    _S15 = 0.2199999988079071f;
                }
                if((_S14 > _S15))
                {
                    x_5 = x_5 + i32(1);
                    continue;
                }
                var m_0 : vec4<f32> = rnd_0(id_0, seed_0 + u32(791) * u32(k_0 + i32(1)));
                var radius_1 : f32;
                if(_S10)
                {
                    radius_1 = 0.085000000894069672f + 0.10499999672174454f * sq_0(a_1.z);
                }
                else
                {
                    radius_1 = 0.032000001519918442f + 0.074000000953674316f * sq_0(a_1.z) + 0.014999999664723873f * (m_0.x - 0.5f);
                }
                var skew_0 : f32 = dot(d_0, normalize(m_0.yz - vec2<f32>(0.50001001358032227f))) / radius_1;
                var rho_0 : f32 = sqrt(_S14 / sq_0(radius_1) + sq_0(skew_0) * (0.25999999046325684f + m_0.w) + 0.0030000000260770321f);
                var profile_0 : f32 = 0.95999997854232788f * rho_0 + 0.11999999731779099f * skew_0;
                var recess_0 : f32 = gauss_0(profile_0, 1.0f);
                var _S16 : f32 = (-0.8399999737739563f * recess_0 - 0.15000000596046448f * gauss_0(profile_0, 0.35499998927116394f) + 0.19300000369548798f * gauss_0(rho_0 - 2.0799999237060547f, 0.60399997234344482f)) * radius_1 * (0.38999998569488525f + 0.63999998569488525f * a_1.w);
                var _S17 : f32;
                if(_S10)
                {
                    _S17 = 0.51999998092651367f;
                }
                else
                {
                    _S17 = 1.0f;
                }
                var h_3 : f32 = h_2 + _S16 * _S17;
                var _S18 : f32;
                if(_S10)
                {
                    _S18 = 0.62000000476837158f;
                }
                else
                {
                    _S18 = 1.0f;
                }
                occl_1 = max(occl_1, recess_0 * _S18);
                h_2 = h_3;
                x_5 = x_5 + i32(1);
            }
            var y_1 : i32 = y_0 + i32(1);
            occl_0 = occl_1;
            y_0 = y_1;
            h_1 = h_2;
        }
        k_0 = k_0 + i32(1);
    }
    textureStore((io_m_out_0), (i_0), (vec4<f32>(h_1, 0.5f + h_1 / 0.25999999046325684f, occl_0, 1.0f)));
    return;
}

