'use strict';
/* =====================================================================
   GRAMMATIK-REISE UND DIALOGE – nur Inhalte, die Logik steht in app.js.
   ---------------------------------------------------------------------
   • Betonung: Akzent (U+0301) hinter dem betonten Vokal, wie in data-ru.js.
   • Silbenstriche gibt es hier nicht. "=" ist ein echter Bindestrich (по=ру́сски).
   ===================================================================== */

// Die zweite Zugreise: von Moskau nach Sankt Petersburg, jede Station ein Grammatik-Thema.
// • id    = fester Kurzname, steht im Spielstand unter „gram“ – später nicht mehr ändern.
// • rules = Erklärkarten vor den Aufgaben: Überschrift, Text, Tabelle [Fall, Russisch, Deutsch].
// • q     = Aufgaben: Satz, [richtige Form, falsch, falsch], Deutsch, Bild, Erklärung.
//           Die richtige Form muss genau so (ohne Betonung) einmal im Satz stehen.
const GRAMMAR = [
  { id:'geschlecht', city:'Тверь', cityDe:'Twer', km:'170', title:'Er, sie, es', sub:'Russische Wörter haben ein Geschlecht, aber keine Artikel.',
    fact:'Twer liegt an der Wolga, rund 170 km nordwestlich von Moskau.',
    rules:[
      {h:'Der letzte Buchstabe verrät es', t:'Es gibt kein „der, die, das“. Das Geschlecht siehst du fast immer am Ende des Wortes. Achtung: Es ist oft ein anderes als im Deutschen.',
       rows:[['Konsonant oder -й','он: дом, чай','er (männlich)'],['-а oder -я','она́: кни́га, Росси́я','sie (weiblich)'],['-о oder -е','оно́: окно́, мо́ре','es (sächlich)']]},
      {h:'Diese musst du dir merken', t:'Bei Wörtern auf -ь sieht man das Geschlecht nicht. Bei Menschen zählt, ob es ein Mann oder eine Frau ist.',
       rows:[['-ь','слова́рь: он','Wörterbuch'],['-ь','соль: она́','Salz'],['Mann auf -а','па́па: он','Papa'],['-мя','и́мя, вре́мя: оно́','Name, Zeit']]}],
    q:[
      ['Где кни́га? Она́ там.',['Она','Он','Оно'],'Wo ist das Buch? Es ist dort.','📖','кни́га endet auf -а, also weiblich.'],
      ['Где дом? Он там.',['Он','Она','Оно'],'Wo ist das Haus? Es ist dort.','🏠','дом endet auf einen Konsonanten, also männlich.'],
      ['Где окно́? Оно́ там.',['Оно','Он','Она'],'Wo ist das Fenster? Es ist dort.','🪟','окно́ endet auf -о, also sächlich.'],
      ['Где чай? Он здесь.',['Он','Оно','Она'],'Wo ist der Tee? Er ist hier.','🍵','-й zählt als Konsonant, also männlich.'],
      ['Где ма́ма? Она́ до́ма.',['Она','Он','Оно'],'Wo ist Mama? Sie ist zu Hause.','👩','Eine Frau und die Endung -а: weiblich.'],
      ['Где па́па? Он до́ма.',['Он','Она','Оно'],'Wo ist Papa? Er ist zu Hause.','👨','Trotz -а männlich, weil es ein Mann ist.'],
      ['Где мо́ре? Оно́ там.',['Оно','Она','Он'],'Wo ist das Meer? Es ist dort.','🌊','мо́ре endet auf -е, also sächlich.'],
      ['Где Росси́я? Вот она́.',['она','он','оно'],'Wo ist Russland? Hier ist es.','🗺️','Росси́я endet auf -я, also weiblich.'],
      ['Где соль? Она́ здесь.',['Она','Он','Оно'],'Wo ist das Salz? Es ist hier.','🧂','соль endet auf -ь und ist weiblich. Das muss man sich merken.'],
      ['Где слова́рь? Он здесь.',['Он','Она','Оно'],'Wo ist das Wörterbuch? Es ist hier.','📚','слова́рь endet auf -ь und ist männlich. Das muss man sich merken.']]},
  { id:'mein', city:'Вы́шний Волочёк', cityDe:'Wyschni Wolotschok', km:'290', title:'Mein und dein', sub:'„Mein“ richtet sich nach dem Geschlecht des Wortes.',
    fact:'Wyschni Wolotschok ist für seine Kanäle bekannt. Schon unter Peter dem Großen fuhren hier Schiffe.',
    rules:[
      {h:'Vier Formen für „mein“', t:'Jetzt brauchst du das Geschlecht aus der letzten Station. Für die Mehrzahl gibt es nur eine Form.',
       rows:[['männlich','мой дом','mein Haus'],['weiblich','моя́ кни́га','mein Buch'],['sächlich','моё окно́','mein Fenster'],['Mehrzahl','мои́ де́ти','meine Kinder']]},
      {h:'„Dein“ und „unser“ gehen genauso', t:'Wer мой kann, kann auch die anderen. „Sein“ und „ihr“ sind noch leichter: Sie ändern sich nie.',
       rows:[['dein','твой, твоя́, твоё, твои́','wie мой'],['unser','наш, на́ша, на́ше, на́ши','wie мой'],['sein','его́','immer gleich'],['ihr (eine Frau)','её','immer gleich']]}],
    q:[
      ['Э́то мой брат.',['мой','моя','моё'],'Das ist mein Bruder.','👦','брат ist männlich.'],
      ['Э́то моя́ сестра́.',['моя','мой','моё'],'Das ist meine Schwester.','👧','сестра́ ist weiblich.'],
      ['Э́то моё письмо́.',['моё','мой','моя'],'Das ist mein Brief.','✉️','письмо́ endet auf -о, also sächlich.'],
      ['Э́то мои́ роди́тели.',['мои','мой','моя'],'Das sind meine Eltern.','👫','Mehrzahl: immer мои́.'],
      ['Э́то моя́ ко́мната.',['моя','мой','моё'],'Das ist mein Zimmer.','🛏️','ко́мната endet auf -а, also weiblich.'],
      ['Э́то мой па́па.',['мой','моя','моё'],'Das ist mein Papa.','👨','па́па endet auf -а, ist aber männlich.'],
      ['Где твой телефо́н?',['твой','твоя','твоё'],'Wo ist dein Telefon?','📱','телефо́н ist männlich.'],
      ['Где твоя́ кни́га?',['твоя','твой','твоё'],'Wo ist dein Buch?','📖','кни́га ist weiblich.'],
      ['Как твоё и́мя?',['твоё','твой','твоя'],'Wie ist dein Name?','🏷️','и́мя gehört zu den Wörtern auf -мя, und die sind sächlich.'],
      ['Э́то наш го́род.',['наш','наша','наше'],'Das ist unsere Stadt.','🌆','го́род ist männlich.'],
      ['Э́то на́ша маши́на.',['наша','наш','наше'],'Das ist unser Auto.','🚗','маши́на ist weiblich.']]},
  { id:'verben1', city:'Болого́е', cityDe:'Bologoje', km:'330', title:'Verben I: lesen, wissen, arbeiten', sub:'Die Endung sagt, wer etwas tut.',
    fact:'Bologoje liegt genau auf halber Strecke zwischen Moskau und Petersburg.',
    rules:[
      {h:'чита́ть: lesen', t:'Schneide -ть ab und hänge die passende Endung an.',
       rows:[['я','чита́ю','ich lese'],['ты','чита́ешь','du liest'],['он, она́','чита́ет','er, sie liest'],['мы','чита́ем','wir lesen'],['вы','чита́ете','ihr lest, Sie lesen'],['они́','чита́ют','sie lesen']]},
      {h:'Viele Verben gehen genauso', t:'Lern die sechs Endungen einmal, dann kannst du sie überall benutzen: -ю, -ешь, -ет, -ем, -ете, -ют.',
       rows:[['знать','я зна́ю','wissen, kennen'],['ду́мать','я ду́маю','denken'],['де́лать','я де́лаю','machen'],['рабо́тать','я рабо́таю','arbeiten'],['понима́ть','я понима́ю','verstehen']]}],
    q:[
      ['Я чита́ю кни́гу.',['читаю','читает','читают'],'Ich lese ein Buch.','📖','я → -ю'],
      ['Что ты чита́ешь?',['читаешь','читаете','читаю'],'Was liest du?','🤔','ты → -ешь'],
      ['Она́ рабо́тает в ба́нке.',['работает','работаю','работают'],'Sie arbeitet in einer Bank.','🏦','она́ → -ет'],
      ['Мы сего́дня рабо́таем.',['работаем','работает','работаете'],'Wir arbeiten heute.','💼','мы → -ем'],
      ['Вы меня́ понима́ете?',['понимаете','понимаешь','понимают'],'Verstehen Sie mich?','👂','вы → -ете'],
      ['Они́ не понима́ют.',['понимают','понимает','понимаем'],'Sie verstehen nicht.','🤷','они́ → -ют'],
      ['Я не зна́ю.',['знаю','знает','знаешь'],'Ich weiß es nicht.','😅','я → -ю'],
      ['Что ты де́лаешь?',['делаешь','делает','делаете'],'Was machst du?','👀','ты → -ешь'],
      ['Он мно́го ду́мает.',['думает','думаю','думают'],'Er denkt viel nach.','💭','он → -ет'],
      ['Мы зна́ем э́тот го́род.',['знаем','знает','знаете'],'Wir kennen diese Stadt.','🌆','мы → -ем'],
      ['Студе́нты мно́го чита́ют.',['читают','читает','читаем'],'Die Studenten lesen viel.','🎓','Mehrzahl, also wie они́ → -ют']]},
  { id:'verben2', city:'Оку́ловка', cityDe:'Okulowka', km:'400', title:'Verben II: sprechen, lieben, schauen', sub:'Die zweite Gruppe hat ein и in der Endung.',
    fact:'Die Bahnstrecke von Petersburg nach Moskau wurde 1851 eröffnet.',
    rules:[
      {h:'говори́ть: sprechen', t:'Hier steht и statt е in der Endung. Bei они́ heißt es -ят statt -ют.',
       rows:[['я','говорю́','ich spreche'],['ты','говори́шь','du sprichst'],['он, она́','говори́т','er, sie spricht'],['мы','говори́м','wir sprechen'],['вы','говори́те','ihr sprecht, Sie sprechen'],['они́','говоря́т','sie sprechen']]},
      {h:'люби́ть: lieben, gern mögen', t:'Nur bei я schiebt sich ein л dazwischen. Außerdem springt die Betonung ab ты nach vorn.',
       rows:[['я','люблю́','ich liebe'],['ты','лю́бишь','du liebst'],['он, она́','лю́бит','er, sie liebt'],['они́','лю́бят','sie lieben'],['смотре́ть','я смотрю́, ты смо́тришь','schauen']]}],
    q:[
      ['Я говорю́ по=неме́цки.',['говорю','говорит','говорят'],'Ich spreche Deutsch.','🇩🇪','я → -ю'],
      ['Ты хорошо́ говори́шь по=ру́сски.',['говоришь','говорите','говорит'],'Du sprichst gut Russisch.','👏','ты → -ишь'],
      ['Она́ говори́т по=англи́йски.',['говорит','говорю','говорят'],'Sie spricht Englisch.','🗣️','она́ → -ит'],
      ['Мы говори́м по=ру́сски.',['говорим','говорит','говорите'],'Wir sprechen Russisch.','👥','мы → -им'],
      ['Вы говори́те по=неме́цки?',['говорите','говоришь','говорят'],'Sprechen Sie Deutsch?','🙋','вы → -ите'],
      ['Они́ говоря́т о́чень бы́стро.',['говорят','говорит','говорим'],'Sie sprechen sehr schnell.','💨','они́ → -ят'],
      ['Я люблю́ му́зыку.',['люблю','любит','любят'],'Ich liebe Musik.','🎵','я → люблю́, mit einem л extra'],
      ['Ты лю́бишь ко́фе?',['любишь','любит','любите'],'Magst du Kaffee?','☕','ты → -ишь'],
      ['Он лю́бит борщ.',['любит','люблю','любят'],'Er mag Borschtsch.','🍲','он → -ит'],
      ['Мы смо́трим фильм.',['смотрим','смотрит','смотрите'],'Wir schauen einen Film.','🎬','мы → -им'],
      ['Они́ смо́трят футбо́л.',['смотрят','смотрит','смотрим'],'Sie schauen Fußball.','⚽','они́ → -ят']]},
  { id:'praepositiv', city:'Ма́лая Ви́шера', cityDe:'Malaja Wischera', km:'490', title:'Wo? Der Präpositiv', sub:'Der leichteste Fall: Fast immer kommt ein -е ans Ende.',
    fact:'Der Präpositiv heißt so, weil er nur nach einer Präposition steht, zum Beispiel nach в oder на.',
    rules:[
      {h:'Wo ist etwas?', t:'в heißt „in“, на heißt „auf“ oder „an“. Das Wort danach bekommt die Endung -е.',
       rows:[['Konsonant: + е','рестора́н → в рестора́не','im Restaurant'],['-а wird -е','Москва́ → в Москве́','in Moskau'],['-й wird -е','музе́й → в музе́е','im Museum'],['-ия wird -ии','Герма́ния → в Герма́нии','in Deutschland']]},
      {h:'в oder на?', t:'в für das Innere von etwas, на für Oberflächen. Einige Orte stehen einfach immer mit на.',
       rows:[['Oberfläche','на столе́','auf dem Tisch'],['immer mit на','на рабо́те','bei der Arbeit'],['immer mit на','на вокза́ле','am Bahnhof'],['immer mit на','на у́лице','auf der Straße, draußen']]}],
    q:[
      ['Я живу́ в Москве́.',['Москве','Москва','Москву'],'Ich wohne in Moskau.','🏙️','Wo? -а wird -е.'],
      ['Мы живём в Герма́нии.',['Германии','Германия','Германию'],'Wir wohnen in Deutschland.','🥨','Wo? -ия wird -ии.'],
      ['Он рабо́тает в рестора́не.',['ресторане','ресторан','ресторана'],'Er arbeitet in einem Restaurant.','🍽️','Wo? Konsonant plus -е.'],
      ['Кни́га лежи́т на столе́.',['столе','стол','стола'],'Das Buch liegt auf dem Tisch.','📖','Wo? стол plus -е.'],
      ['Де́ти у́чатся в шко́ле.',['школе','школа','школу'],'Die Kinder lernen in der Schule.','🏫','Wo? -а wird -е.'],
      ['Па́па весь день на рабо́те.',['работе','работа','работу'],'Papa ist den ganzen Tag bei der Arbeit.','💼','Wo? -а wird -е. рабо́та steht immer mit на.'],
      ['Вчера́ мы бы́ли в музе́е.',['музее','музей','музея'],'Gestern waren wir im Museum.','🏛️','Wo? -й wird -е.'],
      ['Ма́ма рабо́тает в магази́не.',['магазине','магазин','магазина'],'Mama arbeitet in einem Laden.','🛒','Wo? Konsonant plus -е.'],
      ['По́езд стои́т на вокза́ле.',['вокзале','вокзал','вокзала'],'Der Zug steht am Bahnhof.','🚆','Wo? Konsonant plus -е. вокза́л steht immer mit на.'],
      ['Она́ живёт в Петербу́рге.',['Петербурге','Петербург','Петербурга'],'Sie wohnt in Petersburg.','🌉','Wo? Konsonant plus -е.']]},
  { id:'akkusativ', city:'Чу́дово', cityDe:'Tschudowo', km:'530', title:'Wen oder was? Der Akkusativ', sub:'Weibliche Wörter bekommen -у oder -ю.',
    fact:'In Tschudowo steht das Landhaus des Dichters Nikolai Nekrassow, heute ein Museum.',
    rules:[
      {h:'Weiblich: -а wird -у', t:'Der Akkusativ steht bei dem, was man liest, trinkt, sieht oder mag. Bei weiblichen Wörtern hörst du ihn sofort.',
       rows:[['-а wird -у','кни́га → чита́ю кни́гу','ich lese ein Buch'],['-а wird -у','вода́ → пью во́ду','ich trinke Wasser'],['-я wird -ю','Росси́я → люблю́ Росси́ю','ich liebe Russland']]},
      {h:'Männlich und sächlich', t:'Dinge bleiben, wie sie sind. Nur männliche Personen und Tiere bekommen ein -а. Auch auf die Frage „Wohin?“ steht der Akkusativ.',
       rows:[['Ding','смотрю́ фильм','ich schaue einen Film'],['Person','зна́ю бра́та','ich kenne den Bruder'],['Wohin?','е́ду в Москву́','ich fahre nach Moskau'],['Wo? (zum Vergleich)','живу́ в Москве́','ich wohne in Moskau']]}],
    q:[
      ['Я пью во́ду.',['воду','вода','воде'],'Ich trinke Wasser.','💧','Was trinke ich? -а wird -у.'],
      ['Я чита́ю кни́гу.',['книгу','книга','книге'],'Ich lese ein Buch.','📖','Was lese ich? -а wird -у.'],
      ['Она́ лю́бит му́зыку.',['музыку','музыка','музыке'],'Sie liebt Musik.','🎵','Was liebt sie? -а wird -у.'],
      ['Мы смо́трим фильм.',['фильм','фильма','фильме'],'Wir schauen einen Film.','🎬','Männliche Dinge bleiben gleich.'],
      ['Я ви́жу маши́ну.',['машину','машина','машине'],'Ich sehe ein Auto.','🚗','Was sehe ich? -а wird -у.'],
      ['Он зна́ет Москву́.',['Москву','Москва','Москве'],'Er kennt Moskau.','🏙️','Was kennt er? -а wird -у.'],
      ['Я люблю́ ма́му.',['маму','мама','маме'],'Ich liebe Mama.','❤️','Wen liebe ich? -а wird -у.'],
      ['Ты ви́дишь мо́ре?',['море','морю','морем'],'Siehst du das Meer?','🌊','Sächliche Wörter bleiben gleich.'],
      ['Я зна́ю твоего́ бра́та.',['брата','брат','брату'],'Ich kenne deinen Bruder.','👦','Männliche Personen bekommen ein -а.'],
      ['Я ем ры́бу.',['рыбу','рыба','рыбе'],'Ich esse Fisch.','🐟','Was esse ich? -а wird -у.'],
      ['Я е́ду в Москву́.',['Москву','Москве','Москва'],'Ich fahre nach Moskau.','🚆','Wohin? Akkusativ. Auf die Frage „Wo?“ hieße es в Москве́.']]},
  { id:'genitiv', city:'Санкт=Петербу́рг', cityDe:'Sankt Petersburg', km:'650', title:'Es gibt kein …: der Genitiv', sub:'Nach нет, без und из steht der Genitiv.',
    fact:'Endstation! Peter der Große gründete die Stadt 1703. Im Juni wird es hier nachts kaum dunkel.',
    rules:[
      {h:'нет + Genitiv', t:'„Ich habe kein …“ heißt wörtlich „Bei mir gibt es nicht …“. Das fehlende Ding steht im Genitiv.',
       rows:[['Konsonant: + а','брат → нет бра́та','kein Bruder'],['-о wird -а','молоко́ → нет молока́','keine Milch'],['-а wird -ы','вода́ → нет воды́','kein Wasser'],['nach г, к, х: -и','кни́га → нет кни́ги','kein Buch']]},
      {h:'Hier brauchst du ihn auch', t:'Der Genitiv ist sehr häufig. Diese drei Fälle reichen für den Anfang.',
       rows:[['без (ohne)','без са́хара','ohne Zucker'],['из (aus)','из Москвы́','aus Moskau'],['von wem? wovon?','центр го́рода','das Zentrum der Stadt']]}],
    q:[
      ['У меня́ нет бра́та.',['брата','брат','брату'],'Ich habe keinen Bruder.','👦','Nach нет: Konsonant plus -а.'],
      ['У нас нет маши́ны.',['машины','машина','машину'],'Wir haben kein Auto.','🚗','Nach нет: -а wird -ы.'],
      ['Здесь нет воды́.',['воды','вода','воду'],'Hier gibt es kein Wasser.','🚱','Nach нет: -а wird -ы.'],
      ['У неё нет соба́ки.',['собаки','собака','собаку'],'Sie hat keinen Hund.','🐕','Nach к steht -и statt -ы.'],
      ['У меня́ нет кни́ги.',['книги','книга','книгу'],'Ich habe das Buch nicht.','📖','Nach г steht -и statt -ы.'],
      ['Я пью чай без са́хара.',['сахара','сахар','сахаре'],'Ich trinke Tee ohne Zucker.','🍵','Nach без: Konsonant plus -а.'],
      ['Ко́фе без молока́, пожа́луйста.',['молока','молоко','молоку'],'Kaffee ohne Milch, bitte.','☕','Nach без: -о wird -а.'],
      ['Она́ из Москвы́.',['Москвы','Москва','Москве'],'Sie kommt aus Moskau.','🏙️','Nach из: -а wird -ы.'],
      ['Он из Берли́на.',['Берлина','Берлин','Берлине'],'Er kommt aus Berlin.','🐻','Nach из: Konsonant plus -а.'],
      ['Э́то центр го́рода.',['города','город','городе'],'Das ist das Zentrum der Stadt.','📍','Wovon? Konsonant plus -а.'],
      ['Э́то маши́на бра́та.',['брата','брат','брату'],'Das ist das Auto des Bruders.','🚙','Von wem? Konsonant plus -а.']]},
];
// Jede Aufgabe in dieselbe Form bringen wie einen Satz aus data-ru.js, damit der Lückentext sie anzeigen kann
GRAMMAR.forEach(G => { G.q = G.q.map(([syl, luecke, de, emoji, note]) => ({syl, luecke, de, emoji, note, gram:G.id})); });

// Kurze Gespräche. Du spielst eine Rolle und wählst jedes Mal den Satz, der zur Aufgabe passt.
// Eine Zeile vom Gegenüber: ['a', Russisch, Deutsch]
// Eine Zeile von dir:       ['du', Russisch, Deutsch, Aufgabe, [[falscher Satz, Deutsch], [falscher Satz, Deutsch]]]
const DIALOGS = [
  { id:'cafe', title:'Im Café', emoji:'☕', who:'👩‍🍳', sub:'Kaffee bestellen und bezahlen', lines:[
    ['a','Здра́вствуйте! Что вы бу́дете?','Guten Tag! Was möchten Sie?'],
    ['du','Ко́фе с молоко́м, пожа́луйста.','Einen Kaffee mit Milch, bitte.','Bestell einen Kaffee mit Milch.',[['Ко́фе без молока́, пожа́луйста.','Einen Kaffee ohne Milch, bitte.'],['Чай с лимо́ном, пожа́луйста.','Einen Tee mit Zitrone, bitte.']]],
    ['a','Что́=нибудь ещё?','Noch etwas?'],
    ['du','Да, сала́т, пожа́луйста.','Ja, einen Salat, bitte.','Du möchtest noch einen Salat.',[['Нет, спаси́бо, э́то всё.','Nein danke, das ist alles.'],['Да, суп, пожа́луйста.','Ja, eine Suppe, bitte.']]],
    ['a','Вот, пожа́луйста. Прия́тного аппети́та!','Hier, bitte. Guten Appetit!'],
    ['du','Спаси́бо! Мо́жно счёт?','Danke! Kann ich die Rechnung haben?','Bedank dich und bitte um die Rechnung.',[['Спаси́бо! Где туале́т?','Danke! Wo ist die Toilette?'],['Извини́те, я не понима́ю.','Entschuldigung, ich verstehe nicht.']]],
    ['a','Коне́чно. С вас пятьсо́т рубле́й.','Natürlich. Das macht fünfhundert Rubel.'],
    ['du','Мо́жно заплати́ть ка́ртой?','Kann ich mit Karte zahlen?','Frag, ob du mit Karte zahlen kannst.',[['Ско́лько сто́ит ко́фе?','Wie viel kostet der Kaffee?'],['У меня́ нет вре́мени.','Ich habe keine Zeit.']]],
    ['a','Да, мо́жно.','Ja, das geht.']]},
  { id:'neue-leute', title:'Neue Leute', emoji:'🤝', who:'👩‍🦰', sub:'Dich vorstellen und erzählen, was du machst', lines:[
    ['a','Приве́т! Как тебя́ зову́т?','Hallo! Wie heißt du?'],
    ['du','Приве́т! Меня́ зову́т Макс. А тебя́?','Hallo! Ich heiße Max. Und du?','Stell dich als Max vor und frag zurück.',[['Приве́т! Его́ зову́т Макс.','Hallo! Er heißt Max.'],['Пока́! До за́втра!','Tschüss! Bis morgen!']]],
    ['a','Меня́ зову́т А́нна. О́чень прия́тно! Отку́да ты?','Ich heiße Anna. Freut mich! Woher kommst du?'],
    ['du','Я из Герма́нии.','Ich komme aus Deutschland.','Du kommst aus Deutschland.',[['Я живу́ в Москве́.','Ich wohne in Moskau.'],['Я е́ду в Герма́нию.','Ich fahre nach Deutschland.']]],
    ['a','Ты у́чишься и́ли рабо́таешь?','Studierst du oder arbeitest du?'],
    ['du','Я учу́сь. Я изуча́ю фи́зику.','Ich studiere. Ich studiere Physik.','Du studierst Physik.',[['Я рабо́таю в ба́нке.','Ich arbeite in einer Bank.'],['Я не люблю́ фи́зику.','Ich mag Physik nicht.']]],
    ['a','Как интере́сно! Ты хорошо́ говори́шь по=ру́сски.','Wie interessant! Du sprichst gut Russisch.'],
    ['du','Спаси́бо! Я ещё учу́сь.','Danke! Ich lerne noch.','Bedank dich und sag, dass du noch lernst.',[['Извини́те, я не понима́ю.','Entschuldigung, ich verstehe nicht.'],['Спаси́бо, я не хочу́.','Danke, ich möchte nicht.']]]]},
  { id:'weg', title:'Nach dem Weg fragen', emoji:'🧭', who:'👴', sub:'Die Metro finden und nachfragen', lines:[
    ['du','Извини́те, где метро́?','Entschuldigung, wo ist die Metro?','Sprich jemanden an und frag nach der Metro.',[['Извини́те, где музе́й?','Entschuldigung, wo ist das Museum?'],['Спаси́бо, до свида́ния!','Danke, auf Wiedersehen!']]],
    ['a','Иди́те пря́мо, пото́м напра́во.','Gehen Sie geradeaus, dann nach rechts.'],
    ['du','Э́то далеко́?','Ist das weit?','Frag, ob es weit ist.',[['Э́то до́рого?','Ist das teuer?'],['Э́то вку́сно?','Schmeckt das?']]],
    ['a','Нет, пять мину́т пешко́м.','Nein, fünf Minuten zu Fuß.'],
    ['du','Повтори́те, пожа́луйста.','Wiederholen Sie das bitte.','Du hast es nicht verstanden. Bitte darum, es zu wiederholen.',[['Счёт, пожа́луйста.','Die Rechnung, bitte.'],['Э́то о́чень вку́сно!','Das ist sehr lecker!']]],
    ['a','Пря́мо и напра́во. Пять мину́т.','Geradeaus und nach rechts. Fünf Minuten.'],
    ['du','Большо́е спаси́бо!','Vielen Dank!','Bedank dich herzlich.',[['О́чень прия́тно!','Freut mich!'],['Прия́тного аппети́та!','Guten Appetit!']]],
    ['a','Не́ за что!','Gern geschehen!']]},
  { id:'bahnhof', title:'Am Bahnhof', emoji:'🚆', who:'👩‍✈️', sub:'Eine Fahrkarte nach Petersburg kaufen', lines:[
    ['a','Здра́вствуйте! Слу́шаю вас.','Guten Tag! Was kann ich für Sie tun?'],
    ['du','Оди́н биле́т в Петербу́рг, пожа́луйста.','Eine Fahrkarte nach Petersburg, bitte.','Kauf eine Fahrkarte nach Petersburg.',[['Два биле́та в Петербу́рг, пожа́луйста.','Zwei Fahrkarten nach Petersburg, bitte.'],['Оди́н биле́т в Москву́, пожа́луйста.','Eine Fahrkarte nach Moskau, bitte.']]],
    ['a','На како́й день?','Für welchen Tag?'],
    ['du','На за́втра.','Für morgen.','Du willst morgen fahren.',[['На сего́дня.','Für heute.'],['На понеде́льник.','Für Montag.']]],
    ['a','У́тром и́ли ве́чером?','Morgens oder abends?'],
    ['du','У́тром, пожа́луйста.','Morgens, bitte.','Du fährst lieber früh.',[['Ве́чером, пожа́луйста.','Abends, bitte.'],['Но́чью, пожа́луйста.','Nachts, bitte.']]],
    ['a','По́езд отхо́дит в де́вять часо́в.','Der Zug fährt um neun Uhr ab.'],
    ['du','Отли́чно! Ско́лько сто́ит биле́т?','Prima! Wie viel kostet die Fahrkarte?','Das passt dir. Frag nach dem Preis.',[['Отли́чно! Где вокза́л?','Prima! Wo ist der Bahnhof?'],['Нет, э́то сли́шком до́рого.','Nein, das ist zu teuer.']]],
    ['a','Три ты́сячи рубле́й.','Dreitausend Rubel.']]},
  { id:'laden', title:'Im Laden', emoji:'🛍️', who:'🧑‍💼', sub:'Ein T-Shirt kaufen', lines:[
    ['a','Здра́вствуйте! Вам помо́чь?','Guten Tag! Kann ich Ihnen helfen?'],
    ['du','Нет, спаси́бо, я про́сто смотрю́.','Nein danke, ich schaue nur.','Du willst dich nur umsehen.',[['Да, помоги́те, пожа́луйста.','Ja, helfen Sie mir bitte.'],['Нет, я не понима́ю.','Nein, ich verstehe nicht.']]],
    ['a','Хорошо́.','Gut.'],
    ['du','Ско́лько сто́ит э́та футбо́лка?','Wie viel kostet dieses T-Shirt?','Frag, was das T-Shirt kostet.',[['Ско́лько сто́ит э́та су́мка?','Wie viel kostet diese Tasche?'],['Где э́та футбо́лка?','Wo ist dieses T-Shirt?']]],
    ['a','Ты́сяча рубле́й.','Tausend Rubel.'],
    ['du','Хорошо́, я возьму́ её.','Gut, ich nehme es.','Du kaufst es.',[['Э́то сли́шком до́рого.','Das ist zu teuer.'],['Она́ мне не нра́вится.','Es gefällt mir nicht.']]],
    ['a','Паке́т ну́жен?','Brauchen Sie eine Tüte?'],
    ['du','Нет, спаси́бо.','Nein, danke.','Du brauchst keine Tüte.',[['Да, пожа́луйста.','Ja, bitte.'],['До́брый день!','Guten Tag!']]]]},
  { id:'uni', title:'An der Uni', emoji:'🎓', who:'🧑‍🎓', sub:'Dich mit jemandem verabreden', lines:[
    ['a','Приве́т! Как дела́?','Hallo! Wie geht’s?'],
    ['du','Хорошо́, спаси́бо. А у тебя́?','Gut, danke. Und dir?','Dir geht es gut. Frag zurück.',[['Пло́хо. У меня́ экза́мен.','Schlecht. Ich habe eine Prüfung.'],['Спаси́бо, до свида́ния!','Danke, auf Wiedersehen!']]],
    ['a','То́же хорошо́. Что ты де́лаешь сего́дня ве́чером?','Auch gut. Was machst du heute Abend?'],
    ['du','Я учу́ ру́сский язы́к.','Ich lerne Russisch.','Du lernst heute Abend Russisch.',[['Я смотрю́ фильм.','Ich schaue einen Film.'],['Я рабо́таю в кафе́.','Ich arbeite in einem Café.']]],
    ['a','А за́втра? Пойдём в кино́?','Und morgen? Gehen wir ins Kino?'],
    ['du','Извини́, за́втра у меня́ экза́мен.','Tut mir leid, morgen habe ich eine Prüfung.','Du kannst nicht, weil du eine Prüfung hast.',[['Да, с удово́льствием!','Ja, sehr gern!'],['Извини́, я не люблю́ кино́.','Tut mir leid, ich mag kein Kino.']]],
    ['a','Тогда́ в суббо́ту?','Dann am Samstag?'],
    ['du','Да, с удово́льствием!','Ja, sehr gern!','Sag begeistert zu.',[['Нет, у меня́ нет вре́мени.','Nein, ich habe keine Zeit.'],['Нет, в суббо́ту я рабо́таю.','Nein, am Samstag arbeite ich.']]],
    ['a','Отли́чно! До суббо́ты!','Prima! Bis Samstag!']]},
];
// Jede eigene Zeile wird eine Aufgabe: syl und de wie sonst auch, dazu Dialog und Zeilennummer
DIALOGS.forEach(D => { D.q = D.lines.map(([who, syl, de, task, wrong], i) => who === 'du' && {syl, de, task, wrong, dlg:D, i}).filter(Boolean); });
