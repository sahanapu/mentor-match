import {getDocument,GlobalWorkerOptions} from 'pdfjs-dist/legacy/build/pdf.mjs'
import worker from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'
GlobalWorkerOptions.workerSrc=worker
export const readResume=async file=>{
 if(file.size>10*1024*1024)throw Error('Please choose a file smaller than 10 MB.')
 if(file.name.toLowerCase().endsWith('.txt'))return (await file.text()).slice(0,16000)
 const doc=await getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false}).promise
 try{
 let text=''
 for(let i=1;i<=Math.min(8,doc.numPages);i++){
 const page=await doc.getPage(i)
 text+=(await page.getTextContent()).items.filter(t=>typeof t.str==='string').map(t=>t.str+(t.hasEOL?'\n':'')).join(' ')+'\n'
 }
 if(!text.trim())throw Object.assign(Error('This PDF has no selectable text.'),{code:'resume/no-text'})
 return text.trim().slice(0,16000)
 }finally{await doc.destroy()}
}
