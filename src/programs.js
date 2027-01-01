// All shader paths are local. The file server and offline packer use the same inventory.
export const fields=['irisBed','follicleHeight','cellHeight','lipHeight','gradientField','melanocytes']
export const film=['spread','finish','grade','integrate']
const modules=['light','stage','inspection','dermis','iris','weave','foil','strands','water','finish']
export const shaderFiles=['src/studio.wgsl',...modules.map(x=>'shaders/'+x+'.wgsl'),
  ...fields.map(x=>'shaders/fields/'+x+'.wgsl'),...film.map(x=>'shaders/film/'+x+'.wgsl')]

export async function loadPrograms(read) {
  const texts=await Promise.all(shaderFiles.map(path=>read(path)))
  const material=texts.splice(0,modules.length+1).join('\n')
  const kernels=Object.fromEntries([...fields,...film].map((name,i)=>[name,texts[i]]))
  return {material,kernels}
}
