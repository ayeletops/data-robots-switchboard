import {OUTLETS,TOPICS} from './codebook.js';
import {assignGeneratedMainTopic,stripGeneratedAnnouncement} from './demo-topic.js';
import {generatedStoryCluster,relatedPublisherCluster} from './demo-stories.js';

export const DEMO_REVISION='mixed-headlines-v1';
const normalize=value=>String(value||'').normalize('NFKC').toLowerCase().replace(/https?:\/\/\S+/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
export function headlineKey(item){return normalize(item.raw?.generated||item.raw?.synthetic?stripGeneratedAnnouncement(item.title||item.text):item.title||item.text);}
const contexts=['בשכונת הנחל','ברובע הגנים','במרכז האזורי','במתחם התחנה','בקריית המחקר','בבית הקהילה','בקמפוס העירוני','באזור התעשייה','במרכז המבקרים','בשכונת החורש','במתחם הנמל','במרכז הספורט'];
const actions={
 politics:['ועדה ציבורית דנה בתוכנית לשיפור השירות לתושב','פורסם מסמך הצעות לקראת דיון במועצה','נפתח שימוע ציבורי על תוכנית פיתוח'],
 local:['נפתח מוקד זמני למידע לתושבים','הוצגה תוכנית לשדרוג המרחב הציבורי','הורחבו שעות הפעילות של הספרייה'],
 world:['משלחת בינלאומית פתחה מפגש בנושא שיתוף פעולה','נציגי ערים הציגו תוכנית חילופי ידע','נפתח כנס אזורי בנושא תחבורה ציבורית'],
 economics:['צוות כלכלי הציג הצעה לקרן לעסקים קטנים','פורסם סקר על פעילות מסחר מקומית','הוצגה תוכנית לעידוד יזמות'],
 health:['צוות רפואי הציג תוכנית לשירותי בריאות בקהילה','נפתחה סדנה לקידום אורח חיים פעיל','הוצג מחקר ראשוני על נגישות לטיפול'],
 'science-tech':['חוקרים הציגו ניסוי בחיישנים לחיסכון במים','צוות פיתוח הדגים רובוט לסיוע בשירות הציבורי','נפתחה מעבדה ללימודי תכנות'],
 sport:['נפתחה הרשמה לליגת ספורט קהילתית','הוצגה תוכנית אימונים לקבוצות נוער','נבחרת מקומית החלה מחזור הכנה חדש'],
 culture:['נפתח פסטיבל יצירה ומוזיקה מקומית','הוצגה תוכנית לתערוכת אמנות קהילתית','פורסם קול קורא לסדנאות תיאטרון'],
 environment:['צוות סביבתי החל מיפוי של שטחים ירוקים','הוצג ניסוי להפחתת פסולת ולמיחזור','נפתחה תוכנית לשיקום גינות ציבוריות'],
 weather:['צוות אקלים הציג תחנת מדידה חדשה','פורסם דוח הדגמה על מדידות רוח ולחות','נפתח פרויקט לימודי למעקב אחר טמפרטורות'],
 security:['החל תרגיל מתוכנן לבדיקת מערכות תקשורת','צוות חירום ערך הדרכה אזרחית מתוכננת','נערכה בדיקת ציוד במסגרת אימון שגרתי'],
 justice:['צוות משפטי פתח מפגש הסברה על זכויות אזרח','הוצג מסמך המלצות להנגשת שירותי משפט','נפתחה סדנה קהילתית לפתרון מחלוקות'],
 society:['נפתחה תוכנית חונכות לתלמידים','מרכז התנדבות הציג מיזם לשיתוף בין דורי','צוות חינוך הרחיב תוכנית ללמידה משותפת'],
 religion:['נפתחה סדנה לחקר מורשת מקומית','מרכז תרבות הציג סדרת מפגשי מסורת','הוצגה תוכנית לתיעוד סיפורים קהילתיים'],
};
const formats=[
 (a,c,n)=>`${a} ${c}; מחזור הפעילות יכלול ${n} משתתפים.`,
 (a,c,n)=>`${c}: ${a}. הוקצו ${n} מקומות למשתתפים.`,
 (a,c,n)=>`${a} ${c}. בשלב הבא ייבחנו ${n} הצעות.`,
 (a,c,n)=>`${c}: ${a}, במסגרת מסלול הכולל ${n} מפגשים.`,
];
/** Fresh fictional copy, not publisher reporting. Serial never wraps; persisted across streams. */
export function generatedFiller(serial,now=Date.now()){
 const n=BigInt(serial),topic=TOPICS[Number(n%BigInt(TOPICS.length))],outlet=OUTLETS[Number((n*11n)%BigInt(OUTLETS.length))];
 let remainder=n/BigInt(TOPICS.length);const choices=actions[topic.id]||actions.local;
 const action=choices[Number(remainder%BigInt(choices.length))];remainder/=BigInt(choices.length);
 const context=contexts[Number(remainder%BigInt(contexts.length))];remainder/=BigInt(contexts.length);
 const format=formats[Number(remainder%BigInt(formats.length))];remainder/=BigInt(formats.length);
 const amount=(remainder+3n).toString(),title=format(action,context,amount);
 return assignGeneratedMainTopic({externalId:`generated-${DEMO_REVISION}-${n}`,source:'simulated',outlet:`Generated filler / ${outlet.name} position`,outletId:outlet.id,title,text:title,category:topic.id,primaryCategory:topic.id,primaryCategoryMethod:'generated-scenario-not-publisher',raw:{synthetic:true,generated:true,demo:true,generator:DEMO_REVISION,serial:n.toString(),generatedAt:now,assignedPositionOnly:true}});
}
export function publisherHeadline(item){return {externalId:item.sourceId||item.id,source:item.inputKind==='rss'?'rss':'publisher',outlet:item.sourceName,outletId:item.source,text:item.title||item.text,title:item.title,category:item.category||'unclassified',publisherCategories:item.publisherCategories||[],primaryCategory:item.primaryCategory??null,primaryCategoryMethod:item.primaryCategoryMethod||'not-supplied',relatedTopics:item.relatedTopics||[],analysisMethod:item.analysisMethod||'not-run',publishedAt:item.publishedAt,url:item.url,raw:{demo:true,synthetic:false,demoPaced:true,arrivalContext:'demo-paced-publisher-headline',transport:item.inputKind||'rss',inputId:item.id}};}
/** Ordinary arrivals alternate real/generated; story bursts temporarily group several source updates. */
export class DemoStream{
 constructor(saved={},records=[]){this.lastWasGenerated=saved.lastWasGenerated!==false;this.nextSerial=BigInt(saved.nextSerial||'0');this.seen=new Set((saved.seen||[]).flatMap(key=>[key,normalize(stripGeneratedAnnouncement(key))]));this.queue=[];this.queued=new Set();for(const record of records)for(const item of record.state?.board?.items||[]){const key=headlineKey(item);if(key)this.seen.add(key);if(item.raw?.generated&&item.raw.serial!==undefined)this.nextSerial=this.nextSerial>BigInt(item.raw.serial)?this.nextSerial:BigInt(item.raw.serial)+1n;}this.cluster=[];for(const item of saved.queue||[])this.add(item);for(const item of saved.cluster||[]){const key=headlineKey(item);if(key&&!this.seen.has(key)&&!this.queued.has(key)&&OUTLETS.some(o=>o.id===item.outletId)){this.cluster.push(item);this.queued.add(key);}}}
 add(item){const key=headlineKey(item);if(!key||this.seen.has(key)||this.queued.has(key)||!OUTLETS.some(o=>o.id===(item.outletId||item.source)))return false;this.queue.push(item);this.queued.add(key);return true;}
 observe(rows){const groups=new Map();for(const item of rows.slice().sort((a,b)=>(Date.parse(b.publishedAt)||0)-(Date.parse(a.publishedAt)||0))){if(!OUTLETS.some(o=>o.id===item.source))continue;const list=groups.get(item.source)||[];list.push(publisherHeadline(item));groups.set(item.source,list);}let added=0;while([...groups.values()].some(g=>g.length)&&this.queue.length<130)for(const outlet of OUTLETS){const item=groups.get(outlet.id)?.shift();if(item&&this.queue.length<130&&this.add(item))added++;}return added;}
 next(now=Date.now()){if(!this.lastWasGenerated&&this.queue.length)return this.nextFiller(now);let item;while(this.queue.length){item=this.queue.shift();const key=headlineKey(item);this.queued.delete(key);if(this.seen.has(key))continue;this.seen.add(key);this.lastWasGenerated=false;return item;}return this.nextFiller(now);}
 nextFiller(now=Date.now()){let item;do{item=generatedFiller(this.nextSerial++,now);}while(this.seen.has(headlineKey(item)));this.seen.add(headlineKey(item));this.lastWasGenerated=true;return item;}
 startCluster(size,now=Date.now(),random=Math.random){
  this.cancelCluster();
  const real=relatedPublisherCluster(this.queue.filter(item=>!this.seen.has(headlineKey(item))),size,random);
  if(real){
   const chosen=new Set(real);this.queue=this.queue.filter(item=>!chosen.has(item));
   const id=`publisher-story-${this.nextSerial}-${now}`;
   this.cluster=real.map((item,index)=>({...item,raw:{...item.raw,demoClusterId:id,demoClusterSubject:real[0].title,demoClusterIndex:index+1,demoClusterSize:real.length,demoClusterMethod:'shared-headline-terms'}}));
  }else{
   do{this.cluster=generatedStoryCluster(this.nextSerial,size,now,random);this.nextSerial+=BigInt(size);}while(this.cluster.some(item=>this.seen.has(headlineKey(item))));
   for(const item of this.cluster)this.queued.add(headlineKey(item));
  }
 }
 nextCluster(now=Date.now()){
  const item=this.cluster.shift();if(!item)return this.next(now);
  const key=headlineKey(item);this.queued.delete(key);this.seen.add(key);this.lastWasGenerated=Boolean(item.raw.generated);return item;
 }
 cancelCluster(){
  const remaining=this.cluster||[];this.cluster=[];
  for(const item of remaining)if(item.raw.generated)this.queued.delete(headlineKey(item));
  this.queue.unshift(...remaining.filter(item=>!item.raw.generated&&!this.seen.has(headlineKey(item))));
 }
 snapshot(){return {version:3,lastWasGenerated:this.lastWasGenerated,nextSerial:this.nextSerial.toString(),seen:[...this.seen],queue:this.queue,cluster:this.cluster};}
}
