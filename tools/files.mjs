import {shaderFiles} from '../src/programs.js'

export const notices=['NOTICE.md','LICENSE','licenses/Google-GNM.txt','licenses/Nobody-MIT.txt',
  'licenses/CC-BY-NC-4.0.txt','licenses/CC-BY-4.0.txt']
export const data=['data/neutral.bin','data/neutral.json','data/motions.bin','data/motions.json','data/regions.bin']
export const embedded=[...data,...shaderFiles,...notices]
export const modules=['io','starter','app','glb','assets','rig','renderer','surface','model','stage','camera','controls','light-panel',
  'frame','fibres','lens','material-grid','materials','mood','optics','orbit','passes','programs']
export const assets=new Set(['index.html','studio.css','pads.css','rabbit.svg','README.md','MODEL.md',
  ...modules.map(n=>'src/'+n+'.js'),...embedded])
