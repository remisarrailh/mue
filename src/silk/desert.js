// The terrain is painted once at half resolution. Trails and flags move above it.
let hollowSand;
function hollowDesert() {
  if (hollowSand) return hollowSand;
  hollowSand=document.createElement('canvas');
  hollowSand.width=320;
  hollowSand.height=148;
  const g=hollowSand.getContext('2d');
  const {sin,cos,floor}=Math;
  let seed=341;
  function random() {
    seed=seed*16807%2147483647;
    return seed/2147483647;
  }
  function r(x,y,w,h,c) {
    g.fillStyle=c;
    g.fillRect(floor(x),floor(y),w,h);
  }
  function shape(x,y,w,h,c) {
    for(let i=-h;i<=h;i++) {
      const radius=Math.round(w*Math.sqrt(1-i*i/(h*h)));
      r(x-radius,y+i,2*radius,1,c);
    }
  }
  r(0,0,320,148,'#e99d5c');
  for(let j=-1;j<12;j++) {
    for(let x=0;x<320;x++) {
      const y=j*15+6*sin(x*.047+j*.8)+3*cos(x*.12+j);
      const shade=4+3*sin(x*.079+j*7);
      r(x,y-6,1,7,'#f1ac63');
      r(x,y-2,1,3,'#ffcb78');
      r(x,y,1,Math.ceil(shade),'#d6814f');
      if(shade>5) r(x,y,1,2,'#c36a49');
    }
  }
  for(let i=0;i<1900;i++) r(random()*320,random()*148,random()>.9?3:1,1,random()>.5?'#ffde8e75':'#97423738');
  // A fault in the sandstone, with a bright western lip and stepped walls.
  for(let y=0;y<148;y++) {
    const x=224-y*.88+10*sin(y*.096)+3*sin(y*.32);
    const width=5+floor(3*cos(y*.16))+floor(random()*3);
    r(x-width-3,y,width*2+8,1,'#ffcf83');
    r(x-width,y,width*2+5,1,'#a24e40');
    r(x-width+2,y,width*2,1,'#713746');
    r(x-width+4,y,width,1,'#45283b');
    r(x+width,y,3,1,'#d6794b');
  }
  function mesa(x,y,w,height) {
    shape(x+height*.55,y+2,w+height*.6,Math.ceil(w*.46),'#b75f45');
    for(let j=0;j<height;j++) {
      const span=floor(w-j*.29-(j>height*.55?2:0));
      r(x-span,y-j,span*2,1,'#743745');
      r(x-span,y-j,span,1,j%6===0?'#ab4b39':'#ce6840');
      r(x-span,y-j,3,1,'#ed9354');
      r(x+2,y-j,3,1,'#a24a3e');
    }
    shape(x,y-height,w-floor(height*.29)-2,3,'#f6ae66');
    r(x-w+floor(height*.29)+3,y-height,5,1,'#ffe19b');
  }
  for(const [x,y] of [[2,61],[105,9],[308,80],[189,141],[12,142],[300,13],[104,96]]) {
    mesa(x+10,y-2,7,10);
    mesa(x,y,10,16);
    mesa(x-9,y+3,6,6);
  }
  function palm(x,y) {
    r(x,y,8,2,'#b36346');
    r(x,y-10,2,11,'#693438');
    r(x+1,y-9,1,7,'#c97439');
    for(const side of [-1,1]) for(let j=0;j<6;j++) {
      r(x+j*side,y-11+floor((j-2)**2/3),2,3,'#285451');
      r(x+j*side,y-12+floor((j-2)**2/3),2,1,'#8eac54');
      r(x+j*side,y-14+j,2,2,'#427856');
    }
  }
  for(const [x,y] of [[34,82],[199,28]]) {
    for(const [w,h,c] of [[21,8,'#ffdc8a'],[18,6,'#73cfaa'],[14,5,'#28888b'],[10,3,'#23556a']]) {
      shape(x,y,w,h,c);
      shape(x+11,y-4,w-6,h-1,c);
    }
    r(x-6,y-2,6,1,'#abffe0');
    r(x+7,y,4,1,'#abffe0');
    palm(x-13,y-2);
    palm(x+1,y-6);
    palm(x+16,y+4);
  }
  return hollowSand;
}
