diagnostic(off, derivative_uniformity);
struct Film {
    axis:array<vec4f,4>, light:array<vec4f,8>, layout0:vec4f, jitter:vec4f,
    cameraFilm:vec4f, material:vec4f, processing:vec4f,
};
@binding(0) @group(0) var<uniform> io_f_0 : Film;
@binding(16) @group(0) var io_tap_0 : texture_2d<f32>;

@binding(18) @group(0) var previousSum_0 : texture_2d<f32>;

@binding(17) @group(0) var io_sum_0 : texture_storage_2d<rgba16float, write>;

@compute
@workgroup_size(8, 8, 1)
fn main(@builtin(global_invocation_id) rawId_0 : vec3<u32>)
{
    var p_0 : vec2<u32> = rawId_0.xy;
    if((any(((p_0 >= vec2<u32>(io_f_0.layout0.xy))))))
    {
        return;
    }
    var a_0 : f32 = io_f_0.processing.x;
    var _S1 : vec3<i32> = vec3<i32>(vec2<i32>(p_0), i32(0));
    var v_0 : vec4<f32> = (textureLoad((io_tap_0), ((_S1)).xy, ((_S1)).z));
    var v_1 : vec4<f32>;
    if((a_0 < 0.99998998641967773f))
    {
        v_1 = mix((textureLoad((previousSum_0), ((_S1)).xy, ((_S1)).z)), v_0, vec4<f32>(a_0));
    }
    else
    {
        v_1 = v_0;
    }
    textureStore((io_sum_0), (p_0), (v_1));
    return;
}
