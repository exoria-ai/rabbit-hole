import {writeFileSync} from 'node:fs'
import {build} from './html.mjs'

const [file,...flags]=process.argv.slice(2)
if(!file?.endsWith('.html'))throw Error('Usage: node tools/standalone.mjs studio.html [--model character.obj | --stock]')
writeFileSync(file,build(flags),{flag:'wx'})
console.log('Saved '+file)
