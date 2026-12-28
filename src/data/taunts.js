// Extra rival lines on the radio (the first ones, per rival, are in SPIKES of game.js). Loaded before game.js, or by require() under node (tests/test-taunts.js).
// A line = [French, English]: capitals with their accents, 30 characters at most (the line fits on screen with the first name). The test checks the form.
//   rival[k]: { grid, double, pass } on top of SPIKES, per character (0 the reference, 1 the hothead, 2 the rookie); double = we overtake him, pass = he overtakes us
//   evt: events the engine already knows, said by a random rival: impact (wall), bump (car contact), nitro, leading / trailing (player first / last at the line crossing),
//         lastLap (last lap), lastLapLeading, lastLapTrailing, dirty (very dirty car), squeezed (a rival sticks to the player for more than 4 s)
//   mapDef[id]: one line that evokes the scenery, said once around 20 s into the race, then at each line crossing
(function (G) {
  const rival = [
    { grid: [['TU VAS REGRETTER LA POLE.', 'YOU WILL MISS THE POLE.'], ['JE CONNAIS CHAQUE VIRAGE.', 'I KNOW EVERY CORNER.'], ['RESTE DANS MON SILLAGE.', 'STAY IN MY SLIPSTREAM.']],
      double: [['TU ES RAPIDE. PAS ASSEZ.', "YOU'RE FAST. NOT ENOUGH."], ['UN TOUR, PAS PLUS.', 'ONE LAP, NO MORE.'], ["JE TE LAISSE L'ILLUSION.", "I'LL LET YOU DREAM."]],
      pass: [['TOUT EST SOUS CONTRÔLE.', 'ALL UNDER CONTROL.'], ['TU AS VU MA TRAJECTOIRE ?', 'DID YOU SEE MY LINE ?'], ['REGARDE ET APPRENDS.', 'WATCH AND LEARN.']] },
    { grid: [['ON FREINE APRÈS LA LIGNE !', 'BRAKE AFTER THE LINE !'], ["PREMIER À LA CORDE, PREMIER !", 'FIRST TO THE APEX WINS !'], ['JE PARS COMME UNE BALLE !', "I'M GONNA FLY !"]],
      double: [['OH, TU VEUX JOUER ?!', 'OH, YOU WANT TO PLAY ?!'], ['CE VIRAGE EST À MOI !', 'THAT CORNER IS MINE !'], ['ATTENDS-MOI, JE VIENS !', "WAIT, I'M COMING !"]],
      pass: [['SALUE MES FEUX ARRIÈRE !', 'SAY HI TO MY TAILLIGHTS !'], ['TROP FACILE !', 'TOO EASY !'], ["T'AS RIEN VU PASSER !", 'YOU SAW NOTHING !']] },
    { grid: [["J'AI OUBLIÉ MES GANTS...", 'I FORGOT MY GLOVES...'], ['ON PEUT RECOMMENCER ?', 'CAN WE START OVER ?'], ["JE SUIS PRÊT. JE CROIS.", "I'M READY. I THINK."]],
      double: [['TU ES TROP FORT POUR MOI !', "YOU'RE TOO GOOD FOR ME !"], ['JE SUIS DERRIÈRE TOI !', "I'M RIGHT BEHIND YOU !"], ['JE VAIS COPIER TA LIGNE.', "I'LL COPY YOUR LINE."]],
      pass: [["C'EST MOI QUI PASSE ?!", 'AM I THE ONE PASSING ?!'], ["JE DOUBLE ! C'EST DINGUE !", "I'M OVERTAKING ! WOW !"], ['NE ME REGARDE PAS COMME ÇA.', "DON'T LOOK AT ME LIKE THAT."]] },
  ];
  const evt = {
    impact: [['AÏE, ÇA A SONNÉ !', 'OUCH, THAT RANG !'], ['LE MUR T\'A VU VENIR.', 'THE WALL SAW YOU COMING.'], ['TU AS GOÛTÉ LE BÉTON ?', 'HOW DOES CONCRETE TASTE ?'], ['REGARDE OÙ TU VAS !', 'WATCH WHERE YOU GO !']],
    bump: [['PAS DE CONTACT, PAS DE JEU.', 'NO CONTACT, NO GAME.'], ["TU M'AS TOUCHÉ !", 'YOU TOUCHED ME !'], ['OH ! MA PEINTURE !', 'HEY ! MY PAINT !'], ['ON SE RETROUVE APRÈS.', 'SEE YOU AFTER THIS.']],
    nitro: [['TU AS ALLUMÉ LA NITRO !', 'YOU HIT THE NITRO !'], ['ELLE EST OÙ, LA MIENNE ?', 'WHERE IS MINE ?'], ['ÇA SENT LE KÉROSÈNE !', 'SMELLS LIKE JET FUEL !'], ['ÉCONOMISE-LA UN PEU !', 'SAVE SOME FOR LATER !']],
    leading: [['TU MÈNES. ON VERRA.', "YOU LEAD. WE'LL SEE."], ['PREMIER ? DÉJÀ ?', 'FIRST ? ALREADY ?'], ['GARDE-LA, CETTE PLACE.', 'KEEP THAT SPOT.'], ["ON T'ATTEND AU VIRAGE.", "WE'LL GET YOU AT THE TURN."]],
    trailing: [['TU ES DERNIER, PILOTE.', "YOU'RE LAST, DRIVER."], ["ON T'A PERDU DE VUE !", 'WE LOST SIGHT OF YOU !'], ['LE PELOTON EST LOIN.', 'THE PACK IS FAR.'], ['RÉVEILLE-TOI UN PEU !', 'WAKE UP A LITTLE !']],
    lastLap: [['DERNIER TOUR !', 'LAST LAP !'], ['ON Y EST. TOUT SE JOUE.', "HERE WE GO. IT'S ON."], ["UN TOUR ET C'EST FINI.", 'ONE LAP AND IT IS OVER.'], ['PLUS DE CALCULS !', 'NO MORE CALCULATING !']],
    lastLapLeading: [['DERNIER TOUR, TU MÈNES !', 'LAST LAP, YOU LEAD !'], ['TIENS-LE UN TOUR !', 'HOLD IT ONE MORE LAP !'], ['JE VAIS TE PRESSER.', 'I WILL PUSH YOU.'], ['PAS DE FAUTE, MAINTENANT !', 'NO MISTAKES NOW !']],
    lastLapTrailing: [['DERNIER, DERNIER TOUR.', 'LAST PLACE, LAST LAP.'], ['IL TE RESTE UN TOUR.', 'YOU HAVE ONE LAP LEFT.'], ['UN MIRACLE, PEUT-ÊTRE ?', 'A MIRACLE, MAYBE ?'], ['TOUT DONNER, MAINTENANT !', 'GIVE EVERYTHING NOW !']],
    dirty: [['TA VOITURE EST CRASSEUSE !', 'YOUR CAR IS FILTHY !'], ['ON NE VOIT PLUS TA COULEUR.', "CAN'T SEE YOUR COLOR."], ['UN LAVAGE ? PAS CE SOIR.', 'A WASH ? NOT TONIGHT.'], ['TU ROULES DANS LA BOUE ?', 'DRIVING THROUGH MUD ?']],
    squeezed: [['JE SUIS COLLÉ À TOI.', "I'M GLUED TO YOU."], ['ON EST CÔTE À CÔTE !', "WE'RE SIDE BY SIDE !"], ['TU SENS MON SOUFFLE ?', 'FEEL MY BREATH ?'], ["PAS UN CENTIMÈTRE D'ÉCART.", 'NOT AN INCH BETWEEN US.']],
  };
  const mapDef = {
    ville: [['LES NÉONS FILENT, SUIS-LES.', 'NEONS FLY BY, FOLLOW.'], ['LE TUNNEL AVALE LE BRUIT.', 'THE TUNNEL EATS SOUND.'], ['ET CETTE PLUIE SUR LA ROUTE !', 'THIS RAIN ON THE ROAD !'], ['LA VILLE NE DORT JAMAIS.', 'THE CITY NEVER SLEEPS.']],
    touge: [['LES ÉPINGLES SONT PIÉGEUSES.', 'THE HAIRPINS ARE TRICKY.'], ['LES SAPINS DÉFILENT !', 'PINES FLYING BY !'], ['LA CRÊTE APPROCHE.', 'THE RIDGE IS NEAR.'], ['PAS DE GLISSADE DANS LE VIDE.', "DON'T SLIDE OFF THE EDGE."]],
    wangan: [['LA CORNE DE BRUME RÉSONNE.', 'THE FOGHORN ECHOES.'], ['LES CONTENEURS DÉFILENT !', 'CONTAINERS FLYING BY !'], ['LE PONT EST DROIT. VAS-Y !', 'THE BRIDGE IS STRAIGHT. GO !'], ['LE PHARE NOUS GUETTE.', 'THE LIGHTHOUSE WATCHES.']],
    paris: [['LES PAVÉS GLISSENT !', 'THE COBBLES ARE SLIPPERY !'], ['PREMIER MÉTRO, DERNIER TOUR ?', 'FIRST TRAIN, LAST LAP ?'], ['LA PLACE EST TOUTE À NOUS.', 'THE SQUARE IS OURS.'], ['LA TOUR EIFFEL NOUS REGARDE.', 'THE TOWER IS WATCHING.']],
    canal: [['ÇA SENT LA VASE ET LE FER.', 'SMELLS OF MUD AND IRON.'], ['ATTENTION À LA PÉNICHE !', 'WATCH OUT FOR THE BARGE !'], ['LES QUAIS SONT ÉTROITS.', 'THE QUAYS ARE NARROW.'], ["L'ÉCLUSE NE PARDONNE PAS.", "THE LOCK DOESN'T FORGIVE."]],
    stade: [['ÉCOUTE LA FOULE !', 'LISTEN TO THE CROWD !'], ['LES TRIBUNES SONT EN FEU !', 'THE STANDS ARE ON FIRE !'], ["L'ARÈNE EST COMPLÈTE !", 'THE ARENA IS SOLD OUT !'], ['ILS CHANTENT TON NOM ? NON.', 'SINGING YOUR NAME ? NO.']],
    givre: [['LE VERGLAS COLLE AUX ROUES !', 'ICE CLINGS TO THE WHEELS !'], ['MES PHARES MANGENT LA NEIGE.', 'MY LIGHTS EAT THE SNOW.'], ['ATTENTION AUX PLAQUES !', 'WATCH FOR ICE PATCHES !'], ['UN FROID À FENDRE LES PNEUS.', 'COLD ENOUGH TO CRACK TIRES.']],
    terre: [['LA POUSSIÈRE ME SUFFOQUE !', 'DUST IS CHOKING ME !'], ['LES OCRES SONT BELLES ICI.', 'THE OCHRES ARE LOVELY.'], ["DU CAILLOU ET DE L'ADHÉRENCE.", 'ROCKS AND GRIP.'], ['PAS DE CADEAU ICI.', 'NO GIFTS HERE.']],
    perse: [['CES COLONNES ONT VU PIRE.', 'THESE COLUMNS SAW WORSE.'], ['LE SABLE VOLE SUR LA ROUTE.', 'SAND BLOWS ON THE ROAD.'], ['UNE ROUTE DE ROI !', 'A ROAD FIT FOR A KING !'], ['LE PALAIS EST TOUT PRÈS.', 'THE PALACE IS CLOSE.']],
    barrage: [['LE BÉTON TREMBLE SOUS NOUS.', 'THE CONCRETE SHAKES UNDER US.'], ['LA VIDANGE GRONDE EN BAS !', 'THE RELEASE ROARS BELOW !'], ["L'EAU MONTE DERRIÈRE LE MUR.", 'WATER RISES BEHIND THE WALL.'], ['NE TOMBE PAS DE LA DIGUE !', "DON'T FALL OFF THE DAM !"]],
    chapada: [['LE CANYON AVALE NOS MOTEURS.', 'THE CANYON SWALLOWS US.'], ['CETTE ROUTE EST UN MANUSCRIT.', 'THIS ROAD IS A MANUSCRIPT.'], ['LA ROCHE ROUGE EST BRÛLANTE.', 'THE RED ROCK IS BURNING.'], ['ON ROULE SUR UNE LÉGENDE.', "WE'RE DRIVING ON A LEGEND."]],
    plage: [['LE SABLE ENVAHIT TOUT !', 'SAND GETS EVERYWHERE !'], ['LES VAGUES COUVRENT LE BRUIT.', 'WAVES DROWN THE NOISE.'], ["LES PARASOLS S'ENVOLENT !", 'THE UMBRELLAS FLY AWAY !'], ["PLAYA 307, C'EST LE PARADIS.", 'PLAYA 307 IS PARADISE.']],
    rome: [['LE PEUPLE VEUT DU SPECTACLE !', 'THE PEOPLE WANT A SHOW!'], ['SERRE LA BORNE, SI TU OSES !', 'HUG THE POST, IF YOU DARE!'], ['TES CHEVAUX DORMENT ?', 'ARE YOUR HORSES ASLEEP?'], ['CÉSAR NOUS REGARDE !', 'CAESAR IS WATCHING!']],
    egee: [['LA CHAUX ÉBLOUIT, PLISSE !', 'THE WHITEWASH BLINDS !'], ['LE VILLAGE EST ÉTROIT !', 'THE VILLAGE IS NARROW !'], ['LA MER EST EN BAS. TRÈS BAS.', 'THE SEA IS BELOW. FAR BELOW.'], ['RETOUR AU PORT, ET VITE !', 'BACK TO PORT, AND FAST !']],
    area51: [['ON NOUS ÉCOUTE, ICI.', "SOMEONE'S LISTENING HERE."], ['TU CAPTES CE SIGNAL ?', 'YOU GETTING THAT SIGNAL ?'], ['LA PISTE EST À NOUS !', 'THE RUNWAY IS OURS !'], ["CETTE BASE N'EXISTE PAS.", "THIS BASE DOESN'T EXIST."]],
    piliers: [['NE REGARDE PAS EN BAS !', "DON'T LOOK DOWN !"], ['LE PONT TIENT. JE CROIS.', 'THE BRIDGE HOLDS. I THINK.'], ['ON ROULE SUR LES NUAGES.', "WE'RE ABOVE THE CLOUDS."], ['LE VIDE EST TOUT PRÈS.', 'THE VOID IS RIGHT THERE.']],
    volcan: [['LA LAVE EST FROIDE. PARAÎT-IL.', "THE LAVA'S COLD. THEY SAY."], ['LE VOLCAN DORT. ROULE !', 'THE VOLCANO SLEEPS. DRIVE !'], ['LA NEIGE COMMENCE LÀ-HAUT.', 'SNOW STARTS UP THERE.'], ['LE PORT SENT LA MORUE.', 'THE HARBOR SMELLS OF COD.']],
    lune: [['PAS UN BRUIT DEHORS.', 'NOT A SOUND OUTSIDE.'], ['LE CRATÈRE EST IMMENSE !', 'THE CRATER IS HUGE !'], ['ON DÉCOLLE SUR LA CRÊTE !', 'WE LIFT OFF AT THE RIDGE !'], ['LA TERRE NOUS REGARDE.', 'EARTH IS WATCHING US.']],
    autoroute: [['PLUS PERSONNE NE VIT ICI.', 'NOBODY LIVES HERE NOW.'], ["L'EAU A PRIS LES ENTREPÔTS.", 'WATER TOOK THE WAREHOUSES.'], ['LA SEULE RUE ENCORE OUVERTE.', 'THE ONLY STREET STILL OPEN.'], ['ATTENTION AUX ÉPAVES !', 'WATCH FOR THE WRECKS !']],
  };
  // one line from the list, preferably not yet said in this race (said: Set filled here; the whole list becomes allowed again once it is exhausted)
  const pickLine = (mapList, said) => { let L = mapList.filter(l => !said.has(l)); if (!L.length) { mapList.forEach(l => said.delete(l)); L = mapList; } const l = L[Math.random() * L.length | 0]; said.add(l); return l; };
  G.TAUNTS = { rival, evt, mapDef, pickLine };
})(typeof window !== 'undefined' ? window : globalThis);
