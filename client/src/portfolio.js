// Verbatim portfolio code scoped to one dashboard pane by Glass.tsx.
export function portfolio(document) {
const mobileGlass=matchMedia('(max-width: 600px), (max-width: 932px) and (max-height: 500px) and (pointer: coarse)')
function updateGlassRefraction(){
  if(mobileGlass.matches)return
  for(const [selector,id] of [['.site-nav','nav-refraction'],['.social-nav','social-refraction'],['.contact-glass','contact-refraction'],['.portrait','portrait-refraction'],['.footer-glass','footer-refraction']]){
    const element=document.querySelector(selector)
    const w=element.offsetWidth,h=element.offsetHeight
    if(!w||!h)continue
    const map=document.querySelector('#'+id+' feImage')
    if(map.getAttribute('width')===String(w)&&map.getAttribute('height')===String(h))continue
    const texture=document.createElement('canvas')
    texture.width=w;texture.height=h
    const ctx=texture.getContext('2d')
    const image=ctx.createImageData(w,h)
    const bevel=Math.min(id==='footer-refraction'?25:17,h*.32)
    // Smooth inward sampling along each bevel. The middle remains optically flat.
    const profile=distance=>{
      const t=Math.max(0,Math.min(1,1-distance/bevel))
      return t*t*(3-2*t)
    }
    for(let y=0;y<h;y++){
      for(let x=0;x<w;x++){
        const i=(y*w+x)*4
        const dx=profile(x+.5)-profile(w-x-.5)
        const dy=profile(y+.5)-profile(h-y-.5)
        image.data[i]=Math.round(127.5+dx*112)
        image.data[i+1]=Math.round(127.5+dy*112)
        image.data[i+2]=128;image.data[i+3]=255
      }
    }
    ctx.putImageData(image,0,0)
    map.setAttribute('x','0');map.setAttribute('y','0')
    map.setAttribute('width',w);map.setAttribute('height',h)
    map.setAttribute('href',texture.toDataURL('image/png'))
  }
}
  return {mobileGlass,updateGlassRefraction}
}
