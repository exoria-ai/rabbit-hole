// Columns are colour families. Rows are increasing lightness within a family.
// The fit is in linear reflectance, independent of display and studio lighting.
const iris=[
  // Outer fibres, width of the inner ring, pigment around the pupil.
  [.097,.144,.176,.226, .269,.185,.100],
  [.048,.122,.222,.335, .058,.105,.154],
  [.133,.127,.127,.28,  .220,.181,.145],
  [.070,.129,.115,.33,  .177,.132,.047],
  [.145,.128,.056,.31,  .260,.147,.031],
  [.178,.118,.037,.414, .141,.037,.006],
  [.182,.081,.019,.32,  .278,.088,.010],
  [.161,.072,.038,.38,  .246,.080,.030],
  [.132,.053,.020,.29,  .162,.060,.026],
  [.054,.016,.007,.32,  .091,.022,.006]
]
// The bottom two rows carry a third pigment on raised radial fibres.
// Each recipe has an outer colour, reach, inner colour, ray colour and strength.
const jewels=[
  ['Glacier',  [.28,.37,.43,.34, .108,.18,.29, .47,.63,.70,.65]],
  ['Sky',      [.034,.20,.46,.31, .040,.099,.28, .22,.48,.60,.65]],
  ['Turquoise',[.009,.23,.34,.43, .040,.014,.13, .015,.59,.68,.76]],
  ['Verdigris',[.017,.236,.194,.29, .296,.137,.041, .040,.48,.42,.65]],
  ['Malachite',[.043,.188,.079,.39, .019,.043,.037, .177,.395,.099,.71]],
  ['Topaz',    [.208,.22,.048,.38, .029,.108,.075, .493,.375,.102,.88]],
  ['Solar',    [.386,.202,.031,.29, .163,.057,.009, .694,.438,.099,.81]],
  ['Coral',    [.339,.078,.052,.37, .15,.028,.041, .558,.245,.095,.83]],
  ['Rose quartz',[.255,.089,.126,.31, .09,.018,.045, .506,.21,.229,.75]],
  ['Lilac',    [.194,.118,.28,.28, .067,.022,.104, .368,.238,.519,.80]],
  ['Moonstone',[.031,.045,.070,.35, .021,.029,.045, .168,.183,.24,.83]],
  ['Sapphire', [.010,.046,.197,.37, .006,.023,.098, .186,.348,.57,.87]],
  ['Cobalt',   [.015,.030,.138,.285, .035,.178,.285, .049,.116,.41,.66]],
  ['Lagoon',   [.007,.092,.132,.3, .010,.023,.065, .027,.321,.318,.73]],
  ['Emerald',  [.006,.122,.114,.48, .021,.053,.009, .169,.323,.026,.75]],
  ['Peridot',  [.053,.113,.021,.31, .212,.087,.012, .229,.348,.061,.63]],
  ['Tiger eye',[.176,.061,.012,.42, .019,.053,.051, .46,.222,.034,.73]],
  ['Ember',    [.167,.011,.005,.24, .34,.090,.011, .405,.043,.009,.77]],
  ['Garnet',   [.092,.028,.065,.415, .145,.011,.017, .303,.066,.091,.77]],
  ['Amethyst', [.122,.048,.194,.338, .249,.073,.008, .214,.127,.421,.65]]
]
const fibres=[
  // Dark, medium and light hair. The fourth component controls scale reflection.
  [[.0036,.0041,.0062,.74],[.0063,.0058,.0056,.81],[.0097,.0057,.0044,.96],[.014,.0067,.0031,.98],[.017,.0045,.004,.94],[.023,.0074,.003,1],[.022,.011,.0044,.88],[.023,.019,.016,.8]],
  [[.031,.034,.042,.81],[.042,.033,.025,.9],[.038,.017,.009,.93],[.056,.019,.007,.97],[.054,.012,.006,1.04],[.083,.025,.0127,.954],[.147,.075,.031,.88],[.171,.135,.092,.84]],
  [[.137,.144,.15,.72],[.163,.141,.113,.78],[.118,.058,.028,.91],[.149,.058,.022,.96],[.153,.043,.024,.99],[.205,.078,.033,.95],[.256,.157,.072,.84],[.335,.293,.231,.77]]
]
const lips=[
  // Tint, coverage, clear coat. Preserve relief even for carbon-rich pigments.
  [[.052,.016,.012,.95,.07],[.125,.023,.012,.93,.1],[.159,.024,.033,.92,.1],[.170,.006,.009,.95,.1],[.084,.009,.018,.96,.09],[.060,.007,.027,.97,.09],[.036,.009,.047,.95,.08],[.011,.012,.018,.97,.05]],
  [[.245,.084,.040,.81,.09],[.715,.163,.080,.67,.14],[.589,.145,.155,.69,.15],[.529,.017,.028,.91,.13],[.278,.012,.042,.9,.11],[.197,.013,.046,.96,.11],[.104,.026,.113,.95,.09],[.050,.029,.041,.94,.065]],
  [[.48,.241,.173,.66,.085],[.731,.286,.164,.58,.16],[.667,.225,.245,.58,.16],[.678,.125,.099,.67,.15],[.53,.089,.135,.73,.13],[.37,.073,.133,.75,.13],[.304,.089,.212,.72,.12],[.249,.142,.144,.74,.09]]
]
const yarn=[
  [[.011,.011,.011],[.009,.017,.042],[.007,.035,.036],[.019,.032,.014],[.074,.036,.009],[.102,.018,.008],[.080,.008,.017],[.036,.012,.052]],
  [[.119,.118,.12],[.029,.078,.185],[.02,.155,.146],[.093,.144,.061],[.374,.213,.055],[.365,.071,.033],[.222,.024,.063],[.111,.044,.154]],
  [[.658,.634,.588],[.283,.401,.541],[.22,.427,.392],[.328,.409,.236],[.631,.472,.266],[.629,.286,.17],[.543,.219,.267],[.405,.297,.465]]
]
// The selectable samples are finite. Colour families keep their own
// spacing so, for instance, narrow changes in red still get separate cells.
const names=[
  ['Steel','Blue','Stone','Jade','Moss','Hazel','Amber','Copper','Walnut','Espresso'],
  ['Slate','Ash','Walnut','Chestnut','Auburn','Russet','Copper','Honey','Wheat','Flax'],
  ['Cocoa','Sienna','Terracotta','Rose','Carmine','Wine','Blackberry','Plum','Violet','Graphite'],
  ['Neutral','Indigo','Ocean','Teal','Olive','Ochre','Rust','Merlot','Mulberry','Iris']
]
const columns=[
  [0,1,2,3,4,5,6,7,8,9],
  [0,1,2,3,4,4.55,5,6,6.55,7],
  [0,.43,1,2,3,4,5,5.55,6,7],
  [0,1,1.55,2,3,4,5,6,6.5,7]
]
const levels=[100,88,75,62,50,39,29,19,9,0]
const irisLevels=[100,86,73,61,50,34,18,0]
const mix=(a,b,t)=>a+(b-a)*t
const density=(a,b,t)=>Math.exp(mix(Math.log(a),Math.log(b),t))
function sampleMaterial(part,col,y){
  if(part===0){
    const lift=y/100-.5
    const gain=2**(lift*(lift<0?2.18:col<4?2.28:1.6))
    return iris[col].map((a,k)=>k===3?a:a*gain)
  }
  const i=Math.min(6,Math.floor(col)),t=col-i
  const v=Math.max(0,Math.min(1,y*.01))
  const rows=part===1?fibres:part===2?lips:yarn
  const j=v>.5?1:0,lo=rows[j],hi=rows[j+1]
  return lo[i].map((a,k)=>{
    const blend=k<3?density:mix
    return blend(blend(a,lo[i+1][k],t),blend(hi[i][k],hi[i+1][k],t),2*v-j)
  })
}

function label(part,col,row){
  if(part===1&&col===9&&row<2)return 'Pearl'
  if(part===1&&col===0&&row>7)return 'Ink'
  if(part===2&&col===9)return row<3?'Taupe':row>7?'Carbon':'Graphite'
  if(part===3&&!col)return row<2?'Ivory':row>6?'Charcoal':'Grey'
  return names[part][col]
}
function toHex(rgb){
  return '#'+rgb.map(c=>{
    const s=c<=.0031308?12.92*c:1.055*c**(1/2.4)-.055
    return Math.min(255,Math.round(255*s)).toString(16).padStart(2,'0')
  }).join('')
}
function preview(part,v){
  // A neutral-light swatch. The skin and coat amount are applied in the viewport.
  return toHex(v.slice(0,3).map((value,k)=>{
    if(part===1)return value*1.72+.005
    if(part!==0)return value
    if(v.length>7)return 1.35*mix(value,v[k+7],.2*v[10])
    return mix(value,v[k+4],v[3]*.53)
  }))
}
export const grids=columns.map((column,part)=>levels.flatMap((level,row)=>
  column.map((x,col)=>{
    const jewel=part===0&&row>=8?jewels[10*(row-8)+col]:null
    const value=jewel?jewel[1]:sampleMaterial(part,x,part===0?irisLevels[row]:level)
    const hex=preview(part,value)
    const swatch=jewel?'linear-gradient(115deg,'+hex+' 68%,'+toHex(value.slice(4,7))+' 69%)':hex
    return {value,hex,swatch,
      name:jewel?jewel[0]:label(part,col,row),code:String.fromCharCode(65+col)+(row+1),position:x/(part===0?9:7)}
  })))

// Satin returns much more of the dye in the specular lobe. Calibrate the
// pale, jewel and deep shades independently of the two sports fabrics.
const silk=[
  ['Pearl',     [.83,.79,.72],   [.145,.142,.14],  [.009,.009,.01]],
  ['Cobalt',    [.47,.62,.83],   [.004,.046,.239], [.0015,.006,.031]],
  ['Peacock',   [.34,.68,.76],   [.003,.104,.132], [.0015,.015,.024]],
  ['Jade',      [.36,.72,.61],   [.005,.119,.042], [.0018,.019,.011]],
  ['Olivine',   [.64,.69,.36],   [.149,.20,.029],  [.016,.022,.004]],
  ['Champagne', [.59,.45,.34],   [.451,.214,.025], [.078,.032,.004]],
  ['Copper',    [.82,.49,.33],   [.42,.053,.014],  [.064,.009,.004]],
  ['Garnet',    [.84,.41,.404],  [.391,.006,.018], [.049,.003,.011]],
  ['Mulberry',  [.76,.39,.57],   [.278,.014,.088], [.032,.004,.018]],
  ['Amethyst',  [.597,.458,.76], [.148,.032,.221], [.019,.006,.036]]
]
// Linear reflectance under the same lights. Felted wool scatters more light
// between fibres, so its dark dyes need much less white than the knit.
const wool=[
  ['Ivory',    [.766,.617,.494],[.134,.117,.101],[.0065,.0064,.0069]],
  ['Indigo',   [.443,.529,.706],[.039,.043,.104],[.0128,.0116,.0190]],
  ['Petrol',   [.328,.584,.604],[.0115,.049,.059],[.0032,.0102,.0130]],
  ['Jade',     [.350,.618,.484],[.009,.073,.045],[.0022,.0120,.0072]],
  ['Cypress',  [.633,.628,.361],[.061,.078,.024],[.0070,.0102,.0031]],
  ['Camel',    [.803,.581,.297],[.243,.123,.045],[.0290,.0121,.0048]],
  ['Cinnabar', [.815,.476,.318],[.212,.036,.012],[.0260,.0039,.0029]],
  ['Merlot',   [.787,.408,.396],[.062,.006,.011],[.0110,.0015,.0034]],
  ['Mulberry', [.721,.425,.549],[.128,.011,.047],[.0140,.0020,.0090]],
  ['Aubergine',[.526,.431,.656],[.077,.028,.110],[.0090,.0040,.0140]]
]
const garmentGrid=palette=>grids[3].map((cell,i)=>{
  const [name,top,mid,base]=palette[i%10],row=Math.floor(i/10)
  const [a,b,t]=row<=4?[top,mid,row/4]:[mid,base,(row-4)/5]
  const value=a.map((x,k)=>density(x,b[k],t))
  const hex=toHex(value)
  return {...cell,value,hex,swatch:hex,name:i%10===0&&row>=3?cell.name:name}
})
export const dressGrid=garmentGrid(silk)
export const woolGrid=garmentGrid(wool)


export function dyeYarn(colour,amount){
  return colour.map(v=>density(.018,v,amount))
}
