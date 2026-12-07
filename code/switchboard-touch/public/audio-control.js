/** Own alert enablement and cancel stale audio across stream changes and page teardown. */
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
    resetStream(){generation++;stopAlerts();stopNarration();},
    stop(){this.mute();stopNarration();},
  };
}
