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

fn creaseNetwork_0( uv_1 : vec2<f32>,  n_1 : i32,  seed_0 : u32,  w_0 : f32) -> f32
{
    var _S4 : f32 = f32(n_1);
    var U_0 : vec2<f32> = uv_1 * vec2<f32>(_S4);
    var _S5 : vec2<i32> = vec2<i32>(floor(U_0));
    var _S6 : vec2<f32> = vec2<f32>(vec2<i32>(i32(0)));
    var _S7 : vec2<f32> = fract(U_0);
    var A_0 : f32 = 9.0f;
    var a_1 : vec2<f32> = _S6;
    var B_0 : f32 = 9.0f;
    var b_1 : vec2<f32> = _S6;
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
        var A_1 : f32 = A_0;
        var a_2 : vec2<f32> = a_1;
        var B_1 : f32 = B_0;
        var b_2 : vec2<f32> = b_1;
        var x_5 : i32 = i32(-1);
        loop
        {
            if((x_5 < i32(2)))
            {
            }
            else
            {
                break;
            }
            var ix_0 : vec2<i32> = vec2<i32>(x_5, y_0);
            var _S8 : vec2<i32> = vec2<i32>(n_1);
            var _S9 : vec2<i32> = (_S5 + ix_0 + _S8) % _S8;
            var l_0 : vec2<f32> = vec2<f32>(ix_0) + vec2<f32>(0.079000003635883331f) + vec2<f32>(0.84200000762939453f) * rnd_0(_S9, seed_0).xy - _S7;
            var d_0 : f32 = dot(l_0, l_0);
            if((d_0 < A_1))
            {
                var _S10 : f32 = A_1;
                var _S11 : vec2<f32> = a_2;
                A_1 = d_0;
                a_2 = l_0;
                B_1 = _S10;
                b_2 = _S11;
            }
            else
            {
                var B_2 : f32;
                var b_3 : vec2<f32>;
                if((d_0 < B_1))
                {
                    B_2 = d_0;
                    b_3 = l_0;
                }
                else
                {
                    B_2 = B_1;
                    b_3 = b_2;
                }
                B_1 = B_2;
                b_2 = b_3;
            }
            x_5 = x_5 + i32(1);
        }
        var y_1 : i32 = y_0 + i32(1);
        A_0 = A_1;
        a_1 = a_2;
        B_0 = B_1;
        b_1 = b_2;
        y_0 = y_1;
    }
    var sep_0 : vec2<f32> = a_1 - b_1;
    var _S12 : f32 = inverseSqrt(dot(sep_0, sep_0) + 9.9999997473787516e-06f);
    var wall_0 : f32 = 13.5f * (B_0 - A_0) * _S12 / _S4;
    return (0.79000002145767212f * gauss_0(wall_0, w_0) + 0.20999999344348907f * gauss_0(wall_0, 2.5099999904632568f * w_0)) * (1.1100000143051147f - 0.28999999165534973f * (abs(sep_0.x) * _S12));
}

fn skinLines_0( t_1 : vec2<f32>,  mn_0 : vec2<i32>,  w_1 : f32,  bend_0 : f32,  seed_1 : u32) -> vec2<f32>
{
    var _S13 : vec4<f32> = tileNoise_0(t_1, i32(21), seed_1);
    var a_3 : vec2<f32> = _S13.xy;
    var _S14 : vec4<f32> = tileNoise_0(t_1, i32(67), seed_1 + u32(1));
    var b_4 : vec2<f32> = _S14.xy;
    var _S15 : vec2<f32> = vec2<f32>(mn_0);
    var off_0 : f32 = abs(fract(dot(t_1, _S15) + bend_0 * (1.0499999523162842f * a_3.x + 0.41999998688697815f * b_4.x)) - 0.5f) * (27.0f / length(_S15));
    var _S16 : vec4<f32> = tileNoise_0(t_1, i32(30), seed_1 + u32(2));
    var _S17 : f32 = _S16.x;
    var _S18 : vec4<f32> = tileNoise_0(t_1, i32(84), seed_1 + u32(3));
    var deep_0 : f32 = 0.2199999988079071f + 0.77999997138977051f * smoothstep(-0.41999998688697815f, 0.36000001430511475f, _S17 + 0.55000001192092896f * _S18.y + 0.34999999403953552f * a_3.y);
    var wide_0 : f32 = w_1 * (1.0f + 0.55000001192092896f * b_4.y);
    return vec2<f32>(deep_0 * gauss_0(off_0, wide_0), deep_0 * gauss_0(off_0, 2.2999999523162842f * wide_0));
}

fn fieldSize_0() -> vec2<f32>
{
    var w_2 : u32;
    var h_0 : u32;
    {var dim = textureDimensions((io_m_out_0));((w_2)) = dim.x;((h_0)) = dim.y;};
    return vec2<f32>(f32(w_2), f32(h_0));
}

fn fieldUV_0( _S19 : vec2<u32>) -> vec2<f32>
{
    return (vec2<f32>(_S19) + vec2<f32>(0.5f)) / fieldSize_0();
}

@compute
@workgroup_size(8, 8, 1)
fn main(@builtin(global_invocation_id) rawId_0 : vec3<u32>)
{
    var seed_2 : u32 = io_seed_0.value_0;
    var i_0 : vec2<u32> = rawId_0.xy;
    var _S20 : vec2<f32> = fieldUV_0(i_0);
    var patch_0 : vec4<f32> = tileNoise_0(_S20, i32(16), io_seed_0.value_0 + u32(824));
    var lobe_0 : vec4<f32> = tileNoise_0(_S20, i32(45), seed_2 + u32(327));
    var wave_0 : vec4<f32> = tileNoise_0(_S20, i32(136), seed_2 + u32(8));
    var edge_0 : vec4<f32> = tileNoise_0(_S20, i32(309), seed_2 + u32(175));
    var micro_0 : vec4<f32> = tileNoise_0(_S20, i32(795), seed_2 + u32(174));
    var uv_2 : vec2<f32> = _S20 + (vec2<f32>(0.23499999940395355f) * patch_0.xy + vec2<f32>(0.075000002980232239f) * lobe_0.xy + vec2<f32>(0.043999999761581421f) * wave_0.xy + vec2<f32>(0.02199999988079071f) * edge_0.xy + vec2<f32>(0.008999999612569809f) * micro_0.xy) / vec2<f32>(27.0f);
    var b_5 : f32 = creaseNetwork_0(_S20 * vec2<f32>(0.37999999523162842f) + uv_2 * vec2<f32>(0.62000000476837158f), i32(83), seed_2 + u32(52), 0.02199999988079071f);
    var c_1 : f32 = creaseNetwork_0(_S20 * vec2<f32>(0.62999999523162842f) + uv_2 * vec2<f32>(0.37000000476837158f), i32(158), seed_2 + u32(143), 0.013000000268220901f);
    var k_0 : f32 = 0.75f + 0.57999998331069946f * patch_0.z + 0.47999998927116394f * wave_0.w + 0.25f * micro_0.z;
    var l1_0 : vec2<f32> = skinLines_0(_S20, vec2<i32>(i32(11), i32(37)), 0.065999999642372131f, 0.43999999761581421f, seed_2 + u32(901));
    var l2_0 : vec2<f32> = skinLines_0(_S20, vec2<i32>(i32(35), i32(-20)), 0.059999998658895493f, 0.46000000834465027f, seed_2 + u32(911));
    var l3_0 : vec2<f32> = skinLines_0(_S20, vec2<i32>(i32(43), i32(13)), 0.052000001072883606f, 0.41999998688697815f, seed_2 + u32(921));
    var l4_0 : vec2<f32> = skinLines_0(_S20, vec2<i32>(i32(17), i32(78)), 0.028000000864267349f, 0.62000000476837158f, seed_2 + u32(931));
    var l5_0 : vec2<f32> = skinLines_0(_S20, vec2<i32>(i32(71), i32(-47)), 0.027000000700354576f, 0.62000000476837158f, seed_2 + u32(941));
    var a_4 : f32 = l1_0.x + 0.92000001668930054f * l2_0.x + 0.62000000476837158f * l3_0.x;
    var thin_0 : f32 = l4_0.x + 0.85000002384185791f * l5_0.x;
    var _S21 : f32 = wave_0.z;
    var _S22 : f32 = 0.004999999888241291f * edge_0.w;
    var _S23 : f32 = 0.002199999988079071f * micro_0.w;
    var _S24 : f32 = (0.003599999938160181f * b_5 + 0.0024000001139938831f * c_1) * k_0;
    textureStore((io_m_out_0), (i_0), (vec4<f32>(0.078000001609325409f * patch_0.w + 0.078000001609325409f * lobe_0.z + 0.020999999716877937f * _S21 + _S22 + _S23 - (0.011599999852478504f * a_4 + 0.012199999764561653f * (l1_0.y + 0.92000001668930054f * l2_0.y + 0.62000000476837158f * l3_0.y) + 0.006399999838322401f * thin_0 + _S24), 0.5f + (0.019999999552965164f * _S21 + _S22 + _S23 - 0.0040000001899898052f * a_4 - 0.0030000000260770321f * thin_0 - _S24) / 0.20999999344348907f, saturate((a_4 * 0.059999998658895493f + thin_0 * 0.045000001788139343f + b_5 * 0.090000003576278687f + c_1 * 0.059999998658895493f) * (0.68000000715255737f + 0.25f * edge_0.z)), 1.0f)));
    return;
}

