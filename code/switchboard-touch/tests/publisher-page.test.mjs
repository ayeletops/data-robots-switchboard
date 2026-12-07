import test from 'node:test';
import assert from 'node:assert/strict';
import {FEEDS,OUTLETS,parseFeed,parsePublisherPage,MAX_FEED_BYTES,getFeeds} from '../lib/news-feeds.ts';
import {createConsole,ingestItem} from '../public/operator-state.js';
const feed=id=>FEEDS.find(s=>s.id===id);
const next=value=>`<script id="__NEXT_DATA__" type="application/json">${JSON.stringify({props:{pageProps:value}})}</script>`;

test('N12 uses its own editorial page and keeps stable article identity, not the mako mixed RSS',()=>{
 const html=next({pageData:{components:[{title:{text:'הכנסת דנה בתקציב בית חולים'},itemUrl:{url:'https://www.mako.co.il/news-politics/2026_q4/Article-fixture.htm#main_article=1'},date:{datetime:'2026-12-07T17:30'}}]}});
 const a=parsePublisherPage(html,feed('n12'))[0];assert.equal(a.source,'n12');assert.equal(a.inputKind,'publisher-page');assert.equal(a.publishedAt,null,'do not invent a zone for unzoned publisher time');assert.equal(a.primaryCategory,null);assert.ok(a.relatedTopics.includes('politics'));assert.match(feed('n12').url,/n12\.co\.il/);
 const revised=parsePublisherPage(html.replace('בית חולים','בתי ספר'),feed('n12'))[0];assert.equal(a.id,revised.id);assert.ok(!a.url.includes('#'));
});
test('Hamal and V1 preserve explicit publisher timestamps and never narrate full post bodies',()=>{
 const t=Date.UTC(2026,11,7,15,0);const hamal=parsePublisherPage(next({items:[{active:true,body:[{type:'title',value:'דיווח בדיקה מכותרת ציבורית'},{type:'text',value:'Long body must not be copied'}],metaData:{slug:'fixture-12345'},publishedAt:t}]}),feed('hamal'))[0];assert.equal(hamal.publishedAt,new Date(t).toISOString());assert.equal(hamal.body,'');assert.ok(!hamal.text.includes('Long body'));
 const v1=parsePublisherPage(next({shorts:[{title:'כותרת בדיקה חדשה בערוץ',shareUrl:'https://www.v-1.co.il/news/2026/shorts-fixture.htm',publishDate:t}]}),feed('v1'))[0];assert.equal(v1.source,'v1');assert.equal(v1.publishedAt,new Date(t).toISOString());
});
test('HTML inputs use same-publisher article links, reject navigation/ads/privacy and preserve ASP article IDs',()=>{
 const paths={calcalist:'/market/article/fixture',bizportal:'/finance/news/article/12345',ice:'/finance/news/article/12345','0404':'/article/12345',hidabroot:'/article/12345',sport5:'/articles.aspx?FolderID=5&docID=12345'};
 for(const [id,path] of Object.entries(paths)){const f=feed(id),html=`<a href="${path}"><h2>כותרת בדיקה חדשה מהמקור</h2></a><a href="${path}">כותרת בדיקה חדשה מהמקור</a><a href="https://unrelated.example/article/12345">פרסומת חיצונית שהגיעה לאתר</a><a href="/article/99999">מדיניות פרטיות</a><a href="javascript:alert(1)">קישור מסוכן לכותרת אחרת</a>`;const items=parsePublisherPage(html,f);assert.equal(items.length,1,id);assert.equal(items[0].inputKind,'publisher-page');assert.equal(items[0].source,id);assert.equal(items[0].publishedAt,null);}
 assert.throws(()=>parsePublisherPage('x'.repeat(MAX_FEED_BYTES+1),feed('ice')),/size limit/);
});
test('only an explicit Channel 13 section supplies a publisher main category',()=>{
 const a=parsePublisherPage(next({posts:[{title:'תקציב המדינה ודיון ממשלה',link:'/item/news/politics/politics/fixture-123/'}]}),feed('channel13'))[0];assert.equal(a.primaryCategory,'politics');assert.equal(a.primaryCategoryMethod,'publisher-feed-section');
});
test('registry has 12 RSS and ten public publisher listings; four indexed inputs remain explicitly separate from direct feeds',()=>{
 assert.equal(FEEDS.filter(s=>s.format==='rss').length,12);assert.equal(FEEDS.filter(s=>s.format==='publisher-page').length,10);
 assert.deepEqual(OUTLETS.filter(s=>s.indexedAvailable).map(s=>s.id),['kan','haaretz','themarker','bhol']);
 let state=createConsole(0);state=ingestItem(state,{externalId:'public-1',source:'publisher',outlet:'ICE',outletId:'ice',text:'כותרת ציבורית',category:'unclassified'},1);assert.equal(state.board.items[0].source,'publisher');
});

test('indexed headlines require exact publisher metadata and retain their distinct transport',()=>{const source=feed('kan');const xml='<rss><channel><item><guid>a</guid><title>כותרת מהמקור הנכון - כאן</title><source url="https://www.kan.org.il">כאן</source><link>https://news.google.com/rss/articles/fixture</link></item><item><guid>b</guid><title>כותרת מאתר אחר בטעות</title><source url="https://other.example">Other</source></item><item><title>פריט ללא שיוך מאומת</title></item></channel></rss>';const items=parseFeed(xml,source);assert.equal(items.length,1);assert.equal(items[0].source,'kan');assert.equal(items[0].inputKind,'indexed-rss');assert.equal(items[0].title,'כותרת מהמקור הנכון');assert.equal(items[0].primaryCategory,null);});
