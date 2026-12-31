import {readFileSync} from 'node:fs'
import {readRig, readClips} from '../src/assets.js'

export function read(file) {
  const data = readFileSync(new URL('../data/'+file, import.meta.url))
  return data.buffer.slice(data.byteOffset, data.byteOffset+data.length)
}
export function json(file) {
  return JSON.parse(new TextDecoder().decode(read(file)))
}
export const loadRig = () => readRig(json('neutral.json'),read('neutral.bin'))
export const loadClips = () => readClips(json('motions.json'),read('motions.bin'))
