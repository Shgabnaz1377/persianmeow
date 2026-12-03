const fs=require('fs');const f='r2work/json/b2-youth-slang.json';const d=JSON.parse(fs.readFileSync(f,'utf8'));
const P=d.reading2.paragraphs, I=d.it.paragraphs;
for (let i=1;i<5;i++){const p=P[i];
 p.fa='پرسش: '+p.fa.replace(/؟ /,'؟ آرشیا: ');
 p.tr='porsesh: '+p.tr.replace(/\? /,'? Ârshiyâ: ');
 p.en='Q: '+p.en.replace(/^"/,'').replace(/\?" "/,'? Arshia: ').replace(/"$/,'');
 I[i].it='D: '+I[i].it.replace(/^«/,'').replace(/\?» «/,'? Arshia: ').replace(/»$/,'');
}
fs.writeFileSync(f,JSON.stringify(d,null,1));
