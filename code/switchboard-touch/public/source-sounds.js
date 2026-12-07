import {OUTLETS,identifyOutlet} from './codebook.js';
export {OUTLETS};

export const SOUND_REVISION='outlet-percussion-v2';
export const SOUND_PALETTES=[
 {id:'drums',name:'Drums & percussion',description:'A fixed recorded drum or percussion voice for every outlet.'},
 {id:'wood',name:'Wood & skin',description:'A wood-and-skin emphasis, with a distinct percussion voice for every outlet.'},
 {id:'metal',name:'Mallets & metal',description:'A mallet-and-metal emphasis, completed with distinct drum and percussion voices.'},
];
export const PERCUSSION_PITCH_STEPS=[-5,-3,0,2,4,7,9,12];
// Each column has 26 distinct recorded instrument identities. Palettes may share instruments.
const VOICES={
 "ynet":["snare drum", "woodblock", "vibraphone"],
 "n12":["bass drum", "cajon", "cowbell"],
 "channel13":["tom high", "bongo high", "glockenspiel"],
 "kan":["frame drum", "frame drum", "tubular bells"],
 "channel14":["tom low", "muted hand drum", "agogo"],
 "i24news":["darbuka", "darbuka", "hi-hat"],
 "walla":["conga", "conga", "cabasa"],
 "haaretz":["cajon", "marimba", "marimba"],
 "israel-hayom":["bongo high", "bongo low", "bass drum"],
 "maariv":["bongo low", "tom high", "rope snare"],
 "hamal":["stick click", "stick click", "stick click"],
 "mako":["hand clap", "hand clap", "hand clap"],
 "v1":["hi-hat", "shaker", "shaker"],
 "calcalist":["woodblock", "slit drum", "woodblock"],
 "globes":["cowbell", "claves", "claves"],
 "themarker":["claves", "kalimba", "kalimba"],
 "bizportal":["cabasa", "cabasa", "conga"],
 "ice":["shaker", "tom low", "tom high"],
 "arutz7":["tambourine", "tambourine", "tambourine"],
 "srugim":["agogo", "agogo", "darbuka"],
 "kikar":["rope snare", "rope snare", "bongo high"],
 "bhol":["slit drum", "bass drum", "slit drum"],
 "0404":["concert bass drum", "concert bass drum", "concert bass drum"],
 "hidabroot":["muted hand drum", "cowbell", "muted hand drum"],
 "one":["tom stick", "tom stick", "tom stick"],
 "sport5":["timpani", "timpani", "timpani"],
};
export function sourceSound(value,palette='drums'){
 const outletId=identifyOutlet(value),column=Math.max(0,SOUND_PALETTES.findIndex(p=>p.id===palette));
 return {outletId,instrument:VOICES[outletId]?.[column]||'claves',palette:SOUND_PALETTES[column].id};
}
export function sourceSoundRows(palette='drums'){return OUTLETS.map(o=>({...o,...sourceSound(o.id,palette)}));}
