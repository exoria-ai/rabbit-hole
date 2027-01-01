// Local source preview. The standalone builder substitutes tools/inline.js.
export const embeddedPosition=null
export async function read(path,type='text') {
  if(location.protocol==='file:')throw Error('Run node tools/serve.mjs and open the local address it prints.')
  const response=await fetch(path)
  if(!response.ok)throw Error('Cannot load '+path+' ('+response.status+')')
  return response[type]()
}
