// 전체 진행 시뮬레이션: 신규 세이브로 8개 스테이지를 순서대로 공략 가능한지 검증
const C=require('./src/core.js');const s=C.newSave();let log=[];
for(let round=0;round<300;round++){
  let st=[0,1,2,3,4,5,6,7,8,9,10,11].find(i=>!s.cleared[i]); if(st===undefined) break;
  const pool=Object.keys(C.CLASSES).filter(i=>C.isUnlocked(s,i)&&(s.levels[i]||0)>=1).sort((a,b)=>(C.CLASSES[b].tier-C.CLASSES[a].tier)||((s.levels[b]||0)-(s.levels[a]||0)));
  s.squad=[];for(const id of pool){if(s.squad.length<4&&C.squadCost(s.squad)+C.CLASSES[id].cost<=s.costCap)s.squad.push(id);}
  const b=C.newBattle(s,st);let n=0;while(!b.over&&n++<800)C.aiStep(b);
  const r=C.finish(s,b);
  let guard=0;while(guard++<50){const c=Object.keys(C.CLASSES).filter(i=>C.isUnlocked(s,i)).sort((a,b)=>((s.levels[a]||0)-(s.levels[b]||0)));let ok=false;for(const i of c){if(C.levelUp(s,i)){ok=true;break;}}if(!ok)break;}
  log.push(`r${round} st${st+1} ${b.over} t${b.count} gold${s.gold} cap${s.costCap}`);
  if(round%10==0||b.over==='win') console.log(log[log.length-1]);
}
console.log('cleared stages:',Object.keys(s.cleared).length,'/12 levels',JSON.stringify(s.levels));
