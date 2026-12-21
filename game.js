/* ==========================================================
   STILLE NACHT, BETON – Breakout zu „Sonne und Beton“
   Spiel-Logik. Lösungen sind nur als Prüfsumme gespeichert.
   ========================================================== */
(() => {
'use strict';
const GAME_MIN = 45, HINT_PENALTY = 60, COOLDOWN = 5, KEY = 'stilleNachtBeton_v1';
const $ = s => document.querySelector(s);
const screen = $('#screen');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const H = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const fmt = s => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const vib = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };

/* ---------------------------------------------------------
   RÄTSEL-DATEN
   --------------------------------------------------------- */
const ROOMS = [
{ floor: '9. OG', place: 'Treppenhaus · Poster an der Wand', topic: 'Buchcover und Filmplakat deuten', ab: 'AB 1', letter: 'H', graffiti: 'SONNE?', mood: 'beat',
  merk: 'Gestaltung beschreiben → Wirkung deuten → Bezug zum Roman herstellen. Das Cover zeigt die Härte der Gropiusstadt, das Plakat den Zusammenhalt.',
  chat: ['das poster da an der wand… kennst du das?', 'das buch über uns. sonne und beton.', 'die tür geht erst auf, wenn du checkst, was das bild sagt.'],
  voice: 'Kennst du das Bild?',
  stages: [
  { type: 'match', task: 'Auf dem vergilbten Poster: das Buchcover. Man blickt von unten in einen Innenhof zwischen Hochhäusern, die Sonne ist grell, zwischen den Häusern brechen Lichtstrahlen durch, die Farben sind Rot und Blau. <b>Ordne jedem Bildelement seine Deutung zu.</b>',
    items: ['Hochhäuser ringsum', 'grelle Sonne', 'Lichtstrahlen zwischen den Häusern', 'die Farben Rot und Blau'],
    options: [['c1', 'eingeschlossen, kein Ausweg'], ['c2', 'Hitze, schutzlos ausgeliefert'], ['c3', 'Licht bricht durch – Hoffnung'], ['c4', 'erinnert an Blaulicht – Kriminalität'], ['c5', 'Weihnachtsstimmung, Geborgenheit']],
    sol: '11h6xln',
    hints: ['Denk an die Farben von Polizei- und Krankenwagen.', 'Die Häuser stehen ringsum wie Mauern. Eine Deutung passt gar nicht zum Roman.'] },
  { type: 'mc', task: 'Daneben klebt das Filmplakat: vier Jungen von hinten, Blick auf die Gropiusstadt, Sonnenuntergang. <b>Was unterscheidet Cover und Plakat?</b>',
    options: [['p1', 'Das Cover zeigt Enge und Härte – das Plakat zeigt Freundschaft und Zusammenhalt.'], ['p2', 'Das Cover zeigt Zusammenhalt – das Plakat zeigt Enge und Härte.'], ['p3', 'Beide zeigen nur die Sonne, die Stimmung ist gleich.'], ['p4', 'Das Plakat zeigt die Schule, das Cover die Familie.']],
    sol: '18h9rwa', hints: ['Vier Jungen nebeneinander – was sagt das über ihre Beziehung?', 'Sonnenuntergang wirkt eher warm und hoffnungsvoll.'] }
  ] },

{ floor: '8. OG', place: 'Wohnungstür mit Buchstabenschloss', topic: 'Erzählform und innerer Monolog', ab: 'AB 1/2', letter: 'O', graffiti: 'WER SPRICHT', mood: 'musicbox',
  merk: '„Sonne und Beton“ hat einen Ich-Erzähler: Lukas. Man erkennt das an „ich“, „mich“, „mir“ und am Einblick in seine Gedanken.',
  chat: ['wer erzählt eigentlich unsere geschichte?', 'einer von uns. aber was für ein erzähler ist das?', 'jemand hat was in die tür gekratzt. lies genau.'],
  voice: 'Wer erzählt unsere Geschichte?',
  stages: [
  { type: 'lock', task: 'In die Tür sind sechs Merkmale gekratzt. Das Schloss will vier Buchstaben: <b>Ich-Erzähler · auktorial · personal · neutral</b>.',
    clues: ['<b>A</b> – weiß alles, kommentiert, deutet voraus', '<b>B</b> – 3. Person, aber aus der Sicht einer Figur', '<b>C</b> – 1. Person; kennt nur, was die Figur erlebt, denkt, fühlt', '<b>D</b> – nur Äußeres, wie eine Kamera', '<b>E</b> – 2. Person, spricht die Leser mit „du“ an', '<b>F</b> – erzählt rückwärts, vom Ende zum Anfang'],
    wheels: ['Ich', 'auktorial', 'personal', 'neutral'], letters: 'ABCDEF',
    sol: '19vclu7', hints: ['Der auktoriale Erzähler ist „allwissend“.', 'Der neutrale Erzähler funktioniert wie eine Kamera. E und F braucht man nicht.'] },
  { type: 'mc', task: 'Hinter der Tür flüstert es: <span class="typewriter">„Mann, ist das kalt hier. Wo sind die anderen? Ich muss hier raus, ich muss … wie spät ist es?“</span> <b>Was ist das für eine Textform?</b>',
    options: [['i1', 'innerer Monolog: Ich-Form, Präsens, Fragen, Gedankensprünge'], ['i2', 'Dialog zwischen zwei Figuren'], ['i3', 'sachlicher Bericht in der Vergangenheit'], ['i4', 'Kommentar eines allwissenden Erzählers']],
    sol: '12wn4xb', hints: ['Wer spricht hier – und mit wem?', 'Ein Selbstgespräch in Gedanken.'] },
  { type: 'mc', task: '<b>Welche Erzählform hat „Sonne und Beton“?</b>',
    options: [['e1', 'Ich-Erzähler Lukas – erkennbar an „ich/mich/mir“ und Einblick in seine Gedanken'], ['e2', 'auktorialer Erzähler, der über alle Jungs Bescheid weiß'], ['e3', 'personaler Erzähler in der Er-Form aus Lukas’ Sicht'], ['e4', 'neutraler Erzähler, der nur beschreibt, was man sieht']],
    sol: '10nk26b', hints: ['Lies die erste Seite im Kopf nach: Wer sagt „ich“?', 'Der Erzähler ist eine der Hauptfiguren.'] }
  ] },

{ floor: '7. OG', place: 'Sicherungskasten im Flur', topic: 'Lukas’ Lebenssituation', ab: 'AB 2', letter: 'F', graffiti: 'KEIN LICHT', mood: 'silent',
  merk: 'Lukas: Mutter tot, Vater arbeitslos, zweimal sitzen geblieben, Bruder Marco als Vorbild. Im Vergleich zum „Durchschnittskind“ sind seine Startchancen deutlich schlechter.',
  chat: ['hier ist der sicherungskasten.', 'kein licht = kein weg nach unten.', 'schalt nur an, was über lukas stimmt. sonst knallt’s.'],
  voice: 'Mach das Licht an.',
  stages: [
  { type: 'fuse', task: 'Acht Sicherungen, acht Zettel. <b>Schalte genau die Sicherungen an, deren Aussage auf Lukas zutrifft.</b>',
    items: ['Lukas’ Mutter ist gestorben.', 'Lukas ist Einzelkind.', 'Sein Vater ist arbeitslos.', 'Lukas ist in der 9. Klasse und zweimal sitzen geblieben.', 'Die Familie ist finanziell abgesichert.', 'Lukas schwänzt oft die Schule.', 'Sein großer Bruder Marco ist für ihn ein Vorbild.', 'Lukas’ Eltern sind verheiratet und wohnen zusammen.'],
    sol: 'x0004c', hints: ['Fünf Aussagen stimmen, drei nicht.', 'Lukas hat einen Bruder – und nur noch ein Elternteil.'] },
  { type: 'mc', task: 'Das Licht flackert an. An der Wand eine Statistik zum „Durchschnittskind“ in Deutschland (verheiratete Eltern, zwei Elternteile, finanziell gesichert …). <b>Was folgt aus dem Vergleich?</b>',
    options: [['d1', 'Lukas weicht in fast allen Punkten ab – seine Startchancen sind deutlich schlechter.'], ['d2', 'Lukas entspricht dem Durchschnitt, nur die Schule läuft schlecht.'], ['d3', 'Lukas’ Chancen sind besser als der Durchschnitt, weil er klug ist.'], ['d4', 'Der Vergleich sagt nichts über Lukas aus.']],
    sol: '11rlmg6', hints: ['Geh die Punkte durch: Eltern, Geld, Familie.', 'Ein Elternteil, kein gesichertes Einkommen, kriminelles Umfeld …'] }
  ] },

{ floor: '6. OG', place: 'Schwarzes Brett vom Hausverein', topic: 'Varianten des Deutschen', ab: 'AB 3', letter: 'F', graffiti: 'KIEZ', mood: 'beat',
  merk: 'Im Roman erzählt Lukas in Hochdeutsch, in der wörtlichen Rede sprechen die Jungen Kiezdeutsch. Kiezdeutsch ist eine eigene Variante, keine Fehlerliste.',
  chat: ['schwarzes brett. lauter zettel über sprache.', 'wir reden anders als lehrer. ist das falsch? 🤔', 'ordne erstmal, dann reden wir.'],
  voice: 'Wir reden anders.',
  stages: [
  { type: 'match', task: 'Die Zettel sind durcheinandergeraten. <b>Ordne jeder Sprachvariante ihr Merkmal zu.</b>',
    items: ['Hochdeutsch', 'Umgangssprache', 'Dialekt', 'Jugendsprache', 'Kiezdeutsch'],
    options: [['v1', 'überregional; Schule, Medien, Behörden; feste Regeln'], ['v2', 'locker, im Alltag unter Freunden und in der Familie'], ['v3', 'regional; andere Aussprache und Wörter'], ['v4', 'eine Altersgruppe; Abgrenzung; ständiger Wandel'], ['v5', 'mehrsprachige Stadtviertel; oft ohne Artikel/Präpositionen; Wörter aus Türkisch/Arabisch']],
    sol: '1gx1p3k', hints: ['„Regional“ heißt: nur in einer bestimmten Gegend.', 'Kiezdeutsch entsteht in Vierteln, in denen viele Sprachen gesprochen werden.'] },
  { type: 'mc', task: '<b>Wie setzt der Autor die Sprachformen im Roman ein?</b>',
    options: [['s1', 'Lukas erzählt in Hochdeutsch – in der wörtlichen Rede sprechen die Jungen Kiezdeutsch.'], ['s2', 'Lukas erzählt in Kiezdeutsch – die Jungen sprechen Hochdeutsch.'], ['s3', 'Der ganze Roman ist in Berliner Dialekt geschrieben.'], ['s4', 'Der ganze Roman ist in Hochdeutsch, Kiezdeutsch kommt nicht vor.']],
    sol: '2b3jk9', hints: ['Unterscheide: Erzähltext und wörtliche Rede.', 'Wenn Lukas erzählt, klingt er anders, als wenn die Jungs miteinander reden.'] }
  ] },

{ floor: '5. OG', place: 'Offener Fahrstuhlschacht · Graffiti', topic: 'Kiezdeutsch verstehen', ab: 'AB 3', letter: 'N', graffiti: 'WALLAH', mood: 'shaft',
  merk: 'Kiezdeutsch übersetzen: Yallah = los!, Tamam = okay, Çüş = krass!, dies das = und so weiter, Wallah = ich schwöre.',
  chat: ['ich hab dir was an die wand gesprüht.', 'wenn du checkst, was es heißt, kriegst du das codewort.', 'und schau nicht nach unten in den schacht.'],
  voice: 'Schau nicht nach unten.',
  stages: [
  { type: 'kiez', task: 'Fünf Tags an der Schachtwand. Zu jedem gibt es vier Übersetzungen mit Buchstaben. <b>Wähle die richtige Bedeutung – die Buchstaben ergeben das Codewort.</b>',
    items: [['Yallah', [['B', 'los!, beeil dich!'], ['K', 'ich schwöre'], ['A', 'okay'], ['R', 'Anrede für einen Freund']]],
            ['Tamam', [['E', 'okay'], ['U', 'krass!'], ['I', 'jetzt'], ['S', 'und so weiter']]],
            ['Çüş', [['T', 'krass!, heftig!'], ['M', 'los!'], ['L', 'Ersatzwort für „Ding“'], ['P', 'Mach mal auf!']]],
            ['dies das', [['O', 'und so weiter'], ['A', 'ich schwöre'], ['Z', 'Treffpunkt'], ['E', 'jetzt']]],
            ['Wallah', [['N', 'ich schwöre (bei Gott)'], ['D', 'los!'], ['G', 'okay'], ['H', 'Anrede für einen Freund']]]],
    sol: '11kdfd1', hints: ['Das Codewort ist ein Material, aus dem das ganze Haus gebaut ist.', '„Tamam“ benutzt man, wenn man einverstanden ist.'] },
  { type: 'mc', task: 'Ganz unten im Schacht leuchtet ein Handy: <span class="typewriter">„Halbe Stunde Wutzkyallee vor Videothek“</span>. <b>Was heißt das auf Hochdeutsch?</b>',
    options: [['w1', 'Wir treffen uns in einer halben Stunde vor der Videothek an der Wutzkyallee.'], ['w2', 'Die Videothek an der Wutzkyallee hat nur eine halbe Stunde geöffnet.'], ['w3', 'Vor einer halben Stunde war ich in der Videothek.'], ['w4', 'Die Wutzkyallee ist eine halbe Stunde von der Videothek entfernt.']],
    sol: '4iljid', hints: ['Kiezdeutsch lässt Artikel und Präpositionen weg. Ergänze sie im Kopf.', 'Es geht um eine Verabredung.'] }
  ] },

{ floor: '4. OG', place: 'Gegensprechanlage · Klingelschilder', topic: 'Direkte und indirekte Charakterisierung', ab: 'AB 4', letter: 'U', graffiti: '4 JUNGS', mood: 'heart',
  merk: 'Direkt: Eine Eigenschaft wird ausgesprochen („Du Angsthase!“). Indirekt: Sie zeigt sich an Verhalten, Aussehen, Sprache oder Gedanken.',
  chat: ['die klingelschilder flüstern.', 'manche sagen direkt, wie wir sind.', 'manche zeigen’s nur. drück die richtigen knöpfe.'],
  voice: 'Wie sind wir wirklich?',
  stages: [
  { type: 'di', task: 'Aus der Gegensprechanlage kommen fünf Sätze (Übungssätze). <b>Direkte (D) oder indirekte (I) Charakterisierung?</b>',
    items: ['Gino zieht den Kopf ein, als Julius laut wird.', 'Julius sagt zu Lukas: „Du bist so ein Angsthase.“', 'Lukas gibt Gino die Hälfte von seinem Döner ab.', 'Lukas erzählt: „Sanchez war der Neue, und er hatte vor nichts Angst.“', 'Julius tritt gegen die Mülltonne und brüllt durch den Hof.'],
    sol: 'o6lqt8', hints: ['Wird eine Eigenschaft ausdrücklich genannt (z. B. „Angsthase“)? Dann direkt.', 'Zwei Sätze sind direkt, drei indirekt.'] },
  { type: 'mc', task: 'Letzter Satz: <span class="typewriter">„Julius tritt gegen die Mülltonne und brüllt durch den Hof.“</span> <b>Welche Eigenschaft zeigt sich hier indirekt?</b>',
    options: [['t1', 'impulsiv'], ['t2', 'schüchtern'], ['t3', 'nachdenklich'], ['t4', 'ordentlich']],
    sol: '2alkgm', hints: ['Er handelt, ohne nachzudenken.', 'Gefühle brechen plötzlich aus ihm heraus.'] }
  ] },

{ floor: '3. OG', place: 'Schreibmaschine des Hauswarts', topic: 'Aufbau einer Charakterisierung', ab: 'AB 4/6', letter: 'N', graffiti: 'EINLEITUNG?', mood: 'musicbox',
  merk: 'Einleitung (Titel, Autor, Jahr, Figur) → Hauptteil (äußere Merkmale → Lebensumstände → Verhalten → Eigenschaften mit Beleg) → Schluss. Präsens, sachlich, mit Belegen.',
  chat: ['der hauswart hat ne charakterisierung über uns geschrieben.', 'alles durcheinander. typisch.', 'bring’s in die richtige reihenfolge.'],
  voice: 'Ordnung muss sein.',
  stages: [
  { type: 'seq', task: 'Die Blätter sind aus der Schreibmaschine gefallen. <b>Tippe sie in der richtigen Reihenfolge an.</b> (Nochmal tippen = zurücklegen)',
    items: [['s1', 'Einleitung: Titel, Autor, Erscheinungsjahr, Figur und Situation'], ['s2', 'äußere Merkmale (Alter, Aussehen)'], ['s3', 'Lebensumstände (Familie, Wohnort, Schule)'], ['s4', 'Verhalten (was die Figur tut und sagt)'], ['s5', 'Eigenschaften – immer mit Textbeleg'], ['s6', 'Schluss: Gesamteindruck, Entwicklung, eigene Meinung']],
    sol: 'km566y', hints: ['Vom Äußeren zum Inneren.', 'Erst was man sieht, dann wie die Figur lebt, dann was sie tut – daraus folgen die Eigenschaften.'] },
  { type: 'mc', task: '<b>Welcher Satz gehört so in den Hauptteil einer Charakterisierung?</b>',
    options: [['h1', 'Lukas wirkt vorsichtig, denn er hat Bedenken, als die anderen den Diebstahl planen (vgl. S. …).'], ['h2', 'Lukas war voll der Loser, weil er nie was gesagt hat.'], ['h3', 'Ich finde Lukas nett und wäre gern mit ihm befreundet.'], ['h4', 'Lukas ging in die 9. Klasse und war dort unglücklich.']],
    sol: '140op76', hints: ['Achte auf Zeitform (Präsens), Sprache (sachlich) und Beleg.', 'Eigene Meinung gehört in den Schluss.'] }
  ] },

{ floor: '2. OG', place: 'Vier Schatten im Flur', topic: 'Hauptfiguren und Gruppendynamik', ab: 'AB 5', letter: 'G', graffiti: 'WER IST WER', mood: 'voices',
  merk: 'Julius und Sanchez treten selbstbewusst auf und beeinflussen die anderen. Lukas hat Bedenken, setzt sich aber nicht durch – so kommt es zum Computerdiebstahl.',
  chat: ['vier schatten im flur.', 'das sind wir.', 'sag, wer wer ist. und lüg nicht.'],
  voice: 'Wer bin ich?',
  stages: [
  { type: 'match', task: 'An den Wänden stehen vier Schatten. Unter jedem ein Steckbrief. <b>Wer ist wer?</b>',
    items: ['Ich-Erzähler, ca. 16; Mutter tot, Vater arbeitslos; vorsichtig, empathisch, läuft in der Gruppe mit.', 'Vater trinkt und schlägt ihn; ruhig, ängstlich, naiv, leicht beeinflussbar.', 'Lebt verwahrlost beim Bruder; große Klappe, impulsiv, trägt Waffen – aber auch hilfsbereit.', 'Neu aus Marzahn, lebt bei der Mutter; selbstbewusst, abgebrüht, risikobereit.'],
    options: [['f1', 'Lukas'], ['f2', 'Gino'], ['f3', 'Julius'], ['f4', 'Sanchez'], ['f5', 'Marco']],
    sol: 'y0lw2f', hints: ['Der Ich-Erzähler ist leicht. Wer ist neu in der Gropiusstadt?', 'Marco ist Lukas’ Bruder – kein Mitglied der Clique.'] },
  { type: 'mc', task: 'Ein Schatten tritt vor: <span class="typewriter">„Ich hatte die Idee.“</span> <b>Wer hatte die Idee zum Computerdiebstahl?</b>',
    options: [['x1', 'Sanchez'], ['x2', 'Lukas'], ['x3', 'Gino'], ['x4', 'Marco']],
    sol: '4jon7m', hints: ['Es ist der Risikobereite.', 'Er ist neu aus Marzahn.'] },
  { type: 'mc', task: 'Ein Soziogramm ist an die Wand gekritzelt. <b>Was zeigt es über die Gruppe?</b>',
    options: [['g1', 'Julius und Sanchez geben den Ton an; Lukas hat Bedenken, setzt sich aber nicht durch.'], ['g2', 'Lukas ist der Anführer und überredet alle anderen.'], ['g3', 'Gino plant alles heimlich allein.'], ['g4', 'Alle vier sind gleich stark und losen alles aus.']],
    sol: '4h2ob9', hints: ['Wer tritt selbstbewusst auf, wer läuft mit?', 'Lukas ist eher vorsichtig.'] }
  ] }
];

const FINAL = { floor: 'EG', place: 'Haustür', sol: 'pvkfj2',
  hints: ['Denk an die Lichtstrahlen auf dem Buchcover aus dem 9. Stock.', 'Das Wort beginnt mit H.'] };

/* ---------------------------------------------------------
   ZUSTAND
   --------------------------------------------------------- */
let S = null;
const blank = () => ({ name: '', scares: true, voice: true, start: 0, penalty: 0, room: 0, stage: 0, rooms: ROOMS.map(() => ({ t0: 0, t1: 0, wrong: 0, hints: 0, shown: {} })),
  final: { t0: 0, t1: 0, wrong: 0, hints: 0, shown: {} }, letters: '', midnight: false, end: 0, phase: 'start' });
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } };

/* ---------------------------------------------------------
   ATMOSPHÄRE: Schnee
   --------------------------------------------------------- */
(function snow() {
  const c = $('#snow'), x = c.getContext('2d'); let W, Hh, fl = [];
  const rs = () => { const d = Math.min(devicePixelRatio || 1, 2); W = c.width = innerWidth * d; Hh = c.height = innerHeight * d; };
  rs(); addEventListener('resize', rs);
  for (let i = 0; i < 70; i++) fl.push({ x: Math.random(), y: Math.random(), r: Math.random() * 2 + .6, s: Math.random() * .0008 + .0004, w: Math.random() * 6 });
  let last = 0;
  (function f(ts) {
    requestAnimationFrame(f); if (ts - last < 40) return; last = ts;
    x.clearRect(0, 0, W, Hh); x.fillStyle = 'rgba(255,255,255,.55)';
    fl.forEach(p => { p.y += p.s * 1.6; p.w += .02; if (p.y > 1) { p.y = -.02; p.x = Math.random(); }
      x.beginPath(); x.arc((p.x + Math.sin(p.w) * .01) * W, p.y * Hh, p.r * (devicePixelRatio > 1 ? 1.6 : 1), 0, 7); x.fill(); });
  })(0);
})();

/* ---------------------------------------------------------
   FENSTERBLICK: gegenüberliegender Plattenbau, Weihnachtsdeko
   --------------------------------------------------------- */
let viewLoop = null;
function rng(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
function drawView(canvas, seed) {
  if (viewLoop) cancelAnimationFrame(viewLoop);
  const d = Math.min(devicePixelRatio || 1, 2), w = canvas.clientWidth * d, h = canvas.clientHeight * d;
  canvas.width = w; canvas.height = h; const g = canvas.getContext('2d'), R = rng(seed * 977 + 13);
  const base = document.createElement('canvas'); base.width = w; base.height = h; const b = base.getContext('2d');
  const sky = b.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#060914'); sky.addColorStop(1, '#1a1f33');
  b.fillStyle = sky; b.fillRect(0, 0, w, h);
  const mx = w * (.15 + R() * .7), my = h * .18;
  const mg = b.createRadialGradient(mx, my, 0, mx, my, h * .35); mg.addColorStop(0, 'rgba(220,230,255,.35)'); mg.addColorStop(1, 'rgba(0,0,0,0)');
  b.fillStyle = mg; b.fillRect(0, 0, w, h); b.fillStyle = '#e8ecf5'; b.beginPath(); b.arc(mx, my, h * .06, 0, 7); b.fill();
  // ferne Hochhäuser
  for (let i = 0; i < 7; i++) { const bx = R() * w, bw = w * (.08 + R() * .1), bh = h * (.35 + R() * .35);
    b.fillStyle = '#0d1018'; b.fillRect(bx, h - bh, bw, bh);
    for (let k = 0; k < 18; k++) if (R() < .35) { b.fillStyle = R() < .5 ? 'rgba(255,200,120,.5)' : 'rgba(120,160,255,.35)';
      b.fillRect(bx + R() * bw, h - bh + R() * bh, 2 * d, 2 * d); } }
  // gegenüber: großer Plattenbau
  const fx = w * .06, fw = w * .88, fy = h * .32;
  b.fillStyle = '#2a2c33'; b.fillRect(fx, fy, fw, h - fy);
  const cols = 9, rows = 6, cw = fw / cols, rh = (h - fy) / rows, wins = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = fx + c * cw + cw * .2, y = fy + r * rh + rh * .22, ww = cw * .6, wh = rh * .5;
    b.strokeStyle = '#1b1c21'; b.lineWidth = d; b.strokeRect(fx + c * cw, fy + r * rh, cw, rh);
    const roll = R(); let type = 'dark';
    if (roll < .28) type = 'warm'; else if (roll < .38) type = 'tv'; else if (roll < .46) type = 'lights'; else if (roll < .52) type = 'star';
    wins.push({ x, y, ww, wh, type, ph: R() * 6 });
    b.fillStyle = '#08090c'; b.fillRect(x, y, ww, wh);
  }
  // Balkonlinien
  b.fillStyle = '#3a3c44'; for (let r = 1; r < rows; r++) b.fillRect(fx, fy + r * rh - 2 * d, fw, 3 * d);
  const ghost = wins.filter(v => v.type === 'warm')[0];
  let last = 0;
  const loop = ts => {
    viewLoop = requestAnimationFrame(loop); if (ts - last < 110) return; last = ts;
    if (!canvas.isConnected) { cancelAnimationFrame(viewLoop); return; }
    g.drawImage(base, 0, 0); const T = ts / 1000;
    wins.forEach(v => {
      if (v.type === 'warm') { g.fillStyle = 'rgba(255,190,110,.85)'; g.fillRect(v.x, v.y, v.ww, v.wh); }
      if (v.type === 'tv') { const a = .35 + Math.abs(Math.sin(T * 3 + v.ph) * Math.sin(T * 7.3)) * .5; g.fillStyle = `rgba(110,160,255,${a})`; g.fillRect(v.x, v.y, v.ww, v.wh); }
      if (v.type === 'lights' || v.type === 'star') { g.fillStyle = 'rgba(255,170,90,.25)'; g.fillRect(v.x, v.y, v.ww, v.wh); }
      if (v.type === 'lights') { const cs = ['#ff3b3b', '#ffd23b', '#3bff7a', '#3bb6ff']; for (let k = 0; k < 6; k++) {
        const on = Math.sin(T * 2 + k + v.ph) > 0; g.fillStyle = on ? cs[k % 4] : '#222'; g.beginPath(); g.arc(v.x + v.ww * (k + .5) / 6, v.y + 3 * d + Math.sin(k) * 2 * d, 1.8 * d, 0, 7); g.fill(); } }
      if (v.type === 'star') { const cx = v.x + v.ww / 2, cy = v.y + v.wh / 2, rr = Math.min(v.ww, v.wh) * .38; g.save(); g.translate(cx, cy);
        g.shadowColor = '#fff2b0'; g.shadowBlur = 10 * d; g.fillStyle = '#fff5cc'; g.beginPath();
        for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, q = k % 2 ? rr * .4 : rr; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.fill(); g.restore(); }
    });
    // Schatten im Fenster
    if (ghost && Math.sin(T * .6 + seed) > .75) { g.fillStyle = '#000'; const gx = ghost.x + ghost.ww * .5, gy = ghost.y + ghost.wh;
      g.beginPath(); g.arc(gx, gy - ghost.wh * .7, ghost.ww * .14, 0, 7); g.fill(); g.fillRect(gx - ghost.ww * .2, gy - ghost.wh * .55, ghost.ww * .4, ghost.wh * .55); }
    // Flugwarnlicht
    if (Math.sin(T * 3) > .6) { g.fillStyle = '#ff2a2a'; g.shadowColor = '#f00'; g.shadowBlur = 12 * d; g.beginPath(); g.arc(fx + fw - 10 * d, fy - 4 * d, 3 * d, 0, 7); g.fill(); g.shadowBlur = 0; }
  };
  viewLoop = requestAnimationFrame(loop);
}

/* ---------------------------------------------------------
   JUMP-SCARE
   --------------------------------------------------------- */
const SCARE_SVG = `<svg viewBox="0 0 400 520" xmlns="http://www.w3.org/2000/svg">
<defs><filter id="glitch"><feTurbulence type="fractalNoise" baseFrequency="0.02 0.4" numOctaves="2" seed="3"><animate attributeName="seed" values="1;9;3;7" dur=".3s" repeatCount="indefinite"/></feTurbulence><feDisplacementMap in="SourceGraphic" scale="18"/></filter>
<radialGradient id="face" cx="50%" cy="45%" r="55%"><stop offset="0" stop-color="#d8dcd6"/><stop offset=".6" stop-color="#7c827e"/><stop offset="1" stop-color="#111"/></radialGradient>
<radialGradient id="eye" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff"/><stop offset=".15" stop-color="#7ff3ff"/><stop offset=".35" stop-color="#000"/></radialGradient></defs>
<rect width="400" height="520" fill="#000"/>
<g filter="url(#glitch)">
<path d="M200 20 C80 30 40 160 50 300 C55 400 20 470 0 520 L400 520 C380 470 345 400 350 300 C360 160 320 30 200 20Z" fill="#141518"/>
<ellipse cx="200" cy="250" rx="98" ry="140" fill="url(#face)"/>
<ellipse cx="160" cy="215" rx="30" ry="40" fill="url(#eye)"/><ellipse cx="240" cy="215" rx="30" ry="40" fill="url(#eye)"/>
<path d="M150 320 Q200 300 250 320 Q245 420 200 440 Q155 420 150 320Z" fill="#050505"/>
<path d="M120 150 L140 200 M280 150 L262 200" stroke="#222" stroke-width="6"/></g></svg>`;
async function scare(kind = 'face') {
  if (!S.scares) { SFX.whisper(1.5, .25); return; }
  vib([80, 40, 200]);
  if (kind === 'face') {
    const el = $('#scare'); el.innerHTML = SCARE_SVG; el.classList.remove('hidden'); SFX.stinger(.8);
    await sleep(750); el.classList.add('hidden'); el.innerHTML = '';
  } else { SFX.stinger(.6); redFlash(); document.body.classList.add('shake'); await sleep(400); document.body.classList.remove('shake'); }
}
function redFlash() { const f = $('#flash'); f.classList.remove('hidden'); f.style.animation = 'none'; f.offsetHeight; f.style.animation = ''; setTimeout(() => f.classList.add('hidden'), 520); }

/* ---------------------------------------------------------
   UI-HILFEN
   --------------------------------------------------------- */
function toast(msg, ms = 1800) { const t = $('#toast'); t.textContent = msg; t.classList.remove('hidden'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.add('hidden'), ms); }
function modal(html, btns) {
  return new Promise(res => {
    $('#modalBody').innerHTML = html; const bx = $('#modalBtns'); bx.innerHTML = '';
    btns.forEach(([label, val, cls]) => { const b = document.createElement('button'); b.className = 'btn ' + (cls || ''); b.textContent = label;
      b.onclick = () => { $('#modal').classList.add('hidden'); res(val); }; bx.appendChild(b); });
    $('#modal').classList.remove('hidden');
  });
}
function hud(show) { $('#hud').classList.toggle('hidden', !show); }
function setLetters() { $('#letters').textContent = S.letters.split('').join(' '); }

async function chat(lines, me = []) {
  const box = document.createElement('div'); box.className = 'chat';
  box.innerHTML = `<div class="chat-head"><div class="av"></div><div><b style="color:#cfeff3">Unbekannt</b><br>zuletzt online: Sommer</div></div>`;
  screen.appendChild(box);
  for (const raw of lines) {
    const mine = raw.startsWith('>'), sys = raw.startsWith('#'); const txt = raw.replace(/^[>#]/, '');
    let ty = null;
    if (!mine && !sys) { ty = document.createElement('div'); ty.className = 'bubble typing'; ty.innerHTML = '<i></i><i></i><i></i>'; box.appendChild(ty);
      ty.scrollIntoView({ behavior: 'smooth', block: 'end' }); await sleep(500 + Math.min(txt.length * 22, 1400)); ty.remove(); }
    else await sleep(500);
    const b = document.createElement('div'); b.className = 'bubble ' + (mine ? 'me' : sys ? 'sys' : 'ghost');
    b.innerHTML = esc(txt) + (sys ? '' : `<span class="ts">${gameClock()}</span>`);
    box.appendChild(b); if (!mine && !sys) { SFX.notify(); vib(30); }
    b.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }
  return box;
}

/* ---------------------------------------------------------
   ZEIT
   --------------------------------------------------------- */
const elapsed = () => (Date.now() - S.start) / 1000 + S.penalty;
function gameClock() {
  if (!S || !S.start) return '23:15';
  const m = 15 + Math.floor(elapsed() / 60); const hh = m >= 60 ? '00' : '23'; return `${hh}:${String(m % 60).padStart(2, '0')}`;
}
setInterval(() => {
  if (!S || !S.start || S.phase === 'results') return;
  const left = GAME_MIN * 60 - elapsed();
  $('#clock').textContent = gameClock();
  $('#countdown').textContent = left >= 0 ? `noch ${fmt(left)}` : `+${fmt(-left)} nach 0:00`;
  if (left < 0 && !S.midnight) { S.midnight = true; save(); midnight(); }
}, 500);
async function midnight() {
  document.body.classList.add('late'); SFX.bell(3); SFX.intensify();
  await sleep(1500); await scare('face');
  await modal('<h2>00:00</h2><p class="typewriter">Die Glocken schlagen Mitternacht. Das Haus hat dich gesehen.</p><p>Du kannst weiterspielen – aber die Zeit läuft weiter.</p>', [['Weiter', 1]]);
}

/* ---------------------------------------------------------
   STARTBILDSCHIRM
   --------------------------------------------------------- */
function startScreen() {
  hud(false); screen.innerHTML = `
  <div class="title-wrap">
    <div class="small" style="font-family:VT323;font-size:20px;color:var(--sodium)">24.12. · GROPIUSSTADT · BERLIN-NEUKÖLLN</div>
    <h1>Stille<br>Nacht,<br><span class="neon">Beton</span></h1>
    <div class="title-sub">Ein Breakout zu „Sonne und Beton“</div>
  </div>
  <div class="card concrete">
    <p>Es ist Heiligabend, kurz nach elf. Du bist allein in einem Hochhaus. Bis <b>Mitternacht</b> musst du unten an der Haustür sein. <b>8 Stockwerke, 8 Türen</b> – jede will etwas über den Roman wissen.</p>
    <p class="small">🎧 Kopfhörer auf, Lautstärke mittel. Stummschalter am iPhone aus. Handy nicht sperren.</p>
  </div>
  <div class="card">
    <label class="small" for="nm">Dein Name (für die Auswertung)</label>
    <input id="nm" type="text" maxlength="30" autocomplete="off" placeholder="Vorname N.">
    <label class="chk"><input type="checkbox" id="optScare" checked> <span><b>Jump-Scares</b> – plötzliche Bilder und laute Geräusche. Wer das nicht mag, schaltet es aus.</span></label>
    <label class="chk"><input type="checkbox" id="optVoice" checked> <span><b>Geisterstimmen</b> – das Handy spricht ab und zu.</span></label>
    <button class="btn" id="go">Haus betreten</button>
  </div>
  <p class="small" style="text-align:center">45 Minuten · Tipps kosten je 1 Minute</p>`;
  $('#go').onclick = async () => {
    const nm = $('#nm').value.trim(); if (nm.length < 2) { toast('Bitte Namen eintragen'); $('#nm').focus(); return; }
    SFX.init(); S = blank(); S.name = nm; S.scares = $('#optScare').checked; S.voice = $('#optVoice').checked; SFX.setVoice(S.voice);
    try { navigator.wakeLock && navigator.wakeLock.request('screen'); } catch (e) {}
    S.phase = 'intro'; save(); intro();
  };
}

async function intro() {
  screen.innerHTML = ''; SFX.startAmbient(); SFX.slam(.9);
  await sleep(600);
  screen.insertAdjacentHTML('beforeend', `<div class="card paper flicker-in"><p>Du wolltest nur kurz den Müll runterbringen. <b>9. Stock.</b> Dann: Stromausfall.</p>
  <p>Der Fahrstuhl bleibt stecken, die Tür springt auf, du kletterst raus. Hinter dir fällt die Tür zum Treppenhaus ins Schloss.</p>
  <p>Kein Licht. Kein Mensch. Nur von irgendwo ein Beat. Und eine Spieluhr.</p></div>`);
  SFX.startBeat(.3, 500); setTimeout(() => SFX.musicBox(14), 2500);
  await sleep(2500);
  await chat(['#📱 Unbekannte Nummer', 'yo', 'bist du noch im haus?', '>wer ist da??', 'egal wer. hör zu, lak.', 'das haus vergisst nix. jeder stock hat ne tür. jede tür will was wissen.', 'dinge aus dem sommer. als wir hier gewohnt haben.', 'um mitternacht schließt sich das haus. für immer. wallah.', 'yallah. fang oben an.']);
  SFX.ghostVoice('Yallah. Fang oben an.');
  const b = document.createElement('button'); b.className = 'btn red'; b.textContent = 'Uhr starten'; screen.appendChild(b);
  b.scrollIntoView({ behavior: 'smooth', block: 'end' });
  b.onclick = () => { SFX.stopBeat(); S.start = Date.now(); S.phase = 'game'; save(); hud(true); goRoom(0, true); };
}

/* ---------------------------------------------------------
   RAUM
   --------------------------------------------------------- */
async function goRoom(i, fresh) {
  S.room = i; if (fresh) { S.stage = 0; S.rooms[i].t0 = Date.now(); } save();
  const R = ROOMS[i]; $('#hudFloor').textContent = R.floor; setLetters();
  screen.innerHTML = `<div class="view flicker-in"><canvas></canvas><div class="frame-x"></div><div class="floor-badge">${R.floor.replace('. OG', '')}</div><div class="graffiti">${R.graffiti}</div></div>
    <div class="stage-label">${R.floor} · ${R.place}</div>`;
  drawView(screen.querySelector('.view canvas'), i + 3);
  mood(R.mood, i);
  if (fresh) { await chat(R.chat); if (R.voice) SFX.ghostVoice(R.voice); }
  renderStage();
}
let moodTimer = null;
function mood(m, i) {
  clearTimeout(moodTimer); SFX.stopBeat();
  if (m === 'beat') SFX.startBeat(.25, 420);
  if (m === 'musicbox') setTimeout(() => SFX.musicBox(), 1200);
  if (m === 'heart') SFX.heartbeat(8);
  if (m === 'voices') { SFX.whisper(3, .3); setTimeout(() => SFX.whisper(2.5, .25), 4000); }
  if (m === 'shaft') { SFX.uBahn(); moodTimer = setTimeout(() => { if (S.room === i && S.phase === 'game') { scare('flash'); toast('Etwas ist in den Schacht gefallen …', 2600); } }, 28000); }
}

function renderStage() {
  const R = ROOMS[S.room], st = R.stages[S.stage];
  screen.querySelectorAll('.stagebox').forEach(n => n.remove());
  const box = document.createElement('div'); box.className = 'stagebox flicker-in';
  const nStages = R.stages.length;
  box.innerHTML = `<div class="card concrete"><div class="stage-label">Tür ${S.room + 1}/8 · Schloss ${S.stage + 1}/${nStages}</div><p class="task">${st.task}</p><div class="ui"></div>
    <div class="actions"><button class="btn" id="check">Prüfen</button><button class="btn ghost" id="hint">Tipp (−1:00)</button><div class="hints"></div></div></div>`;
  screen.appendChild(box);
  const ui = box.querySelector('.ui'); const getAns = BUILD[st.type](ui, st);
  const shown = (S.rooms[S.room].shown[S.stage] || 0); for (let k = 0; k < shown; k++) addHint(box, st.hints[k]);
  box.querySelector('#hint').onclick = () => askHint(box, st);
  box.querySelector('#check').onclick = () => check(box, st, getAns);
  box.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function addHint(box, txt) { box.querySelector('.hints').insertAdjacentHTML('beforeend', `<div class="hintbox">💡 ${txt}</div>`); }
async function askHint(box, st, isFinal) {
  const rec = isFinal ? S.final : S.rooms[S.room]; const key = isFinal ? 0 : S.stage; const n = rec.shown[key] || 0;
  if (n >= st.hints.length) { toast('Keine weiteren Tipps.'); return; }
  const ok = await modal(`<p>Ein Tipp kostet <b>1 Minute</b>. Willst du ihn?</p>`, [['Ja, Tipp zeigen', 1], ['Nein', 0, 'ghost']]);
  if (!ok) return;
  rec.shown[key] = n + 1; rec.hints++; S.penalty += HINT_PENALTY; save();
  SFX.whisper(1.2, .2); toast('−1:00'); addHint(box, st.hints[n]);
}

async function check(box, st, getAns, isFinal) {
  const a = getAns(); if (a === null) { toast('Erst alles ausfüllen.'); SFX.error(); return; }
  const btn = box.querySelector('#check');
  if (H(a) === st.sol) {
    SFX.success(); btn.disabled = true; btn.textContent = '✓ Offen'; vib(50);
    await sleep(900);
    if (isFinal) return finalSolved();
    const R = ROOMS[S.room];
    if (S.room === 2 && S.stage === 0) await scare('face'); // Licht geht an – und da steht jemand
    if (S.stage < R.stages.length - 1) { S.stage++; save(); SFX.click(.6); renderStage(); }
    else roomSolved();
  } else {
    const rec = isFinal ? S.final : S.rooms[S.room]; rec.wrong++; save();
    SFX.error(); redFlash(); box.querySelector('.card').classList.add('shake'); vib([60, 40, 60]);
    setTimeout(() => box.querySelector('.card') && box.querySelector('.card').classList.remove('shake'), 400);
    if (rec.wrong % 3 === 0) { SFX.whisper(2, .35); if (S.scares && Math.random() < .5) scare('flash'); }
    btn.disabled = true; for (let k = COOLDOWN; k > 0; k--) { btn.textContent = `Falsch … ${k}`; await sleep(1000); }
    btn.disabled = false; btn.textContent = 'Prüfen';
  }
}

async function roomSolved() {
  const i = S.room, R = ROOMS[i]; S.rooms[i].t1 = Date.now(); S.letters += R.letter; S.phase = 'trans'; save(); setLetters();
  SFX.stopBeat();
  screen.insertAdjacentHTML('beforeend', `<div class="found"><div class="small">In die Tür ist ein Buchstabe geritzt:</div><div class="big">${R.letter}</div>
  <div class="card paper" style="text-align:left"><b>Merke:</b> ${R.merk}</div></div>`);
  screen.lastElementChild.scrollIntoView({ behavior: 'smooth', block: 'start' });
  SFX.creak(2.2); await sleep(2200);
  const b = document.createElement('button'); b.className = 'btn'; b.textContent = i < 7 ? 'Runter ins nächste Stockwerk' : 'Runter ins Erdgeschoss'; screen.appendChild(b);
  b.onclick = () => { SFX.steps(10, .38, .5); dark(i + 1); };
}

function dark(next) {
  S.phase = 'game'; save();
  const d = document.createElement('div'); d.className = 'darkroom';
  const msg = next === 8 ? 'Im 1. OG ist alles mit Brettern vernagelt. Du gehst weiter. Das Licht ist aus.' : 'Das Licht im Treppenhaus ist aus.';
  d.innerHTML = `<p>${msg}</p><button class="switch" aria-label="Licht an"></button><p style="font-size:16px">Tippe auf den Lichtschalter</p>`;
  document.body.appendChild(d);
  setTimeout(() => SFX.whisper(1.8, .2), 1200);
  d.querySelector('.switch').onclick = () => { SFX.lightSwitch(); d.remove(); window.scrollTo(0, 0); next < 8 ? goRoom(next, true) : goFinal(true); };
}

/* ---------------------------------------------------------
   BAUSTEINE (liefern Funktion → Antwort-String oder null)
   --------------------------------------------------------- */
const BUILD = {
  match(ui, st) {
    const opts = shuffle(st.options);
    ui.innerHTML = '<div class="pairs">' + st.items.map((it, k) => `<div class="pair"><div class="lbl"><span class="num">${k + 1}</span>${it}</div>
      <select data-k="${k}"><option value="">– auswählen –</option>${opts.map(([id, t]) => `<option value="${id}">${t}</option>`).join('')}</select></div>`).join('') + '</div>';
    ui.querySelectorAll('select').forEach(s => s.onchange = () => { s.classList.toggle('filled', !!s.value); SFX.tick(); });
    return () => { const v = [...ui.querySelectorAll('select')].map(s => s.value); return v.includes('') ? null : v.join('|'); };
  },
  mc(ui, st) {
    let sel = null; const opts = shuffle(st.options);
    ui.innerHTML = '<div class="mc">' + opts.map(([id, t]) => `<button class="opt" data-id="${id}">${t}</button>`).join('') + '</div>';
    ui.querySelectorAll('.opt').forEach(b => b.onclick = () => { ui.querySelectorAll('.opt').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); sel = b.dataset.id; SFX.tick(); });
    return () => sel;
  },
  lock(ui, st) {
    const L = st.letters, pos = st.wheels.map(() => 0);
    ui.innerHTML = `<div class="card paper" style="transform:rotate(.4deg)">${st.clues.map(c => `<div>${c}</div>`).join('')}</div>
      <div class="lock">${st.wheels.map((w, k) => `<div class="wheel"><button data-k="${k}" data-d="-1">▲</button><div class="w" id="w${k}">${L[0]}</div><button data-k="${k}" data-d="1">▼</button><div class="cap">${w}</div></div>`).join('')}</div>`;
    ui.querySelectorAll('.wheel button').forEach(b => b.onclick = () => { const k = +b.dataset.k; pos[k] = (pos[k] + +b.dataset.d + L.length) % L.length;
      ui.querySelector('#w' + k).textContent = L[pos[k]]; SFX.tick(); });
    return () => pos.map(p => L[p]).join('');
  },
  fuse(ui, st) {
    const on = st.items.map(() => 0);
    ui.innerHTML = '<div class="fusebox">' + st.items.map((t, k) => `<div class="fuse"><div class="lever" data-k="${k}"></div><div class="ft">${k + 1}. ${t}</div></div>`).join('') + '</div>';
    ui.querySelectorAll('.lever').forEach(l => l.onclick = () => { const k = +l.dataset.k; on[k] ^= 1; l.classList.toggle('on', !!on[k]); SFX.click(.7); });
    return () => on.join('');
  },
  di(ui, st) {
    const v = st.items.map(() => '');
    ui.innerHTML = '<div class="di">' + st.items.map((t, k) => `<div class="di-row"><div>${k + 1}. ${t}</div><div class="seg" data-k="${k}"><button data-v="D">D – direkt</button><button data-v="I">I – indirekt</button></div></div>`).join('') + '</div>';
    ui.querySelectorAll('.seg button').forEach(b => b.onclick = () => { const k = +b.parentNode.dataset.k; v[k] = b.dataset.v;
      b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('sel', x === b)); SFX.beep(b.dataset.v === 'D' ? 660 : 440, .05, .12); });
    return () => v.includes('') ? null : v.join('');
  },
  seq(ui, st) {
    const out = []; const items = shuffle(st.items);
    ui.innerHTML = '<div class="small">Deine Reihenfolge:</div><div class="seq-out"></div><div class="small">Blätter:</div><div class="seq-pool"></div>';
    const draw = () => {
      ui.querySelector('.seq-out').innerHTML = out.map(id => `<div class="chip typewriter" data-id="${id}">${st.items.find(x => x[0] === id)[1]}</div>`).join('');
      ui.querySelector('.seq-pool').innerHTML = items.filter(x => !out.includes(x[0])).map(([id, t]) => `<div class="chip typewriter" data-id="${id}">${t}</div>`).join('');
      ui.querySelectorAll('.chip').forEach(c => c.onclick = () => { const id = c.dataset.id; const k = out.indexOf(id); k >= 0 ? out.splice(k, 1) : out.push(id); SFX.tick(); draw(); });
    }; draw();
    return () => out.length < st.items.length ? null : out.join('|');
  },
  kiez(ui, st) {
    const v = st.items.map(() => '');
    ui.innerHTML = `<div class="slots">${st.items.map((_, k) => `<div class="slot" id="sl${k}"></div>`).join('')}</div><div class="pairs">` + st.items.map(([w, opts], k) =>
      `<div class="pair"><div class="lbl"><span class="tag" style="font-size:24px">${w}</span></div><select data-k="${k}"><option value="">– Bedeutung wählen –</option>${shuffle(opts).map(([l, t]) => `<option value="${l}">${l} – ${t}</option>`).join('')}</select></div>`).join('') + '</div>';
    ui.querySelectorAll('select').forEach(s => s.onchange = () => { const k = +s.dataset.k; v[k] = s.value; ui.querySelector('#sl' + k).textContent = s.value; s.classList.toggle('filled', !!s.value); SFX.tick(); });
    return () => v.includes('') ? null : v.join('');
  },
  word(ui) {
    ui.innerHTML = `<input type="text" id="wordIn" autocomplete="off" autocapitalize="characters" placeholder="CODEWORT">`;
    return () => { const x = ui.querySelector('#wordIn').value.toUpperCase().replace(/[^A-ZÄÖÜ]/g, ''); return x ? x : null; };
  }
};

/* ---------------------------------------------------------
   FINALE: Haustür
   --------------------------------------------------------- */
async function goFinal(fresh) {
  S.room = 8; if (fresh) S.final.t0 = Date.now(); save();
  $('#hudFloor').textContent = 'EG'; setLetters(); SFX.stopBeat();
  screen.innerHTML = `<div class="wall flicker-in"><div class="stencil">EG</div><span class="graff" style="right:14px;top:10px;font-size:22px">FROHE WEIHNACHTEN</span>
    <p style="color:#ddd;margin-top:40px">Ein schiefer Plastik-Weihnachtsbaum neben den Briefkästen. Eine Lichterkette blinkt. Dahinter: die Haustür. Glas, Gitter, ein Zahlenfeld mit Buchstaben.</p></div>`;
  if (fresh) { SFX.musicBox(); await chat(['letzte tür, lak.', 'die buchstaben, die du gesammelt hast …', 'was fehlt hier im beton? was haben die lichtstrahlen auf dem cover gezeigt?']); SFX.ghostVoice('Was fehlt hier im Beton?'); }
  const mix = shuffle(S.letters.split('')).join(' ');
  const st = { task: `Deine Buchstaben: <span class="tag" style="font-size:28px;letter-spacing:6px;color:var(--gold)">${mix}</span><br><b>Bilde daraus das Wort, das die Haustür öffnet.</b>`, sol: FINAL.sol, hints: FINAL.hints };
  const box = document.createElement('div'); box.className = 'stagebox';
  box.innerHTML = `<div class="card concrete"><div class="stage-label">Haustür</div><p class="task">${st.task}</p><div class="ui"></div>
    <div class="actions"><button class="btn red" id="check">Tür öffnen</button><button class="btn ghost" id="hint">Tipp (−1:00)</button><div class="hints"></div></div></div>`;
  screen.appendChild(box);
  const getAns = BUILD.word(box.querySelector('.ui'));
  for (let k = 0; k < (S.final.shown[0] || 0); k++) addHint(box, st.hints[k]);
  box.querySelector('#hint').onclick = () => askHint(box, st, true);
  box.querySelector('#check').onclick = () => check(box, st, getAns, true);
}

async function finalSolved() {
  S.final.t1 = Date.now(); S.end = Date.now(); S.phase = 'outside'; save();
  SFX.creak(3, .8); await sleep(1600);
  await scare('face');
  SFX.stopAmbient(); await sleep(400);
  hud(false);
  screen.innerHTML = `<div class="outside flicker-in"><div class="view" style="height:240px"><canvas></canvas><div class="graffiti" style="color:var(--gold)">00:00?</div></div>
    <h2>Draußen.</h2><p>Schnee fällt auf den Beton. Irgendwo läuten Glocken. Die Fenster gegenüber leuchten.</p></div>`;
  drawView(screen.querySelector('canvas'), 99);
  SFX.bell(2);
  await chat(['du hast es rausgeschafft.', 'hoffnung, lak. auch im beton.', 'frohe weihnachten.', 'vergiss uns nicht.', '– L.']);
  SFX.ghostVoice('Frohe Weihnachten.');
  const b = document.createElement('button'); b.className = 'btn'; b.textContent = 'Zur Auswertung'; screen.appendChild(b);
  b.scrollIntoView({ behavior: 'smooth', block: 'end' });
  b.onclick = () => { S.phase = 'results'; save(); results(); };
}

/* ---------------------------------------------------------
   AUSWERTUNG
   --------------------------------------------------------- */
function summary() {
  const rows = ROOMS.map((R, i) => { const r = S.rooms[i]; return { R, sec: (r.t1 - r.t0) / 1000, wrong: r.wrong, hints: r.hints }; });
  const fin = { sec: (S.final.t1 - S.final.t0) / 1000, wrong: S.final.wrong, hints: S.final.hints };
  const wrong = rows.reduce((a, r) => a + r.wrong, 0) + fin.wrong, hints = rows.reduce((a, r) => a + r.hints, 0) + fin.hints;
  const total = (S.end - S.start) / 1000 + S.penalty;
  return { rows, fin, wrong, hints, total };
}
const proofCode = (name, total, wrong, hints, date) => H(`${name.trim().toLowerCase()}|${Math.round(total)}|${wrong}|${hints}|${date}`).toUpperCase().slice(0, 6).padStart(6, 'X');
function rank(total) {
  const m = total / 60;
  if (m <= 30) return ['Legende der Gropiusstadt', 'Schnell und sicher – du kennst den Roman richtig gut.'];
  if (m <= 38) return ['Kiez-Profi', 'Sehr gut! Du hast fast alles sicher drauf.'];
  if (m <= 45) return ['Gerade noch vor Mitternacht', 'Geschafft! Schau dir die Stockwerke mit Fehlern oder Tipps noch einmal an.'];
  return ['Nach Mitternacht entkommen', 'Du bist rausgekommen – aber das Haus hat dich gesehen. Wiederhole die markierten Themen.'];
}
function results() {
  SFX.stopAmbient(); SFX.stopBeat(); hud(false); document.body.classList.remove('late');
  const s = summary(), date = new Date(S.end).toLocaleDateString('de-DE'), code = proofCode(S.name, s.total, s.wrong, s.hints, date);
  const [rk, rtxt] = rank(s.total);
  const score = r => r.wrong + r.hints * 1.5;
  const sorted = s.rows.slice().sort((a, b) => score(a) - score(b) || a.sec - b.sec);
  const best = sorted[0], worst = sorted[sorted.length - 1];
  const fb = r => r.wrong === 0 && r.hints === 0 ? '<span class="ok">Fehlerfrei – stark!</span>'
    : r.wrong + r.hints <= 2 ? 'Gut gelöst, kleine Unsicherheiten.'
    : `<span class="bad">Wiederholen:</span> ${r.R.topic} (${r.R.ab}).`;
  screen.innerHTML = `
  <h2>Auswertung</h2>
  <div class="card concrete">
    <div class="small">${esc(S.name)} · ${date}</div>
    <div class="rank">${rk}</div><p>${rtxt}</p>
    <table class="score"><tr><th>Gesamtzeit</th><td class="n">${fmt(s.total)}</td></tr>
    <tr><th>davon Strafzeit (Tipps)</th><td class="n">${fmt(S.penalty)}</td></tr>
    <tr><th>Fehlversuche</th><td class="n">${s.wrong}</td></tr><tr><th>Tipps</th><td class="n">${s.hints}</td></tr></table>
  </div>
  <div class="card">
    <div class="stage-label">Lösungszeit pro Tür</div>
    <table class="score"><tr><th>Stock · Thema</th><th>Zeit</th><th>F</th><th>T</th></tr>
    ${s.rows.map(r => `<tr><td><b>${r.R.floor}</b> · ${r.R.topic}<div class="fb">${fb(r)}</div></td><td class="n">${fmt(r.sec + r.hints * HINT_PENALTY)}</td><td class="n">${r.wrong}</td><td class="n">${r.hints}</td></tr>`).join('')}
    <tr><td><b>EG</b> · Haustür (Codewort)</td><td class="n">${fmt(s.fin.sec + s.fin.hints * HINT_PENALTY)}</td><td class="n">${s.fin.wrong}</td><td class="n">${s.fin.hints}</td></tr></table>
    <div class="small">Zeit inkl. Lesen und Strafminuten · F = Fehlversuche · T = Tipps</div>
  </div>
  <div class="card paper">
    <b>Rückmeldung</b>
    <p>Am sichersten warst du bei <b>${best.R.topic}</b>.</p>
    ${score(worst) > 0 ? `<p>Am meisten Mühe hattest du bei <b>${worst.R.topic}</b>. Schau dir dazu <b>${worst.R.ab}</b> noch einmal an:</p><p>${worst.R.merk}</p>` : '<p>Du hast keine einzige Tür falsch geöffnet. Respekt.</p>'}
  </div>
  <div class="card">
    <div class="stage-label">Abschluss-Code</div><div class="code">${code}</div>
    <p class="small">Mach einen <b>Screenshot</b> von dieser Seite und schick ihn deiner Lehrkraft über Teams – oder kopiere das Ergebnis:</p>
    <button class="btn" id="copy">Ergebnis kopieren</button>
  </div>`;
  const txt = `Breakout „Stille Nacht, Beton“ – ${S.name} (${date})\nGesamtzeit: ${fmt(s.total)} (Strafzeit ${fmt(S.penalty)}) · Fehlversuche: ${s.wrong} · Tipps: ${s.hints}\nRang: ${rk}\n` +
    s.rows.map(r => `${r.R.floor} ${r.R.topic}: ${fmt(r.sec + r.hints * HINT_PENALTY)}, F ${r.wrong}, T ${r.hints}`).join('\n') +
    `\nEG Haustür: ${fmt(s.fin.sec + s.fin.hints * HINT_PENALTY)}, F ${s.fin.wrong}, T ${s.fin.hints}\nAbschluss-Code: ${code}`;
  $('#copy').onclick = async () => {
    try { await navigator.clipboard.writeText(txt); toast('Kopiert – jetzt in Teams einfügen'); }
    catch (e) { const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); toast('Kopiert'); }
  };
  window.scrollTo(0, 0);
}

/* ---------------------------------------------------------
   LEHRKRAFT: ?pruefen (Abschluss-Code kontrollieren), ?reset
   --------------------------------------------------------- */
function checkMode() {
  hud(false); screen.innerHTML = `<h2>Abschluss-Code prüfen</h2><div class="card"><p class="small">Werte aus dem Screenshot übertragen.</p>
  <label class="small">Name</label><input type="text" id="cN"><label class="small">Gesamtzeit (m:ss)</label><input type="text" id="cT" placeholder="38:12">
  <label class="small">Fehlversuche gesamt</label><input type="text" id="cW"><label class="small">Tipps gesamt</label><input type="text" id="cH">
  <label class="small">Datum (TT.MM.JJJJ wie auf dem Screenshot)</label><input type="text" id="cD" value="${new Date().toLocaleDateString('de-DE')}">
  <label class="small">Abschluss-Code</label><input type="text" id="cC"><button class="btn" id="cGo">Prüfen</button><div id="cOut" class="code" style="display:none"></div></div>`;
  $('#cGo').onclick = () => {
    const [m, s] = $('#cT').value.split(':').map(Number); const tot = m * 60 + (s || 0);
    let ok = false; for (let d = -1; d <= 1 && !ok; d++) ok = proofCode($('#cN').value, tot + d, +$('#cW').value, +$('#cH').value, $('#cD').value.trim()) === $('#cC').value.trim().toUpperCase();
    const o = $('#cOut'); o.style.display = 'block'; o.textContent = ok ? '✓ Code passt' : '✗ Code passt nicht'; o.style.color = ok ? 'var(--ok)' : 'var(--bad)'; o.style.borderColor = o.style.color;
  };
}

/* ---------------------------------------------------------
   START / FORTSETZEN
   --------------------------------------------------------- */
$('#btnSound').onclick = () => { SFX.init(); const on = !SFX.enabled; SFX.setEnabled(on); $('#btnSound').textContent = on ? '🔊' : '🔇'; };
document.addEventListener('visibilitychange', () => { if (!document.hidden) SFX.init(); });

const q = location.search;
if (q.includes('reset')) { try { localStorage.removeItem(KEY); } catch (e) {} history.replaceState(null, '', location.pathname); }
if (q.includes('pruefen')) checkMode();
else {
  const old = load();
  if (old && old.phase && old.phase !== 'start' && old.name) {
    S = old;
    if (S.phase === 'results' || S.phase === 'outside') { if (!S.end) S.end = Date.now(); results(); }
    else if (S.phase === 'intro') startScreen();
    else modal(`<h2>Weiterspielen?</h2><p>${esc(S.name)}, du warst zuletzt im <b>${S.room < 8 ? ROOMS[S.room].floor : 'EG'}</b>. Die Uhr ist weitergelaufen.</p>`, [['Weiterspielen', 1]]).then(() => {
      SFX.init(); SFX.setVoice(S.voice); SFX.startAmbient(); hud(true); if (S.midnight) document.body.classList.add('late');
      S.phase = 'game';
      if (S.room < 8 && S.rooms[S.room].t1) { S.room + 1 < 8 ? goRoom(S.room + 1, true) : goFinal(true); }
      else S.room < 8 ? goRoom(S.room, false) : goFinal(false);
    });
  } else startScreen();
}
})();
