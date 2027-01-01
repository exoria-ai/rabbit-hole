// Browser-only adapter. The optional sculpt is bare XYZ, never OBJ text.
const files=JSON.parse(document.getElementById('resources').textContent)
function raw(name){
  if(!Object.hasOwn(files,name))throw Error('Missing embedded resource '+name)
  const text=atob(files[name]),bytes=new Uint8Array(text.length)
  for(let i=0;i<text.length;i++)bytes[i]=text.charCodeAt(i)
  return bytes
}
export const embeddedPosition=files['model.bin']?new Float32Array(raw('model.bin').buffer):null
export async function read(path,type='text') {
  return new Response(raw(path))[type]()
}
for(const link of document.querySelectorAll('[data-file]')){
  link.href=URL.createObjectURL(new Blob([raw(link.dataset.file)],{type:'text/plain;charset=utf-8'}))
}
