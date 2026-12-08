/** A registry entry alone is not proof that an input responds now. */
export function sourceAvailability(source,report){
 const configured=Boolean(source&&(source.rssAvailable||source.headlinesAvailable||source.indexedAvailable));
 if(!configured)return {disabled:true,label:'Unavailable'};
 if(!report||report.pending)return {disabled:true,label:'Checking…'};
 if(report.ok!==true||!(report.count>0))return {disabled:true,label:'Unavailable'};
 return {disabled:false,label:source.rssAvailable?'RSS':source.headlinesAvailable?'Headlines':'Indexed'};
}
