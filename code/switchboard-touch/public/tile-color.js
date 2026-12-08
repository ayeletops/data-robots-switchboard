import {generatedMainTopic} from './demo-topic.js';
import {TOPICS,UNKNOWN,topic} from './codebook.js';
import {analyzeTopics,classifyCategory} from './classification.js';
const known=value=>TOPICS.some(t=>t.id===value);
const aliases={finance:'economics','foreign-affairs':'world'};
const extraRules=[
 ['security',/עזה|חמאס|חיזבאללה|חזבאללה|לבנון|איראן|תקיפ|תקפו|פיצוץ|נשק|לוחמ|צהל|צה[״"]ל|gaza|hamas|hezbollah|airstrike|iran/i],
 ['politics',/נתניהו|לפיד|בנט|ליברמן|סמוטריץ|בן גביר|נשיא המדינה|שר החוץ|ראש הממשלה|netanyahu|prime minister/i],
 ['world',/טראמפ|ביידן|פוטין|סין|יפן|גרמניה|קנדה|ספרד|האו[״"]ם|נאט[״"]ו|trump|putin|china|germany/i],
 ['justice',/חשוד|חשודים|עבירות|פרקליטות|כתב אישום|מאסר|רצח|court|suspect|prosecutor/i],
 ['local',/כביש|תאונה|תאונות|רכבת|אוטובוס|רמזור|road|traffic|railway/i],
 ['culture',/הופעה|זמר|זמרת|שחקנית|תערוכה|תערוכת|יצירה|אמנות|art exhibition|singer|concert/i],
];
/** Presentation only: keep publisher framing intact; only paced DEMO headlines may infer color. */
export function tileColor(item){
 const generated=generatedMainTopic(item);if(generated)return {category:generated.id,color:topic(generated.id).color,method:generated.method,inferred:false,publisherUnknown:false};
 const publisherUnknown=!known(item?.primaryCategory);
 if(!publisherUnknown)return {category:item.primaryCategory,color:topic(item.primaryCategory).color,method:item.raw?.synthetic?'generated-scenario-category':'publisher-category',inferred:false,publisherUnknown:false};
 if(item?.raw?.demoPaced){
  const content=item.text||item.title||'',analysis=analyzeTopics(content),related=[...(item.relatedTopics||[]),...analysis.relatedTopics].filter(known);
  const classified=classifyCategory(content).category,legacy=aliases[item.category]||item.category;
  const category=related[0]||extraRules.find(([,pattern])=>pattern.test(content))?.[0]||(known(legacy)?legacy:null)||(known(aliases[classified]||classified)?aliases[classified]||classified:null);
  if(category)return {category,color:topic(category).color,method:'demo-inferred-topic',inferred:true,publisherUnknown:true};
 }
 return {category:UNKNOWN.id,color:UNKNOWN.color,method:'unknown-category',inferred:false,publisherUnknown:true};
}
