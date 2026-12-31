// Without a graphics chip, the browser draws the ribbon on the processor and the whole page freezes
// for seconds. Those computers get still colors (the "still" class in index.html).
const test=document.createElement('canvas').getContext('webgl2',{failIfMajorPerformanceCaveat:true})
if(test){
 test.getExtension('WEBGL_lose_context')?.loseContext()
 import('./glass.js')
}else document.documentElement.classList.add('still')
