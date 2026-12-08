import {OUTLETS} from './codebook.js';
import {assignGeneratedMainTopic} from './demo-topic.js';

const PLACES = ['במתחם הנחל','ברובע הגנים','באזור התחנה','בקריית המחקר','במתחם הנמל','בשכונת החורש'];
const STORIES = [
  {topic:'local',subject:'תוכנית התחבורה החדשה',detail:n=>`בשלב הראשון יתווספו ${n} תחנות.`,updates:[
    'העירייה הציגה קווי אוטובוס חדשים','משרד התחבורה אישר את שלב הניסוי','פורסם מסלול הקווים המתוכנן','התושבים הוזמנו להעביר הערות למסלול','נבחנת הוספת קווים בשעות הערב','ועדת התחבורה תדון בנגישות התחנות','נהגי האוטובוסים יחלו בהכשרה למסלולים','פורסם לוח הזמנים לפתיחת הקווים','נציגי השכונות ביקשו תגבור בסופי שבוע','צוות התכנון יפרסם תשובות לשאלות התושבים']},
  {topic:'health',subject:'הקמת מרכז הבריאות הקהילתי',detail:n=>`התוכנית כוללת ${n} חדרי טיפול.`,updates:[
    'קופת החולים הציגה את התכנון הראשוני','העירייה אישרה הקצאת שטח למרכז','פורסמה רשימת השירותים המתוכננים','נבחנת פתיחת מרפאת ערב','צוות רפואי החל בגיוס אנשי מקצוע','נציגי התושבים ביקשו להרחיב את שירותי הילדים','המרכז יכלול שירות ייעוץ מרחוק','פורסם לוח הזמנים לעבודות הבנייה','נפתחה הרשמה למפגש הסברה על המרכז','משרד הבריאות יבחן את תוכנית הנגישות']},
  {topic:'science-tech',subject:'ניסוי החיישנים לחיסכון במים',detail:n=>`בניסוי ישתתפו ${n} מבנים.`,updates:[
    'חוקרים הציגו מערכת לאיתור נזילות','העירייה אישרה התקנת חיישנים במבני ציבור','החלה בדיקת דיוק של מערכת ההתראה','צוות המחקר פרסם את מתווה הניסוי','התושבים הוזמנו למפגש עם המפתחים','נבחנת הרחבת המערכת למוסדות חינוך','התקבלו נתוני המדידה הראשונים','מומחי אבטחה יבדקו את הגנת הנתונים','צוות הפיתוח יבחן את צריכת החשמל','תוצאות הניסוי יוצגו בכנס טכנולוגיה']},
  {topic:'culture',subject:'פסטיבל המוזיקה העירוני',detail:n=>`בפסטיבל מתוכננות ${n} הופעות.`,updates:[
    'פורסמה תוכנית ההופעות הראשונית','נפתחה ההרשמה להופעות הפתוחות','אמנים מקומיים יצטרפו לבמה המרכזית','העירייה הודיעה על הסדרי תחבורה מיוחדים','פורסמו זמני פתיחת מתחמי המופעים','בתי הספר למוזיקה יקיימו סדנאות לקהל','נבחנת הוספת מופע למשפחות','ההפקה פרסמה את מפת הנגישות','מרכזי הקהילה יפתחו במות נוספות','פורסמו פרטים על אירוע הסיום']},
  {topic:'environment',subject:'שיקום הגן הציבורי',detail:n=>`במסגרת העבודות יישתלו ${n} עצים.`,updates:[
    'פורסמה תוכנית השיקום של השטח הירוק','העירייה אישרה תקציב לשבילי הליכה','נפתחה הרשמה ליום נטיעות קהילתי','צוות אקולוגים החל בסקר הצמחייה','הוצגה תוכנית השקיה חסכונית','תושבי השכונה ביקשו להוסיף אזורי צל','נבחנת הקמת גינת פרפרים','פורסם מועד תחילת העבודות','בתי הספר יצטרפו לפרויקט המעקב הסביבתי','צוות התכנון הציג את מפת הגן החדשה']},
  {topic:'sport',subject:'אליפות הספורט הקהילתית',detail:n=>`לתחרות נרשמו ${n} קבוצות.`,updates:[
    'פורסם לוח המשחקים הראשוני','נבחרות מקומיות החלו בהכנות לטורניר','נפתחה הרשמה לאימונים לקראת האליפות','העירייה תתגבר את התחבורה למגרשים','צוותי השיפוט קיימו תדרוך לקראת הפתיחה','פורסמו שעות האימונים הפתוחים לקהל','בתי הספר יארחו פעילויות לצד התחרות','נבחנת הוספת מקצה לספורט מותאם','המארגנים פרסמו את הסדרי הכניסה','פורסמו פרטים על טקס הסיום']},
];

export function shuffledSources(random = Math.random) {
  const sources = OUTLETS.slice();
  for (let i = sources.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [sources[i], sources[j]] = [sources[j], sources[i]];
  }
  return sources;
}

/** A fictional story has multiple distinct updates, never invented updates to a real article. */
export function generatedStoryCluster(startSerial, size, now, random = Math.random) {
  const seed = BigInt(startSerial), story = STORIES[Math.floor(random() * STORIES.length)];
  const place = PLACES[Math.floor(random() * PLACES.length)];
  const subject = `${story.subject} ${place}`, id = `generated-story-${seed}`;
  return shuffledSources(random).slice(0, size).map((outlet, index) => {
    const serial = seed + BigInt(index);
    const title = `${subject}: ${story.updates[index]}. ${story.detail((seed + 3n).toString())}`;
    return assignGeneratedMainTopic({
      externalId:`${id}-${index}`, source:'simulated', outlet:`Generated story / ${outlet.name} position`, outletId:outlet.id,
      title, text:title, category:story.topic, primaryCategory:story.topic,
      primaryCategoryMethod:'generated-scenario-not-publisher',
      raw:{synthetic:true, generated:true, demo:true, generator:'cross-source-stories-v1', serial:serial.toString(), generatedAt:now,
        assignedPositionOnly:true, demoClusterId:id, demoClusterSubject:subject, demoClusterIndex:index + 1,
        demoClusterSize:size, demoClusterMethod:'generated-fictional-story'},
    });
  });
}

const STOP_WORDS = new Set('לאחר בעקבות במהלך לקראת ישראל חדשות עדכון דיווח ראשון עכשיו היום אתמול צילום אמרו אומר אמרה שהיה יותר the with from that this after says said news breaking update about into over have will'.split(' '));
function terms(item) {
  return new Set(String(item.title || item.text || '').normalize('NFKC').toLowerCase().split(/[^\p{L}\p{N}]+/u)
    .filter(word => word.length >= 4 && !STOP_WORDS.has(word) && !/^\d+$/.test(word)));
}
/** Conservative headline overlap, not a factual claim that an inferred story link is correct. */
export function relatedPublisherCluster(queue, size, random = Math.random) {
  const anchors = queue.slice();
  const wordSets = new Map(queue.map(item => [item, terms(item)]));
  for (let i = anchors.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1)); [anchors[i], anchors[j]] = [anchors[j], anchors[i]];
  }
  for (const anchor of anchors) {
    const words = wordSets.get(anchor), sources = new Set([anchor.outletId]), group = [anchor];
    if (words.size < 2) continue;
    for (const item of queue) {
      if (sources.has(item.outletId)) continue;
      const overlap = [...wordSets.get(item)].filter(word => words.has(word));
      if (overlap.length < 2) continue;
      sources.add(item.outletId); group.push(item);
      if (group.length === size) return group;
    }
  }
  return null;
}
