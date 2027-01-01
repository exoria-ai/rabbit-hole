diagnostic(off, derivative_uniformity);
struct Scalar_key_std140_0
{
    @align(16) value_0 : u32,
};

@binding(0) @group(0) var<uniform> io_key_0 : Scalar_key_std140_0;
@binding(16) @group(0) var io_dst_0 : texture_storage_2d<rgba8unorm, write>;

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

fn cloud_0( t_1 : vec2<f32>,  key_2 : u32) -> vec4<f32>
{
    var _S3 : vec4<f32> = lattice_0(t_1 + vec2<f32>(2048.0f), key_2, vec2<i32>(i32(4096)));
    return _S3;
}

fn atom_0( p_0 : vec2<f32>,  spacing_0 : f32,  radius_0 : f32,  rate_0 : f32,  key_3 : u32) -> f32
{
    var _S4 : vec2<f32> = vec2<f32>(spacing_0);
    var t_2 : vec2<f32> = p_0 / _S4;
    var _S5 : vec2<i32> = vec2<i32>(floor(t_2));
    var _S6 : vec2<f32> = fract(t_2);
    var j_0 : i32 = i32(-1);
    var m_out_0 : f32 = 0.0f;
    loop
    {
        if((j_0 <= i32(1)))
        {
        }
        else
        {
            break;
        }
        var i_0 : i32 = i32(-1);
        var m_out_1 : f32 = m_out_0;
        loop
        {
            if((i_0 <= i32(1)))
            {
            }
            else
            {
                break;
            }
            var cell_0 : vec2<i32> = vec2<i32>(i_0, j_0);
            var _S7 : vec2<i32> = _S5 + cell_0;
            var pos_0 : vec4<f32> = rnd_0(_S7, key_3);
            if(((pos_0.w) > rate_0))
            {
                i_0 = i_0 + i32(1);
                continue;
            }
            var r_0 : vec4<f32> = rnd_0(_S7, key_3 + u32(11));
            var q_0 : vec2<f32> = (_S6 - pos_0.xy - vec2<f32>(cell_0)) * _S4;
            var tilt_0 : vec2<f32> = normalize(r_0.xy - vec2<f32>(0.50001001358032227f));
            var _S8 : f32 = pos_0.z;
            var size_0 : f32 = radius_0 * (0.5899999737739563f + 0.99000000953674316f * _S8 * _S8);
            var d_0 : vec2<f32> = vec2<f32>(dot(q_0, tilt_0), dot(q_0, vec2<f32>(- tilt_0.y, tilt_0.x))) / vec2<f32>(size_0, size_0 * (0.57999998331069946f + 0.43000000715255737f * r_0.z));
            var z_0 : f32 = dot(d_0, d_0);
            m_out_1 = m_out_1 + (0.43999999761581421f + 0.85000002384185791f * r_0.w) * exp(-0.54000002145767212f * z_0 * (0.68000000715255737f + 0.20000000298023224f * _S8 + min(z_0, 6.0f) * 0.10999999940395355f * r_0.x));
            i_0 = i_0 + i32(1);
        }
        j_0 = j_0 + i32(1);
        m_out_0 = m_out_1;
    }
    return m_out_0;
}

fn fieldSize_0() -> vec2<f32>
{
    var w_0 : u32;
    var h_0 : u32;
    {var dim = textureDimensions((io_dst_0));((w_0)) = dim.x;((h_0)) = dim.y;};
    return vec2<f32>(f32(w_0), f32(h_0));
}

fn fieldUV_0( _S9 : vec2<u32>) -> vec2<f32>
{
    return (vec2<f32>(_S9) + vec2<f32>(0.5f)) / fieldSize_0();
}

@compute
@workgroup_size(8, 8, 1)
fn main(@builtin(global_invocation_id) rawId_0 : vec3<u32>)
{
    var key_4 : u32 = io_key_0.value_0;
    var i_1 : vec2<u32> = rawId_0.xy;
    var _S10 : vec2<f32> = fieldUV_0(i_1);
    var p_1 : vec2<f32> = vec2<f32>((_S10.x - 0.5f) * 368.0f, 101.0f - _S10.y * 244.0f);
    var across_0 : vec4<f32> = cloud_0(p_1 * vec2<f32>(0.079000003635883331f), u32(431) + io_key_0.value_0);
    var patch_0 : vec4<f32> = cloud_0(p_1 * vec2<f32>(0.43000000715255737f), u32(208) + key_4);
    var small_0 : vec4<f32> = cloud_0(p_1 * vec2<f32>(1.7599999904632568f), u32(33) + key_4);
    var fleck_0 : vec4<f32> = cloud_0(p_1 * vec2<f32>(4.6999998092651367f), u32(473) + key_4);
    var dot0_0 : vec4<f32> = rnd_0(vec2<i32>(i_1), u32(421) + key_4) - vec4<f32>(0.5f);
    var r_1 : vec2<f32> = p_1 + vec2<f32>(0.28999999165534973f) * patch_0.zw + vec2<f32>(0.10100000351667404f) * small_0.xy + vec2<f32>(0.078000001609325409f) * fleck_0.zw + vec2<f32>(0.032999999821186066f) * dot0_0.xy;
    var _S11 : f32 = across_0.z;
    var implanted_0 : f32 = clamp(0.46000000834465027f + 0.70999997854232788f * across_0.x + 0.43000000715255737f * patch_0.x + 0.2199999988079071f * _S11, 0.094999998807907104f, 0.97000002861022949f);
    textureStore((io_dst_0), (i_1), (vec4<f32>((0.19099999964237213f * atom_0(r_1, 0.83700001239776611f, 0.11400000005960464f, implanted_0, u32(11) + key_4) + 0.22400000691413879f * atom_0(r_1, 1.9299999475479126f, 0.2370000034570694f, 0.76999998092651367f * implanted_0, u32(72) + key_4) + 0.18299999833106995f * atom_0(r_1, 4.119999885559082f, 0.47600001096725464f, 0.52999997138977051f * implanted_0, u32(97) + key_4) + 0.62999999523162842f * atom_0(r_1, 9.8999996185302734f, 0.57499998807907104f, 0.21600000560283661f * implanted_0, u32(132) + key_4)) * saturate(0.88999998569488525f + 0.33000001311302185f * fleck_0.z + 0.23999999463558197f * small_0.w + 0.2800000011920929f * dot0_0.x), 0.5f + 0.14000000059604645f * _S11 + 0.30000001192092896f * patch_0.y + 0.36000001430511475f * small_0.x + 0.20999999344348907f * fleck_0.w, 0.5f + 0.37000000476837158f * across_0.w + 0.31000000238418579f * patch_0.z + 0.18000000715255737f * small_0.y + 0.10000000149011612f * fleck_0.x, 0.5f + 0.27000001072883606f * small_0.z + 0.50999999046325684f * fleck_0.y + 0.14000000059604645f * dot0_0.w)));
    return;
}

