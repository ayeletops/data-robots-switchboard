import {TOPICS} from './codebook.js';
import {analyzeTopics} from './classification.js';
export const stripGeneratedAnnouncement=value=>String(value||'').replace(/^תרחיש דמיוני להדגמה\s*[:：]?\s*/u,'');
const known=value=>TOPICS.some(topic=>topic.id===value);
const canonical=value=>({finance:'economics','foreign-affairs':'world'}[value]||value);
/** Generated copy owns a topic; it does not depend on missing publisher metadata. */
export function generatedMainTopic(item){
 if(!item?.raw?.generated&&!item?.raw?.synthetic)return null;
 for(const candidate of [item.raw.demoMainTopic,item.primaryCategory,canonical(item.category),item.raw.fixture])if(known(candidate))return {id:candidate,method:'generated-scenario-topic'};
 if(item.raw.serial!==undefined){try{const serial=BigInt(item.raw.serial);if(serial>=0n)return {id:TOPICS[Number(serial%BigInt(TOPICS.length))].id,method:'generated-sequence-topic'};}catch{}}
 const inferred=analyzeTopics(item.text||item.title||'').relatedTopics.find(known);
 return {id:inferred||'local',method:inferred?'generated-inferred-topic':'generated-general-news-topic'};
}
export function assignGeneratedMainTopic(item){const main=generatedMainTopic(item);if(!main)return item;const cleanText=stripGeneratedAnnouncement(item.text),cleanTitle=typeof item.title==='string'?stripGeneratedAnnouncement(item.title):item.title;if(item.primaryCategory===main.id&&item.category===main.id&&item.raw.demoMainTopic===main.id&&cleanText===item.text&&cleanTitle===item.title)return item;return {...item,title:cleanTitle,text:cleanText,category:main.id,primaryCategory:main.id,primaryCategoryMethod:'generated-scenario-not-publisher',raw:{...item.raw,demoMainTopic:main.id,demoMainTopicMethod:main.method}};}
