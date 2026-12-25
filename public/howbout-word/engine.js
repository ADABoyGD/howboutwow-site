(function (root) {
  const POOL = {
    Player: "IRVIN DIGGS BLAND SMITH JONES BROWN WHITE GREEN ELLIS ALLEN HALEY LILLY BANKS COOKS CLARK BEEBE LEWIS BAKER ADAMS HAYES ANGER MAHER KITNA ORTON DITKA GLENN OWENS KOSAR WALSH BATES HENRY WOODS HEATH SWAIM JAMES PRICE EVANS MCGEE",
    Coach: "JIMMY CAMPO QUINN NOLAN MOORE MYERS DAVIS HOUCK WHITT WELLS BLOOM BLAKE DURDE",
    "Cowboys history": "RINGS TITLE GLORY SUPER CATCH HONOR CHAMP CROWN STARS DRAFT TRADE TEXAN JERRY ICONS PRIDE REIGN FLAGS SHIFT SCOUT",
    Rival: "HURTS FAVRE YOUNG TERRY BEARS LIONS FOLES BRADY PURDY GIBBS STARR SIMMS FAULK BRUCE CRAIG AIYUK SWEAT PAYNE",
    Texas: "TEXAS TYLER PLANO ALAMO RODEO RANCH STEER BOOTS WORTH HOWDY TACOS CHILI SPURS LASSO BRONC QUESO",
    "Football term": "BLITZ SACKS DOWNS YARDS FIELD DRIVE CLOCK BLOCK SLANT WHEEL ANGLE CROSS COVER PRESS GUARD TIGHT SPLIT SWEEP PITCH STUNT FIRST THIRD SHORT SCORE EXTRA POINT PLAYS BACKS TRICK",
    "Game day": "TOWEL CHAIN PYLON BENCH CROWD CHEER GRILL RADIO VISOR GRASS NOISE CHANT SIGNS PARTY SUITE SEATS BOOTH COACH ARENA JUMBO READY START INTRO STRAP DRUMS"
  };

  // Cowboys all-time 5-letter last names, plus common 5-letter NFL rival names and staff names.
  const EXTRA = (
    "ADAMS AGNEW AKINS ALLEN ANGER ANKOU ASHER AWALT BAKER BANKS BATES BEEBE BLADE BLAKE BLAND BOEKE BOOTH BOWEN BRADY BRENT BRICE BROCK BROWN CANTY CASON CAVER CHEEK CHUNN CLACK CLARK COHEN CONDO COOKS COSTA COYLE DAVIS DIGGS DITKA DIXON DORAN DOWNS DUGAN DUPRE DWYER EATON EDOGA ELLIS EVANS FALLS FRANK FROST GESEK GLENN GOGAN GOWDY GOWIN GRANT GREEN GREGG HAGEN HALEY HAMEL HANNA HARDY HAYES HEALY HEATH HENRY HIGGS HILLS HODGE HOMAN HOYEM HOYTE HURNS HYDER IRVIN JAMES JONES KAZEE KINER KITNA KLEIN KNORR KOSAR LANCE LEARY LEMON LEWIS LILJA LILLY LOGAN LUCKY MAFAH MAHER MARCH MARSH MAYLE MCGEE MCKIE MILLS MINGO MOORE MOOTY MYERS MYLES NEELY NEVIS NOBLE NOLAN OGDEN ORTON OWENS PARKS PEETE PRICE PRIDE QUINN RAMBO REECE REESE REVEL RHOME RINGO ROACH ROPER RUZEK SALDI SAXON SCOTT SEDER SENAT SILVA SMITH STONE STOWE SWAIM THORN TRUAX TUBBS URBAN VIGIL WALEN WALLS WALSH WATTS WEEMS WELCH WELLS WHEAT WHITE WIDBY WILEY WOODS YOUNG " +
    "DEION MICAH JALEN JASON JERRY JIMMY CAMPO HOUCK WHITT BLOOM DURDE FASSEL ZIMMER GAILEY LANDRY TURNER REEVES RYAN PARCELLS " +
    "DEION MICAH JALEN JASON HURTS FAVRE FOLES PURDY GIBBS STARR SIMMS FAULK BRUCE CRAIG AIYUK SWEAT PAYNE TERRY WENTZ MCCOY KELCE LAMAR HENRY BARKLEY SAQUON RODGERS LOVE KITTLE WARNER DONALD STAFFORD " +
    "BLITZ SACKS DOWNS YARDS FIELD DRIVE CLOCK BLOCK SLANT WHEEL ANGLE CROSS COVER PRESS"
  ).trim().split(/\s+/);

  const WORD_RE = /^[A-Z]{5}$/;

  function poolEntries() {
    return Object.entries(POOL).flatMap(([cat, words]) => words.split(" ").map(word => ({ word, cat })));
  }

  function poolWords() {
    return poolEntries().map(entry => entry.word);
  }

  function parseWords(text) {
    const out = [];
    String(text || "").split(/\s+/).forEach(raw => {
      const word = raw.trim().toUpperCase();
      if (WORD_RE.test(word)) out.push(word);
    });
    return out;
  }

  function buildAllowed(dictWords) {
    const allowed = new Set();
    (dictWords || []).forEach(word => {
      const next = String(word || "").toUpperCase();
      if (WORD_RE.test(next)) allowed.add(next);
    });
    poolWords().forEach(word => allowed.add(word));
    EXTRA.forEach(word => {
      if (WORD_RE.test(word)) allowed.add(word);
    });
    return allowed;
  }

  function isAllowed(word, allowed) {
    const next = String(word || "").toUpperCase();
    return WORD_RE.test(next) && allowed instanceof Set && allowed.has(next);
  }

  function score(guess, target) {
    const g = String(guess || "").toUpperCase();
    const t = String(target || "").toUpperCase();
    const res = Array(5).fill("grey");
    const left = {};
    for (let i = 0; i < 5; i++) {
      if (g[i] === t[i]) res[i] = "blue";
      else left[t[i]] = (left[t[i]] || 0) + 1;
    }
    for (let i = 0; i < 5; i++) {
      if (res[i] === "blue") continue;
      if (left[g[i]] > 0) {
        res[i] = "gold";
        left[g[i]]--;
      }
    }
    return res;
  }

  function chicagoDay(date) {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Chicago",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).format(date || new Date());
  }

  function dayNumber(key) {
    const [y, m, d] = String(key).split("-").map(Number);
    return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
  }

  function pickAnswer(dayKey) {
    const answers = poolEntries();
    const dayNum = dayNumber(dayKey);
    return answers[((dayNum * 37 + 20) % answers.length + answers.length) % answers.length];
  }

  root.HowboutWord = {
    POOL,
    EXTRA,
    WORD_RE,
    poolEntries,
    poolWords,
    parseWords,
    buildAllowed,
    isAllowed,
    score,
    chicagoDay,
    dayNumber,
    pickAnswer
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
