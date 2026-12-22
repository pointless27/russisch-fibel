'use strict';
/* =====================================================================
   LEKTIONSDATEN – hier kannst du die App später einfach erweitern.
   ---------------------------------------------------------------------
   • Betonung: Akzent (U+0301) hinter dem betonten Vokal, z. B. "ма́-ма".
     Er wird angezeigt, aber nicht vorgelesen.
   • Silbentrennung mit "-" (für die Silbenbögen und das langsame
     Silbe-für-Silbe-Vorlesen). Wörter in Sätzen mit Leerzeichen.
   • Lautschrift: GROSS = betonte Silbe.
   ===================================================================== */

// Das ganze Alphabet (Reihenfolge wie im ABC).
// type: 'vowel' (rot) | 'consonant' (blau) | 'sign' (grau)
// name = russischer Buchstabenname (wird vorgelesen)
const LETTERS = [
  {up:'А',low:'а',type:'vowel',name:'а',sound:'a',hint:'wie in „Apfel“',tip:'Genau wie unser A – ein echter Freund!',emoji:'🍉',word:'ар-бу́з',laut:'ar-BUS',de:'Wassermelone'},
  {up:'Б',low:'б',type:'consonant',name:'бэ',sound:'b',hint:'wie in „Ball“',tip:'Wie ein kleines b mit Dach obendrauf – klingt auch wie B.',emoji:'🍌',word:'ба-на́н',laut:'ba-NAN',de:'Banane'},
  {up:'В',low:'в',type:'consonant',name:'вэ',sound:'w',hint:'wie in „Wolf“',tip:'Achtung, Falle! Sieht aus wie ein B, klingt aber wie ein W.',emoji:'🐺',word:'волк',laut:'wolk',de:'Wolf'},
  {up:'Г',low:'г',type:'consonant',name:'гэ',sound:'g',hint:'wie in „Garten“',tip:'Sieht aus wie ein Galgen – G wie Galgen.',emoji:'🍄',word:'гриб',laut:'grip',de:'Pilz'},
  {up:'Д',low:'д',type:'consonant',name:'дэ',sound:'d',hint:'wie in „Dach“',tip:'Sieht aus wie ein kleines Haus mit Füßchen – D wie Dach.',emoji:'🏠',word:'дом',laut:'dom',de:'Haus',hand:'Von Hand sieht д aus wie ein g!'},
  {up:'Е',low:'е',type:'vowel',name:'е',sound:'je',hint:'wie in „jetzt“',tip:'Sieht aus wie E, sagt aber „je“ – wie am Anfang von „jetzt“.',emoji:'🦝',word:'е-но́т',laut:'je-NOT',de:'Waschbär'},
  {up:'Ё',low:'ё',type:'vowel',name:'ё',sound:'jo',hint:'wie in „Joghurt“',tip:'Das E mit zwei Pünktchen sagt „jo“ wie in Joghurt. Es ist immer betont!',emoji:'🦔',word:'ёж',laut:'josch',de:'Igel'},
  {up:'Ж',low:'ж',type:'consonant',name:'жэ',sound:'sh',hint:'summendes „sch“ wie in „Garage“',tip:'Sieht aus wie ein Käfer mit vielen Beinchen – und summt wie das „g“ in Garage.',emoji:'🐞',word:'жук',laut:'shuk',de:'Käfer'},
  {up:'З',low:'з',type:'consonant',name:'зэ',sound:'s',hint:'summendes s wie in „Sonne“',tip:'Sieht aus wie eine 3 – und summt wie das S in Sonne.',emoji:'🦓',word:'зе́-бра',laut:'SE-bra',de:'Zebra'},
  {up:'И',low:'и',type:'vowel',name:'и',sound:'i',hint:'wie in „Igel“',tip:'Ein gespiegeltes N – klingt aber wie I. Merke: „Im Spiegel wird N zum I.“',emoji:'🦃',word:'ин-дю́к',laut:'in-DJUK',de:'Truthahn',hand:'Von Hand sieht и aus wie ein u!'},
  {up:'Й',low:'й',type:'consonant',name:'и кра́ткое',sound:'j',hint:'kurzes j wie in „Mai“',tip:'Ein И mit Hütchen – ein ganz kurzes J, wie am Ende von „Mai“ oder „hoi“.',emoji:'🧘',word:'йо́-га',laut:'JO-ga',de:'Yoga'},
  {up:'К',low:'к',type:'consonant',name:'ка',sound:'k',hint:'wie in „Katze“',tip:'Wie unser K – ein echter Freund!',emoji:'🐈',word:'кот',laut:'kot',de:'Kater'},
  {up:'Л',low:'л',type:'consonant',name:'эль',sound:'l',hint:'wie in „Lampe“, etwas dunkler',tip:'Sieht aus wie ein Zelt ohne Boden – L wie Lager.',emoji:'🍋',word:'ли-мо́н',laut:'li-MON',de:'Zitrone'},
  {up:'М',low:'м',type:'consonant',name:'эм',sound:'m',hint:'wie in „Maus“',tip:'Wie unser M – ein echter Freund!',emoji:'🥛',word:'мо-ло-ко́',laut:'ma-la-KO',de:'Milch'},
  {up:'Н',low:'н',type:'consonant',name:'эн',sound:'n',hint:'wie in „Nase“',tip:'Achtung, Falle! Sieht aus wie H, klingt aber wie N.',emoji:'👃',word:'нос',laut:'noss',de:'Nase'},
  {up:'О',low:'о',type:'vowel',name:'о',sound:'o',hint:'wie in „Oma“ – unbetont wie a',tip:'Wie unser O. Aber Vorsicht: Ohne Betonung klingt es wie A (молоко́ = ma-la-KO).',emoji:'🥒',word:'о-гу-ре́ц',laut:'a-gu-REZ',de:'Gurke'},
  {up:'П',low:'п',type:'consonant',name:'пэ',sound:'p',hint:'wie in „Papa“',tip:'Sieht aus wie ein Tor oder die Zahl π – P wie Pi.',emoji:'🦜',word:'по-пу-га́й',laut:'pa-pu-GAI',de:'Papagei',hand:'Von Hand sieht п aus wie ein n!'},
  {up:'Р',low:'р',type:'consonant',name:'эр',sound:'r',hint:'gerolltes Zungen-r',tip:'Achtung, Falle! Sieht aus wie P, ist aber ein gerolltes R – wie ein Motor: rrrr!',emoji:'🐟',word:'ры́-ба',laut:'RY-ba',de:'Fisch'},
  {up:'С',low:'с',type:'consonant',name:'эс',sound:'ss',hint:'scharfes s wie in „Fuß“',tip:'Sieht aus wie C, klingt aber immer scharf wie ß – zischend wie eine Schlange.',emoji:'🐘',word:'слон',laut:'sslon',de:'Elefant'},
  {up:'Т',low:'т',type:'consonant',name:'тэ',sound:'t',hint:'wie in „Tiger“',tip:'Wie unser T – ein echter Freund!',emoji:'🐯',word:'тигр',laut:'tigr',de:'Tiger',hand:'Von Hand sieht т aus wie ein m!'},
  {up:'У',low:'у',type:'vowel',name:'у',sound:'u',hint:'wie in „Uhu“',tip:'Achtung, Falle! Sieht aus wie Y, klingt aber wie U.',emoji:'🦆',word:'у́т-ка',laut:'UT-ka',de:'Ente'},
  {up:'Ф',low:'ф',type:'consonant',name:'эф',sound:'f',hint:'wie in „Fisch“',tip:'Ein Kreis mit Strich – wie zwei dicke Backen beim Pusten: fff!',emoji:'🔦',word:'фо-на́рь',laut:'fa-NARJ',de:'Taschenlampe'},
  {up:'Х',low:'х',type:'consonant',name:'ха',sound:'ch',hint:'wie in „Bach“ (nie wie in „ich“)',tip:'Sieht aus wie X, klingt aber wie das „ch“ in Bach – kratzig im Hals.',emoji:'🍞',word:'хлеб',laut:'chljep',de:'Brot'},
  {up:'Ц',low:'ц',type:'consonant',name:'цэ',sound:'z',hint:'wie in „Zahn“ (ts)',tip:'Ein Becher mit Schwänzchen – klingt wie unser Z in Zahn.',emoji:'🌸',word:'цве-то́к',laut:'zwi-TOK',de:'Blume'},
  {up:'Ч',low:'ч',type:'consonant',name:'чэ',sound:'tsch',hint:'wie in „Tschüss“',tip:'Sieht aus wie eine 4 – „tsch“ wie in Tschüss.',emoji:'🍵',word:'чай',laut:'tschai',de:'Tee'},
  {up:'Ш',low:'ш',type:'consonant',name:'ша',sound:'sch',hint:'wie in „Schule“',tip:'Wie ein Kamm mit drei Zinken – „sch“ wie in Schule.',emoji:'🍫',word:'шо-ко-ла́д',laut:'scha-ka-LAT',de:'Schokolade'},
  {up:'Щ',low:'щ',type:'consonant',name:'ща',sound:'schtsch',hint:'langes, weiches „sch“',tip:'Ein Ш mit Schwänzchen – ein langes, weiches sch, wie in „Fischschuppe“.',emoji:'🐶',word:'ще-но́к',laut:'schtschi-NOK',de:'Welpe'},
  {up:'Ъ',low:'ъ',type:'sign',name:'твёрдый знак',sound:'–',hint:'Härtezeichen, kein eigener Laut',tip:'Das Härtezeichen ist stumm. Es macht eine winzige Pause und trennt: подъе́зд = pad-JEST.',emoji:'🏢',word:'подъ-е́зд',laut:'pad-JEST',de:'Hauseingang'},
  {up:'Ы',low:'ы',type:'vowel',name:'ы',sound:'y',hint:'dumpfes i',tip:'Ein Bauch mit Stock daneben. Sag „i“ und zieh die Zunge nach hinten – ein dumpfes I. Steht nie am Wortanfang.',emoji:'🧀',word:'сыр',laut:'ssyr',de:'Käse'},
  {up:'Ь',low:'ь',type:'sign',name:'мя́гкий знак',sound:'ʲ',hint:'Weichheitszeichen, macht weich',tip:'Das Weichheitszeichen ist stumm. Es macht den Buchstaben davor weich – wie ein ganz kleines „j“ hinterher.',emoji:'🐎',word:'конь',laut:'konj',de:'Pferd'},
  {up:'Э',low:'э',type:'vowel',name:'э',sound:'e',hint:'offenes e wie in „Ende“',tip:'Ein gespiegeltes С mit Bauchnabel – offenes E wie in Ende.',emoji:'🖥️',word:'э-кра́н',laut:'ek-RAN',de:'Bildschirm'},
  {up:'Ю',low:'ю',type:'vowel',name:'ю',sound:'ju',hint:'wie in „Juli“',tip:'Ein Strich, der ein O festhält – „ju“ wie in Juli.',emoji:'👗',word:'ю́б-ка',laut:'JUP-ka',de:'Rock'},
  {up:'Я',low:'я',type:'vowel',name:'я',sound:'ja',hint:'wie in „Japan“',tip:'Ein gespiegeltes R – und es sagt „ja“! Übrigens: Я heißt auch „ich“.',emoji:'🍎',word:'я́б-ло-ко',laut:'JAB-la-ka',de:'Apfel'},
];

// Die Reise: Jede Station der Transsib ist eine Lektion.
// Didaktik: erst „echte Freunde“, dann „falsche Freunde“, dann neue Formen –
// so wie Russisch an deutschen Universitäten eingeführt wird.
// syllables: Text oder {s:'ЖИ', laut:'shy'} (wenn die Lautschrift abweicht)
const LESSONS = [
  { city:'Москва́', cityDe:'Moskau', km:'0', title:'Echte Freunde', sub:'Sehen aus wie bei uns – und klingen auch so.',
    letters:['А','О','К','М','Т'],
    tip:'Diese fünf Buchstaben kennst du schon! Damit liest du nach fünf Minuten echte russische Wörter. Klein geschrieben sind к, м, т einfach kleine Großbuchstaben.',
    syllables:['МА','МО','КА','КО','ТА','ТО'],
    words:[
      {syl:'ма́-ма',laut:'MA-ma',de:'Mama',emoji:'👩'},
      {syl:'кот',laut:'kot',de:'Kater',emoji:'🐈'},
      {syl:'там',laut:'tam',de:'dort',emoji:'👉'},
      {syl:'так',laut:'tak',de:'so',emoji:'👌'},
      {syl:'а́-том',laut:'A-tam',de:'Atom',emoji:'⚛️',intl:true},
      {syl:'мак',laut:'mak',de:'Mohn',emoji:'🌺'}],
    milestone:'Du liest schon „мама“ und „кот“ – nach fünf Buchstaben!',
    fact:'Am Jaroslawler Bahnhof beginnt die Transsibirische Eisenbahn – mit rund 9.300 km die längste Bahnstrecke der Welt.'},
  { city:'Влади́мир', cityDe:'Wladimir', km:'210', title:'Falsche Freunde', sub:'Sehen bekannt aus – klingen aber anders!',
    letters:['В','Е','Н','Р','С','У','Х'],
    tip:'Vorsicht, Fallen! Diese Buchstaben sehen lateinisch aus, sind es aber nicht: В ist W, Н ist N, Р ist R, С ist S, У ist U, Х ist ch. Sag sie dir laut vor – dann bleiben sie hängen.',
    syllables:['НА','НО','РА','РУ','СА','СО','ВА','ВО','ХА','ХО','МЕ','НЕ'],
    words:[
      {syl:'Мо-сква́',laut:'mass-KWA',de:'Moskau',emoji:'🏙️'},
      {syl:'нос',laut:'noss',de:'Nase',emoji:'👃'},
      {syl:'сок',laut:'ssok',de:'Saft',emoji:'🧃'},
      {syl:'ру-ка́',laut:'ru-KA',de:'Hand',emoji:'✋'},
      {syl:'ме-тро́',laut:'mje-TRO',de:'U-Bahn (Metro)',emoji:'🚇',intl:true},
      {syl:'ре-сто-ра́н',laut:'rje-ssta-RAN',de:'Restaurant',emoji:'🍽️',intl:true},
      {syl:'са́-хар',laut:'SSA-char',de:'Zucker',emoji:'🍬'},
      {syl:'нет',laut:'njet',de:'nein',emoji:'🙅'}],
    milestone:'Du kannst jetzt МОСКВА lesen! 🏙️',
    fact:'Wladimir gehört zum „Goldenen Ring“ – alten Städten mit weißen Kirchen und goldenen Kuppeln.'},
  { city:'Ни́жний Но́вгород', cityDe:'Nischni Nowgorod', km:'440', title:'Neue Formen I', sub:'Sehen fremd aus – klingen aber vertraut.',
    letters:['Б','Г','Д','Л','П','И'],
    tip:'П ist das griechische Pi, Л ein Zelt, Д ein Haus mit Füßchen, Г ein Galgen. Und И ist ein gespiegeltes N, das wie I klingt. Ab jetzt kannst du „Hallo“ und „Danke“ lesen!',
    syllables:['БА','БО','ДА','ДУ','ЛА','ЛО','ПА','ПУ','ГА','ГО','МИ','ЛИ'],
    words:[
      {syl:'при-ве́т',laut:'pri-WJET',de:'Hallo!',emoji:'👋'},
      {syl:'спа-си́-бо',laut:'spa-SSI-ba',de:'Danke',emoji:'🙏'},
      {syl:'па́-па',laut:'PA-pa',de:'Papa',emoji:'👨'},
      {syl:'дом',laut:'dom',de:'Haus',emoji:'🏠'},
      {syl:'во-да́',laut:'wa-DA',de:'Wasser',emoji:'💧'},
      {syl:'банк',laut:'bank',de:'Bank',emoji:'🏦',intl:true},
      {syl:'ла́м-па',laut:'LAM-pa',de:'Lampe',emoji:'💡',intl:true},
      {syl:'парк',laut:'park',de:'Park',emoji:'🌳',intl:true}],
    milestone:'Du kannst „Привет!“ (Hallo) und „Спасибо“ (Danke) lesen!',
    fact:'In Nischni Nowgorod fließt die Oka in die Wolga – den längsten Fluss Europas.'},
  { city:'Пермь', cityDe:'Perm', km:'1.430', title:'Neue Formen II', sub:'Fünf neue Zeichen – darunter der berühmte Laut Ы.',
    letters:['З','Ф','Й','Э','Ы'],
    tip:'Ы ist der einzige wirklich fremde Laut: Sag „i“ und zieh die Zunge nach hinten. Й ist ein ganz kurzes j und steht meist am Silbenende – wie in мой (mein).',
    syllables:['ЗА','ЗУ','ФА','ФО','МЫ','ТЫ','ВЫ','СЫ','МОЙ','ТАЙ'],
    words:[
      {syl:'э́-то',laut:'E-ta',de:'das (ist)',emoji:'👆'},
      {syl:'мы',laut:'my',de:'wir',emoji:'👫'},
      {syl:'мой',laut:'moi',de:'mein',emoji:'🙋'},
      {syl:'сыр',laut:'ssyr',de:'Käse',emoji:'🧀'},
      {syl:'фо́-то',laut:'FO-ta',de:'Foto',emoji:'📷',intl:true},
      {syl:'фут-бо́л',laut:'fud-BOL',de:'Fußball',emoji:'⚽',intl:true},
      {syl:'зе́-бра',laut:'SE-bra',de:'Zebra',emoji:'🦓',intl:true},
      {syl:'му-зе́й',laut:'mu-SJEI',de:'Museum',emoji:'🏛️',intl:true}],
    milestone:'Du liest „Фото“, „Футбол“ und „Музей“ – fast wie Deutsch!',
    fact:'Perm liegt am Fluss Kama, am Westrand des Urals – des Gebirges zwischen Europa und Asien.'},
  { city:'Екатеринбу́рг', cityDe:'Jekaterinburg', km:'1.800', title:'Die Zischlaute', sub:'Russisch hat vier Sch-Laute – hier lernst du sie alle.',
    letters:['Ж','Ш','Щ','Ч','Ц'],
    tip:'Ш ist ein hartes sch, Щ ein langes weiches sch, Ж ein summendes Ш, Ч ist tsch und Ц ist unser z. Merke: Nach Ж und Ш klingt И immer wie Ы (жи = shy).',
    syllables:['ЖА','ЖУ',{s:'ЖИ',laut:'shy'},'ША','ШО',{s:'ШИ',laut:'schy'},'ЧА','ЧУ','ЩА','ЩИ','ЦА','ЦО'],
    words:[
      {syl:'хо-ро-шо́',laut:'cha-ra-SCHO',de:'gut',emoji:'👍'},
      {syl:'чай',laut:'tschai',de:'Tee',emoji:'🍵'},
      {syl:'борщ',laut:'borschtsch',de:'Borschtsch (Rote-Bete-Suppe)',emoji:'🍲'},
      {syl:'шко́-ла',laut:'SCHKO-la',de:'Schule',emoji:'🏫'},
      {syl:'шо-ко-ла́д',laut:'scha-ka-LAT',de:'Schokolade',emoji:'🍫',intl:true},
      {syl:'жук',laut:'shuk',de:'Käfer',emoji:'🐞'},
      {syl:'цирк',laut:'zirk',de:'Zirkus',emoji:'🎪',intl:true},
      {syl:'ма-ши́-на',laut:'ma-SCHY-na',de:'Auto',emoji:'🚗',note:'Nach ш klingt и wie ы.'}],
    milestone:'Du kannst „Хорошо!“ (gut) sagen – und Borschtsch bestellen!',
    fact:'Kurz vor Jekaterinburg überquerst du die Grenze zwischen Europa und Asien!'},
  { city:'Новосиби́рск', cityDe:'Nowosibirsk', km:'3.300', title:'Vokale mit Jot', sub:'Я, Ё, Ю – Vokale mit eingebautem „j“.',
    letters:['Я','Ё','Ю'],
    tip:'Я, Ё, Ю (und Е) haben ein j eingebaut. Am Wortanfang hörst du es: я = ja. Nach einem Konsonanten machen sie ihn weich: мя klingt wie „mja“.',
    syllables:['Я','Ё','Ю','МЯ','НЯ','ЛЯ','ЛЁ','НЁ','ЛЮ','ТЮ'],
    words:[
      {syl:'я',laut:'ja',de:'ich',emoji:'☝️'},
      {syl:'Рос-си́-я',laut:'ra-SSI-ja',de:'Russland',emoji:'🗺️'},
      {syl:'я́б-ло-ко',laut:'JAB-la-ka',de:'Apfel',emoji:'🍎'},
      {syl:'ёж',laut:'josch',de:'Igel',emoji:'🦔'},
      {syl:'ю́б-ка',laut:'JUP-ka',de:'Rock',emoji:'👗'},
      {syl:'ме-ню́',laut:'mje-NJU',de:'Speisekarte (Menü)',emoji:'📋',intl:true},
      {syl:'мяч',laut:'mjatsch',de:'Ball',emoji:'🏐'}],
    milestone:'Du kannst „Россия“ lesen! 🗺️',
    fact:'Nowosibirsk ist die größte Stadt Sibiriens. Die Bahn überquert hier den riesigen Fluss Ob.'},
  { city:'Ирку́тск', cityDe:'Irkutsk', km:'5.200', title:'Die stummen Zeichen', sub:'Ь und Ъ – ohne eigenen Laut, aber mit großer Wirkung.',
    letters:['Ь','Ъ'],
    tip:'Ь macht den Konsonanten davor weich: мат (Schachmatt) ist nicht мать (Mutter)! Ъ trennt hart, wie eine winzige Pause: подъезд. Hör dir die Paare genau an.',
    syllables:[{s:'МАТ',laut:'mat'},{s:'МАТЬ',laut:'matj'},{s:'КОН',laut:'kon'},{s:'КОНЬ',laut:'konj'},{s:'БРАТ',laut:'brat'},{s:'БРАТЬ',laut:'bratj'},{s:'ЕЛ',laut:'jel'},{s:'ЕЛЬ',laut:'jelj'}],
    words:[
      {syl:'мать',laut:'matj',de:'Mutter',emoji:'🤱'},
      {syl:'день',laut:'djenj',de:'Tag',emoji:'☀️'},
      {syl:'соль',laut:'ssolj',de:'Salz',emoji:'🧂'},
      {syl:'конь',laut:'konj',de:'Pferd',emoji:'🐎'},
      {syl:'се-мья́',laut:'ssim-JA',de:'Familie',emoji:'👨‍👩‍👧'},
      {syl:'лю-бо́вь',laut:'lju-BOFJ',de:'Liebe',emoji:'❤️'},
      {syl:'подъ-е́зд',laut:'pad-JEST',de:'Hauseingang',emoji:'🏢'}],
    milestone:'Alle 33 Buchstaben gesammelt! Du kannst „любовь“ (Liebe) lesen. ❤️',
    fact:'Von Irkutsk sind es nur etwa 70 km bis zum Baikalsee – dem tiefsten See der Welt.'},
  { city:'Владивосто́к', cityDe:'Wladiwostok', km:'9.300', title:'Großes Lese-Finale', sub:'Keine neuen Buchstaben – jetzt liest du echte Sätze!',
    letters:[],
    tip:'Du kennst alle 33 Buchstaben! Lies die Sätze erst selbst, Silbe für Silbe. Achte auf die Betonung – sie verändert den Klang der Vokale.',
    syllables:[],
    words:[
      {syl:'Как де-ла́?',laut:'kak dje-LA',de:'Wie geht’s?',emoji:'🙂'},
      {syl:'Спа-си́-бо, хо-ро-шо́!',laut:'spa-SSI-ba, cha-ra-SCHO',de:'Danke, gut!',emoji:'😊'},
      {syl:'Я люб-лю́ чай.',laut:'ja ljub-LJU tschai',de:'Ich liebe Tee.',emoji:'🍵'},
      {syl:'Э́-то мой дом.',laut:'E-ta moi dom',de:'Das ist mein Haus.',emoji:'🏡'},
      {syl:'Ме-ня́ зо-ву́т Ан-на.',laut:'mji-NJA sa-WUT A-na',de:'Ich heiße Anna.',emoji:'🙋‍♀️'},
      {syl:'До сви-да́-ни-я!',laut:'da swi-DA-ni-ja',de:'Auf Wiedersehen!',emoji:'👋'}],
    milestone:'Du liest echte russische Sätze! Добро пожаловать во Владивосток!',
    fact:'Endstation am Pazifik! Du bist durch acht Stationen und sieben Zeitzonen gereist – und durch das ganze Alphabet.'},
];

// Bonus-Pakete: werden freigeschaltet, wenn du alle 33 Buchstaben kennst (Station 7 geschafft).
// Neues Paket = einfach einen weiteren Block {title, emoji, words:[…]} anhängen.
const BONUS_GROUPS = [
  { title:'Bonus-Wörter', emoji:'⭐', words:[
  {syl:'мо-ло-ко́',laut:'ma-la-KO',de:'Milch',emoji:'🥛',note:'Unbetontes о klingt wie a.'},
  {syl:'ок-но́',laut:'ak-NO',de:'Fenster',emoji:'🪟'},
  {syl:'со-ба́-ка',laut:'ssa-BA-ka',de:'Hund',emoji:'🐕'},
  {syl:'суп',laut:'ssup',de:'Suppe',emoji:'🥣'},
  {syl:'ры́-ба',laut:'RY-ba',de:'Fisch',emoji:'🐟'},
  {syl:'лу-на́',laut:'lu-NA',de:'Mond',emoji:'🌙'},
  {syl:'со́лн-це',laut:'SSON-ze',de:'Sonne',emoji:'🌞',note:'Das л wird nicht gesprochen!'},
  {syl:'кни́-га',laut:'KNI-ga',de:'Buch',emoji:'📖'},
  {syl:'ма́ль-чик',laut:'MALJ-tschik',de:'Junge',emoji:'👦'},
  {syl:'де́-воч-ка',laut:'DJE-watsch-ka',de:'Mädchen',emoji:'👧'},
  {syl:'хлеб',laut:'chljep',de:'Brot',emoji:'🍞',note:'Am Wortende klingt б wie p.'},
  {syl:'де́-ре-во',laut:'DJE-rje-wa',de:'Baum',emoji:'🌲'},
  ]},
  { title:'Zahlen 1–10', emoji:'🔢', words:[
  {syl:'о-ди́н',laut:'a-DIN',de:'eins',emoji:'1️⃣'},
  {syl:'два',laut:'dwa',de:'zwei',emoji:'2️⃣'},
  {syl:'три',laut:'tri',de:'drei',emoji:'3️⃣'},
  {syl:'че-ты́-ре',laut:'tschi-TY-rje',de:'vier',emoji:'4️⃣'},
  {syl:'пять',laut:'pjatj',de:'fünf',emoji:'5️⃣'},
  {syl:'шесть',laut:'schestj',de:'sechs',emoji:'6️⃣'},
  {syl:'семь',laut:'ssjemj',de:'sieben',emoji:'7️⃣'},
  {syl:'во́-семь',laut:'WO-ssjemj',de:'acht',emoji:'8️⃣'},
  {syl:'де́-вять',laut:'DJE-wjatj',de:'neun',emoji:'9️⃣'},
  {syl:'де́-сять',laut:'DJE-ssjatj',de:'zehn',emoji:'🔟'},
  ]},
  { title:'Unterwegs', emoji:'🧳', words:[
  {syl:'да',laut:'da',de:'ja',emoji:'✅'},
  {syl:'по-жа́-луй-ста',laut:'pa-SHA-lu-sta',de:'bitte',emoji:'🤲',note:'Das й hört man hier kaum.'},
  {syl:'из-ви-ни́-те',laut:'is-wi-NI-tje',de:'Entschuldigung',emoji:'🙇'},
  {syl:'по-ка́',laut:'pa-KA',de:'tschüss',emoji:'🖐️'},
  {syl:'До́-бро-е у́т-ро!',laut:'DOB-ra-je UT-ra',de:'Guten Morgen!',emoji:'🌅'},
  {syl:'До́-брый день!',laut:'DOB-ryj djenj',de:'Guten Tag!',emoji:'🌤️'},
  {syl:'Я не по-ни-ма́-ю.',laut:'ja nje pa-ni-MA-ju',de:'Ich verstehe nicht.',emoji:'🤷'},
  {syl:'Ско́ль-ко сто́-ит?',laut:'SKOLJ-ka STO-it',de:'Wie viel kostet das?',emoji:'💶'},
  {syl:'Где ту-а-ле́т?',laut:'gdje tu-a-LJET',de:'Wo ist die Toilette?',emoji:'🚻'},
  ]},
];
const BONUS_WORDS = BONUS_GROUPS.flatMap(g => g.words);

// Verwechslungsgefahr: ähnlich aussehende oder klingende Buchstaben
const CONFUSE = {'Ш':['Щ'],'Щ':['Ш','Ц'],'Ц':['Щ'],'Е':['Ё','Э'],'Ё':['Е'],'Э':['Е','З'],'З':['Э'],'И':['Й','Ы'],'Й':['И'],
  'Ы':['И','Ь'],'Ь':['Ъ','Ы'],'Ъ':['Ь'],'Б':['В'],'В':['Б'],'Ч':['Ц','Ш'],'Ж':['Ш','З'],'С':['З']};

// Tipp des Tages von Prof. Буквин (wechselt täglich)
const PROF_TIPS = [
  'Ein Buchstabe pro Tag ist besser als zehn am Wochenende. Kurz, aber regelmäßig – dein 🔥 zählt mit!',
  'Sprich alles laut mit! Wer laut liest, behält Buchstaben viel besser.',
  'Die 🔁 Wiederholung holt Buchstaben genau dann zurück, wenn du sie fast vergessen hättest. So landen sie im Langzeitgedächtnis.',
  'Russisch schreibt man fast so, wie man es spricht. Wer die 33 Buchstaben kann, kann jedes Wort vorlesen!',
  'Fehler sind Fahrkarten zum Lernen. Nach jeder Trainingsrunde kannst du deine Fehler gezielt nochmal üben.',
  'Im 🎲 ABC-Quiz tippst du Buchstaben auf einer russischen Tastatur – so lernst du das Layout ganz nebenbei.',
  'Achte auf die Betonung (а́): Unbetontes о klingt wie a – молоко́ spricht man „ma-la-KO“.',
  'Die Schreibschrift sieht anders aus: т wird zu m, д zu g, и zu u. Im Quiz „Benennen“ kommt sie auch dran!',
];

// Russische Tastatur (ЙЦУКЕН). ё und ъ liegen am Handy auf langem Druck – hier stehen sie außen in Reihe 3.
const KBD_ROWS = ['йцукенгшщзх', 'фывапролджэ', 'ёячсмитьбюъ'];
// Physische Taste → russischer Buchstabe: So kann man am Computer auch ohne russisches Layout tippen.
const CODE_MAP = {Backquote:'ё',KeyQ:'й',KeyW:'ц',KeyE:'у',KeyR:'к',KeyT:'е',KeyY:'н',KeyU:'г',KeyI:'ш',KeyO:'щ',KeyP:'з',BracketLeft:'х',BracketRight:'ъ',
  KeyA:'ф',KeyS:'ы',KeyD:'в',KeyF:'а',KeyG:'п',KeyH:'р',KeyJ:'о',KeyK:'л',KeyL:'д',Semicolon:'ж',Quote:'э',
  KeyZ:'я',KeyX:'ч',KeyC:'с',KeyV:'м',KeyB:'и',KeyN:'т',KeyM:'ь',Comma:'б',Period:'ю'};
