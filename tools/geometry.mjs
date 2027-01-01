import {readFileSync,statSync} from 'node:fs'
import {loadRig} from './read.mjs'
import {starter} from '../src/starter.js'
import {fromOBJ} from '../src/model.js'

export function geometry(flags) {
  const stock=loadRig()
  if(!flags.length)return starter(stock)
  if(flags.length===1&&flags[0]==='--stock')return stock
  const [mode,path]=flags
  if(flags.length!==2||mode!=='--model'||!/\.obj$/i.test(path))
    throw Error('Choose --stock or --model character.obj, or omit both for the starter.')
  const info=statSync(path)
  if(!info.isFile()||info.size>24000000)throw Error('Use an OBJ under 24 MB.')
  return fromOBJ(stock,readFileSync(path,'utf8'))
}
