// The iPhone matcher credits completed results in the relevant field. A number
// on its own is not evidence that someone performed the work.
const outcomeTypes=[
 {role:/\b(?:car wash(?:ing)?|wash(?:ing)? (?:cars|vehicles)|auto(?:motive)? detailing|vehicle cleaning)\b/, action:/\b(?:washed|cleaned|detailed)\b/, unit:'cars?|vehicles?', medium:20, high:50},
 {role:/\b(?:research|laboratory|data analysis|statistics|evaluation)\b/,action:/\b(?:analy[sz]ed|processed|collected|reviewed|surveyed|evaluated|tested)\b/,unit:'records?|responses?|samples?',medium:100,high:5000},
 {role:/\b(?:tutor\w*|mentor\w*|teach\w*|community service|outreach|volunteer\w*)\b/,action:/\b(?:served|tutored|mentored|helped|supported|trained|taught|assisted)\b/,unit:'students?|participants?|families|people',medium:50,high:500},
 {role:/\b(?:leadership|team management|project management|event planning|operations)\b/,action:/\b(?:led|managed|supervised|coordinated|directed|organized|recruited)\b/,unit:'(?:team )?members?|volunteers?',medium:5,high:20},
 {role:/\b(?:marketing|social media|content creation|communications|advertising)\b/,action:/\b(?:generated|drove|reached|earned|grew|gained|attracted|received)\b/,unit:'followers?|subscribers?',medium:500,high:25000},
 {role:/\b(?:software|backend|infrastructure|performance optimization|operations)\b/,action:/\b(?:saved|reduced|cut|eliminated)\b/,unit:'hours?',medium:20,high:200}
].map(type=>({...type,quantity:new RegExp('\\b(\\d[\\d,]*(?:\\.\\d+)?)\\s*(thousand|million|[km])?\\s*\\+?\\s*('+type.unit+')\\b','gi')}))

const hypothetical=/\b(?:no experience|never|did not|without experience|would like|seeking to|learning to|plan(?:ned)? to|hoping to|goal of|projected|aim(?:ing)? to|target(?:ing)?|aspiring|could|expected to)\b/
const action=/\b(?:built|created|developed|led|designed|implemented|analy[sz]ed|conducted|wrote|managed|organized|trained|presented|published|washed|cleaned|detailed|mentored|taught|maintained|delivered|launched|improved)\b/
const scales={k:1000,thousand:1000,m:1000000,million:1000000}
const skillGroups=[
 ['car wash','car washing','wash cars','washing cars','washed cars','vehicle cleaning','automotive detailing'],
 ['coding','programming','software development'],
 ['data analysis','data analytics','statistical analysis'],
 ['public speaking','oral communication','presentations'],
 ['community outreach','community engagement'],
 ['tutoring','academic mentoring'],
 ['machine learning','ml'],['javascript','js'],['typescript','ts'],
 ['customer service','customer support'],['teamwork','team collaboration','collaboration'],
 ['project management','project delivery','project coordination'],
 ['software testing','unit testing','automated testing','test automation'],
 ['technical writing','technical documentation','software documentation'],
 ['version control','git']
]
const fields=[
 /\b(?:coding|programming|software|computer science|python|javascript|typescript|swift|sql|cybersecurity|web development|machine learning)\b/,
 /\b(?:engineering|robotics|electronics|mechanical|electrical)\b/,
 /\b(?:science|biology|chemistry|physics|laboratory|astronomy|research)\b/,
 /\b(?:math|mathematics|statistics|calculus|algebra|data analysis)\b/,
 /\b(?:healthcare|medicine|medical|nursing|clinical|patient)\b/,
 /\b(?:business|entrepreneurship|marketing|finance|accounting|sales|fundraising)\b/,
 /\b(?:art|design|drawing|music|theater|film|photography)\b/,
 /\b(?:education|teaching|tutoring|mentoring|child care)\b/,
 /\b(?:environmental|conservation|sustainability|ecology|wildlife)\b/
]

export const evidenceFields=text=>fields.reduce((mask,pattern,index)=>mask|(pattern.test(text)?1<<index:0),0)

export function prepareEvidence(resume,normalize){
 const statements=String(resume||'').split(/\r?\n|[;•]|(?<=[.!?])\s+(?=[A-Z])/)
  .map(raw=>({raw,text:normalize(raw)})).filter(({text})=>text&&!hypothetical.test(text))
 const applied=statements.filter(({text})=>action.test(text)).map(({text})=>text.replace(/\b(?:washed|cleaned|detailed) \d[\d ]* (?:cars|vehicles)\b|\b\d[\d ]* (?:cars|vehicles) (?:washed|cleaned|detailed)\b/g,' car washing '))
 const outcomes=outcomeTypes.flatMap(type=>{
  let best
  for(const {raw,text} of statements){
   if(!type.action.test(text))continue
   for(const match of raw.matchAll(type.quantity)){
    if(/\bfrom\s*$/i.test(raw.slice(0,match.index)))continue
    const value=Number(match[1].replaceAll(',',''))*(scales[match[2]?.toLowerCase()]||1)
    if(!Number.isFinite(value)||value<=0)continue
    const strength=value>=type.high?3:value>=type.medium?2:1
    if(!best||strength>best.strength)best={strength,metric:match[0].trim(),role:type.role}
   }
  }
  return best?[best]:[]
 })
 const stated=statements.map(({text})=>text).join(' ')
 return {stated,applied:applied.join(' '),outcomes,fields:evidenceFields(stated)}
}

function contains(text,phrase){
 return ` ${text} `.includes(` ${phrase} `)
}

export function evidenceFor(skill,{stated,applied},normalize){
 return Math.max(...skill.split(/\s+or\s+|\s*\|\s*/i).map(option=>{
  const term=normalize(option)
  if(!term)return 0
  const group=skillGroups.find(values=>values.includes(term))
  if(contains(applied,term))return 1
  if(contains(stated,term))return .82
  if(group?.some(alias=>contains(applied,alias)))return .72
  return group?.some(alias=>contains(stated,alias)) ? .55 : 0
 }))
}
