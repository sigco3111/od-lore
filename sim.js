const C=require('./src/core.js');const s=C.newSave();let log=[];
function best(){ // 단순 육성 정책: 가장 싼 레벨업을 우선, 편성은 코스트 한도 내 높은 레벨 우선
  const ids=Object.keys(C.CLASSES).filter(i=>C.isUnlocked(s,i));
  return ids;}
for(let round=0;round<60;round++){
  // 클리어 안 한 첫 스테이지 우선, 아니면 마지막 반복
  let st=[0,1,2].find(i=>!s.cleared[i]); if(st===undefined) st=2;
  const sq=[];let cost=0;const pool=Object.keys(C.CLASSES).filter(i=>C.isUnlocked(s,i)&&s.levels[i]>=1).sort((a,b)=>s.levels[b]-s.levels[a]);
  s.squad=[];for(const id of pool.concat(pool)){if(s.squad.length<4&&C.squadCost(s.squad)+C.CLASSES[id].cost<=s.costCap)s.squad.push(id);}
  const b=C.newBattle(s,st);let n=0;while(!b.over&&n++<800)C.aiStep(b);
  const r=C.finish(s,b);
  // 레벨업: 편성 클래스 중 가장 낮은 레벨 우선, 해금 신규 클래스도
  let guard=0;while(guard++<50){const c=Object.keys(C.CLASSES).filter(i=>C.isUnlocked(s,i)).sort((a,b)=>(s.levels[a]||0)-(s.levels[b]||0));let ok=false;for(const i of c){if(C.levelUp(s,i)){ok=true;break;}}if(!ok)break;}
  log.push(`r${round} st${st} ${b.over} gold${s.gold} cap${s.costCap} lv${JSON.stringify(s.levels)}`);
  if(s.cleared[0]&&s.cleared[1]&&s.cleared[2]&&round>25)break;
}
console.log(log.filter((_,i)=>i%3==0||i==log.length-1).join('\n'));console.log('cleared',s.cleared);
