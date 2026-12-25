import {evidenceFields,evidenceFor,prepareEvidence} from './resume-evidence.mjs'

export const categories=['STEM','Business','Healthcare','Arts','Environment','Humanities','Other']
const grades=['freshman','sophomore','junior','senior']
export const groups={
 Collection:['Saved','Gatekept','Trash'],
 Category:categories,
 Type:['Internship','Work','Research','Fellowships','Programs','Competitions','Hackathons','Funding','Service'],
 Format:['Remote','In person','Hybrid','Residential'],
 Compensation:['Paid','Fully funded','Prize or grant','Unpaid','Compensation unclear'],
 Eligibility:['High school','College',...['High school','College'].flatMap(level=>grades.map(year=>level+' '+year))],
 Organization:['University','Government','Company or startup','Nonprofit','School or student organization'],
 Timing:['Open now','Due in 30 days','Due in 60 days','Due in 90 days','Rolling','Upcoming or expected','Closed'],
 Location:['Use my location','Local only']
}
const names={employment:'Work',company:'Company or startup',school:'School or student organization',unspecified:'Not specified'}
export const label=(s='')=>names[s]||s.replaceAll('_',' ').replace(/^./,c=>c.toUpperCase())
export const safeUrl=s=>typeof s==='string'&&/^https:\/\//i.test(s)?s:null
export const normalize=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9+#]+/g,' ').trim()
export const dateText=s=>s?new Date(s.slice(0,10)+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):''
const bound=n=>Math.max(0,Math.min(100,Math.round(n)))
function scale(n,knots){
 const x=Math.max(0,Math.min(4,n)),i=Math.min(3,Math.floor(x))
 return bound(knots[i]+(knots[i+1]-knots[i])*(x-i))
}
// The iOS rubric's quality and difficulty anchors. Prefer explicit catalog signals.
function rate(o,text,intern){
 const intro=/introductory|beginner|introduction to/.test(text),global=/international|national|global|worldwide/.test(text)
 const base={
 employment:intern?[3.8,3,3,1.5,2.5,2.5,2.6]:[3,2.5,2.5,1.5,2.5,1.2,1.2],
 research:intro?[2.5,2,2,2,2.5,2.5,2]:[4,3,3,2,2.5,2.5,3],
 fellowships:[3.5,3,3,2.5,3,2.8,2.6],competitions:[3.3,3.5,3.5,global?3.3:2.2,2,global?3.4:2.5,3],
 funding:[2.8,2.5,3,2.5,2,2.8,2.4],service:[3,2.5,2.5,1,2,.5,1]
 }
 const defaults=base[o.type==='hackathons'?'competitions':o.type]||[intro?2:3,2,2.5,1.5,2,1.8,intro?1.2:2]
 let [d,r,out,rec,dur,sel,c]=defaults
 if(/university|government/.test(o.organizationType))rec=2.5
 if(/independent research|leadership|\b(build|implement|develop|conduct)\b/.test(text))r=Math.max(r,3.5)
 if(/paper|presentation|portfolio|prototype|final project|publication/.test(text))out=3.8
 if(/competitive|selective|audition|interview/.test(text))sel=Math.max(sel,3)
 if(/advanced|intensive|rigorous|doctoral|phd/.test(text))c=Math.max(c,3.5)
 if(/semester|summer internship|year long/.test(text))dur=4
 if(intern&&o.organizationType==='company'&&o.verification?.checkedAt&&/software|engineering|finance|marketing|analyst|business|design|clinical|operations/.test(text)){
 rec=3;sel=Math.max(sel,3.2);c=Math.max(c,2.8)
 }
 if(/open enrollment|no application required|open admission/.test(text))sel=Math.min(sel,1)
 const s=o.ratingSignals||{},f=o.ratingFacts||{}
 const [depth,resp,outputs,recognition,duration,selection,challenge]=['depth','responsibility','outputs','recognition','duration','selection','challenge'].map((key,i)=>s[key]??[d,r,out,rec,dur,sel,c][i])
 let demand=s.selectionProcess??(.8*selection+.2*challenge)
 if(s.priorAchievement!=null)demand=.8*demand+.2*s.priorAchievement
 const anchors=[15,40,68,88,99]
 return {impact:scale(.35*depth+.2*resp+.2*outputs+.2*recognition+.05*duration,anchors),career:scale(.3*depth+.25*resp+.3*outputs+.1*recognition+.05*duration,anchors),
 difficulty:scale(demand,[2,25,55,85,99]),legitimacy:f.legitimacy??bound(55+(safeUrl(o.source)?10:0)+(safeUrl(o.applicationLink)?5:0)+(o.verification?.checkedAt?15:0)+(o.participationCost?5:0)),larp:f.larpabilityScore??f.untruthfulSignal??(50-(outputs>=3?20:0)-(o.type==='research'&&challenge>=3?10:0))}
}
export function prepare(o,now=Date.now()){
 const e=o.eligibility||{},levels=e.educationLevels||[],t=o.timing||{},date=t.deadline?.date?.slice?.(0,10),days=date?(Date.parse(date+'T23:59:59Z')-now)/86400000:Infinity
 const closed=t.status==='closed'||days<0,rolling=t.status==='rolling'||t.deadline?.kind==='rolling'
 const area=typeof o.location==='string'?o.location:o.location?.display||o.location?.city||''
 const eligibility=[]
 for(const level of levels){
 if(!['high_school','college'].includes(level))continue
 const years=(level==='college'?e.collegeYears:e.highSchoolYears)||[]
 eligibility.push(label(level),...grades.filter(y=>years.includes('any')||years.includes(y)).map(y=>label(level)+' '+y))
 }
 const title=normalize(o.title),intern=/\b(interns?|internships?|apprenticeships?)\b/.test(title)
 const text=normalize([title,o.organization,o.description,area,o.type,...(o.requirements||[]),...(o.benefits||[]),...(e.requiredSkills||[]),...(o.interestAreas||[])].join(' '))
 const facets={Category:(o.interestAreas||[]).map(s=>s==='stem'?'STEM':label(s)),Type:[label(o.type),...(intern?['Internship']:[])],Eligibility:eligibility,Format:[label(o.format)],Compensation:[!o.compensation?.type||o.compensation.type==='unspecified'?'Compensation unclear':label(o.compensation.type)],Organization:[label(o.organizationType)],
 Timing:closed?['Closed']:[...(['open','rolling'].includes(t.status)?['Open now']:[]),...(rolling?['Rolling']:[]),...(['expected','upcoming'].includes(t.status)?['Upcoming or expected']:[]),...[30,60,90].filter(n=>days<=n).map(n=>'Due in '+n+' days')]}
 return {...o,area,text,titleKey:title,closed,date,facets,rating:rate(o,text,intern)}
}
const words=s=>new Set(s.split(' ').filter(w=>w.length>2&&!/^(and|the|that|for|from|with|their|have|has|this|our|you|are|will|your|who|can|must|apply|student|students|school|high|college|university|work|new|all|experience|skills|years|program)$/.test(w)))
// Normalize once per profile, not once per listing. Release cached text with its owner.
const resumeIndex=new WeakMap()
const listingIndex=new WeakMap()
function indexResume(profile){
 const cached=resumeIndex.get(profile)
 if(cached && cached.source===profile.resume)return cached
 const evidence=prepareEvidence(profile.resume,normalize)
 const index={source:profile.resume,evidence,tokens:words(evidence.stated)}
 resumeIndex.set(profile,index)
 return index
}
export function score(o,p={}){
 if(p.example&&o.sample)return o.sample
 const {difficulty,legitimacy,larp,career}=o.rating,e=o.eligibility||{}
 const interests=p.interests?.filter(interest=>interest!=='Other')||[]
 const categories=o.facets.Category.filter(category=>category!=='Other')
 const related=interests.some(interest=>categories.includes(interest))
 const impact=Math.min(99,bound((p.level?.startsWith('College')?career:o.rating.impact)+(related?4:interests.length&&categories.length?-2:0)))
 const {evidence,tokens:background}=indexResume(p)
 let shared=[],resume=null,explanation
 if(background.size){
  let listing=listingIndex.get(o)
  if(!listing){
   const role=normalize([o.title,...(e.requiredSkills||[]),o.description].join(' '))
   listing={tokens:words(o.text),required:[...new Set(e.requiredSkills||[])],optional:[...new Set(e.skillsMentioned||[])],
    role,fields:evidenceFields(role)}
   listingIndex.set(o,listing)
  }
  for(const token of listing.tokens)if(background.has(token))shared.push(token)
  const required=listing.required.map(skill=>evidenceFor(skill,evidence,normalize))
  const optional=listing.optional.filter(skill=>!listing.required.includes(skill)&&evidenceFor(skill,evidence,normalize)>=.82)
  const outcome=evidence.outcomes.reduce((best,result)=>result.role.test(listing.role)&&(!best||result.strength>best.strength)?result:best,null)
  const relatedField=!!(listing.fields&evidence.fields)
  const backgroundFit=Math.min(100,20+shared.length*10+(relatedField?18:0)+(related?12:0))
  let points=backgroundFit*35,weight=35
  if(required.length){
   points+=45*100*required.reduce((sum,credit)=>sum+credit,0)/required.length
   weight+=45
  }
  if(['employment','research','fellowships','service'].includes(o.type)||outcome||required.includes(1)){
   const experience=outcome?[0,88,94,100][outcome.strength]:required.includes(1)?86:shared.length||relatedField?65:20
   points+=25*experience
   weight+=25
  }
  const level=p.level?.split(/ (?:freshman|sophomore|junior|senior)$/)[0]
  if(level&&o.facets.Eligibility.length){
   points+=10*(o.facets.Eligibility.includes(level)?100:70)
   weight+=10
  }
  resume=bound(points/weight+Math.min(optional.length*2,5))
  if(outcome)explanation=`Your résumé reports ${outcome.metric}, showing ${['','measurable','moderate','high'][outcome.strength]} impact relevant to this opportunity.`
 }
 const conflict=!!((e.minimumAge&&+p.age&&+p.age<e.minimumAge)||(e.maximumAge&&+p.age>e.maximumAge)||(p.level&&o.facets.Eligibility.length&&!o.facets.Eligibility.includes(p.level)&&!o.facets.Eligibility.includes(p.level.split(/ (?:freshman|junior|senior|sophomore)/)[0]))||(p.level?.match(/freshman|junior|senior|sophomore/)&&o.facets.Eligibility.some(y=>y.startsWith(p.level.startsWith('College')?'College ':'High school '))&&!o.facets.Eligibility.includes(p.level)))
 const attainability=conflict||o.closed?0:bound((p.level&&o.facets.Eligibility.includes(p.level)?100:50)*.45+(resume??50)*.25+(100-difficulty)*.2+(o.format==='remote'?7.5:6))
 const overall=resume===null?null:bound(.3*impact+.25*resume+.2*attainability+.15*legitimacy+.1*larp)
 return {overall,impact,difficulty,resume,attainability,legitimacy,larp,shared,conflict,explanation}
}
const searchSynonyms=[
 ['coding','programming','software','computing'],['intern','internship','apprentice'],
 ['scholarship','funding','grant','bursary'],['volunteer','volunteering','service'],
 ['healthcare','medical','medicine'],['job','employment','work'],['research','laboratory','lab'],
 ['ai','artificial intelligence','machine learning'],['nonprofit','non profit']
]
const searchNoise=new Set('a an the for in at and with of to me my find show please best looking want i am opportunities opportunity student students current currently'.split(' '))
const searchFields=new WeakMap()
function smartQuery(query){
 let text=' '+normalize(query)+' '
 const consume=pattern=>{
  const previous=text
  text=text.replace(pattern,' ')
  return previous!==text
 }
 const nearby=consume(/\b(?:near me|nearby|local)\b/g)
 const inPerson=consume(/\b(?:not remote|in person|on site|onsite)\b/g)
 const remote=consume(/\b(?:remote|online|virtual)\b/g)
 const unpaid=consume(/\b(?:not paid|unpaid)\b/g)
 const funded=consume(/\b(?:fully funded|all expenses paid)\b/g)
 const paid=consume(/\bpaid\b/g)
 const open=consume(/\b(?:open now|still open)\b/g)
 const grade=text.match(/\b(?:grade (9|10|11|12)|(9|10|11|12)th grade)\b/)
 const year=text.match(/\b(?:high school|college|university) (freshm[ae]n|sophomores?|juniors?|seniors?)\b/)?.[1].replace(/s$/,'').replace('freshmen','freshman')||
  (grade?grades[Number(grade[1]||grade[2])-9]:null)
 const high=consume(/\b(?:high school(?:ers?)?|highschool(?:ers?)?|secondary school|grade (?:9|10|11|12)|(?:9|10|11|12)th grade)\b/g)
 const college=consume(/\b(?:college|university) (?:students?|freshm[ae]n|sophomores?|juniors?|seniors?)\b|\bundergraduates?(?: students?)?\b/g)
 if(year&&high)text=text.replace(/\b(?:freshm[ae]n|sophomores?|juniors?|seniors?)\b/,' ')
 const personalized=consume(/\b(?:based on my (?:resume|experience)|for my profile|matching my interests|best matches for me)\b/g)
 for(const phrase of ['artificial intelligence','machine learning','non profit']){
  text=text.replaceAll(' '+phrase+' ',' '+(phrase==='non profit'?'nonprofit':'ai')+' ')
 }
 const terms=[...new Set(text.trim().split(/\s+/).filter(word=>word&&!searchNoise.has(word)))]
 return {nearby,inPerson,remote,open,compensation:unpaid?'Unpaid':funded?'Fully funded':paid?'Paid':null,
  level:high?'High school':college?'College':null,year,personalized,terms}
}

function relevance(o,terms,phrase){
 let fields=searchFields.get(o)
 if(!fields){
  fields=[
   [o.titleKey,8],[normalize(o.organization),6],
   [normalize([...(o.eligibility?.requiredSkills||[]),...(o.interestAreas||[]),o.area,o.type].join(' ')),5],
   [o.text,1]
  ].map(([value,weight])=>({value:' '+value+' ',tokens:new Set(value.split(' ')),weight}))
  searchFields.set(o,fields)
 }
 let points=0
 for(const [index,term] of terms.entries()){
  const singular=term.replace(/s$/,'')
  const aliases=searchSynonyms.find(group=>group.includes(term)||group.includes(singular))||[]
  let best=0
  for(const {value,tokens,weight} of fields){
   if(tokens.has(term)||tokens.has(singular)||tokens.has(term+'s'))best=Math.max(best,weight*2)
   if(aliases.some(alias=>value.includes(' '+alias+' ')||value.includes(' '+alias+'s ')))best=Math.max(best,weight)
   if(!best&&index===terms.length-1&&term.length>=3&&value.includes(' '+term))best=weight*.6
  }
  if(!best)return null
  points+=best
 }
 return points+(phrase&&o.titleKey.includes(phrase)?12:0)
}
export function search(rows,{query='',filters={},sort='overall',reverse=false,library={},profile={}}={}){
 const intent=smartQuery(query),phrase=intent.terms.join(' ')
 const parts=Object.entries(filters).filter(([,v])=>v.length)
 const sets=Object.fromEntries(groups.Collection.map(k=>[k,new Set(library[k])]))
 const location=normalize(profile.city),city=normalize(profile.city?.split(',')[0]),counts=Object.fromEntries(categories.map(c=>[c,0]))
 const matches=[]
 for(const o of rows){
 if(!filters.Collection?.length&&(sets.Trash.has(o.id)||sets.Gatekept.has(o.id)))continue
 if(intent.remote&&!['remote','hybrid'].includes(o.format)||intent.inPerson&&!['in_person','hybrid','residential'].includes(o.format)||
  intent.compensation&&!o.facets.Compensation.includes(intent.compensation)||intent.open&&(o.closed||!o.facets.Timing.includes('Open now'))||
  intent.nearby&&(!city||!(' '+normalize(o.area)+' ').includes(' '+city+' '))||
  intent.level&&(!o.facets.Eligibility.includes(intent.level)||intent.year&&o.facets.Eligibility.some(value=>value.startsWith(intent.level+' '))&&!o.facets.Eligibility.includes(intent.level+' '+intent.year)))continue
 const textRank=intent.terms.length?relevance(o,intent.terms,phrase):0
 if(textRank===null)continue
 if(!parts.every(([k,v])=>k==='Category'||v.some(choice=>{
 if(k==='Collection')return sets[choice].has(o.id)&&(choice==='Trash'||!sets.Trash.has(o.id))
 if(k==='Location'){
 const res=o.eligibility?.residency||{},allowed=[...(res.allowedCities||[]),...(res.allowedStates||[])]
 return !!city&&(choice==='Local only'?(' '+normalize(o.area)+' ').includes(' '+city+' '):!allowed.length||allowed.some(a=>(' '+location+' ').includes(' '+normalize(a)+' ')))
 }
 return o.facets[k]?.includes(choice)
 })))continue
 for(const cat of o.facets.Category)if(cat in counts)counts[cat]++
 if(filters.Category?.length&&!filters.Category.some(c=>o.facets.Category.includes(c)))continue
  const rank=sort==='Relevance'?(o.closed?-1000:0)+textRank*4+(profile.interests?.some(c=>o.facets.Category.includes(c))?5:0)+(profile.example?0:(o.scores?.resume||0)*(intent.personalized ? .6 : .08)):
  sort==='overall'?(o.scores?.overall??o.scores?.impact??null):o.scores?.[sort]??null
 matches.push({o,rank})
 }
 matches.sort(({rank:x},{rank:y})=>x==null?Number(y!=null):y==null?-1:(y-x)*(reverse?-1:1))
 return {matches:matches.map(m=>m.o),counts}
}

// iPhone stores school and year separately and has finer-grained STEM interests.
export function studentProfile(data){
 const school=['college','high_school'].includes(data.studentLevel)?label(data.studentLevel):''
 const year=grades.includes(data.studentYear)?data.studentYear:''
 const level=school?[school,year].filter(Boolean).join(' '):data.webSchoolYear
 const interests=data.interests??data.webInterests
 const mapped=Array.isArray(interests)?[...new Set(interests.map(k=>
  ['Technology','Science','Engineering','Computer Science'].includes(k)?'STEM':['Education','Community','Government','Non-Profit'].includes(k)?'Humanities':k
 ).filter(k=>categories.includes(k)))]:undefined
 return {level,interests:mapped}
}
export function schoolFields(level){
 if(!groups.Eligibility.includes(level))return {}
 const studentLevel=level.startsWith('College')?'college':'high_school'
 const studentYear=grades.find(y=>level.endsWith(' '+y))||null
 return {studentLevel,studentYear}
}
