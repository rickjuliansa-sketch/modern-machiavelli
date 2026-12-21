// Reader-selectable themes. Each is named after a city and a year that changed how power works.
// Keys: bg page, card panels, ink text, mute secondary text, acc accent, on text on accent, line rules,
// land map land, aln/als/ala map colours for NATO / SCO-only / Sahel juntas (BRICS uses the accent),
// fh headings, fb body, ft titles and reading text, fl small typed labels.
const PLEX = "'IBM Plex Sans',Inter,system-ui,sans-serif", MONO = "'IBM Plex Mono',ui-monospace,monospace",
  SERIF = "'Source Serif 4',Georgia,serif", GARA = "'EB Garamond',Georgia,serif", CORM = "'Cormorant Garamond',Georgia,serif",
  CINZ = "Cinzel,Georgia,serif", INTER = "Inter,system-ui,sans-serif", TIGHT = "'Inter Tight',Inter,sans-serif",
  PLAY = "'Playfair Display',Georgia,serif", OSW = "Oswald,'Inter Tight',sans-serif";

window.THEMES = [
 {id:'washington-1947', name:'Washington 1947', note:'The year the National Security Act created the CIA. Briefing paper, typed labels, black ink and a red stamp: the case file.', v:{bg:'#f3efe6',card:'#fffdf8',ink:'#1c1e22',mute:'#5c5850',acc:'#b3201f',line:'#dcd5c6',land:'#e0d9cb',aln:'#7f8c99',als:'#e39a8c',ala:'#6e1d17',fh:PLEX,fb:PLEX,ft:SERIF,fl:MONO}},
 {id:'florence-1513', name:'Florence 1513', note:'Machiavelli, in exile outside Florence, writes The Prince. Parchment, oak-gall ink and Medici crimson.', v:{bg:'#f5ead6',card:'#fbf4e6',ink:'#2a1a14',mute:'#6e5547',acc:'#8f1d2c',line:'#e0cdb0',land:'#e6d6b8',aln:'#8a8f78',als:'#d49aa0',ala:'#4a0f1a',fh:CORM,fb:GARA,ft:CORM,fl:GARA}},
 {id:'vienna-1815', name:'Vienna 1815', note:'The Congress of Vienna redraws Europe and invents the balance of power. Ballroom ivory, salon green and gilt.', v:{bg:'#f6f2e7',card:'#fffcf4',ink:'#1f2622',mute:'#5d625c',acc:'#2f5d50',line:'#dfd9c8',land:'#e4dfcf',aln:'#b39250',als:'#8fb3a6',ala:'#1a3a31',fh:PLAY,fb:SERIF,ft:PLAY,fl:INTER}},
 {id:'constantinople-1453', name:'Constantinople 1453', note:'The fall of the Byzantine capital ends an empire of a thousand years. Imperial purple, mosaic gold and marble.', v:{bg:'#f2edf3',card:'#fbf8fc',ink:'#221a28',mute:'#645a6c',acc:'#5b2a6e',line:'#ddd2e2',land:'#e2d9e6',aln:'#a8935a',als:'#b493c2',ala:'#2e1238',fh:CINZ,fb:GARA,ft:CINZ,fl:GARA}},
 {id:'aachen-800', name:'Aachen 800', note:'Charlemagne is crowned emperor and medieval Europe takes shape. Vellum, lapis-blue ink and carved capitals.', v:{bg:'#f1e7d0',card:'#ece0c4',ink:'#1f1612',mute:'#6a5848',acc:'#2b4a8f',line:'#d4c3a2',land:'#dccdaa',aln:'#a8231c',als:'#9fb1d8',ala:'#14244d',fh:CINZ,fb:GARA,ft:CINZ,fl:GARA}},
 {id:'bretton-woods-1944', name:'Bretton Woods 1944', note:'Forty-four nations put the dollar at the centre of world finance. Banknote paper, greenback ink and gold.', v:{bg:'#eef0e6',card:'#f8f9f3',ink:'#17221b',mute:'#56604f',acc:'#1e5b3e',line:'#d5dacb',land:'#dce0d2',aln:'#b08d3c',als:'#93b9a2',ala:'#0e3322',fh:SERIF,fb:PLEX,ft:SERIF,fl:MONO}},
 {id:'yalta-1945', name:'Yalta 1945', note:'Roosevelt, Churchill and Stalin divide post-war Europe on the Crimean coast. Black Sea teal, sea-salt white and rust.', v:{bg:'#edf0ee',card:'#fafbfa',ink:'#182224',mute:'#57625f',acc:'#0f5c63',line:'#d6dcd9',land:'#dde2df',aln:'#9b5a3c',als:'#7fb0b4',ala:'#08363a',fh:OSW,fb:PLEX,ft:OSW,fl:PLEX}},
 {id:'suez-1956', name:'Suez 1956', note:'Egypt seizes the canal and two old empires learn their limits. Desert sand, canal blue and burnt orange.', v:{bg:'#f0e5cc',card:'#faf4e4',ink:'#262017',mute:'#66594a',acc:'#1f5f8b',line:'#dccdaa',land:'#e3d5b5',aln:'#b5651d',als:'#8fb5d0',ala:'#0f3550',fh:TIGHT,fb:INTER,ft:TIGHT,fl:INTER}},
 {id:'berlin-1961', name:'Berlin 1961', note:'The Wall goes up overnight. Teletype khaki, olive drab and checkpoint red, in typewriter type.', v:{bg:'#e6e2d3',card:'#f2efe4',ink:'#23261f',mute:'#585b4d',acc:'#b02a1d',line:'#cfcab6',land:'#d6d1bd',aln:'#5b6430',als:'#d99a8f',ala:'#6d1c14',fh:MONO,fb:PLEX,ft:MONO,fl:MONO}},
 {id:'havana-1962', name:'Havana 1962', note:'Thirteen days of the Cuban Missile Crisis, followed through the night. A dark theme: night green, flamingo coral and cream.', dark:true, v:{bg:'#14211f',card:'#1c2c29',ink:'#f1ebdd',mute:'#a9b3a9',acc:'#ff7a5c',on:'#1a0f0b',line:'#2c3f3b',land:'#24342f',aln:'#6f8fa6',als:'#9c4b3c',ala:'#e8c07a',fh:PLAY,fb:INTER,ft:PLAY,fl:INTER,g:'#9fd0a0',b:'#9fc3e0',r:'#ff8f7a'}},
 {id:'beijing-1972', name:'Beijing 1972', note:'Nixon goes to China and the Cold War map shifts. Rice paper, jade green and lacquer vermilion.', v:{bg:'#f4f0e6',card:'#fffdf6',ink:'#1d221f',mute:'#5b605a',acc:'#1f7a5a',line:'#ddd8c9',land:'#e3dece',aln:'#c0392b',als:'#8cc2ad',ala:'#0f4a35',fh:SERIF,fb:PLEX,ft:SERIF,fl:PLEX}},
 {id:'reykjavik-1972', name:'Reykjavik 1972', note:'Fischer against Spassky: the Cold War played out on a chessboard. Black and white squares and one sharp red.', v:{bg:'#fafafa',card:'#ffffff',ink:'#0c0c0c',mute:'#555555',acc:'#d0201a',line:'#dedede',land:'#e4e4e4',aln:'#3a3a3a',als:'#f0a39d',ala:'#7a0f0b',fh:TIGHT,fb:INTER,ft:TIGHT,fl:INTER}}
];

window.applyTheme = function (i) {
  const t = THEMES[i] || THEMES[0];
  const v = Object.assign({on:'#fff', g:'#2f6b3a', b:'#245a8a', r:t.v.acc}, t.v);
  const map = {aln:'al-n', als:'al-s', ala:'al-a'};
  const root = document.documentElement.style;
  for (const [k, x] of Object.entries(v)) root.setProperty('--' + (map[k] || k), x);
  document.documentElement.style.colorScheme = t.dark ? 'dark' : 'light';
  const m = document.querySelector('meta[name=theme-color]');
  if (m) m.content = v.bg;
};
