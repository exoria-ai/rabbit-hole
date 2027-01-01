diagnostic(off, derivative_uniformity);
struct Scalar_ppm_std140_0
{
    @align(16) value_0 : f32,
};

@binding(0) @group(0) var<uniform> io_ppm_0 : Scalar_ppm_std140_0;
@binding(17) @group(0) var io_m_out_0 : texture_storage_2d<rgba8unorm, write>;

@binding(16) @group(0) var io_height_0 : texture_2d<f32>;

fn fieldSize_0() -> vec2<f32>
{
    var w_0 : u32;
    var h_0 : u32;
    {var dim = textureDimensions((io_m_out_0));((w_0)) = dim.x;((h_0)) = dim.y;};
    return vec2<f32>(f32(w_0), f32(h_0));
}

@compute
@workgroup_size(8, 8, 1)
fn main(@builtin(global_invocation_id) rawId_0 : vec3<u32>)
{
    var ppm_0 : f32 = io_ppm_0.value_0;
    var i_0 : vec2<u32> = rawId_0.xy;
    var _S1 : vec2<u32> = vec2<u32>(fieldSize_0());
    var _S2 : vec3<i32> = vec3<i32>(vec2<i32>(i_0), i32(0));
    var center_0 : vec4<f32> = (textureLoad((io_height_0), ((_S2)).xy, ((_S2)).z));
    const _S3 : vec2<u32> = vec2<u32>(u32(1), u32(0));
    var _S4 : vec2<u32> = (i_0 + _S3) % _S1;
    var _S5 : vec3<i32> = vec3<i32>(vec2<i32>(_S4), i32(0));
    var _S6 : f32 = (textureLoad((io_height_0), ((_S5)).xy, ((_S5)).z)).x;
    var _S7 : vec2<u32> = i_0 + _S1;
    var _S8 : vec2<u32> = (_S7 - _S3) % _S1;
    var _S9 : vec3<i32> = vec3<i32>(vec2<i32>(_S8), i32(0));
    var u_0 : f32 = _S6 - (textureLoad((io_height_0), ((_S9)).xy, ((_S9)).z)).x;
    const _S10 : vec2<u32> = vec2<u32>(u32(0), u32(1));
    var _S11 : vec2<u32> = (i_0 + _S10) % _S1;
    var _S12 : vec3<i32> = vec3<i32>(vec2<i32>(_S11), i32(0));
    var _S13 : f32 = (textureLoad((io_height_0), ((_S12)).xy, ((_S12)).z)).x;
    var _S14 : vec2<u32> = (_S7 - _S10) % _S1;
    var _S15 : vec3<i32> = vec3<i32>(vec2<i32>(_S14), i32(0));
    textureStore((io_m_out_0), (i_0), (vec4<f32>(vec2<f32>(0.5f) + vec2<f32>((0.25f * ppm_0)) * vec2<f32>(u_0, (_S13 - (textureLoad((io_height_0), ((_S15)).xy, ((_S15)).z)).x) * center_0.w), center_0.yz)));
    return;
}

