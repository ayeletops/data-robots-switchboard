/** One master stop owns alerts, auditions and speech, including pending audio unlocks. */
export function createAudioControl({prepare,stopAlerts,stopNarration}){
  let enabled=false,generation=0;
  return {
    get enabled(){return enabled;},
    async enable(){
      const request=++generation;
      try{await prepare();}catch(error){if(request!==generation)return false;throw error;}
      if(request!==generation)return false;
      enabled=true;return true;
    },
    mute(){generation++;enabled=false;stopAlerts();},
    stop(){this.mute();stopNarration();},
  };
}
