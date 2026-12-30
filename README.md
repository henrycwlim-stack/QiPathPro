# QiPath Pro — version 9

Version 9 corrects two errors in the Qimen plate engine (`www/js/systems.js`), which every Qimen
feature reads — the hour, day, month and year charts, the destiny chart, Forecast, Search, Manifest,
Strategy, San Cai's Man layer, the Fibonacci and quantitative layers, and the method trial:

1. **The doors were moved along the wrong path.** The envoy gate (值使) must move one palace per hour
   since the xun head through the Lo Shu numbers — 1→2→…→9 in Yang dun, 9→8→…→1 in Yin dun — with a
   count that ends on the centre lodged in 坤 (2). Version 8 counted along the outer ring instead,
   which put the doors in the wrong palaces on about 80% of all plates (3,509 of the 4,380
   double-hours in 2026). Checked against an independent reference chart for 13 August 1972, 02:15
   (丙子 day, 己丑 hour, 阴遁 8局): 惊门 with 九天 in the Northwest and 开门 with 九地 in the North.
2. **甲 hours were cast in the wrong position.** On a 甲 hour the stem hides under its xun yi, so the
   chief stays on its own palace and the plate is 伏吟. Version 8 tested for 戊 instead of 甲 and sent
   every 甲 hour to palace 2, shifting the stars, stems and deities (377 plates in 2026).

Verified after the fix: all 72 甲 hours tested form a true 伏吟 plate, and all 8,760 plates of 2025–2026
pass the structural checks (eight distinct doors, deities and stars, the chief deity with the chief
star, the envoy door where the numeric count puts it). The Qimen entropy reference table was
recalibrated with the corrected engine, and the method trial was rerun on the real archive: every
method remains at chance after correction.

Saved records keep the plate as it was saved. Recast a chart to see it under the corrected engine.

### 9.1 — destiny profile on Chart › Qimen Destiny

- **Destiny palace (命宮)** — the palace where the Day Stem sits on the heaven plate, as in Qi Men destiny
  analysis: its direction, the **Life Stem** (the Day Stem over its earth stem), the **Door of Destiny**,
  the **Star of Destiny** and the **Guardian of Destiny** (the deity seated with the Life Stem), each with
  its 旺相休囚死 strength. A 甲 day stem is looked up under the yi of the day's xun; a stem in the centre
  is read from 坤, where the centre lodges.
- **Life Star (本命星)** — the Nine Star Ki star of the solar birth year (1972 → 一白). **Life Gua (命卦)** —
  the Eight Mansions gua for the profile's gender, with its group and directions.
- **Day Master stars** — the Day Master stem, Noble People (天乙貴人), Intelligence Star (文昌), Peach
  Blossom (桃花, from the day branch), Sky Horse (驛馬, from the day branch) and Taiji Nobleman (太極貴人),
  using the same tables as Chart › Relations. Each is placed on the destiny plate by its branch — palace,
  direction, door and deity — and flagged when it also appears in the Four Pillars.

All of it is saved with the chart and fed to the destiny AI reading, which gains "destiny palace" and
"Day Master stars" sections.

### 9.2 — Mind Palace and Soul Palace

- **Mind Palace (命宮)** — count back from 子 (as the first month) to the birth month, set the birth hour
  there and count forward to 卯; the stem follows 五虎遁 from the year stem. The month is the month
  pillar's (節-based). 1972-08-13 02:15 → 戊申 Earth Monkey; the textbook case 正月子时 → 命宮 卯 also holds.
- **Soul Palace (胎元)** — the conception pillar: month stem + 1, month branch + 3. 戊申 month → 己亥 Earth Pig.

Both were checked against an independent reference chart, along with Noble People, Intelligence,
Peach Blossom, Sky Horse and Taiji Nobleman. Each is placed on the destiny plate by its branch.

### 10.95 — Commute planner on the minute chart
Version folder 10.95.0 (versionCode 181), copied from 10.94.0.
- Commute planner: new **Use the minute chart** switch (on by default, saved per profile). The hour plate still picks the two-hour slot, the first direction and the entrance; the Minute Oracle board (4-minute steps) then picks the exact step to cross the threshold, by the door and gods in the first direction's palace, and the step to walk in, in the entrance's palace.
- The step out is searched only where you would wait no more than about ten minutes outside the office, and the walk-in waits at most a quarter of an hour for a good step; any wait still counts against the plan.
- The plan shows each minute step with its door and gods; the 7-day list uses the minute times.

### 10.94 — Widget: special days (天赦, 楊公忌, 月破 and more)
Version folder 10.94.0 (versionCode 180), copied from 10.93.0.
- The home-screen widget now names today's special day at the top of the Today card, in green for a good day and red for a taboo, with what to do or avoid:
  天赦 Heavenly Pardon, 楊公忌 Yang Gong Disaster day, 月破 Month Breaker, 歲破 Year Breaker, 受死 Receive Death, 往亡 Gone Never Return, 四離 Four Separations, 四絕 Four Extinctions, 四廢 Four Wastes and 十惡大敗 Ten Evils Great Loss.
- 十惡大敗 follows the Tong Shu rule (only in set months, by the year stem: 甲己 3·7·10·11, 乙庚 4·9, 丙辛 3·9·10, 戊癸 6, none in 丁壬 years), not the BaZi day-pillar list, so it appears about once a year.
- The four upcoming-day cells show ★ for 天赦 and ⚠ for a taboo day; a taboo day is shown in the caution colour. A day that is both 天赦 and a taboo shows in the accent colour.
- 天赦 no longer repeats in the stars line.

### 10.93 — Commute planner 出行 · 入門
Version folder 10.93.0 (versionCode 179), copied from 10.92.0.
- New **Act › Commute** screen, saved per profile: which way the office lies from home, which way the front door faces, the leaving and arrival windows, door-to-door minutes, and which sides of the office building you can enter from.
- **Leaving:** each two-hour slot in the leaving window is read on the Qimen hour plate with the Travel 出行 door list. If the way to the office holds a good door it says go straight; if not, it borrows a direction (借方), preferring a neighbouring direction so the first leg stays short, then turn for the office. The front door's palace is noted.
- **Entering:** each slot in the arrival window ranks your entrances with the Career 事業 list, and gives the seat inside (back to the best sector).
- **The plan** pairs a leaving slot with an entry slot after the travel time, and times the departure so you reach the door as the good entry slot opens; any wait counts against the plan.
- Also: the next 7 days at a glance and the leaving plate with the first direction highlighted. Engine: `www/js/commute.js` (QPCommute), built on QPExec.

### 10.92 — PDFs for Cast Qimen, the Combined Oracle and Manifest
Version folder 10.92.0 (versionCode 178), copied from 10.91.0.
- **Strategy › Cast Qimen › Save as PDF:** the Four Pillars 四柱八字 of the enquired moment (stems, branches, Ten Gods from the day stem, hidden stems, 納音), the plate details, the hour chart drawn as the nine-palace board (south at the top, 值符/值使/空 marked) with all eight palaces listed, the auspicious and hostile structures, and the AI reading when one has been made.
- **Ask › Combined › Save as PDF:** the question, the Four Pillars of the moment, the answer and best moment, how each school voted, Who, What, When, Where, Why and How, and the AI reading when made.
- **Act › Manifest › Save as PDF:** the hour chart of the window with your palace shaded, the Four Pillars, the window and palace details, what to ask for, the strengths to activate, the practice step by step, the script set in a box to read aloud, returning the favour, and the AI expansion when made.
- `chartpdf.js` draws the moment's Four Pillars, the Qimen board and the script natively; each report has its own cover with the question or the window.

### 10.91 — Taiyi day (日計) and hour (時計) charts
Version folder 10.91.0 (versionCode 177), copied from 10.90.0.
- **Day chart 日計:** 積日 = Julian Day Number + 705,595,730, fixed by the 《太乙金鏡式經》 date 梁天監三年六月八日 (積日 707,501,061, a 甲申 day = 6 July 504). Every year-chart rule then runs on 積日. 積日 mod 60 matches the day pillar on all 4,000 test dates.
- **Hour chart 時計 (《太乙統宗寶鑑》):** 積時 = (積日 − 1) × 12 + the hour (子 = 1; 23:00 is the next day's 子). 陽遁 from the winter solstice, 陰遁 from the summer solstice, which turns 太乙, 文昌 and 計神 half a circle (太乙 9 8 7 6 4 3 2 1, 文昌 from 寅, 計神 from 申). Matches 國學居's chart exactly (積時 8,496,684,660: 陰遁 12局, 太乙 兌, 主 35, 客 23, 定 8) and the hour pillar on all 3,000 test hours.
- **Taiyi screen:** new Day and hour section with any date and time, the host/guest lean for each, and the hour board.
- **Combined Oracle:** Taiyi now votes on the moment (year 0.4, month 0.6, day 1, hour 1.4 within Taiyi; Taiyi's weight up from 0.4 to 0.6). Each best window also checks the Taiyi hour chart for your side, and flags when 太乙 itself is under attack in the hour chart.

### 10.90 — Combined Oracle 合參: every school on one question
Version folder 10.90.0 (versionCode 176), copied from 10.89.0.
- New **Ask › Combined** screen (first in Ask): one question at one moment, read by the Qimen Oracle, Da Liu Ren, Taiyi (year and month backdrop), your BaZi day score and the Liu Ren palm.
- The answer is laid out as **Who, What, When, Where, Why and How**, each line tagged with the school it came from:
  - Who: the people from the Qimen symbols and the Da Liu Ren six relations and generals, with the zodiac sign and direction to recognise them, helpers and those to watch;
  - When: the best three windows (date, two-hour slot and direction), found by scoring each day against your chart, adding Da Liu Ren timing days, then picking the best Qimen slot; plus the Da Liu Ren outcome day and month (after the void fills when it is void) and Qimen's best hour in the next 24 hours;
  - Where: directions to face, go or look; Why: each school's reasons; How: the actions in order, starting with the best window.
- A weighted verdict (Qimen and Da Liu Ren 1, BaZi 0.6, Taiyi 0.4, palm 0.3), with how many schools agree as the confidence, and a note when Qimen and Da Liu Ren disagree.
- Your stance (making the move, responding, or just asking) sets how Taiyi's host and guest lean counts; windows can cover 2 weeks, a month or 3 months.
- An AI reading that merges the schools into one precise Who, What, When, Where, Why and How, using only the dates and directions the schools produced.
- Engine: `www/js/askall.js` (QPAskAll.read).

### 10.89 — 大六壬 Da Liu Ren, the precision oracle
Version folder 10.89.0 (versionCode 175), copied from 10.88.0.
- New **Ask › Da Liu Ren 大六壬** screen: cast for the moment of asking (or any chosen time), pick what the question is about and optionally type it.
- Engine `www/js/daliuren.js` (QPDaLiuRen): monthly general from the last 中氣, heaven and earth plates, Four Lessons, the nine methods for the Three Transmissions (賊剋, 比用, 涉害 with depth then 孟/仲 ground, 遙剋, 昴星, 別責, 八專, 伏吟, 返吟), the twelve generals with the day/night Nobleman, 遁干, 六親, 旬空 and the Travelling Horse.
- A plain-English reading with a verdict and timing for the chosen topic, the plate drawn as the classical square, and an AI reading (the answer, how it unfolds, the people involved, timing, what to do, what to watch).
- Checked against an independent open-source engine over 8,640 casts: Four Lessons agree on every cast; where the Three Transmissions differ, hand checks of sample cases found the reference engine breaking the classical order (for example taking 克 before 賊).

### 10.88 — Widget: Ox medallion fixed, no more cut-off lines
Version folder 10.88.0 (versionCode 174), copied from 10.87.0.
The first animal medallion in the widget's scrolling list could show a shrunken copy of the widget background instead (a
launcher quirk with pictures handed to list rows). The twelve medallions are now pre-drawn resources
(res/drawable-nodpi/medal_*.png, each in its animal's own element colours) and the rows load them by name. Text that was cut
short now has room: "Your elements" and the colour roles sit in their own lines, "Wear …" moves to a full-width line under the
animals, and the day-star and clash lines may take two lines.

### 10.87 — Widget scrolls when it does not fit
Version folder 10.87.0 (versionCode 173), copied from 10.86.0.
The home-screen widget keeps the clock, date, 農曆 line and pillars fixed at the top; everything below — the day's line,
today's rating and stars, the next four days, your elements and animals, the best structure, the purpose picker, the three
hours and the footer — is now a scrolling list (a widget can only scroll a list), so a small widget scrolls up and down instead
of cutting content off. New: WidgetService (builds the list's sections, layouts widget_sec_*.xml) and WidgetActionActivity (an
invisible hop for taps inside the list: the purpose arrows change the purpose without opening the app; every other link opens
the app as before).

### 10.86 — Checked against the verified stars reference: 天賊, the year's 天乙貴人, 天德合, duty-spirit uses
Version folder 10.86.0 (versionCode 172), copied from 10.85.0.
Henry's "Classical ZeRi & Tong Shu Verified Stars Reference" was checked against the engine. Already matching: 天德 for all
twelve months (corner trigrams 坤申 乾亥 艮寅 巽巳), 月德 and 月德合, 天乙貴人, 三煞 and its order, 天財, 天狗, 刀砧, 地賊, the
twelve Day Officers, and the 青龍 anchors of the Yellow and Black Belt. 1,065 day-by-day checks across 2027 for 天財, 天賊 and
地賊 against the reference's 12-month grid: no mismatches. Changes:
- 天德合 is no longer given in the 子, 卯, 午 and 酉 months, where 天德 falls on a corner branch and the 協紀 has no combination
  (Almanac and the natal star alike).
- New day star 天賊 Heavenly Thief (玉堂通書: 辰 in the 寅 month, one branch back each month), against opening vaults,
  dispatching goods, moving and big transactions. On odd months it falls with 地賊 (a double hit).
- New day star: the year's 天乙貴人 (the year stem's Nobleman branches), the universal Nobleman day.
- Duty spirits: every Yellow Path spirit now says what it is best used for (青龍 launches and signings, 明堂 presentations to
  leadership, 金匱 treasury and fundraising, 寶光 mediation, 玉堂 accreditation and publishing, 司命 goals and governance), and the
  Black Path tools are fuller (天刑 audits and compliance, 朱雀 rebuttals and damage control, 白虎 restructuring and incident
  response, 天牢 containment and risk controls, 玄武 due diligence, 勾陳 slowing a timeline or defending property claims).

### 10.85 — Day stars 天財, 天狗, 刀砧, 地賊
Version folder 10.85.0 (versionCode 171), copied from 10.84.0.
Added to QPDayStars from the rule table Henry supplied: 天財 Heavenly Wealth (辰 in the 寅 month, then forward through the yang
branches), good for receiving funds; 天狗 Sky Dog (協紀 vol. 4: 戌 in the 申 month, one branch a month — the 滿 branch), against
weddings, travel and launches; 刀砧 Knife and Block (spring 亥子, summer 寅卯, autumn 巳午, winter 申酉), against surgery and
cutting, light weight because the 協紀 calls it a folk invention; 地賊 Earth Thief (玉堂通書: 辰酉寅未子巳戌卯申丑午亥), against
building, storing valuables and moving property. Still left out, as their rules vary by edition or are not given: 地財, 祿庫,
福厚, 天獄, 月虛.

### 10.84 — More Tong Shu day stars; Black Path spirits as precision tools
Version folder 10.84.0 (versionCode 170), copied from 10.83.0.
- Day stars added (QPDayStars): good — 天富 Heavenly Fortune (the 滿 branch), 王日 King Day and 官日 Officer Day (by season),
  陰德 Hidden Virtue, 天貴 Heavenly Noble (the season's stems), 三合 and 六合 with the month branch; bad — 天火 Heavenly Fire
  (roofing, building, stoves), 血支 and 血忌 (surgery, injections, drawing blood), 披麻 Mourning Hemp (weddings, moving) and 重喪
  Double Mourning (funerals). Left out until their rules can be checked against a source: 天財, 地財, 祿庫, 福厚, 天獄, 天狗,
  刀砧, 月虛 and 地賊.
- Black Path duty spirits read as precision tools rather than blanket bans: 天刑 for enforcement, audits and disciplinary action;
  朱雀 for rebuttals, complaints and crisis communication; 玄武 for due diligence and investigation; 白虎 for cutting losses and
  clearing out; 天牢 for securing and confidential work; 勾陳 for land and property paperwork. The Almanac says so, and date
  selection scores a Black Path day up instead of down when the activity is that spirit's tool.

### 10.83 — Widget colours from the favourable elements: background, rim and text
Version folder 10.83.0 (versionCode 169), copied from 10.82.0.
The home-screen widget's background, rim and text colours now each come from one of the active profile's favourable elements
(QPWidgetData.colourTheme), chosen along the producing cycle: the background is the most favourable element; the rim is the
element that produces it, if favourable; the text is the element it produces, if favourable; otherwise the next favourable
elements fill those roles. Classical colours: Wood green, Fire red, Earth ochre and gold, Metal white and silver (a light
widget, with dark text), Water navy. The rim is a gradient band in the rim element's two tones with a fine inner line in the
text colour; ripples, glow and waves take the rim colour; panels and buttons switch to light or dark versions to suit. Every
text colour is checked for at least 4.5:1 contrast against the background (headings 3.2:1) and adjusted until it passes. The
widget names the roles ("Colours 金 background · 土 rim · 水 text").

### 10.82 — Tong Shu day stars, personal stars, Liu Ren palm method, Four Drivers
Version folder 10.82.0 (versionCode 168), copied from 10.81.0.
- **Day stars (www/js/daystars.js, QPDayStars).** The Tong Shu's auxiliary stars from the month-keyed tables of the 協紀辨方書:
  天恩, 天願, 月恩, 母倉, 四相, 時德, 天喜, 天醫, 生氣, 驛馬, 天馬, 解神, 益後, 續世, 要安, 玉宇, 金堂, 敬安, 普護, 福生, 聖心;
  天罡, 河魁, 月刑, 月厭, 歸忌, 重日, 復日, 四廢, 八專; and 三煞 (劫煞 災煞 歲煞) of the month. Weighed in tiers: virtues and the
  Nobleman are the safety nets (a 天德/月德/天赦 day halves the penalty of the petty stars); 歲破, 月破 and 三煞 veto the purposes
  they govern (三煞: building, renovation, demolition, moving, burial) and no virtue cancels them; the rest only tilt a day.
  Shown on the Almanac day screen; date selection (QPSystems.scoreDay) weighs them for the activity.
- **Personal overlay in date selection.** The day's branch switching on the person's own stars (QPBazi.starsOnBranch): the
  Nobleman for meeting superiors, petitions, job-seeking and lawsuits; the Academic Star for study; the Travelling Horse for travel
  and moving; the Prosperity Star for money; romance stars for weddings and proposals; Robbery and Loss stars against money.
  A clash with the Day pillar now counts as well as the year sign.
- **Personal stars (Destiny › Personal stars, QPBazi.personalStars).** Every classical star for the chart with the branch or stem
  it sits on, where it stands in the natal chart, whether the current luck pillar carries it, and the next days, months and
  years that switch it on, grouped as help and protection, learning, wealth and standing, love and connection, movement, and
  handle with care.
- **Liu Ren 小六壬 (Strategy › Ask, www/js/liuren.js).** The palm method from the lunar month, day and hour, or from three
  numbers, with readings for nine kinds of question, a palm diagram showing the count, and the palm of every hour of the day.
- **Four Drivers (Strategy › Plan, www/js/drivers.js).** For a goal, the month's Qimen palace read in four layers — Spiritual
  (deity, and the Ten God the month brings), Heaven (star and heaven stem), Earth (earth stem and direction), Man (door) — with
  the best days still ahead from date selection, and an AI reading (QPAI.analyseDrivers).
- **Widget.** Today's line now names your personal star days and the day's main stars, and flags 三煞 days.

### 10.81 — Widget themed to the person: element colours, boosting animals, a calmer design
Version folder 10.81.0 (versionCode 167), copied from 10.80.0.
The home-screen widget now takes its colours from the signed-in profile's favourable elements: a background painted on the
phone (QiPathWidget.background) in which the first favourable element flows into the second — jade for Wood, rose-coral for
Fire, ochre for Earth, champagne silver for Metal, moonlit blue for Water — with a soft glow, ripple rings, a calm wave and a fine
border, and accents in the first element's tone. A new row names the person's elements and the colours to wear, and shows
medallions of up to three zodiac animals that support them (QPWidgetData.boostAnimals: the year sign's 六合 ally, the Day
Master's 天乙貴人 Nobleman signs and the 三合 allies, raised when the animal's element is favourable and dropped when it clashes
the person or carries an unfavourable element), each in its own element's colour; the first also stands faintly behind the
widget as a guardian. Each day carries a short positive line in the spirit of its helpful element. Wording is gentler:
Favours / Hold off, Excellent / Good / Steady / Gentle / Rest day, "a quiet day for" the clashed sign, and "a pause hour" where no
seat is clean. Animal art: Twemoji (https://github.com/jdecked/twemoji) by Twitter, Inc. and contributors, licensed CC-BY 4.0,
converted to tonal greys in android/app/src/main/res/drawable-nodpi/zodiac_*.png and tinted on the phone.

### 10.80 — Home-screen widget: clock, 農曆, auspicious days and Qimen hours by purpose
Version folder 10.80.0 (versionCode 166), copied from 10.79.0.
A native Android home-screen widget (QiPathWidget.java, layout widget_qipath.xml, about 4×5 cells, resizable). It shows:
- the time and date (TextClocks, ticking on their own), the 農曆 date (year name changing at Chinese New Year) and the current 時辰,
  and the year, month and day pillars with the lunar mansion;
- today's almanac rating (1–5 stars and Best / Good / Fair / Quiet / Avoid, from the officer, Yellow or Black Path, virtue stars and
  special days, less one when the day clashes the person's year or Day branch), what the officer suits and what to avoid, the
  clash sign and the wealth direction;
- the next four days, each with its stars, officer and verdict (gold for Best, red for Avoid or a clash with the person);
- the day's strongest Qimen structure, which opens its manifestation script;
- a purpose picker (wealth, career, business, negotiation, learning, clarity, courage, forgiveness, health, love, travel) with the
  current two-hour period and the best two ahead, each with the seat to take, door and formation, a Seat button
  (qipath://exec, new: Strategic Execution for that hour and purpose) and a Script button (qipath://manifest).
Taps on today or a day open the Almanac on that date (qipath://day, new). The app builds seven days (www/js/widget.js,
QPWidgetData) and hands them over through a new plugin (QPWidget) on launch and whenever it returns to the front; a one-off alarm
at each odd hour and at midnight redraws the widget. Profile has an "Add the widget to my home screen" button.
Strategic Execution gains seven purposes of QiPath's own — wealth, career, negotiation, clarity, courage, forgiveness and travel —
each with its doors and a preferred deity, and QPExec.readAll() casts the hour chart once for every purpose.

### 10.79 — Wealth: 橫財 windows to the day, and AI investment, trade, bet and number picks
Version folder 10.79.0 (versionCode 165), copied from 10.78.0.
Every day is now scored for windfall (橫財): the day pillar read against the chart, plus half its month and a quarter of its
year. Each day gets an index, its percentile among the days being looked at (the next 12 months for the current year, the solar
year otherwise). Windows are runs of days in the top 12%; each shows its dates, the peak day and weekday, the two best hours of
the peak day, a likelihood band (Very high 99+, High 96+, Moderate 92+, Mild), the reasons, the 4D (Wed, Sat, Sun) and TOTO
(Mon, Thu) draw dates inside it, and a day-by-day list. Guard days (the weakest days carrying a warning) are listed too. The AI
reading now recommends what to invest in (by favourable element, with entry, size and exit), when to trade, when to bet, and
gives 4D and TOTO numbers built from the favourable elements' He Tu (河圖) digits, each tagged with its draw date.

### 10.78 — Wealth 財: 正財, 偏財 and 橫財
Version folder 10.78.0 (versionCode 164), copied from 10.77.0.
New Destiny › BaZi › Wealth screen (www/js/wealth.js, QPWealth). Natal: how much Direct Wealth (正財: salary, steady income,
savings) and Indirect Wealth (偏財: business, commission, investing) the chart holds, exposed or hidden and in which pillar;
the capacity to carry wealth (身財: 身旺財旺, 身旺財弱, 財多身弱, or a following chart that flows into wealth); the wealth vault
(財庫), and whether it is clashed open; sources (食神生財, 傷官生財, 財生官) and leaks (比劫奪財, 劫財 beside 偏財); a 0–5 windfall
(橫財) score from classical markers (偏財 exposed and rooted, 食神生偏財, 沖開財庫, 馬帶財, 貴人帶財, 身強任財); and the ways the
person makes money best, ranked. Periods: every luck pillar, the years from last year to five ahead (each mixed with its luck
pillar), and the twelve solar months of any year (each mixed with its year) are rated for 正財, 偏財 and 橫財 with the reasons and
warnings; the best month for each kind, up to three windfall windows, and guard-your-money months are called out. New AI reading
(QPAI.analyseWealth), told never to recommend an investment, trade, bet or lottery number. The screen says plainly that a
windfall window is not a reason to bet more.

### 10.77 — Together: work and money roles, and group compatibility
Version folder 10.77.0 (versionCode 163), copied from 10.76.0.
New relationship types beside partner, family, friend and business partner: Colleague, Reporting manager, Head of department,
Direct report, Investment partner and Financial adviser (grouped as Personal, Work, Money and business). Each gets its own
reading on the Together screen: the other person's Day Master as a Ten God of yours, read for that role (正官 a fair boss,
七殺 a demanding one, 印 a mentor or a protective adviser, 劫財 a rival for credit or a drain on your money, and so on), how they
see you back, whether either is the other's Nobleman (天乙貴人), harm (害) between branches as office politics, and for money
roles whether their chart carries your Wealth element or competes for it (比劫奪財). The AI reading is told the role and kept off
attraction and intimacy. New Group view (the "Group of 3 or more" chip): you plus any saved people, read as colleagues, friends,
a team under a manager, investors, advisers or family: a pair-by-pair score grid, the group's connector, the strongest and
weakest pairs, 三合 frames the group completes, clashes and harms, the team's element balance and what it lacks, and who the
group lifts. QPBazi.group() and QPBazi.roleLens() are exported.

### 10.76 — Almanac corrected against a published Tong Shu, and the missing day layer added
Version folder 10.76.0 (versionCode 162), copied from 10.75.0.
Checked day by day against a published 30-day Tong Shu planner (17 Dec 2026 – 17 Jan 2027) and an online almanac.
Before: the 28 mansions were wrong on 32 of 32 days and the Yellow/Black Path spirit on 13. After: all match.
- **Fix: 28 day mansions.** The cycle was 14 mansions out on every day (the anchor put 氐 on 1 Jan 2000; it is 胃).
  Checked: 2025-01-31 鬼, 2026-01-29 井, 2026-12-17 斗, 2027-01-09 氐. Every screen that shows or scores a day mansion,
  and the hour mansions built on it, is corrected.
- **Fix: 黃道/黑道 day spirits.** The month start was wrong in 10 of 12 months. Now 子午臨申位，丑未戌上尋，寅申居子位，
  卯酉卻在寅，辰戌龍位上，巳亥午中存. The same rule, keyed by the day branch, gives the hour spirits (new).
- **Fix: the 節 day.** On the day a month term begins, the whole day now reads in the new month, so its officer
  repeats the previous day's (小寒 on 5 Jan 2027 is a 危 day in the 丑 month).
- **New day layer (`QPCore.almanacDay`)**: 喜神, 財神, 五鬼 and 煞 directions; the virtue stars 天德, 天德合, 月德, 月德合,
  月空 and 天赦; the special days 月破 and 歲破 (諸事不宜), 受死, 往亡, 四離, 四絕 and 楊公忌; and the twelve hour spirits.
- Daily guidance and date selection use it: a 月破 or 歲破 day is pushed to the bottom and shows "諸事不宜"; 受死, 四離,
  四絕 and 楊公忌 count against; 往亡 counts against travel, moving, marriage and taking office; virtue stars count for.
  The hour score adds the hour spirit (yellow +1, black −1).
- The Almanac screen shows special days, virtue stars, directions and the yellow-path hours.

### 10.75 — Office Feng Shui: import from photos, and the year's afflictions at the desk
Version folder 10.75.0 (versionCode 161), copied from 10.74.0.
- **Import from photos** on the Office screen. Add up to ten files: the floor plan (image or PDF), screenshots of a
  compass app at the doors and at the seat, and photos around the seat, with optional notes. The AI reads the bearings
  off the compass screenshots (never from the plan or photos), works out which reading is the main door, the
  sub-office door and the desk, and tags what is around the chair (wall, door, aisle, partition, lockers, window) and
  any beam or AC overhead. Everything is listed for review with editable bearings and a tick box per item; a door
  reading taken the other way round from the office's convention is turned 180°. Files stay in memory and are sent
  to the AI only when "Read the files" is pressed.
- **The year's afflictions on the desk itself.** The desk evaluation now checks the facing and sitting mountains
  against Tai Sui, the Year Breaker and the Three Killings for the shown year, and flags next year's ahead of 立春:
  facing the Year Breaker or Tai Sui, or sitting with the back to the Three Killings, lowers the stars score and says
  which mountain to turn out of; a back to Tai Sui is noted as support. The rotation search uses these too.
- **Ask about Feng Shui on the Office screen** now receives the office reading: both doors, the desk's facing and
  sitting mountains, the Gua relation, what is around the chair, the score and the findings, and the BaZi useful
  elements. Answers about an item at the desk now account for the desk's own directions.
- Review mode (`#review=chart:office`) opens screens that are reached only from the menu.

### 10.74 — Feng Shui for any year, and the monthly stars corrected
Version folder 10.74.0 (versionCode 160), copied from 10.73.1.
- **Year picker** on Home Feng Shui, Property and Office: the next ten years as chips, or type any year from 1900
  to 2200. The chosen year re-runs the annual flying stars in the nine-palace grid, Tai Sui, Year Breaker, Three
  Killings and Five Yellow, the "This year" guide, placement ranking, cures, the doormat colours (that year and the
  next), the office desk evaluation, and the year the AI reading and Ask box are told about. "Back to now" returns to
  the current Feng Shui year, which still turns by itself at 立春.
- **Month by month** table for the shown year: each month's centre star and where the 5 and 2 fly, flagging the
  months where the monthly 5 lands on the year's 5, or the 5 and 2 meet. Monthly stars in the grid are shown only
  for the current year, since they belong to one month.
- **Fix: monthly flying stars.** `QPSystems.monthStar` had the Dragon/Dog/Ox/Goat and Tiger/Monkey/Snake/Pig year
  groups swapped, so every monthly star was wrong in two of the three year groups (Rat/Horse/Rabbit/Rooster years
  were right, including 2026). The rule is 子午卯酉八白宮，辰戌丑未五黃中，寅申巳亥二黑宮: the 寅 month starts at 8, 5
  and 2 respectively. Checked against published charts: February 2025 (Snake) has 2 in the centre, and January 2025
  (still the Dragon year) has 9 in the Southwest. This also corrects the monthly star used by the daily guidance,
  San Cai, the office evaluation and the Integrated Forecast's Xuan Kong tier from 立春 2027 on.

### 10.73.1 — New draw results reach the app again
Version folder 10.73.1 (versionCode 159), copied from 10.73.0.
- The **Update draw results** job had saved nothing since it was set up. It ran on schedule and showed green, but every
  run logged "nothing parsed": the Singapore Pools results page now fills in its numbers with a script, so the page
  the scraper downloaded had none. `tools/sp_scraper.py` now reads the results archive file the page itself loads
  (the latest six 4D draws, and the latest TOTO draws), keyed on each block's date and "Draw No." text rather than on
  tag names. The old page route stays as a fallback.
- The job now fails visibly when it saves no 4D draws, instead of reporting success.
- The app read only the community dataset, which ends at draw 5557 (4 Nov 2026). It now also reads this repository's
  `data/` folder after the community file, so the full history and the newest draws both arrive, on launch and from
  the Past results download button.
- `data/4d_prizes.csv` is seeded with draws 5573–5575 (12, 13 and 16 Dec 2026), copied from the official results. The
  scraper adds the rest from here on, and the prediction ledger scores the app's picks against them.

### 10.73 — Ask about Feng Shui 問風水: questions and photos answered from the home's chart
Version folder 10.73.0 (versionCode 158), copied from 10.72.1.
- New **Ask about Feng Shui** box on Home Feng Shui, Property and Office. Type a question, such as whether a citrine
  tree or a painting of nine koi is a good cure and where it goes, and add up to four photos of the item or the spot.
- The AI answers from this home's data: the natal mountain and water stars, this year's and this month's star in each
  sector, the main door, the surroundings survey and the asker's Gua. It judges the item by element against those
  stars.
- Each answer gives:
  - a verdict: Good cure, Good with conditions, Decoration only, Could harm, or Not enough to judge;
  - what the item is and its element;
  - the best places and where to keep it away from, each with the star involved;
  - how to place and care for it;
  - a better or cheaper option;
  - what the photo shows;
  - two follow-up questions to tap.
- The conversation is kept with each property or office (the last ten questions, text only). Photos go only to the
  user's own AI provider.

### 10.72.1 — The doormat as a cure
Version folder 10.72.1 (versionCode 157), copied from 10.72.0.
- The Cures 化解 list on Home Feng Shui, Property and Office now includes the doormat at the main door. Its colour
  comes from the annual star where the door faces. It is ranked like any other cure: high when the 5 or the 2 sits at
  the door. When the star there is afflicting, it is paired with a matching item (for example a metal disc).
- Each doormat line says what changes at the next 立春 and the colour to switch to.
- The doormat guide has a "Your main door faces" picker, saved with each property or office, for doors that do not
  face the same way as the building.

### 10.72 — Feng Shui cures and the surroundings survey (sha qi from photos)
Version folder 10.72.0 (versionCode 156), copied from 10.71.0.
- New cure library (www/js/fscures.js) with placement and cautions for each item:
  - Plants: tall dracaena, money plant.
  - Element objects: five-element display, metal disc, six-rod metal chime, salt-water cure, brass wu lou, red lamp,
    still water, water feature, crystal and ceramics, lighting.
  - Guardians and deflectors: convex and bagua mirrors (outside only), Shi Gan Dang, Qilin and Pi Xiu.
  - Screening and backing: screens and hedges, curtains, mountain backing.
  - Doormat colours.

  Cures follow the element logic of cureFor: the 2 and the 5 are drained with Metal, the 3 with Fire and the 7 with
  Water. Timely stars are fed.
- New **Cures 化解** block on Home Feng Shui, Property and Office. It ranks what the home needs: form sha first (screen
  first, symbols second), then landform, then this year's and the building's stars by sector.
- New **Surroundings and sha qi 形煞** survey on the same three screens:
  - Take or pick photos from the main door, the windows, behind the building and the area.
  - Set each photo's direction by hand, or with the phone compass.
  - The AI reads the photos for 16 kinds of form sha (路沖, 尖角, 天斬, 反弓, 鐮刀, 壁刀, 壓頂, 反光, 穿心, pylons,
    a pole at the door, 探頭, 割腳水, yin places, dead trees, construction) and for the four landform animals
    (玄武, 青龍, 白虎, 朱雀/明堂, and water).
  - Without AI, a checklist does the same.
  - Findings are kept with the property and feed the Cures block and the AI reading's remedies. Photos stay on the
    phone and go only to the user's own AI provider.
- New **Doormat colours 門墊** guide on the same screens, computed from the annual flying stars for this year and next,
  with the home's facing marked. For 2027: centre 9, N 5, NE 3, E 7, SE 8, S 4, SW 6, W 2, NW 1.

### 10.71 — Integrated Forecast on world history
Version folder 10.71.0 (versionCode 155), copied from 10.70.0.
- tools/history_events.py now keeps each event's exact date when Wikidata gives the day (a new date column in
  data/history/events.csv).
- New test, tools/iforecast_history.js (data/backtest/iforecast_history.json), run with the history refresh:
  - Every major event from 1900 to 2025 is read on its exact day with the Integrated Forecast's date-based tiers
    (Taiyi, Qi Zheng Si Yu, the Qi Men day plate), with the established order as host.
  - Its days are compared with the same events moved by 1 to 365 days either way.
  - The tests are fixed in advance: wars begun, uprisings and states ended; disasters; and the share of adverse
    days.
- World Events and the Integrated Forecast show the result.

### 10.70 — Integrated Forecast: eight tiers, sharpened by AI, answered by the 5 Ws and 1 H
Version folder 10.70.0 (versionCode 154), copied from 10.69.0.
- New screen, Strategy › Ask › Integrated Forecast, built on the "Integrated Forecast Module Architecture v2" document.
  It reads one question through eight gated tiers: Taiyi, Qi Zheng Si Yu, BaZi, Zi Wei, Xuan Kong, Qi Men, and
  time-cast Liu Yao and Mei Hua.
  - Each tier scores the host against the guest from −2 to +2, using the document's weights.
  - The scores combine into a 0–100 confluence (C_net) and a posture.
  - A circuit breaker trips when Taiyi and the party's own chart are both under severe stress.
  - Trigger days and hours come from branches that several engines name (應期).
  - A tier without honest inputs is left out, never guessed.
- Gen-AI flow:
  - The AI restates the question and fills in who, what, when, where, why and how.
  - It asks for whatever is missing, and sharpens again after each answer.
  - It writes the answer in client or practitioner wording: a timeline, exact trigger days and hours, directions,
    posture and risk.
  - Follow-ups by Who, What, When, Where, Why or How are answered from the same reading.
  - Without an AI key, a 5W1H form and a plain-English reading do the same job.
- For football contests, an Elo form check (data/forecast/elo.json, World Football Elo rules from 49,000 results)
  is shown beside the reading.
- Backtest (tools/forecast_backtest.js, data/backtest/forecast.json, docs/integrated-forecast.md):
  - **Matches:** the confluence picked 49.6% of 2,508 major-tournament winners since 1930 and 49.8% of 275 timed
    World Cup matches from 2010–2026. Elo picked 73.3% and 76.4%.
  - **Markets:** S&P 500 monthly direction since 1900: 49.1%, with no significant spread between favourable and
    unfavourable months (p 0.18).
  - **Tuning:** no tuning beat the base rate on the holdouts, so the document's weights stay. The screen shows all
    of this.
  - The backtest is a new Backtest Lab mode, `forecast`, and reruns with the monthly refresh.
- Liu Yao exports strengthIn for the time-cast tier.

### 10.69 — Taiyi 太乙神數: year and month charts
Version folder 10.69.0 (versionCode 153), copied from 10.68.1.
- New screen, Strategy › Markets › Taiyi, with the year chart (歲計) and month chart (月計) on the sixteen spirits. It shows
  太乙, 文昌, 始擊, 定目, 計神, 太歲 and 合神, the 主, 客 and 定 算 with their generals, 五福, 大游, 四神, 天乙, 地乙, 直符 and the door.
- Calculation follows 《太乙金鏡式經》: a continuous count from the 上元 (1,937,281 at 724), never reset to 1984. Year for
  year it gives the same chart as the 《太乙統宗寶鑑》 count of 10,153,917 + year. 五福 uses Jinjing's own count. 《太乙淘金歌》's
  count is offered in the practitioner view.
- Checked against the classical 72-局 tables (主算 142/144, 客算 72/72, 文昌 144/144) and dated records (《景祐太一福應集要》 22/22,
  《太乙兵法元集》 44/53, 《太乙淘金歌》 59/68 on its own count). The misses are almost all a 局 or 算 off by ten in the old text.
- The reading follows 《太乙統宗寶鑑》: host against guest, the 算 classes, 無天/無地/無人, 杜塞, and 掩, 擊, 迫, 囚, 關, 格/對 and 挾.
- History test (tools/taiyi_history.js, data/backtest/taiyi.json): against 5,307 Wikidata events, 掩/擊 years, 無地 years and
  guest-lean years show no more wars, uprisings, regime ends or disasters than other years (ratios 1.02, 0.97 and 0.87;
  p 0.44, 0.59 and 0.82). The screen says so. It reruns with the monthly history refresh.
- World Events shows the Taiyi reading for this year and next.

### 10.68.1 — Feng Shui: 24 Mountains boundaries as Joey Yap's table
Version folder 10.68.1 (versionCode 152), copied from 10.68.0.
- A bearing exactly on a mountain boundary (7.5°, 22.5°, … 352.5°) now belongs to the mountain below it, as on Joey
  Yap's 24 Mountains Compass Degrees table (丙 S1 157.6–172.5). Before, it went to the mountain above.
- Checked against his House Flying Stars Reference Charts: the natal chart matches for all 24 facings in Periods 6, 7,
  8 and 9 (96 of 96, every mountain, water and base star). His Feng Shui Explorer report for a 1972 male (Life Gua 坎,
  East group, the eight personal sectors, Nobleman, Intelligence, Peach Blossom and Sky Horse) also matches.

### 10.68 — Qimen day chart: the 局 now follows Joey Yap's rule exactly
Version folder 10.68.0 (versionCode 151), copied from 10.67.3.
- Checked against 94 of Joey Yap's printed Qimen Day Charts (5 May – 6 Aug 2021). Before: 59 of 94 days matched; two
  blocks were a whole 局 out (5–15 May, and 21 Jun – 14 Jul, where his charts switch to 陰遁 on the solstice day itself).
- The rule is now: one 局 a day counted from the most recent 甲子, from the start value of whichever of six terms is in
  effect on the day (冬至 陽1, 雨水 陽7, 谷雨 陽4, 夏至 陰9, 处暑 陰3, 霜降 陰6). A term takes effect from its own
  calendar day, so when one arrives in the middle of a 甲子 run the count restarts at the new value from the same 甲子.
  This replaces "the term nearest the 甲子" and its special case for 冬至.
- After: 94 of 94 days match in every palace (both plates' stems, stars, deities and doors), and all 35 of his app's
  day charts from 12 Dec 2026 to 15 Jan 2027 still match.
- Day charts feed Invest, Backtest Lab, the daily forecast and the draw methods, so their day-plate readings change on
  the affected days. The Backtest Lab discovery is re-run so its record uses the corrected plates.

### 10.67.3 — Minute Oracle: the rim checked, and two more charts
Version folder 10.67.3 (versionCode 150), copied from 10.67.2.
- Two more of Joey's charts (16 Dec 10:10 and 16:53). 10:10 is 水風井, as the app had predicted from the last batch.
- The rim of Joey's board was tested on 23 boards: the same on reopening and for every minute of a 4-minute step
  (10:00 to 10:03), so it is fixed per step, but no rule links it to the step, pillar, hexagram, day or a repeating
  cycle. It stays off the board, and the note on screen now says why.
- 10.67.2 was published with only its version number changed (the edit did not apply); this version carries the change.

### 10.67.1 — Minute Oracle: 14 more of Joey's charts
Version folder 10.67.1 (versionCode 148), copied from 10.67.0.
- Added 14 charts from Henry's screenshots of Joey's board (13 to 20 Dec 2026, including the 23:00 and 00:00 hours):
  236 built-in charts, no conflicts. All 14 minute pillars matched, :00, :24 and :48 repeated their hexagram as
  expected, and 00:00 differed from 23:xx on the same pillar, as the separate 23h and 00h keys assume.
- The rim (the eight levels with their dot icons, and the 28 mansions) was read from the same screenshots: no rule
  found yet; the same minute pillar at 10:00, 10:24 and 10:48 shows three different rims. Still not shown.

### 10.67 — Minute Oracle: which record does not fit, and why
Version folder 10.67.0 (versionCode 147), copied from 10.66.0.
- When your recorded hexagrams disagree, Minute Oracle now names each record that does not fit instead of only
  counting them. New QPMinuteOracle.check(): it sets aside, one at a time, the record whose removal clears the most
  disagreement until the rest agree, then judges each set-aside record against the records that agree.
- For each one it says what you recorded and what the other records give for that minute pillar in that double-hour
  (with both trigrams, and whether the upper, the lower or both differ), and how many charts that rests on.
- Likely cause: if a step 4 or 8 minutes earlier or later, or the same step an hour away, shows exactly the recorded
  hexagram, it says the record was probably taken a step (or an hour) early or late.
- Two records that only clash with each other are flagged as a pair, with a note that one more step from that
  double-hour will settle which is right. A minute pillar that does not belong to the recorded time is flagged too.
- Each flagged record has a "Go to this step" button, and is marked in the list of your records.

### 10.66 — History test: changes of period (三元九運)
Version folder 10.66.0 (versionCode 146), copied from 10.65.1.
- New "Changes of period" section in World Events. A Xuan Kong period begins every 20 years at 立春 (Period 1 in
  1864, Period 9 in 2024). The test compares the year before, of and after each change with all other years, by events
  a year and by share of years with any major event. Chance is measured by moving the changes to each of the other 19
  years of the 20-year cycle, so the long rise in recorded events affects real and moved windows alike.
- Cuts: Period 1 to Period 9 (1863 to 2025), the change year alone, 10+ languages, every change since AD 4, wars and
  uprisings, disasters and fires, both again without 2023 to 2025 (recent years are covered far more heavily on
  Wikipedia), and the 180-year changes of 元 (1864, 1684, 1504, ...).
- Client view: the plain answer and each change from 1864 to 2024 with its biggest events. Practitioner view: every
  cut with its figures and the ratio at each moved offset.

### 10.65.1 — History test: the whole tree of fires
Version folder 10.65.1 (versionCode 145), copied from 10.65.0.
- The first fire run found only 89 fires, nearly all modern: historic fires such as London 1666 are filed under kinds
  of fire two or more steps below "fire" in Wikidata. The fire query now follows the whole tree of kinds, and the run
  report lists which kinds of fire were matched.

### 10.65 — History test: fires
Version folder 10.65.0 (versionCode 144), copied from 10.64.2.
- Fires join the history test: every Wikidata item that is a fire or a kind of fire (wildfire, conflagration, city
  fire and so on), dated by when it happened or began.
- Fires get their own cuts (20+ languages; 10+ languages, since fires are fewer; and since 1500) and a list of the
  most-covered fires with their stem-branch years, 丙午 and 丁未 in bold.

### 10.64.2 — History test: first results on screen
Version folder 10.64.2 (versionCode 143), copied from 10.64.1.
- World Events data cached before 10.64 had no history test and was never refetched; it is now fetched again.
- The client wording explains the tallest bar of the cycle (辛酉) when it comes from round-number dates rather than
  history.
- First full run (5,170 Wikidata events): 44 of 1,157 years with major events were 丙午 or 丁未, where chance gives 39
  (p 0.21). The 60 years of the cycle are evenly spread (p 0.84). 辛酉 tops the cycle (corrected p 0.011) only while
  round-number dates are counted (p 0.29 without them, 0.14 at 10+ languages, 0.22 at 40+).

### 10.64.1 — History test: count years, not events
Version folder 10.64.1 (versionCode 142), copied from 10.64.0.
- The first real run showed that events bunch in busy years (1918 alone ends one empire after another), so counting
  events made the 60-year cycle look uneven when it is not. The unit is now the year: a year with any major event
  counts once. Event counts are still shown in the practitioner view, marked as overstating certainty.
- New check without round-number years before 1500 (estimates such as 1200 BC or 1500 BC land on the same years of the
  cycle). The current year is left out until it is over (2026 is itself a 丙午 year).
- Wars are fetched one class at a time (the combined query timed out on Wikidata).

### 10.64 — World Events: the history test of the Fire Horse and Fire Goat years
Version folder 10.64.0 (versionCode 141), copied from 10.63.4.
- New History test section in World Events (tools/history_events.py, data/backtest/history.json). It checks the
  "赤馬紅羊劫" claim, that major events cluster in Fire Horse (丙午) and Fire Goat (丁未) years, and whether any year of
  the 60-year cycle stands out, which is what "similar events every 60 years" would look like.
- Events come from Wikidata with no hand-picking: wars, revolutions, rebellions and coups by start; states and dynasties
  by founding and by end; earthquakes, eruptions, floods, famines, epidemics and pandemics. "Major" is set without
  looking at dates: Wikipedia covers the event in at least 20 languages (10 and 40 reported as checks). A date before
  4 February belongs to the previous stem-branch year. The script detects how the query service numbers BC years.
- Tests: the share in 丙午 and 丁未 years against 2 in 60 (exact binomial, by events and by distinct years); all 60 years
  of the cycle against an even spread (chi-square) and the busiest year with a correction for 60 tries; cut by kind of
  event, by region (China; Europe and North America; elsewhere), by era (before 841 BC, 841 BC to 1 BC, AD 1 to 1500,
  1501 to 1900, 1901 to today), and for Chinese states and dynasties alone.
- Client view: the plain answer, a chart of the 60 years of the cycle, and the result by region. Practitioner view:
  every cut with its figures, the major events that did fall in 丙午 and 丁未 years, and the most-covered events with
  their years. Runs on demand (Backtest Lab workflow, mode history) and on the first Monday of each month.

### 10.63.4 — World Events: only genuine first releases of US data
Version folder 10.63.4 (versionCode 140), copied from 10.63.3.
- ALFRED shows months older than its stored release history (or than the query's start) as first released on the day
  that history begins, which piled 115 old payrolls and CPI months onto 1 January 1990 and 75 onto 17 February 1994.
  A month now counts only when its first release came 20 to 100 days after the month began (the upper end allows for
  releases delayed by government shutdowns).

### 10.63.3 — World Events: CPI loads, and "unusual" US data is judged against the median
Version folder 10.63.3 (versionCode 139), copied from 10.63.2.
- CPI releases failed to load when ALFRED marked a value as missing ("."); such rows are now skipped cleanly.
- A release counts as unusual when its change is far from the previous 12 months' median change, not their average.
  April 2020's −20 million payrolls dragged the average so far that 199 of about 430 releases looked unusual; on a
  simulated history with the same shock, the median rule flags about one month in five, as intended.

### 10.63.2 — World Events: US data changes measured within each release
Version folder 10.63.2 (versionCode 138), copied from 10.63.1.
- With the FRED key in place, CPI and payrolls releases entered the catalogue, but each month's change was taken
  between two different releases, so the annual benchmark revision in February's payrolls release showed up as a fake
  monthly change (January 2026: −899k). Each month is now compared with the previous month as it stood in the same
  release (ALFRED real-time periods, one request per series), and a release counts as unusual only when its change is
  strictly beyond the top-fifth cut-off.

### 10.63.1 — World Events: a fairer short answer
Version folder 10.63.1 (versionCode 137), copied from 10.63.0.
- The Client view's short answer now says which kinds of event moved markets (on the first real run: economic shocks
  about 4.2× a normal day's move, wars and attacks 2.1×, policy and rate decisions 1.4×) instead of one average,
  which the 555 mostly remote earthquakes pulled down to about a normal day.
- Countries with fewer than 30 events (India and Singapore on the first run) say there are too few events to judge,
  instead of "no reading flagged events more often than chance".

### 10.63 — World Events: major events, market moves, and the readings of the world and eight countries
Version folder 10.63.0 (versionCode 136), copied from 10.62.2.
- New Strategy › Markets › World Events screen (js/worldevents.js, QPWorld). It answers three separate questions:
  did major events move markets; do BaZi, Zi Wei and Qimen readings flag when events happen; and do they flag how hard
  markets react. Countries: United States, United Kingdom, France, Saudi Arabia, Japan, India, Russia and Singapore,
  each with a founding chart (conventions; where the founding hour is not recorded, only the year, month and day
  pillars are used and there is no Zi Wei chart), plus the world plates on UTC dates.
- 19 country flags and 7 world flags, fixed before any matching (flag version 1): branch clashes with the country's
  day branch by day, month and year; Seven Killings, Rob Wealth and Hurting Officer days; 伏吟 and 反吟 days; the
  country's Useful God void, with White Tiger, with the Death Gate or meeting 庚 on the day plate, and void on the
  month plate; Zi Wei 化忌 into the Life and Career palaces; and on the world plates 伏吟, 反吟, 戊 meeting 庚, 戊 void,
  the almanac Break day and 歲破.
- Event catalogue (data/events/): tools/world_events.py fetches USGS earthquakes of magnitude 7 and above, Fed, ECB
  and Bank of England rate decisions, and with a FRED_API_KEY secret the US CPI and payrolls releases with unusually
  large changes; it merges a curated list of 51 wars, attacks, disasters, fires, floods, policy shocks and financial
  crises with a reference for each. VIX spikes and crude-oil shocks are derived from prices. A failing source is
  skipped and reported. The Backtest Lab workflow refreshes it every Monday at 06:00 Singapore.
- Analysis (tools/backtest.js world): market moves on the first trading day after each event, in multiples of a
  normal day; event rates on flagged days against other days with Benjamini–Hochberg correction, a shifted-calendar
  null that skips slides of 10 or 12 days (stems and branches repeat on those cycles, so such slides would recreate a
  real effect), and the 2016–2025 holdout; reaction size with a permutation test and the same holdout. Checked on
  random events (nothing held across four seeds) and on a planted 2.5× link (found at 3.4×, held).
- Client view: the short answer, what moved markets, what the readings showed by country, today's signs for each
  country with each sign's record, what it means, and dated steps. Practitioner view: sources, the event study, every
  flag test by country and category, reaction tests, and the event list with market moves and the flags on each date.

### 10.62.2 — Market Forecast: chance measured over each market's whole history
Version folder 10.62.2 (versionCode 135), copied from 10.62.1.
- In the track record, the chance of each call being right is now how often that outcome (up, down, or a smaller move
  than usual) happened on all of the market's scored days since 1990, so a reading is compared with what calling
  every day the same way would have scored. The trailing 250-session estimate drifted when volatility trended and
  still flattered the choppy calls on the Singapore banks. Live scoring keeps the trailing rates, which use no future
  data. Rule version 1 is unchanged.

### 10.62.1 — Market Forecast: fairer chance figures
Version folder 10.62.1 (versionCode 134), copied from 10.62.0.
- The chance of a choppy call being right is now measured from each market's own previous 250 sessions instead of
  assumed to be 50%. Singapore shares often close unchanged, so "a smaller move than usual" happened far more or less
  than half the time there, and the first record overstated how well the choppy readings did on DBS, OCBC and UOB.
- Group and overall z-scores now group the errors by date, since markets read from the same day plate move together;
  the independent-sessions figure is kept beside it. The readings themselves (rule version 1) are unchanged.

### 10.62 — Market Forecast: a traditional reading for every market, beside its own track record
Version folder 10.62.0 (versionCode 133), copied from 10.61.0.
- New Strategy › Markets › Market Forecast screen (js/mforecast.js, QPMForecast) covering 27 markets in five groups:
  indices (S&P 500, Nasdaq 100, STI), ETFs (SPY, QQQ, ES3, XLK, XLF, XLE, XLV), equities (DBS, OCBC, UOB, Singtel,
  CICT, Apple, Microsoft, Nvidia), commodities (gold, silver, copper, WTI crude) and FX (USD/SGD, EUR/USD, USD/JPY,
  GBP/USD, AUD/USD).
- Each session's reading: a leaning (rising 升, falling 跌 or choppy 盤) from the Qimen day plate as Invest reads it
  (rising on a favourable set-up with secure capital and real yield; falling when capital is blocked; choppy otherwise),
  nudged one step by the market's ruling star from the Invest sector map (in an empty palace or with 生门; dead or
  prosperous in the month) and by its own Useful God where it has a listing-day chart; and the best and weakest
  double-hours from the hour plates, shown in Singapore time. The rule is fixed as rule version 1 and was not tuned.
- Every reading sits beside its own track record. `forecast-history` scores the same rule on every trading day since
  1990 (a rising call is right when the session closes up, falling when down, choppy when the move is smaller than the
  median of the previous 250 sessions; chance is the market's own up or down share over those sessions, or 50%), and
  the best hour against the weakest where hourly data exists. Plain verdicts: no better than chance, worse, or better.
- Live: calls are committed before each open (Singapore 08:30, US before 09:30 New York, commodities and FX at 05:30
  Singapore through a new 21:30 UTC job), marked late and never scored if written after the open, and scored after
  the close into `data/backtest/forecast/ledger.json`.
- Client view: read-this-first with the overall record, each market's reading, hours and one-line reason with its own
  record, and dated steps on how to use the readings (background only; monthly look at the live record; the
  first-year check; a licensed adviser before any large decision). Practitioner view adds the day plate, every
  double-hour's score and the record split by leaning, hours and live. No entries, stops, sizes or price targets.
- Market data now covers both lists; hourly bars for commodities and FX are written in Singapore time.

### 10.61 — Backtest Lab: a plain-English Client view with dated next steps
Version folder 10.61.0 (versionCode 132), copied from 10.60.0.
- Backtest Lab now follows the Client view / Practitioner lens. The Client view is one plain-English report built from
  the latest results: the short answer, what was checked (the three stages and where each stands), what was found
  (the classical rules, the wider search, the later-years check, live tracking and, if recorded, the client's own
  trades), what it means, and numbered next steps with dates: trade from your own plan from today, record each trade,
  when live tracking begins, when to run Stage 2, the 63, 126 and 250 trading-day check-ins, when to review your own
  trades, and to speak to a licensed adviser before any large decision. A "Today" line says whether anything tested is
  strong enough to act on. Trades can be recorded straight from the report. It never names a security, a price or a
  direction; once a signal is confirmed it may only lower the risk taken on its days.
- The Practitioner view keeps the tabs from 10.60 (Today, Classical rules, Explorer, detail, Live ledger, My trades).
  Switching lenses re-draws the screen, and Client PDF saves the report.
- Fixes: formation names in the Explorer now show their Chinese and English names instead of internal ids; "1
  candidate" is singular; the gold marker on the "Against chance" chart now uses the same simple t as the grey bars it
  is compared with (discovery now records it, so discovery runs again on push).

### 10.60 — Backtest Lab: do the signals line up with real markets?
Version folder 10.60.0 (versionCode 131), copied from 10.59.0.
- New Strategy › Markets › Backtest Lab screen (js/backtest.js, QPBacktest) that tests whether Almanac, BaZi, Qimen and
  Zi Wei signals line up with US and Singapore equity returns, in three stages: discovery (1990 to 2015), an untouched
  holdout (2016 to 2025), and a live test whose calls are committed to GitHub before each market opens. The Markets
  group also gives the existing Invest screen a place in the menu.
- Features come from the app's own engines, so the phone and CI compute the same thing: the day and hour Qimen plates
  (the `invest.js` capital and yield phases, every door, star and deity by palace, stem pairs in the 戊 and 生门 palaces,
  伏吟 and 反吟, the formations, the strategy patterns, star seasons), the almanac (day officer, mansion, duty spirit,
  开市 and 交易 on the do or avoid list), the day's own BaZi relations, QiPath's daily verdict, and for each asset its
  own BaZi, Zi Wei transformations and Useful God (用神) from a listing-day chart.
- Instruments: S&P 500, STI, SPY, ES3, QQQ, the Select Sector SPDRs (each mapped to its Nine Star sector from
  `invest.js`), Singtel, CICT, DBS, OCBC and UOB. Listing-day "birth" dates are marked unverified until checked.
- Confirmatory tier: 15 rules taken from the classics and `invest.js`, each with the direction the tradition expects,
  fixed before any data was run, corrected with Holm. Exploratory tier: every feature, corrected with the
  Benjamini–Hochberg false discovery rate at 10%; a Candidate also needs the same sign in the US and SG data and in two
  of three sub-periods. Features that fall on exactly the same days are counted once (a 破 day is a month clash).
- Every effect is estimated against weekday, month, turn of month, holidays, Chinese New Year and the lunar half-month,
  with Newey–West errors, and against a shifted-calendar null that records the best result across all features. Each
  test reports the smallest effect it could detect; features on fewer than 1 bar in 100 are reported as too rare.
- The holdout runs once per candidate list (hashed) and refuses a second run; rules that pass are frozen in
  `data/backtest/rules/`. The live job commits calls at 08:30 Singapore and before the New York open, marks any call
  made after the open as late and never scores it, scores after both closes, runs five placebo rules beside the real
  ones, and judges only at 63, 126 and 250 trading days with a stricter bar early on.
- Screens: Today, Classical rules, Explorer, feature detail (results by market, cumulative curve, the chance
  histogram, holdout and live), Live ledger, and My trades, which compares your own trade journal's R-multiples by your
  own chart on the device. An AI summary explains the results without inventing figures or recommending trades.
- New CI: `tools/market_data.py` (yfinance, prices never committed, only derived statistics), `tools/backtest.js`
  (symbols, synthetic, discovery, holdout, predict, score) and the Backtest Lab and Backtest Lab live test workflows.
  Discovery runs on its own whenever the feature code changes. Checked on synthetic random-walk data: no candidates on
  pure noise, and a planted −0.3% effect recovered at −0.33% and frozen through the holdout.

### 10.59 — Office Feng Shui: main door, sub-office and desk
Version folder 10.59.0 (versionCode 130), copied from 10.58.0.
- New Space › Office screen (js/office.js, QPOffice) reading an office at three levels — the main office door
  (Macro Tai Ji), the sub-office door and its palace (Meso), and the desk facing the monitors (Micro) — with Li Qi and
  Luan Tou. Several offices and several desk presets each, stored only on this device.
- Setup: build or renovation year → Xuan Kong period; door convention (inside looking out / outside looking in);
  magnetic or true north, with the declination computed on the phone from Android's World Magnetic Model for the
  office's location ("Use my location" or typed coordinates). Changing the reference moves every stored bearing.
- Guided capture with gates: a live spirit level (±2°), the field strength (25–65 µT, and its variance), the
  magnetometer's calibration, and ±0.5° steadiness over 2 s. After 10 s it offers a flagged capture, the parallel
  offset method, or a bearing from a proper compass or from the floor plan and a satellite map.
- Window sightlines: aim the camera (live video with a compass reticle and elevation) or enter a bearing, and tag Sha
  Qi (天斬, 尖角, 壁刀, 光煞, 反弓, utility plant) or good forms (open Ming Tang, water, greenery). Sha in a sector where the
  annual or monthly Five Yellow or Two Black sits is flagged high priority. Photos are optional and kept small.
- Desk map: tap the eight zones around the chair to tag walls, cabinets, windows, the door, walkways, columns and
  equipment; beam and AC draft. Stored with room bearings, so they move correctly when the desk turns.
- Rules and score (0–100): workstation forms 30, Ming Gua (Ba Zhai) and 24 Mountains with 大/小空亡 void lines 25,
  Xuan Kong natal chart from the main door plus annual and monthly stars 25, outside forms 20. Severe physical faults
  cap the total (back to the door 55, beam 65, unshielded Tian Zhan Sha 60).
- Remedies in order: the best rotation within the desk's range (1° steps) and the turn that clears a void line; then
  screens and layout for physical Sha; then five-element cures for the stars, kept separate.
- Desk rotation simulator: drag the desk or step 1°/5° and see the facing, sitting, void, Ming Gua star, flying stars,
  form warnings and score update live; save an angle as a preset.
- Export: Client and Practitioner PDF, Markdown and JSON.
- Compass sensor: pitch, roll and camera elevation, field variance, MEDIUM calibration counted as low, a 2-second
  stability window and α = 0.15 smoothing. Manifest adds camera and location permissions (both optional features).

### 10.58 — Luopan compass: a true magnetic heading, steady and lockable
Version folder 10.58.0 (versionCode 129), copied from 10.57.1.
- Fixed the wrong heading: the compass also listened to the relative orientation event, whose "north" is wherever
  the phone pointed when it started, and let it overwrite the magnetic heading (a SW door could read NW).
- New native Android sensor (CompassPlugin, QPCompass): the system's fused rotation vector, as native compass apps
  use, tilt-compensated (top edge when held flat, the camera's direction when upright), with the magnetometer's
  accuracy and field strength. In a browser only an absolute heading is used; a relative one is refused with a note.
- No more flicker: the dial (new js/luopan.js, QPLuopan) is drawn once and turned with one transform per frame,
  through a circular low-pass filter. The text below no longer redraws on every sensor reading.
- A full luopan: a fixed red line; a close view of the rings (degrees, 24 solar terms, the year's flying stars, the
  flying-star chart of each of the 24 facings for the chosen period, the 24 sub-directions N1–NW3, the 64 hexagrams
  with element, period and King Wen number, the 24 mountains, Later and Early Heaven trigrams) and a whole-dial view.
  Period and year selectors; sector and degree badges in the palace's element colour; a "Strong magnet
  interference" warning when the field leaves the Earth's 25–65 µT or the sensor reports it unreliable.
- Lock: freezes the reading so it can be read and saved as the property's facing.

### 10.57.1 — Together: the years turn at 立春
Version folder 10.57.1 (versionCode 128), copied from 10.57.0.
- The Together screen's "this year and next" readings now follow the Chinese solar year: they move on at 立春
  (about 4 February), not on 1 January. Until then, January still reads the current year and the next.

### 10.57 — Together: BaZi, Zi Wei and Qimen synastry
Version folder 10.57.0 (versionCode 127), copied from 10.56.0.
- New js/together.js (QPTogether) reads two charts across three systems. The Together screen shows it first, in the
  Client / Practitioner lens with both PDFs; the classic reading follows below it.
- Module A, BaZi: Day-pillar (spouse palace) synastry and cross-pillar resonance; the Water–Fire potency and arousal
  balance (水火既济) with a synergy verdict; Peach Blossom, Bathing (沐浴, including the cross-chart Bathing phase),
  紅鸞 and 天喜.
- Module B, Zi Wei: Life and Children palace axes, each partner's birth-year four transformations, and pacing.
- Module C, Qimen: the natal Day-stem relation, and a timing gate for any date and hour that checks the 六合 palace,
  the 坎 palace, the doors and deities at both seats, void and tomb, and answers Go, Caution or Defer.
- Composite scores 0–100 (physical magnetism, libido and potency sync, bedroom style, day-to-day harmony and encounter
  timing) and conflict resolution flags.
- For partners who are both adults, with intimacy switched on: a somatic playbook each way (primary trigger and touch
  points), a step-by-step guide to a deep climax with key watch-outs, and techniques (CAT, elevated missionary,
  Phoenix Soars, spooning, partner on top, nine shallow one deep, synchronising, Daoist breathing, Huiyin control).
- This year and next (2026 丙午, 2027 丁未): how the year meets both charts, countermeasures and playbook, the best
  months for harmony, the most sensitive months for intimacy and the months to handle with care.

### 10.56 — Country profile: where the user lives
Version folder 10.56.0 (versionCode 126), copied from 10.55.0.
- Each profile now keeps the country the user lives in: chosen when the profile is created, and in Profile › Where
  you live. Until it is set, it is inferred from the time zone at birth, then from this device; the profile says so.
  Profile › Your details shows it as "Lives in".
- New js/country.js (QPCountry): 17 countries plus "Another country", their region, and well-documented national
  turning points (booms, recessions, crises and disasters) for each.
- One setting feeds every screen that needs a country: Health & Longevity's life tables (a choice made there still
  applies until the profile has a country), the Coaching helplines, and Destiny Insights › Major life cycles, which
  now compares the user's year scores with world events, Asian events for countries in Asia, and the national
  turning points of their own country.

### 10.55 — Insights reports in two lenses (Client and Practitioner), with PDFs of every screen
Version folder 10.55.0 (versionCode 125), copied from 10.54.0.
- New js/insights.js (QPInsights) and a new Destiny › Insights section with three reports. Every finding has a
  plain-English client line and a practitioner note naming the stems, branches, ten gods, symbolic stars, Zi Wei
  palaces and stars, Qimen doors, stars and deities, pillars, clashes and combinations it was read from.
  - Destiny Insights: the foundation (core nature, strengths, blind spots, life manual); patterns from the past (high
    tides, low ebbs, pivot points, repeating clash and combination years, and a check against the life events entered
    under Birth Time); major life cycles (luck pillars, Zi Wei decades, world and Asian turning points compared with
    the user's own year scores, and the Feng Shui 20-year periods against the favourable elements); where you are now;
    the life landscape (career, wealth, family, health, relationships); pivotal moments; the next ten years (year by
    year, peak windows, true north, threats, vulnerabilities); and a way forward (cleansing and attunement,
    superpowers, a 90-day roadmap). Past years are re-read with the Convergence engine that reads the future.
  - Affinity: how you love, past relationship patterns (romance-marker and clash years against the spouse area),
    current energy and next steps, who suits you (personality, looks and life path from the spouse star and the Zi
    Wei Spouse palace), connection truth (soul mate, painful lesson, toxic drain), a ten-year love timeline and a way
    forward (healing, manifesting, walking away).
  - Compatibility: with anyone saved under Together. Similarities and differences, what comes between you, a better
    way to connect, friction and conflict patterns, needs, boundaries, repair, what nourishes and what drains. For
    partners, when both are 18 or over and the intimacy reading is on, a frank, non-graphic Intimacy section: chemistry,
    libido and mismatch, arousal and pace, physical response, climax, sensuality, touch, nudity, allure, initiation,
    bonding, expectations, adventurousness, intensity, dominance and gentleness, obsession, performance stress and
    five-element arousal points, each with its chart basis and a doctor-first note on physical difficulties.
- Client view / Practitioner lens on every chart and consultation screen, in the bar under the section tabs and
  remembered on the device. Client view hides technical detail panels and practitioner notes; Practitioner opens them.
- Client PDF and Practitioner PDF on every chart and consultation screen: the screen as it stands, saved through the
  share sheet on the phone or downloaded in a browser. The client PDF leaves out the technical detail; the practitioner
  PDF keeps it, opened.

### 10.54 — Life Areas on the Convergence engine; Calibrate module; regrouped tabs
Version folder 10.54.0 (versionCode 124), copied from 10.53.0.
- Destiny › Life Areas is rebuilt on the Convergence engine:
  - Lifelong: the promise of each area from the BaZi, Zi Wei and Qimen Destiny birth charts, with supporting sources.
  - The year: the Convergence call (re-centred, weighted by the user's calibration), checked against promise and luck
    period (Predicted, Possible, Discounted), with the good and careful months for each area.
  - Every area shows each system's read and weight, the supporting sources, and month by month in its details.
  - The 29-area Combined reading (BaZi, Zi Wei, Qimen, Qi Zheng, He Luo) is now inside Life Areas as "The wider
    picture"; the separate Combined tab is gone from the menu.
- New js/sources.js (QPSources): supporting votes at lower weights that move a score but never decide agreement.
  Qi Zheng (natal, ×0.6), He Luo current period (year, ×0.25), Feng Shui of the user's primary home (natal and year,
  ×0.5: facing water and sitting mountain stars against the period, house type, the year's star at the front door
  and bedroom from the Floor Plan rooms), and saved Face and Palm AI readings (×0.3 each, read for tone per area).
  Used by Convergence years and by the promise layer (js/converge.js, js/layers.js).
- Key concerns: saved Qimen Forecasts, Oracle questions, Yijing and Six Lines casts, Threat checks, Manifestation plans
  and Coaching topics are matched to areas and weighted by recency (half-life about three months, more when a reading
  came back difficult). The top areas become "your focus": listed first in Life Areas, read in more depth, with
  the evidence shown. Focus areas, and areas where the year leans hard, link to Strategy (Oracle, Forecast, Date
  Selection, Windows, Execution, and Threat check for legal matters).
- New Calibrate module (校準) in the bottom bar: Sources (what feeds the readings, what could be added, the concerns
  found), Accuracy (the Convergence screen) and Birth Time.
- Destiny, Seasons and Strategy are regrouped into sections, shown as a row above the sub-tabs:
  - Destiny: Overview (Life Areas, Health & Longevity, Ask), BaZi, Zi Wei & Qimen, More systems.
  - Seasons: Life periods, Year and month, Day and hour.
  - Strategy: Ask, Plan, Act, Protect.
- The bottom bar fits nine modules on a phone.

### 10.53 — Chart lifespan reading (寿元)
Version folder 10.53.0 (versionCode 123), copied from 10.52.0.
- Destiny › Health & Longevity gains "Chart lifespan reading 寿元" (js/longevity.js natalLongevity, lifespan, dayIn):
  - Birth chart tendency per system. BaZi 寿元: a balanced, rooted Day Master, the Resource star 印 (寿星), a rooted
    useful element, no clash on the Day branch, and the natal health reading. Zi Wei and Qimen Destiny: their natal
    health readings. Combined into Long-lived, Average or Needs care.
  - Critical passes (关口) per year. BaZi: year or luck pillar 天克地冲 the Day pillar, 岁运并临, 伏吟, the Day
    Master's grave year, an unfavourable luck pillar, a hard health year. Zi Wei: 化忌 pressure on 命宫, 疾厄 and
    福德. Qimen: the year plate's health reading. Each system names its own critical year.
  - The combined chart date: the strongest pass inside the window the survival curve allows (90% to 10%), leaning
    towards the age the birth-chart tendency points to; then the day in that year that hits the Day pillar (month and
    day 天克地冲 or clash) and the Zi Wei 流月忌 and 流日忌 on the pressured palaces. Shown beside the statistical date,
    closed until tapped, with the passes listed.
- Labelled as traditional and unvalidated; the weights are the app's own.

### 10.52 — Estimated date on Health & Longevity
Version folder 10.52.0 (versionCode 122), copied from 10.51.0.
- Destiny › Health & Longevity gains an "Estimated date" block, closed until tapped: the day the person's survival
  curve from today crosses 50% (half of people with the same age, sex and answers live past it), with the middle half
  (the 75% and 25% crossings), the national average date, and the date with every change made.
- It comes from the numbers only (js/longevity.js outlook: exact crossings by bisection; numbers: dates, baseDates,
  allDates). No chart method sets it. It moves whenever the answers change.

### 10.51 — Health & Longevity
Version folder 10.51.0 (versionCode 121), copied from 10.50.0.
- New screen Destiny › Health & Longevity (js/longevity.js). Two readings, kept apart:
  - The numbers: a Gompertz-Makeham survival curve fitted to the country's life expectancy at birth (16 countries
    plus a world average; the country defaults from the birth zone), conditional on the person's current age, then
    scaled by 12 health answers (smoking, BMI with Asian cut-offs, activity, blood pressure, blood sugar, alcohol,
    sleep, diet, heart disease or stroke, cancer, social connection, parents' longevity) using published hazard ratios.
    Ratios are taken relative to a typical person, so the default answers read close to the national average.
    Answers are kept on the device (qipath.health.<id>).
  - Shows the chances of reaching 70 to 100 against the national average, the average age reached and the middle
    half of outcomes, the factors raising risk, and "What to do": each change the person can make, with its gain in
    percentage points to 85 (or the next milestone) and in years, plus all changes together. Factors that cannot be
    changed get advice on managing them. A screening checklist by age and sex follows.
  - The chart reading (no percentages): constitution (Day Master strength, scarce or excessive elements and the body
    systems they govern in tradition, with care for each) and the years to watch from now to age 95: 化忌 on the Zi
    Wei Health or Life palace, two or three systems reading the year hard on health, or a luck period that leans hard
    on it. The next ten years are listed with reasons, then a decade summary.
- No death date or lifespan is ever given; the screen carries the health-care notice and points to support lines.

### 10.50 — Promise, activation, trigger (命·運·歲)
Version folder 10.50.0 (versionCode 120), copied from 10.49.0.
- Destiny › Convergence gains a "Promise, activation, trigger" block (js/layers.js). An event is called only when:
  - Promise: the birth charts allow it (the area's BaZi, Zi Wei and Qimen Destiny natal readings, averaged);
  - Activation: the current period switches it on (the BaZi luck pillar and the Zi Wei decade, each read for the area
    as its own chart; js/fibonacci.js zwdsAreasDecade is new);
  - Trigger: the year, then the month, sets it off (the Convergence call, with calibration weights).
- Each year and month call is Predicted (promise and period both behind it, and two or three systems agree),
  Possible (nothing against it), or Discounted (the birth chart or the period leans the other way at -1 or more, or
  the year points the other way). One system alone is never more than Possible. Across 10 test charts, of month
  calls where two or three systems agreed, 18% came out Predicted, 48% Possible and 34% Discounted.
- Shows the predicted areas per year and month, every call with its reason, and the promise and period per area.

### 10.49 — Qimen event timing (應期) in the Oracle
Version folder 10.49.0 (versionCode 119), copied from 10.48.0.
- Strategy › Oracle: every answer now has a "When it may happen 應期" block, in the Simple and Deep Dive levels
  (js/qmtiming.js). It is read from the palace of the topic's main symbol (用神) and of the matter (Hour Stem):
  - a void filled (填實) or clashed (沖空);
  - the Travelling Horse (驛馬, from the hour) on its branch or clashed into motion, at full weight when it sits in
    the matter's palace;
  - a stem in its grave clashed open (沖墓);
  - the palace's own branches and their six-union partners, and days of the matter's own stem.
- Speed sets the horizon: 反吟 or the Horse in the matter's palace means days (30-day window); 伏吟, a void useful
  palace or a stem in its grave means months (up to a year); otherwise weeks (90 days). Month branches add weight for
  slower matters, so they settle on the right month.
- Shows the speed and why, the most likely period (the month the strongest days share), the earliest day it could
  move, and the three strongest days with their reasons. The weights are the app's own; schools differ.

### 10.48 — Zi Wei flying transformations and 化忌 collisions
Version folder 10.48.0 (versionCode 118), copied from 10.47.0.
- Seasons › Zi Wei Flying (new; js/zwfly.js):
  - 飛化: where each palace's own stem sends its 祿 權 科 忌, with the classical flags read in plain words:
    自化祿/權/科/忌, 忌入命, 忌沖命, 祿入命, and where the Life palace sends its own 祿 and 忌.
  - 化忌 layers for any year (birth 生年, decade 大限, year 流年) and the 小限 (minor limit, one palace per year of
    age, by the year branch's triad; men clockwise, women anticlockwise).
  - Collisions: 雙忌 (two 化忌 in one palace), 忌沖忌 (one opposite another), three 化忌, and plain 忌沖, with a
    severity (the app's own weighing; +1 when the 小限 sits there, softened by a 化祿 from the same layers). About 9%
    of years carry a crisis marker on some palace across test charts.
  - Months and days to watch: the lunar months whose 流月忌 lands on or opposite a pressured palace, and within them the
    days whose 流日忌 lands in it (about three a month).
- Destiny › Convergence: a pressured palace lowers the Zi Wei call for the area that leans on it (by half the
  severity, at most 1.5), and a month whose 化忌 rejoins it by a further 0.75. Zi Wei's convergence centre moves to
  -0.15 so that, across test charts, it still calls Strong and Weak about equally often (30% each).

### 10.47 — Convergence across systems, calibrated on your outcomes
Version folder 10.47.0 (versionCode 117), copied from 10.46.0.
- Destiny › Convergence (new; js/converge.js): for each of the twelve life areas, BaZi, Zi Wei and Qimen each read
  this year, next year and each of the next 12 months on their own (BaZi annual and month pillars, Zi Wei 流年 and
  流月 by 斗君, Qimen year and month plates). A call is strong only when all three agree (about 4% of area-months);
  two of three leans; opposite readings are split. Each area gets an agreement percentage.
- Zi Wei month areas (js/fibonacci.js zwdsAreasMonth): the twelve 流月 palaces scored with the month stem's 四化.
- Qimen's plate readings sit about 0.4 below zero (Weak 35%, Strong 17% over 8,640 area-months), so Convergence
  re-centres them; all three systems now call Strong and Weak about equally often. The Qimen screens are unchanged.
- Calibration: the dated life events from Destiny › Birth Time, plus month check-ins (Better, As usual, Worse) for the
  last six months, are checked against what each system said for that area at the time. Weights run from ×0.4 to
  ×1.8, per system and per system and area. Accuracy is balanced across good and hard outcomes, each event counts once
  per system, estimates are shrunk towards chance, and weights stay at ×1 below 6 pieces of evidence. Tested: with 20
  events that follow one system, that system rises to about ×1.5; with random events, weights mostly stay at ×0.8–1.2.
  The calibration can be switched off.

### 10.46 — Birth-time rectification (定時)
Version folder 10.46.0 (versionCode 116), copied from 10.45.0.
- Destiny › Birth Time (new; js/rectify.js): enter dated life events (14 kinds, from marriage and children to job
  changes, moves, property, illness and a parent's death). Each of the 13 possible double-hours (early and late 子
  apart) is cast in full and scored by how well it explains the events.
- Zi Wei carries most weight, as the most hour-sensitive layer: the year's 化忌 (hard events) or 化祿/權/科 (good
  ones) landing in the event's palace or its opposite, the year's own palace (流年命宮) on or around that palace,
  and the decade (大限) running at the time. BaZi adds whether the year was favourable for that chart against the
  event's tone, and triggers on the hour pillar, the children and later-life palace.
- The result ranks the times, shows where the profile's current time ranks, and gives a confidence from how far the
  best time stands out (a z-score across all 13): Clear, Likely or Uncertain. Calibrated so random events come out
  Uncertain or at most Likely, never Clear; with events that fit a known hour, it ranked the true hour first in
  23 of 24 tests. A Clear or Likely result can be applied to the profile, recording when and from what it changed.

### 10.45 — BaZi: the ruling hidden stem of the month (人元司令)
Version folder 10.45.0 (versionCode 115), copied from 10.44.0.
- The birth month's thirty days are handed in turn to its hidden stems (子平真詮's spans, for example 申: 戊7 壬7
  庚16). The stem ruling on the birth day, counted from the month's solar term, is now the month's commander.
- It takes the main-qi weight in the month's element count. When it is not the main qi, the strength score shifts
  by how it treats the Day Master (same element +0.6, resource +0.4, officer −0.4, wealth −0.2, output −0.1), which
  feeds the favourable elements, the dynamic year reading and the reports. In 400 sample charts this changed the
  strong/weak call in 6.
- When nothing in the month branch shows on a stem, the commander now sets the month structure (unless it is a
  companion of the Day Master); about 6 in 100 charts take their structure this way.
- Destiny › BaZi shows a new row, Ruling hidden stem 人元司令: the birth day within the month, the commander's span,
  and its effect on strength.

### 10.44 — BaZi: the luck pillar's two halves and its changeover (交運)
Version folder 10.44.0 (versionCode 114), copied from 10.43.0.
- The dynamic year reading now uses the half of the luck pillar in force: its stem leads the first five years and
  its branch the last five, switching on the exact date from the luck timeline. The leading half counts in full
  and the other half at half weight when the chart is recounted.
- Luck-pillar triggers follow the half: a branch clash, an opened storage or a spouse-palace union from the luck
  pillar is muted in its stem years, and a stem clash in its branch years.
- A new row shows the phase (stem or branch years, with dates). When the luck pillar changes (交運) or passes
  from stem to branch during the year, a card names the date and what turns.

### 10.43 — BaZi: the dynamic year reading (行運實盤)
Version folder 10.43.0 (versionCode 113), copied from 10.42.0.
- Seasons › BaZi Luck now reads each year with the luck pillar and the year pillar added to the natal chart, as
  practitioners do, instead of scoring the year against a fixed natal verdict (new file js/bazidyn.js).
- Stem combinations with the luck or year stem transform (化) only when the month or a full three-branch frame
  supports the new element; otherwise they bind (合絆) and both stems work at half strength. The Day Master never
  transforms; a combination with it reads as being drawn into a commitment. Branch unions bind, frames completed
  by the luck or year branch add their element, and clashes shake both branches, noting a lost Day Master root.
- The Day Master's support is recounted (shown as a share at birth and this year). When it crosses from weak to
  strong or back, the year's favourable elements flip and the screen says the usual advice changes. Following
  charts (從格) keep their structure.
- Triggers name the palace they hit (Year: parents and roots; Month: career and peers; Day: self and spouse; Hour:
  children and projects): 伏吟, 天剋地沖 (反吟), 歲運並臨, the year clashing the luck pillar, storage branches
  (辰戌丑未) clashed open with the ten god released, branch clashes, stem clashes, and unions with the spouse palace.
- The same checks run on the twelve month pillars; months that repeat a palace the year or luck pillar hits are
  listed as the months when it comes to a head.
- Tested on 40 sample charts over five years each: no errors, about one year in nine flips weak/strong.

### 10.42 — Foldables: split view on the inner display
Version folder 10.42.0 (versionCode 112), copied from 10.41.0.
- On a wide screen (760 px and up, such as a foldable's unfolded inner display) the top bar shows ⧉ Split view. It
  opens a second, fully working copy of the app beside the first, signed in as the same profile, so two screens can
  be used at once: for example the Oracle and the Minute Oracle, a chart and its reading, or the Planner and the
  Day chart.
- The second pane has its own navigation and remembers its last screen. Its small bar has ◧ (cycle the split
  50/50, 58/42, 42/58), ⇆ (open what the left side shows, to compare at another date or setting) and ✕ (close).
- Folding to the cover display hides the second pane and the button; unfolding brings the pane back as it was.
  Signing out closes it. Without split view, the unfolded screen now uses up to 920 px of width instead of 640.

### 10.41 — Feng Shui in plain English
Version folder 10.41.0 (versionCode 111), copied from 10.40.2.
- Space › Feng Shui opens with a three-question setup when no home is saved: what you call it, when it was built or
  you moved in (which sets the period), and which way it faces, either a direction picked from a list or the exact
  compass reading, with a button to the phone compass.
- Your home at a glance: a one-line verdict on the chart type, then cards for Money and opportunity (where to put the
  door, living room and desk), Rest and health (bedrooms), what to keep calm, this year's warnings in plain words,
  and your own Eight Mansions directions, including whether you and the home are in the same group. Stars are judged
  against the current period, with a note when the home was set up in an earlier one.
- The flying star grid, 24 Mountain and Luopan readings, annual afflictions, shape and room placement are unchanged,
  folded under Technical charts for practitioners.

### 10.40.2 — Hour chart: Three Gates by the Month General
Version folder 10.40.2 (versionCode 110), copied from 10.40.1.
- Heavenly Three Gates 天三門 now uses the classical 太冲 卯, 小吉 未 and 從魁 酉, placed by the Month General (月將) and
  counted the opposite way round, as Joey Yap's Forecaster does. 10.40.0's rule fitted early December only and was
  wrong after the winter solstice, when the General changes. The row also shows the General used.
- Joey's General follows the standard table after 冬至 (丑) but uses 卯 rather than 寅 in 小雪, so 小雪 and 大雪 use 卯.
- Checked on 12 of Joey's Forecaster charts (1–3 and 23–28 Dec 2026): Heavenly Yi, Divine Blessing, Divine Force,
  Three Gates and Four Doors all 12 of 12. 大雪 (7–21 Dec) and the other months' Generals are not yet checked.

### 10.40.1 — Day chart: the switch to 陽遁 at the winter solstice
Version folder 10.40.1 (versionCode 109), copied from 10.40.0.
- Joey Yap's Day Charts for 25, 28 and 30 Dec 2026 show 陽遁 1, 4 and 6: from the solstice the plate counts up from
  1, starting from the 甲子 of 16 Dec, while 16–20 Dec stayed in 陰遁 6 counting down. 10.39 kept the whole block in
  陰遁, so it was wrong from 22 Dec until the next 甲子.
- The Day chart now switches on the solstice day itself: in a block whose 甲子 falls before 冬至, the days before it
  keep 陰6 and the days from it run 陽1. The same applies at 夏至 with 陽4 before it.
- Checked against all 23 of Joey's Day Charts (1–20, 25, 28 and 30 Dec 2026): 23 of 23. The 夏至 switch mirrors the
  winter one and is not yet checked.

### 10.40 — Hour chart: Joey Yap's Forecaster direction rows
Version folder 10.40.0 (versionCode 108), copied from 10.39.0.
- Strategy › Qimen, Hourly chart, now lists five more directions, as Joey Yap's Forecaster does:
  - Heavenly Yi 天乙: where the hour stem sits on the heaven plate (a 甲 hour under its xun's yi).
  - Divine Blessing 本命九天: the palace of the 九天 deity.
  - Divine Force 本命生門: the palace of the 生門 door.
  - Heavenly Three Gates 天三門: the hour branch, its opposite and the branch eight on.
  - Earthly Four Doors 地四戶: the month's 建 set on the hour branch; 除, 定, 危 and 開 give the four doors.
- All five match nine of Joey's Forecaster charts for 1–3 Dec 2026 (9 of 9 each). The Three Gates rule is not the
  classical 太冲 小吉 從魁 one and is so far checked only for December.

### 10.39 — Day chart: the daily Ju, as Joey Yap casts it
Version folder 10.39.0 (versionCode 107), copied from 10.38.0.
- The Day chart (日家奇门) now takes its Ju from the day's Purple-White star (日紫白): one Ju a day, restarting on each
  甲子 day. A 甲子 day starts from the nearest of six terms: 夏至 陰9, 处暑 陰3 and 霜降 陰6 (counting down), 冬至 陽1,
  雨水 陽7 and 谷雨 陽4 (counting up). Before, it held one Ju for a whole solar term, which matched Joey on only
  3 of 8 checked days.
- Joey's charts show that the 甲子 just before 冬至 (16 Dec 2026) keeps 陰6, so the switch to 陽遁 waits for a 甲子 on
  or after 冬至. The app follows that.
- Checked against Joey's Day Charts for 1–20 Dec 2026: the Ju matches on all 20 days, and the doors on all 8 days
  compared. The 陽遁 half of the year is not yet checked against his charts.

### 10.38 — Qimen Planner: Joey Yap's 7 Star levels, entered by hand
Version folder 10.38.0 (versionCode 106), copied from 10.37.0.
- The 7 Star levels can't be calculated: tests on 19 of Joey's Forecaster charts found no link to doors, stars,
  deities, stems, mansions, Luo Shu order or pillar-number seeds. So the planner now takes them by hand.
- Strategy › Qimen Planner › Joey's 7 Star levels: choose a date and double-hour (or tap the button on any proposal),
  then set each outer palace on a 3x3 board in Joey's layout, 1 to 7, with 0 for the palace that has no star. Levels
  are kept on the device per double-hour.
- With levels entered, each protocol proposal favours high-level palaces (5 to 7, strong Deity backing) and avoids
  low ones and the starless palace, and its card shows the level. The Seven Star path states the intention at the
  highest-level clean step, and its card lists the level at each step of the route.

### 10.37 — Qimen Planner: ten protocols and the Seven Star path, as calendar events
Version folder 10.37.0 (versionCode 105), copied from 10.36.1.
- Strategy › Qimen Planner (new) reads every hour chart for the next 7, 14 or 30 days and proposes the best hours for ten
  manifesting protocols, the themes of Joey Yap's QiMen Manifesting Academy: Cleansing & Consecration, Spirituality,
  Health, Emotions & Relationships, Support, Protection, Luck, Wisdom, Wealth and Visibility. Each protocol is read
  through one of the app's manifestation goals (release, intuition, health, relationships, noble help, protection,
  opportunity, wisdom, wealth and recognition), in the Activation stage.
- Proposals follow your Qimen destiny chart: an hour scores higher when its best palace is the destiny palace that
  protocol leans on (Wealth for Wealth, Reputation for Visibility, Karmic for Spirituality, Wellness for Health, and so
  on), and a little higher on your Destiny palace. Each card shows where to sit, the door, star and deity, the
  auspicious formations in that palace, and the fit. Five Disharmony hours are left out, and at most one proposal per
  day per protocol is shown.
- Seven Star path: hours when the Dipper route (貪狼 to 破軍) runs clean, with no 反吟 or 伏吟 plate, at most one void
  step and a clean strongest step, where the intention is stated.
- Add to calendar turns any proposal into an event with an alert (at the start, or 10 minutes to 2 hours before) and a
  manifestation script you can edit. Protocol scripts come from the Manifest script engine for that hour and palace;
  Seven Star scripts list the route in order. Events are kept under My plan, ring as local notifications in the
  Android app (tapping one opens the Planner), and export to the phone's calendar as an .ics file with an alarm each.

### 10.36.1 — Minute Oracle: 甲戌 checks
Version folder 10.36.1 (versionCode 104), copied from 10.36.0.
- Ten more of Joey Yap's charts (222 in all, no conflicts): 甲戌 :16/:40 pairs on 6 Dec (甲寅), 10 Dec (戊午) and
  14 Dec (壬戌). Each pair shows the same hexagram, so 甲戌 has no :40 twin on 寅, 午 or 戌 days. The :40 twin stays
  specific to 庚戌 on 申, 酉 and 戌 days.

### 10.36 — Ask Oracle: Ask, Shape and Cast
Version folder 10.36.0 (versionCode 103), copied from 10.35.1.
- Strategy › Oracle is now a three-step flow. Ask: type the question; the app says which reading method it reads as,
  and "Reframe my question" is still there. Shape: the reading method, the subject (suggested from the question),
  what must be protected, the timeframe (3, 6 or 12 months, or a date), the area and the moment of casting.
  Cast: a review of everything, then Lock and cast.
- Five reading methods: Prediction, Diagnosis, Pathway Insight, Development and General Survey. The method is picked
  from the wording and can be changed. It shapes the guided read: Diagnosis names what holds the matter back,
  Development what to grow into, and General Survey where your attention belongs.
- Twelve areas, up from four: career, business, money, property, love, family, health, legal, contracts, exams,
  travel and competition, each with its own Qimen symbols. The area is suggested from the question.
- What must be protected is read against the chart: if the chart shows strain, the read says not to trade it away.
  The review date shows on the reading.
- Each reading has three levels: Simple (the answer and what to do), Deep Dive (the guided read, what is happening,
  why, and your notes) and Technical (the Flying Palace chart and the Minute Oracle board).
- Cast readings are saved on the device and listed under Your readings. The same question can be cast again only
  after 15 days; until then, the app opens the earlier reading.

### 10.35.1 — Minute Oracle: the 庚戌 rule, settled
Version folder 10.35.1 (versionCode 102), copied from 10.35.0.
- The minute 庚戌 in the :24–:47 block takes its own hexagram (lower trigram up 3) only on 申, 酉 and 戌 days,
  when the metal branches join. 10.35.0 applied it every day, which was wrong on other days. Settled from
  :16/:40 pairs on twelve days, 30 Nov–13 Dec 2026: the shift showed on 戊申, 己酉, 庚戌, 庚申 and 辛酉 days, and not on
  辛亥, 壬子, 癸丑, 甲寅, 乙卯, 戊午 or 己未 days.
- The step table shows a separate 庚戌′ row only on those days.
- 31 more of Joey Yap's charts from 1–13 Dec 2026 (212 in all, no conflicts).

### 10.35 — Ask Oracle: guided read, question reframing and the minute chart
Version folder 10.35.0 (versionCode 101), copied from 10.34.1.
- Strategy › Oracle now gives a guided read in six steps, in the order a practitioner reads the chart: what kind of
  question it is, your palace (Day Stem), the matter palace (Hour Stem), the outcome palace (Minute Stem), your
  strength, and the limits of the question. Then "Put it together", which agrees with the overall verdict, and a
  notes box saved on the device with that reading.
- "Reframe my question" turns a raw question into one the chart can answer, offline: one matter at a time, an end
  date (three months if none is given), "should I" turned into "if I…, how will it turn out", a choice split into its
  two options, and the topic picked from the wording. With an AI key, it can be sharpened further.
- The moment of asking is set to the minute, with ◀ 4 min, Now and 4 min ▶ buttons. The minute pillar, its 4-minute
  step and the minute hexagram show as you change it.
- Each reading ends with the Minute Oracle board for that minute: the hexagram, what it points to and what to do
  (meanings for all 64), and a button to open it in the Minute Oracle.
- Minute Oracle: 73 more of Joey Yap's charts from 30 Nov and 1 Dec 2026 (181 in all, no conflicts). They cover every
  double-hour from 05:00 to midnight, including the Late Rat hour (23:00–23:59).
- 庚戌 at :24–:47 runs on its own hexagram base: 1 Dec 06:16 gave 水雷屯 but 06:40 gave 水山蹇 on the same board, and
  30 Nov 20:40 gave 地山謙. Predicting 06:40 from 30 Nov 20:40 alone gave 水山蹇, as Joey shows. The step table lists it
  as its own row (庚戌′).
- Joey's English names: 屯 Beginning, 小畜 Small Livestock, 大畜 Big Livestock, 小過 Lesser Exceeding.

### 10.34.1 — Qimen destiny chart: Source, and Karmic in the centre case
Version folder 10.34.1 (versionCode 100), copied from 10.34.0.
- Adds Joey Yap's Source (元辰) tag: the palace of the day's hidden 甲, i.e. the yi leading the day pillar's xun.
- Karmic when the xun leader sits in the centre: the palace where 天禽 rides (with 天芮), replacing the 10.34.0 guess.
- Checked against seven of Joey's natal charts (阴遁 and 阳遁, a Late Rat birth and two 伏吟 plates): all 126 tags match.

### 10.34 — Qimen destiny chart: Joey Yap's full set of life tags, and the Late Rat plate
Version folder 10.34.0 (versionCode 99), copied from 10.33.4.
- Chart › Qimen destiny chart now places eight more of Joey Yap's life tags: Education (天辅), Risk (伤门),
  Reputation (景门), Wellness (惊门), Children (hour stem), Siblings (month stem), Parents (year stem) and Subconscious
  (the day branch's palace). A pillar stem of 甲 is found under its xun's yi. Checked against five of Joey's natal
  charts (both 阴遁 and 阳遁): all 85 tags land in the same palaces. His Source (元辰) tag is not yet decoded.
- Karmic: when the xun leader sits in the centre, Joey uses 艮 in 阴遁 and 坤 in 阳遁; the app now does too.
- Late Rat hour (23:00–23:59): the Qimen plate (hour, Cast Qimen and destiny charts) is cast from today's own 子 hour,
  as Joey's charts are, while the pillars shown keep the next day's 子 stem. This changes plates for 23:00–23:59
  only; e.g. 29 Nov 2026 23:40 now leads with 天任 and 生门, as in Joey's Forecaster.

### 10.33.4 — Minute Oracle: four more charts after midnight
Version folder 10.33.4 (versionCode 98), copied from 10.33.3.
- Adds the 00:40–00:52 charts of 30 Nov to the built-in log (108 in all, all consistent); all four were predicted
  correctly by 10.33.3 before they were seen.
- 火天大有 now uses Joey Yap's English name, Great Reward.

### 10.33.3 — Minute Oracle: the hour after midnight
Version folder 10.33.3 (versionCode 97), copied from 10.33.2.
- Fix to 10.33.1: in the 子 double-hour, 23:xx and 00:xx each have their own hexagram offset (Joey's 00:35 chart on 30 Nov
  did not fit the 23:xx offset), so they are filed separately again.
- 00:00–00:59 follows Joey's charts: the board turns with the second-hour branch (午–亥), while the minute pillar shown and
  the hexagram run the 子–巳 sequence again (00:35 壬寅 風地觀; 00:37 癸卯 雷水解 was predicted from it).
- The step table now uses the right offset for each clock hour, and highlights only the current step.
- Adds the two 00:xx charts to the built-in log (104 in all, all consistent).

### 10.33.2 — Minute Oracle: five more charts and Joey's names
Version folder 10.33.2 (versionCode 96), copied from 10.33.1.
- Adds the 23:04–23:20 charts of 29 Nov to the built-in log (102 in all, still all consistent). All five had been
  predicted correctly before they were seen.
- Hexagram names follow Joey Yap's wording where he differs: 兌為澤 Marsh, 地火明夷 Dimming Light.

### 10.33.1 — Minute Oracle: the 子 hour across midnight
Version folder 10.33.1 (versionCode 95), copied from 10.33.0.
- Fix: the 子 double-hour (23:00–00:59) is now filed under one day, so a hexagram recorded at 23:xx also sets the
  steps after midnight (and the other way round). Before, 00:xx was filed under the previous day.
- Two more built-in charts from 29 Nov: 22:56 丙申 乾為天 and 23:00 庚子 風雷益 (97 in all, still all consistent).

### 10.33 — Minute Oracle: pick the date, hour and minute
Version folder 10.33.0 (versionCode 94), copied from 10.32.0.
- Strategy › Minute Oracle now has its own Date picker plus Hour and Minute lists (each hour shows its double-hour branch,
  and :00, :24 and :48 are marked as the step restarts). The board changes as soon as a value is picked.
- Step buttons move the board by 4 minutes (one step) or one hour either way; "Back to now" returns to following the clock.

### 10.32 — Minute Oracle: the Joey Yap style minute board
Version folder 10.32.0 (versionCode 93), copied from 10.31.0.
- New screen Strategy › **Minute Oracle**, beside the existing Oracle. It draws the minute board decoded from Joey Yap's
  Qi Men Oracle charts of 27 Oct, 28 Nov and 29 Nov 2026: minute pillar, twelve gods, horary stars, stems and doors, laid
  out with South at the top. The board changes every 4 minutes and follows the clock, or shows any moment you pick.
- Minute pillar: 4-minute steps restarting at :00, :24 and :48; the first clock hour of a double-hour runs 子–巳 and the
  second 午–亥, with stems by 五鼠遁 on the hour stem. Joey's app labels every 乙未 step 己未; the screen shows 乙未 and
  notes his label.
- Centre hexagram: each trigram (Xian Tian numbering) is a fixed base for the minute pillar plus one offset per
  double-hour. Bases and offsets are solved from 95 built-in charts, all consistent; the model predicted five charts
  blind on the evening of 29 Nov. A double-hour with no chart on record shows "?" until you record the hexagram Joey
  shows; one record fills all twelve steps of that double-hour. Records stay on the device (Copy my records exports them).
- Not decoded, so not shown: the Seven Stars levels and the 28 mansions on the rim.

### 10.31 — xAI Grok as a third AI provider
Version folder 10.31.0 (versionCode 92), copied from 10.30.0.
- Profile › AI narrative analysis now offers **xAI Grok** beside Google Gemini and Anthropic Claude. With a Grok key every
  AI panel in the app is written by Grok: screen explanations, forecasts, counter-measure plans, Coach and the rest. The
  charts are still computed on the device; Grok only writes the narrative.
- Calls go from the device straight to api.x.ai (OpenAI-style chat completions, streamed), with each reading's schema sent
  as structured output; a model that rejects the schema is asked once more for plain JSON.
- Test connection asks the key for its models, ranks them (newest Grok first, image and code models left out) and saves
  the list. If a saved model is retired, the next reading switches to the best listed model and keeps it.
- Grok reads images (palm, face, floor plans, book pages); a PDF added as material asks for a Gemini or Claude key instead.
  Spoken narration and voice answers still use a Gemini key, as before.
- A rejected key reads "The key was rejected. Copy it again from the xAI console" (xAI answers a bad key with HTTP 400).
- Tested against simulated xAI replies (streamed text, schema fallback, model recovery, images, PDFs refused) and once
  against api.x.ai with a dummy key. Not yet tried with a real xAI key.

### 10.30 — BaZi, Zi Wei, Feng Shui and Combined reports as PDF
Version folder 10.30.0 (versionCode 91), copied from 10.29.0. New screen Reports › Chart PDFs.
- **BaZi Report 八字:** the BaZi, Elements and BaZi Luck screens. **Zi Wei Dou Shu Report 紫微斗數:** the Zi Wei chart and
  Zi Wei Periods screens. **Feng Shui Report 風水:** the Feng Shui screen for the primary property (Eight Mansions and the
  year's stars only, until a property has its facing). **Combined Report 合參:** the Combined reading, every area opened.
- Each report is made from the app's own screens, so it says what the screen says: the screen is rendered off-screen
  (`captureChart` in app.js) and `www/js/chartpdf.js` lays out its headings, rows, meters, notes and lists on A4 pages
  with the planner's page kit, behind a cover page and ending with a short note on what the report is.
- Drawn natively: the Four Pillars with hidden stems and Ten Gods, the Zi Wei twelve-palace board, and any grid of cells
  such as the flying star squares. Left out: buttons, inputs, AI panels, the "Technical details" chips, SVG and canvas graphs.
- Saved like the planner: the share sheet in the app, a download in a browser. Sizes with the demo chart: BaZi 30 pages
  (6.0 MB), Zi Wei 19 (3.2 MB), Feng Shui 6 with a property (0.8 MB), Combined 17 (3.6 MB).

### 10.29 — clock times for every double-hour when true solar time is on
Version folder 10.29.0 (versionCode 90), copied from 10.28.2.
- With true solar time on, the double-hours are the sun's, but the app printed them from the usual table, so 午 read
  11:00–12:59 although in Singapore it runs about 11:51–13:50 on the clock. Every range and start time is now shown on
  the clock: the hour picker (relabelled when its date changes, with a note under it), the chart headers, San Cai
  "When", the day's hours, searches, structures, romance, Math Lab, the noble, Horse and disharmony hours, Crisis
  windows, Invest slots, the all-clear plan and the Seven Stars "Begin between" time.
- Crisis windows and Invest slots now step through the sun's double-hours, so "Now" is the hour the sun is in, and
  Invest casts each slot inside its own hour (it had the same one-hour slip as 10.28.1 and 10.28.2).
- New `QPCore.clockRange()` and `QPCore.rangeOf()`; a chart's `hourRange` is the clock range when solar time is on.
  The noble, Horse and disharmony hours have no date of their own and use today's (a minute out at most nearby).
- With true solar time off, every label is the usual table, as before.

### 10.28.2 — every hour search lands in its own hour with true solar time on
Version folder 10.28.2 (versionCode 89), copied from 10.28.1.
- 10.28.1 fixed the hour picker; the same slip was in every feature that turns a double-hour into a time. With true solar
  time on they cast half an hour into the range on the clock, the engine moved it to the sun's time, and the plate came
  from the hour before. Now fixed in: San Cai (the Man layer, so its windows, Math Lab and Fibonacci follow-through too),
  the day's ranked hours, the Qimen window search, formation search and manifestation ranking, the structures scan, the
  romance windows, the Jiazi timing pilot plates, the planet super-structure scan, and the counter-check opened from a
  San Cai window, a structure hit or a manifestation window.
- New `QPCore.clockForSolar()` and `QPCore.branchClock()`; the hour picker now uses `branchClock()` too.
- San Cai no longer skips a double-hour on the first day that has ended on the clock but is still running in solar time.
- The 06:00 forecast and structures emails never turn true solar time on, so they were not affected.
- Tested with true solar time off, at Singapore and at Sydney's longitude: the hour pillar matches the chosen range in
  every result checked (picker, San Cai, the day's hours, window and formation searches, structures, romance).

### 10.28.1 — the hour chart casts the hour you picked, with true solar time on
Version folder 10.28.1 (versionCode 88), copied from 10.28.0.
- With Profile › Qimen charts › true solar time on, every hour picker cast the hour before the one chosen: 午 gave the 巳
  chart. The picker sent the clock time 11:30 and the engine then moved it to the sun's time, about 50–80 minutes earlier in
  Singapore (10:39 today), which is in 巳. The picker now treats the chosen range as solar hours and steps the clock back by
  the shift, so 午 casts at 11:30 solar time. Tested on all thirteen ranges across four dates and four longitudes.
- The picker also preselects the range the sun is in, not the clock's (at 19:47 in Singapore that is 酉, not 戌).
- New `QPCore.solarShift()` gives the minutes between clock and solar time under the current setting (0 when off).
- With true solar time off nothing changes.

### 10.28 — Invest: the Eight Deities, fraud lockdown, crash protocol and Nine Earth
Version folder 10.28.0 (versionCode 87), copied from 10.27.0. Three new sections on Consult › Invest, and the deities in the sectors.
- **Who is moving the market 八神:** the deity at the Life Door and at 戊, read as smart money (太阴 dark-pool accumulation, 九地 deep
  value, 值符 market maker), traps (螣蛇 volatility trap, 玄武 fraud) or movers (六合 deals or crowded trades by the stem pair, 九天
  blow-off, 白虎 attack), with what to do for each style. Each sector row shows its deity too. 玄武 at profit or capital overrides
  every bullish sign; 螣蛇 removes a sector for value investors. Yang-plate 勾陈, 朱雀 and the spelling 腾蛇 are read as their slots.
- **Fraud lockdown:** a Rob Wealth (劫财) year or luck pillar with 玄武 at profit or capital: send no money, approve no transfers or
  contracts, distrust tips from peers and influencers. The Chief's override adds a zero-trust audit (independent audit, real
  regulator, named custodian), a wait until the next Chief hour, the Chief's direction, and a whitelist of plain sovereign and
  top-rated assets. A sector in 玄武's palace in a Rob Wealth period is a critical fraud alert.
- **Crash protocol 白虎 → 值符 → 九天:** the White Tiger at profit or capital in a Seven Killings (七杀) period in a falling market
  is the leveraged trap: lockdown for a chart that cannot carry 七杀; for one that can, a hedge only with a fixed maximum loss.
  The Chief's hours over 戊 or the Day Stem for restructuring, its direction, flight to quality and financial Dun Jia. The handoff:
  stabilised when the Chief anchors 戊 on the day plate, then the next Nine Heavens with the Open or Life Door, by day and by hour.
- **Nine Earth accumulation 九地:** 九地 at profit or capital; rejected if 戊 is in its tomb or the palace is void; confirmed when
  戊 is in season. Limit orders only, bought slowly; the catalyst is the Nine Heavens or the Traveling Horse reaching that palace
  on a later day or month plate, with 杜门, 惊门 or 螣蛇 there as a fake-out warning.

### 10.27 — Invest: instruments, monthly circuit breaker, all-clear and audit log
Version folder 10.27.0 (versionCode 86), copied from 10.26.0. Four new sections on Consult › Invest.
- **Your instruments 十神:** the ten Ten Gods mapped to ten instrument types (safe haven, alternative, cash flow, windfall,
  compounding, volatility, regulated, leverage, pooled, hype), each marked suits you, neutral or avoid from the favourable and
  unfavourable elements. Four gates: leverage (七杀), volatility (伤官), where yield should come from (strong or weak Day Master)
  and hype avoidance (劫财). No allocation percentages, and leverage is never "authorised".
- **Monthly circuit breaker:** each of the next twelve solar months is checked: if its stem or its branch's main qi is an
  unfavourable Ten God, the month turns Defensive, with the threat type (leverage kill switch, volatility quarantine, liquidity
  check or extra caution) and a protective checklist.
- **All-clear, staged return:** after a Defensive month, a return in thirds, each with its Qi Men gate found on the plates:
  an Open Door day in a favourable element (days 1–5), a Chief or Nine Heavens hour over favourable Wealth or Output (days 6–10),
  and a Life Door hour in a favourable element (day 11 on). Each third can be marked done.
- **Decision journal and audit log:** an append-only log on the phone of every state change (mode, month, threat, reason,
  trigger), the person's own decisions tied to the state in force, and the thirds done; exported as JSON in the shape of the
  audit tables (engine states, triggers, transactions, re-entry thirds). A buy in a Defensive month is flagged.

### 10.26 — Invest: Qi Men for technical and value investing
Version folder 10.26.0 (versionCode 85), copied from 10.25.0. A new Consult › Invest tab and engine (invest.js).
- **Two postures:** Technical investing is the Guest (客), read on the hour plate; Value investing is the Host (主), read on the day
  plate. Settings: position (long or short) and market trend for technical; holding period for value.
- **Phase 1, Void:** the void palaces this period are flagged ILLUSION.
- **Phase 2, Capital 戊:** void = value trap / fake volume; in its tomb (戌, Qian) = frozen capital; 戊 over 庚 = capital flight
  (a stop-loss signal for traders, a hedge signal for value investors); 庚 over 戊 = suppressed capital. Blocking alerts stop new entries.
- **Phase 3, Yield 生门:** a void Life Door means zero yield; otherwise the capital and profit palaces read as direct, high yield,
  high effort, frictional or aligned.
- **Strategy patterns:** momentum (伤门 九天 天冲), chart reading (景门 朱雀 天英) and short selling (死门 白虎 庚) for technical;
  blue-chip core (生门 值符 天心/天任), deep value (死门 九地 天芮, over a year) and dividends (休门 六合, 戊 feeding 生门) for value.
- **Sector rotation:** the nine stars as sectors, scored by door, season (multipliers on the classical star stages: a star is
  Prosperous when it produces the month's element) and BaZi fit (favourable Wealth ×2, Output ×1.5, Resource ×1.2, unfavourable 0).
- **Windows ahead, plain English, explainers and AI:** the next twelve hours or fourteen days; a plain summary; an explainer and
  glossary on every section; an AI reading with risk rules and a research checklist that never names securities or amounts.
- Clearly marked as traditional timing, not financial advice. Tested over 2026 against an independent recheck with no differences.

### 10.25 — Crisis in plain English, with AI countermeasures
Version folder 10.25.0 (versionCode 84), copied from 10.24.3. Consult › Crisis is now readable without any training.
- **In plain English:** a new block after the navigator turns the screen into a few sentences: the call for this hour and which way
  to face, the next slot for practical steps, who has the upper hand and what to do about it, the best time to send the key message
  (or why there is none yet), which directions to avoid, and a safety reminder. Chips jump to each section.
- **Every section explained:** each of the eleven sections opens with "In plain words" (what it is), then a fold-out "How to
  read it" and a glossary of the terms it uses: palace, Day and Hour Stem, doors, Chief, Void, Tomb, clash and fill, Nine Dun,
  Hiding the Stem, Wandering Wonders, Jade Maiden, Earth Door and more.
- **AI analysis and countermeasures:** an optional note on what is happening (not saved), then an AI reading of the whole screen:
  in short, what is going on, who holds the leverage, timing, four to six countermeasures (each with when, where to face, how and
  what to avoid), what to protect, what not to do, an opening line for the key conversation, and when to bring in a professional.
  Countermeasures must be lawful and non-harmful; any sign of danger puts emergency help first, never a better hour.

### 10.24.3 — Void and Tomb as modifiers on 儀加奇 and 奇加儀
Version folder 10.24.3 (versionCode 83), copied from 10.24.2.
- Each wandering state is now read as active, neutralised by Void (空亡) or constrained by Tomb (入墓), with separate readings
  for the formation (儀加奇) and the counter-flow (奇加儀), and for a tomb above (the heaven stem) or below (the earth stem).
- Tomb follows the Twelve Growth Phases, yin stems reversed: 甲 未, 乙 戌, 丙 戌, 丁 丑, 戊 戌, 己 丑, 庚 丑, 辛 辰, 壬 辰, 癸 未,
  checked against the app's own life-stage table. A tomb names the branch that clashes it open.
- Shown on Crisis › Concealment for the formation now or next, and for the counter-flow.
- Tested over 2026: of 584 formations, 365 active, 139 void and 80 tombed; of 98 counter-flows, 77 active, 12 void and 9 tombed.
  An independent recheck found no misclassified case.

### 10.24.2 — Counter-flow 奇加仪, kept apart from 三奇游六仪
Version folder 10.24.2 (versionCode 82), copied from 10.24.1.
- The two directions are treated as asymmetric states and never merged. 三奇游六仪 stays strict: a 六儀 over its paired Wonder
  (儀加奇) in the Chief's palace, unchanged.
- The reverse, a Wonder over its Yi in the Chief's palace (奇加儀), is a separate derivative state, 奇加仪 · 逆游 "counter-flow".
  It is listed as special, not auspicious, and carries an inverse modifier: exposure, vulnerability and tension.
- On Crisis › Concealment it shows in red when it forms, with the advice to keep plans close. In the execution window, an hour with
  the counter-flow in your own palace loses a point.
- Tested over 2026: 584 strict hits and 98 counter-flow hits, all valid, none missed, never both in the same palace.

### 10.24.1 — 三奇游六仪: the two conditions, tested
Version folder 10.24.1 (versionCode 81), copied from 10.24.0.
- The formation now enforces exactly two conditions: (1) a 六儀 on the heaven plate over the Wonder that wanders to it
  (乙 with 己 or 辛, 丙 with 戊 or 庚, 丁 with 壬 or 癸), and (2) the Chief (直符) in that same palace. Without the Chief it is inert.
- Either heaven stem of the Chief's palace may make the pairing, so a stem lodged from the centre now counts. 10.24.0 required the
  Chief's own stem and missed 49 such palaces in 2026.
- Tested over every two-hour period of 2026: 584 hits (13% of hours); none without the Chief, none without a valid pairing, and no
  palace that met both conditions was missed.

### 10.24 — Concealment: Hiding the Stem and the Wandering Wonders
Version folder 10.24.0 (versionCode 80), copied from 10.23.0. A Concealment part in the Opposition sector on Consult › Crisis.
- **三奇游六仪, Three Wonders Wander the Six Yi:** rebuilt from the Imperial Qi Men Compendium (御定奇門寶鑑) rule. 乙 wanders to
  己 and 辛, 丙 to 戊 and 庚, 丁 to 壬 and 癸, and it counts only when this xun's Chief (直符) brings its leading stem onto the paired
  Wonder. The old loose version, which held on most plates, stays retired. The new one forms in about 12% of hours and now shows
  among the auspicious formations everywhere. 乙游己辛 is the formation called "Wandering Ji".
- **Hiding the Stem (遁甲):** the 六儀 that the commanding 甲 hides under this xun, and the Chief's palace that carries it, with a
  note when the Day Stem is 甲.
- **Jade Maiden Guards the Door (玉女守门):** shown now or at its next hour, as the commentaries tie the wandering to it, for
  confidential talks and protective arrangements.
- **Earth Door (地户):** the palace of 己 on the heaven plate as the low-profile sector, marked when the Earthly Fake (地假) forms.

### 10.23 — Execution window: releasing a void or tomb
Version folder 10.23.0 (versionCode 79), copied from 10.22.0. A new block on Consult › Crisis, after "Who holds the leverage".
- **Step 1, the release key:** when the other side's palace is void, the branch that clashes the void branch (冲空) or fills it
  (填實) releases it; when its stem sits in its storage branch, the clash of that branch opens the tomb (冲墓).
- **Step 2, the hour:** the next three days are scanned two hours at a time for the release branch (in the hour, or less strongly in
  the day), scored by the Day Stem against the Hour Stem. Hours where the issue controls you, the Five Disharmony Hour, and hours
  that clash or self-punish your own pillars are left out.
- **Step 3, the plate:** the Open Door (or the Rest Door) and the Chief or Nine Heavens in your palace add to the score; a void palace
  of your own takes away. The best five hours are listed with the reasons and the direction to face.
- **Step 4, the protocol:** draft now, send inside the window facing the direction shown, keep it short and ask for a reply by a set time.
- When there is a trap but fewer than two safe hours in three days, the search widens to seven days. With no trap, the block shows
  simply the best hours for the move. It is presented as traditional timing for a prepared move, not a way to force a decision.

### 10.22 — Ten Gods interactions 十神組合
Version folder 10.22.0 (versionCode 78), copied from 10.21.0. A new section on Destiny › BaZi, also given to the AI reading.
- **Eleven pairings:** 食神制殺, 傷官見官, 傷官配印, 食傷生財, 財生官, 官印相生, 殺印相生, 比劫奪財, 梟神奪食, 財壞印 and 官殺混雜. A pairing
  counts when one god shows on a heavenly stem and the other shows on a stem or is strong below. Resource cancels 傷官見官 and
  Wealth cancels 梟神奪食, as in the classics.
- **Five balance patterns:** 財多身弱, 殺重身輕, 身強殺淺, 印多身強 and 比劫幫身, from the god shares and the Day Master's strength.
- **Read for the Day Master:** each pairing has one reading for a strong Day Master and another for a weak one, grouped as working
  for you or to manage, with the gods involved.
- **Switched on now:** pairings that the current luck pillar's or this year's stem completes with a god already in the chart.
- Across 2,088 test charts a chart shows about three pairings; the commonest appear in a third of charts and the sharpest
  (傷官見官, 梟神奪食) in about one in twenty.

### 10.21 — Who holds the leverage: Day Stem against Hour Stem
Version folder 10.21.0 (versionCode 77), copied from 10.20.0. A new Qimen read, `QPQimen.stemDynamics`, shown in Consult › Crisis
and in every Consult › Forecast reading.
- **The dynamic from the stems' own elements:** you control the issue (我克), the issue controls you (克我), you feed it (我生), it
  feeds you (生我), the two stems combine (合), or a same-element standoff (比和), each with what it means and what to do.
- **On the ground:** the palaces the Day Stem and Hour Stem sit in confirm or soften the dynamic.
- **Void and tomb:** a void palace (空亡) under the other side reads as a hollow position, under you as thin footing; a stem in its
  storage branch (入墓, Wood 未, Fire and Earth 戌, Metal 丑, Water 辰, as elsewhere in the app) reads as stalling or fatigue.
- **Overall:** from 'You hold the leverage' to 'They hold the leverage'.

### 10.20 — Hidden Stems, Qi Penetration and the Twelve Life Stages
Version folder 10.20.0 (versionCode 76), copied from 10.19.0. Three new sections on Destiny › BaZi, also given to the AI reading.
- **Hidden Stems 地支藏干:** each branch's main, middle and residual qi with element, Ten God and weight, marked 透 when the same
  stem shows on a heavenly stem.
- **Qi Penetration 透干通根:** each heavenly stem's roots in the branches (same element, main qi weighted most, the month most of
  all), rated strong, moderate, weak or floating 虛浮; and the month structure by the classical rule that the month branch's
  hidden stem showing on a stem sets it (月令透干取格), main qi first, with a companion giving way to any other revealed stem and
  建祿格, 羊刃格 or 月劫格 when the Day Master's own element rules.
- **Twelve Life Stages 十二長生:** the Day Master's stage in each pillar, the current luck pillar and this year, with what each stage
  means; the stage through every luck pillar; and each stem's stage on its own branch (自坐). Yin stems run the cycle backwards.

### 10.19 — Crisis navigator: the three-phase protocol
Version folder 10.19.0 (versionCode 75), copied from 10.18.0.
- **Phase 1, Your active stars:** the Shen Sha that the luck pillar, year, month and day switch on in the person's chart; clashes,
  punishments, harms and destructions against each natal pillar, with the Year Breaker (歲破); and Ten God friction (傷官見官,
  官見傷官, 七殺 on a weak Day Master, 劫財).
- **Objective from the stars:** backing and sign-off when the Nobleman is active, defusing deadlock for Officer friction, managing
  confrontation for clashes, a clean pivot for the Horse, protecting cash for draining stars. A switch weights the hours for this
  objective instead of the crisis type.
- **Phase 2, The hour plate:** the live nine-palace plate with the Day Stem (you) and Hour Stem (the crisis) palaces marked, and
  who has the upper hand.
- **Phase 3, Where to face:** the palace of the Chief (值符) or Open Door (开门) with good stems, with how to use it for calls,
  meetings and sending the key message.
- **Phase 3, stem windows:** every window shows whether the hour stem combines (合) with or clashes (冲) the day stem and scores it;
  a move the Horse calls for is placed in a combining window.
- **Phase 3, Opposition sector:** the Harm Door and Death Door palaces, the opponent's palace, hostile formations, the person's
  active clashes, and counter-steps including windows where a Nine Dun (九遁) concealment formation forms.

### 10.18 — Crisis navigator: Qimen hour plates with BaZi symbolic stars, live
Version folder 10.18.0 (versionCode 74), copied from 10.17.0. A new engine, `crisis.js` (`window.QPCrisis`), and a new Consult tab.
- **Safety first:** the screen opens with the local emergency number and crisis lines, and says plainly that danger and health
  are never timed: get help now.
- **Eight kinds of crisis** (cash flow, blocked funding, dispute or legal threat, pressured negotiation, job loss, relationship,
  business shake-up, stranded travel), each mapped to a Qimen forecast scenario and a Shen Sha goal.
- **Right now:** the current two-hour window's call (Act, Prepare or Hold) from the Qimen forecast score plus the person's
  goal-weighted Shen Sha, the direction to move or face, the direction to avoid, what the plate says, and the stars in the hour.
  The Five Disharmony Hour is always Hold.
- **Your plan:** what to do this window, the next window to act, which way to turn and when to call for help (Nobleman hours and
  directions, the day's and the person's own), the Horse direction when the crisis needs movement, and three steadying steps for
  the kind of crisis.
- **The next hours:** seven windows with their call, verdict, direction and star tags. The screen re-reads itself every minute
  while it is open and repaints when the hour changes.

### 10.17 — Shen Sha in Qimen tactical timing
Version folder 10.17.0 (versionCode 73), copied from 10.16.0.
- **Hour scoring:** the Manifest hour search now adds Shen Sha to each window's Qimen score, read from the candidate day and from the
  person's own chart: 天乙貴人 (the day's and yours), 驛馬 (the day's and yours), your 文昌, 桃花 and 祿, and the month's 月德. Each counts
  in full when it suits the goal (Nobleman for noble help, recognition and agreements; Horse for selling and opportunity; Academic
  for knowledge and clarity; Peach Blossom for relationships and charisma; Prosperity for wealth and income; Virtue for
  protection) and a little otherwise. The day's 劫煞, 災煞 and 亡神 hours, and hours that clash the person's day or year branch,
  count against. The Qimen plate still chooses the palace, door and direction.
- **Results:** every suggested hour shows its Shen Sha as tags, and the chosen window has a 'Shen Sha in this hour' block with each
  star's weight and reason.

### 10.16 — Heavenly Nobleman 天乙貴人 and Travelling Horse 驛馬 in daily timing
Version folder 10.16.0 (versionCode 72), copied from 10.15.0. Both stars were already in the BaZi chart's Shen Sha; they now drive
the day as well.
- **天乙貴人:** the day's Nobleman hours from the day stem (甲戊庚 丑未, 乙己 子申, 丙丁 亥酉, 辛 午寅, 壬癸 卯巳) and the person's own from
  their Day Master, each with its hour and compass direction. The Now screen marks them ★ on the hour strip with a note; the current
  hour gains a point and an 'ask for help' line when it is one; Tong Shu › Day lists both.
- **驛馬:** the day's Horse hour from the day branch's group (申子辰 寅, 寅午戌 申, 巳酉丑 亥, 亥卯未 巳) and the person's own from their
  year and day branches. Marked 馬 on the hour strip with a note, flagged on the current hour, listed in Tong Shu › Day, and a
  'your Travelling Horse day' line on days whose branch is the person's Horse.
- Checked across a full 60-day cycle against both tables.

### 10.15 — Shen Sha 神煞 in the BaZi module
Version folder 10.15.0 (versionCode 71), copied from 10.14.0.
- **33 stars**, up from 15. New: 天德合, 月德合, 國印貴人, 天醫, 學堂, 福星貴人, 天赦, 紅艷, 紅鸞, 天喜, 魁罡, 金神, 災煞, 天羅, 地網,
  陰陽差錯, 十惡大敗 and 孤鸞. The Heavenly Nobleman is now read from the year stem as well as the day stem. Classical tables; where
  schools differ, the most common table is used. Checked against 3,131 charts: the original 15 stars are unchanged.
- **Shen Sha 神煞 section** on Destiny › BaZi: helpful stars, double-edged stars and stars to work with, each with where it sits,
  what it means and how to use it, plus the stars the current luck pillar and this year switch on. Descriptions are QiPath's own.
- **Fix:** the Structure, Hidden talents, Six houses, Useful god, Family stars and Work and wealth blocks no longer break their row
  labels letter by letter on a phone.

### 10.14 — Five Disharmony Hour 五不遇时 on the day
Version folder 10.14.0 (versionCode 70), copied from 10.13.0.
- **The classical table:** one hour per day stem — 甲庚午, 乙辛巳, 丙壬辰, 丁癸卯, 戊甲寅, 己乙丑, 庚丙子, 辛丁酉, 壬戊申, 癸己未. The rule
  now checks the hour branch too, so it no longer also flags 己日乙亥 or 庚日丙戌. On 庚 days the hour is 丙子, 00:00–00:59, the
  day's own 子 hour. Every Qimen tool that skips or warns on this hour (Manifest, Oracle, Forecast, Strategy, Execution, searches)
  uses the same rule. Checked over 120 consecutive days.
- **Now screen:** the hour strip marks the day's Five Disharmony Hour, a note names it with its clock time, the current hour is
  flagged and scored down when it is that hour, and it is left out of the strongest hours.
- **Tong Shu › Day:** a Five Disharmony Hour row with the hour pillar and time.
- **Fix:** the Star row in "This hour in the Qimen plate" showed [object Object]; it now shows the star's name.

### 10.13 — Numbers: exact statistics, official odds, sharing check and a play budget
Version folder 10.13.0 (versionCode 69), copied from 10.12.0. Checked against the full public archive (3,034 TOTO and 5,557 4D draws).
- **Chi-square** on the TOTO analysis is adjusted for six numbers drawn without replacement (it averaged pool - 6, not pool - 1).
- **Past results ledger** judges hits with the exact binomial test, not a z-score that fails at small counts, and works out chance
  draw by draw: 6/45 or 6/49 for TOTO, and each 4D draw's own distinct prize numbers (17 to 27 in some early draws, not always 23).
  The Method trial uses the same per-draw chance.
- **TOTO eras** split at the known change date, 7 October 2014, instead of the first number above 45.
- **Imports** say how many rows had no date and were left out (198 early TOTO draws in the public dataset).
- **4D digit frequency** gives a chi-square verdict for each position.
- **Chance of sharing a prize** for the TOTO numbers: birthdays, runs, even spacing, bunching, popular numbers and past winning
  combinations, with a note that it never changes the odds.
- **The odds and what comes back**: every TOTO group's odds and prize, any-prize odds, the 54% prize pool, 4D Big and Small prizes
  and their 65.9¢ and 58¢ average return, from the GRA-approved game rules (4D effective 30 Dec 2024, TOTO effective 2 Mar 2026).
- **Your play budget**: an optional monthly limit and spend log, kept only on the phone, with a stop reminder and the helpline
  when the limit is passed.

### 10.12 — Coach: fresher questions, in line with the ICF core competencies
Version folder 10.12.0 (versionCode 68), copied from 10.11.0.
- **No more paraphrasing:** the reflection is optional, must add something new (an unnamed feeling, a link between two answers, a
  shift), and is dropped automatically if it only echoes the last answer.
- **Questions keep moving:** each turn the app picks the move and its target: the next iceberg layer, the next unused systems lens,
  the next principle, or a change of angle (what you have tried, what is in your control, an exception, a contrast, a metaphor, a
  shared observation, a value, a scale). The same move never runs three times; the AI sees every question already asked and every
  fact already learned; a question that repeats an earlier one is sent back once to be rewritten.
- **Circling ends the stage:** two answers in a row that add nothing new move the session on. Stages are shorter (Go deeper up to 5
  turns, See the system up to 3, Five principles up to 4), and new Move on and Wrap up buttons let the coachee steer.
- **ICF core competencies:** the session agrees an outcome, a measure of success and what needs addressing; a mid-session
  check-in plays back the thread and asks whether to continue or change direction; questions explore thinking, values and
  beliefs, notice words the coachee keeps using, and stay in the present and future rather than consulting; the Commit stage
  asks for the step, when, accountability, and support and barriers; the close celebrates progress and lets the coachee sum up.
  The opening confirms privacy and a safe place. The summary adds the outcome reached and how the coachee will stay on track.

### 10.11 — Plain English everywhere, and the Life Areas page
Version folder 10.11.0 (versionCode 67), copied from 10.10.0. A new engine, `lifeareas.js` (`window.QPLifeAreas`).
- **Life Areas** (new first tab under Destiny): all twelve areas in plain English. A summary of your strongest and weakest areas
  over your life and this year, then for each area: the lifelong reading from BaZi, Zi Wei and Qimen (BaZi relations at half
  weight) and whether they agree, what your Ten Gods add, the year's reading from BaZi, Zi Wei and Qimen, what to do over time
  and this year, and buttons that open each system's technical section and highlight it. This year or next.
- **In plain English** at the top of every Destiny and Consult screen: a written summary for BaZi, Elements, Relations, Luck,
  Zi Wei, Zi Wei periods, Qimen destiny, Qimen year and Six Lines, and on every screen a row of jump links to its technical
  sections plus an optional "Explain this screen with AI" that reads the whole screen and explains it in plain English.

### 10.10 — Six Lines coin toss
Version folder 10.10.0 (versionCode 66), copied from 10.9.0. Casting in Six Lines now tosses three coins on screen for each line:
the coins jump and flip, land heads (字, 3) or tails (背, 2), and the result shows straight away (for example tails, tails, heads
= 7, young yang) while the hexagram builds from the bottom line up. "Toss the rest at once" finishes the cast without the animation,
and phones set to reduce motion skip the flip. Entering your own coins still works as before.

### 10.9 — Using the year, Six Lines divination, and the monthly planner page
Version folder 10.9.0 (versionCode 65), copied from 10.8.0. Two new engines, `yearplus.js` (`window.QPYear`) and `liuyao.js`
(`window.QPLiuYao`).
- **Using the year's stars** (Tong Shu › Year): each annual flying star by purpose (advancement, leads, steady growth, mentors,
  following, attention, efficiency, competition, leave alone), how to use the sector awake, the set-up, and your own Life Gua sector.
- **Door location: the 24 sectors**: each of the 24 mountains rated 1–5 stars for where the main door sits this year, from the
  palace's annual star adjusted for Tai Sui, the Year Breaker, the Three Killings and the year's Nobleman and Prosperity mountains.
  QiPath's own rating.
- **The year's hexagram 值年卦** (Tong Shu › Year and Luck): the 皇極經世 round-diagram sequence from 鼎 in 1984 (covers 1984–2043;
  checked 2024 豐, 2025 革, 2026 同人), each line as two months from December, the signs of its Na Jia branch and that branch's
  combining partner, and which lines speak to or clash your own pillars and luck pillar.
- **The year in your chart** (Luck): the Lichun chart of the year (2025 = 乙巳 戊寅 癸卯 癸亥) against your five groups, where its
  strongest elements land in your pillars, rising and quieter industries, and the five investment elements against your chart,
  with a not-financial-advice note.
- **Manifest**: six new goals (wisdom, clearing an obstacle, charisma, turning adversity round, seeing clearly, stability), the
  year plate's palaces by purpose, and **Your story for the year** (let go, rewrite, one new ability), saved on the phone and to
  the Journal.
- **Six Lines 六爻** (new Consult tab): cast three coins six times or enter your own; palace and generation (八宮), self and other
  lines, Na Jia branches, six relatives, six spirits, moving and changed lines, voids; the line to watch is chosen by the topic and
  judged by month and day. Checked against the classical palace tables.
- **Month at a glance** (Monthly report): the month's sovereign hexagram, the month pillar's Ten God, your Qimen palace for the
  month, the month's stars and four drivers.
All descriptions are QiPath's own wording.

### 10.8 — BaZi: the Ten Gods layer
Version folder 10.8.0 (versionCode 64), copied from 10.7.4. A new engine, `baziplus.js` (`window.QPBaziPlus`), with
`daypillars.js`, adds eight sections to Destiny › BaZi and one to the Luck screen, and feeds all of them to the AI reading.
- **Ten Gods profile 十神:** every visible and hidden stem scored as a Ten God (month weighted, each element adjusted for its season
  旺相休囚死) and ranked against the strongest, with the top three explained.
- **Structure 格局:** the strongest god group (比劫 Companion, 食傷 Output, 財 Wealth, 官殺 Authority, 印 Resource) as primary,
  the next as secondary, flagged extreme when one group dominates, with missing groups listed.
- **Hidden talents 月令藏干:** the month branch's main and secondary hidden stems as Ten Gods, and whether each is revealed.
- **Day pillar 日柱:** an image for each of the 60 day pillars, the Day Master's nature, its growth stage and the partner palace star.
- **Six houses 六宮:** the four pillars plus the Life Palace 命宮 (month counted from the mid-month term 中氣, classical palm count,
  stem by 五虎遁) and the Conception Palace 胎元, each with its Ten Gods and Nayin. Checked against two reference charts.
- **Useful god in your chart 用神:** which favourable elements the chart actually holds, the one to work with daily, those absent
  and the luck pillar that brings them, plus four levels of how actively it is used.
- **Family stars 六親:** parents, partner, children (Officer for a man, Output for a woman), siblings and in-laws by Ten God.
- **Work and wealth:** the best working mode, steady or irregular income, drive and wealth capacity.
- **The year against your chart** (Luck screen): this year and next, the stem's theme and each combination, clash, punishment,
  harm or destruction the year branch makes with the natal pillars and the luck pillar.
All descriptions are QiPath's own wording.

### 10.7.4 — Arousal zones in the Together reading
Version folder 10.7.4 (versionCode 63), copied from 10.7.3. When intimacy is switched on, the Together reading now also names each
person's most responsive body parts (erogenous zones) and why, from the trigram links to the body (坎 genitals and lower back, 離 lips
and chest, 兌 mouth, 巽 inner thighs, 坤 belly, 艮 hands and back, 震 feet, 乾 neck and scalp). It says how to touch and stimulate
each, and which areas to approach slowly, alongside the sexual activities and organ links added in 10.7.3. The sexual section is now
300–420 words.

### 10.7.3 — Complexion and marks in Palm and Face, body and acts in the intimacy reading
Version folder 10.7.3 (versionCode 62), copied from 10.7.2.
- **Palm and Face Reading** now read colour and complexion 氣色, blemishes, moles 痣, marks and swelling the traditional way: where
  each sits, which palace, feature or line that is, and which organs or body areas it links to, and why. The AI never names a skin
  or medical condition and never calls a sign harmless. Anything new, changing, raised, sore, bleeding or unusual in colour is
  flagged first, with advice to show it to a doctor soon.
- **Intimacy compatibility** (adults who have asked for it) now names the organs and body systems each chart links to sexual
  vitality, desire, stamina and fertility, and why. It also describes the sexual activities, positions and kinds of touch that
  suit each person and the pair, in plain therapist-style language rather than erotic storytelling, with consent, talking first
  and safer sex mentioned.

### 10.7.2 — Health palace on the palm, and organ-level health readings
Version folder 10.7.2 (versionCode 61), copied from 10.7.1.
- **Palm Reading** now has a Health palace 疾厄 section, read from the Life line 地紋, the thumb mound 震 and the Health line 健康紋 where
  one shows.
- **Every health reading** (Palm, Face, BaZi, Qimen health questions, Zi Wei, the yearly and decade forecasts, the combined reading
  and Ask) now follows one shared rule: name the organs or parts of the body the chart points to, and why. The why is the element,
  star, palace, trigram, line or feature behind it, using the traditional five-element and trigram links. These are given as
  areas to look after, with habits and a routine check-up where it fits. The AI is still told never to name a disease, never to
  give the timing or severity of an illness, never to read blemishes or skin colour on a photo as illness, and never to suggest
  delaying medical care.

### 10.7.1 — Health palace in Face Reading
Version folder 10.7.1 (versionCode 60), copied from 10.7.0. Face Reading now reads the Health palace 疾厄宮 (山根 down to 年上 壽上
on the bridge of the nose) in its own section. It is read only as the tradition does: vitality, stamina and resilience under
pressure, with everyday habits that suit it. The AI is told never to name an organ, disease or symptom, never to read skin marks
or colour as illness, and to close by saying any health concern belongs with a doctor. Palm Reading still does not read health.

### 10.7 — Palm and Face Reading
Version folder 10.7.0 (versionCode 59), copied from 10.6.0. Two new Destiny screens, **Palm Reading** and **Face Reading**, read
photos the person takes with the phone camera (or picks from the gallery) with their own Gemini or Claude key.
- **Palm 手相:** left and right palm slots and the dominant hand. The AI reads the five-element hand shape, the Heart 天紋, Head 人紋,
  Life 地紋, Fate 玉柱紋 and Sun lines, the palm palaces 掌中八卦 and 明堂, fingers and thumb, inborn against developed hand, and how
  the hand's element sits with the Day Master.
- **Face 面相:** front photo and an optional side profile. The app works out the 流年部位 position for the nominal age and the next ones
  (`www/js/physio.js`), and the AI reads the face shape, the three zones 三停, the features, the palaces (疾厄 is left out on purpose)
  and this year's position.
- **Photos stay on the phone:** shrunk to 1280 px in the browser, held in memory for the visit only, sent to the person's own AI
  provider only when they tap Read, and never saved. A consent box must be ticked ("my hands / face, or the person has agreed").
- **Limits in every prompt:** no health, medical, weight, attractiveness, ethnicity or other sensitive readings, no age guessing or
  identification, no predictions of death, illness or disaster; a photo that is not a palm or face is reported, not read.
- Readings save to the Journal (text only) and can be regenerated; a "Palm and Face 手相面相" library module feeds notes into them.

### 10.6 — Xuan Kong 24 Mountain and Luopan readings
Version folder 10.6.0 (versionCode 58), copied from 10.5.3. Two new readings on the Feng Shui tab for a property with a facing
bearing, and a live readout on the Compass tab (`www/js/fengshui.js`: `mountainReading`, `luopanReading`, `activationDates`).
- **24 Mountain reading 二十四山:** facing and sitting mountain, dragon (地元 / 天元 / 人元), yin or yang, and where the bearing sits in
  its mountain: 正向 straight (within 4.5° of centre), 兼 leaning, 小空亡 small void or 大空亡 great void (within 1.5° of a mountain or
  palace line). A leaning facing also gets the 替卦 replacement chart from the classical verse. Whole-chart structures are named:
  伏吟, 反吟, 合十, 父母三般卦 and 连珠三般卦.
- **Luopan reading 玄空大卦:** the 64-hexagram ring (5.625° each, from the San Yuan Qi Men Xuan Kong Da Gua Compendium's luopan) for the
  facing and sitting: hexagram, element number, period, 60 Jia Zi pillar and line. Timeliness against the current period, 正神 Direct
  or 零神 Indirect Spirit, water placement in the palace of the period water star on Indirect Spirit hexagrams that make 合十 with the
  sitting hexagram, the person's year-pillar hexagram, and activation dates in the next 60 days whose day hexagram links by number
  to the house (and to the person), leaving out days that clash the year branch. Hexagram-edge (出卦) bearings are flagged.
- **Compass:** a live or typed bearing now shows its mountain, line, hexagram, element, period and spirit.
- The saved Feng Shui chart keeps the line, replacement chart type, structures and Luopan summary.

### 10.5.3 — Both emails: 10.5.0 layout folded, full width unfolded
Version folder 10.5.3 (versionCode 57), copied from 10.5.2. Both daily emails return to the 10.5.0 layout, which reads best on a
folded phone or a 6.5-inch screen, and their column may now widen to 760px instead of stopping at 640px, so they fill an unfolded
foldable (about 700px). The structures email's 3×3 chart grows to 480px wide when there is room.

### 10.5.2 — Daily forecast back to its first layout
Version folder 10.5.2 (versionCode 56), copied from 10.5.1. On a 6.5-inch phone the fluid layout made the Daily forecast feel narrower,
so `tools/daily-forecast.js` is back to its 10.5.0 layout (640px column, 14px text, Do and Avoid side by side). The Qimen structures email
keeps the 10.5.1 fluid layout, which suits the foldable screen.

### 10.5.1 — Emails fit phone and foldable screens
Version folder 10.5.1 (versionCode 55), copied from 10.5.0. Both daily emails (Qimen structures and Daily forecast) now use a fluid
email layout: a full-width table capped at 720px, text that wraps rather than widening the email (which made Gmail shrink everything),
larger type (16px body), the Do and Avoid lists stacked instead of side by side, and the 3×3 chart scaling with the screen. Checked at
390px (a 6.5-inch phone) and 700px (an unfolded foldable).

### 10.5 — Daily forecast email
Version folder 10.5.0 (versionCode 54), copied from 10.4.7. A second 06:00 email, "Daily forecast", reads the day against the
person's own charts with the app's engine (`tools/daily-forecast.js`, workflow `.github/workflows/daily-forecast.yml`). It uses the same
secrets as the structures email, and needs `QP_BIRTH` for the personal sections (optional `QP_BIRTH_TZ`, default 8).
- **At a glance:** day, month and year pillars, lunar date, solar term, the almanac score (`QPGuide.daily`) and the strongest hours.
- **BaZi:** today's stem as one of the Ten Gods to the Day Master, with what that kind of day suits; whether its element is supportive;
  clashes and combinations with the Day, Year and Month branches; the current ten-year luck pillar.
- **Qimen:** where the Day Master stands on the day plate (`natalSeat`), with its door, star, deity, void and a palace score
  (`palaceQuality`), and a plain verdict.
- **Zi Wei:** the day's Four Transformations (流日四化, from the day stem) on the natal stars, each with its palace and meaning, and the
  palace the day's branch touches.
- **Tong Shu:** day officer, duty spirit, mansion, clash, void branches, and 宜 do / 忌 avoid.
- **Hexagram** of the day; **best three and worst two waking hours** with why (the hour's door and star, clashes, voids, harmonies)
  and what each suits or should avoid; **directions** from the day plate, best two and one to avoid, for heading or facing during
  meetings and travel (seated manifestation stays "back to" in the structures email).
Each section is marked Supportive, Steady or Take care. Run workflow with *preview* ticked builds it as a download without sending.

### 10.4.7 — "Back to", not "face"
Version folder 10.4.7 (versionCode 53), copied from 10.4.6. The structure picks are worked with your back to the palace, but the daily
email said "face South". It now says "back to South, facing North" on every card and in the plain-text part, and the subject reads
"best 13:00–14:59, back to South". The app's Structures cards and the 06:00 notification say "Back to …" the same way.

### 10.4.6 — Daily email login
Version folder 10.4.6 (versionCode 52), copied from 10.4.5. The first real send was refused by Gmail (535, username and password not
accepted). The digest now removes the spaces Google shows inside app passwords before logging in, and a refused login explains the usual
causes: the normal Gmail password used instead of an app password, an app password from a different account, or 2-Step Verification off.

### 10.4.5 — Daily Qimen email: clear setup and a preview
Version folder 10.4.5 (versionCode 51), copied from 10.4.4. The Daily Qimen structures email had never sent: all its runs stopped
because the repository had no email secrets. The engine and email were fine (a local preview built the digest in a second).
- The workflow now checks the three email secrets first and names every missing one, with a pointer to the setup steps.
- "Run workflow" has a **preview** option: it builds the email and offers it as a download (`qimen-digest-preview`), without
  sending and without any secrets.
- The buttons now link through `https://<owner>.github.io/<repo>/open/` by default, so `QP_LINK_BASE` is only needed for another
  address. GitHub Pages must be on for that page (Settings › Pages › Deploy from a branch › `main`, folder `/docs`).
- Node 22, matching the other workflows.

### 10.4.4 — Cloud builds pass
Version folder 10.4.4 (versionCode 50), copied from 10.4.3. Both workflows now pass: they use Node 22 (the Capacitor 8 CLI refuses
older Node) and JDK 21 (`npx cap sync` writes Java 21 compile options into the Android project). Tested on a temporary branch first:
Build APK produced the debug APK, and the Signed Release APK dry run built and checked a release APK.

### 10.4.3 — Cloud builds working again
Version folder 10.4.3 (versionCode 49), copied from 10.4.2. Both workflows (Build APK and Signed Release APK) failed at "Set up Android SDK"
since at least 10.1.0: `android-actions/setup-android` installs the retired `tools` package by default, which the runner's newer sdkmanager
no longer offers. They now install only `platform-tools`.

### 10.4.2 — Signed release from your phone
Version folder 10.4.2 (versionCode 48), copied from 10.4.1. A new workflow, `.github/workflows/release-apk.yml` ("Signed Release APK"),
builds a signed release in GitHub's cloud with the same `npm run release` and certificate check, so a release can be made from a phone.
`tools/release.js` now creates the `--out` folder if it does not exist.

**Signed release from your phone**
1. Once, add four repository secrets in GitHub > Settings > Secrets and variables > Actions > New repository secret:
   `QIPATH_KEYSTORE_BASE64` (the key file in base64), `QIPATH_KEY_ALIAS`, `QIPATH_STORE_PASSWORD`, `QIPATH_KEY_PASSWORD`.
   To copy the key file as base64 on Windows, run in PowerShell:
   `[Convert]::ToBase64String([IO.File]::ReadAllBytes("C:\Users\Henry\Documents\Android Apps\QPathPro\QiPathPro\henry")) | Set-Clipboard`
   then paste it as the value. Secrets cannot be read back once saved; GitHub masks them in logs.
2. To release: GitHub app > the repository > Actions > Signed Release APK > Run workflow (on `main`).
3. When it finishes, open the run and download the `QiPathPro-X.Y.Z-signed-release` artifact (a zip containing the APK).
   Tick "publish" to also attach the APK to a GitHub Release `vX.Y.Z`; this repository is public, so that file is public too.
   Tick "dry" to test the workflow without the key (unsigned APK).

### 10.4.1 — Signed release from any copy
Version folder 10.4.1 (versionCode 47). Any version folder or fresh GitHub clone can now build a signed release with one command.

**Signed release**
1. Once per PC, fill in `C:/Users/<you>/.gradle/gradle.properties` (outside every repository, never committed):
   `QIPATH_STORE_FILE` (path to the key file, forward slashes), `QIPATH_KEY_ALIAS`, `QIPATH_STORE_PASSWORD`, `QIPATH_KEY_PASSWORD`.
   Environment variables of the same names take precedence, for a CI job.
2. From the version folder or a clone: `npm run release`. It checks the version numbers match, runs `npm ci`, writes
   `android/local.properties` if missing (`tools/setup-sdk.js`), runs `npx cap sync android` and `gradlew assembleRelease`, checks the
   version inside the APK, and checks the APK is signed by the QiPath Pro certificate
   (SHA-256 e6b8f62998568dc9196a5ddade5d65c45e9226e405ee664766b0d22e2ac16afa, CN=Henry Lim). A different key is refused, because installed
   copies would not accept it as an update. The APK is copied beside the version folders as `QiPathPro version X.Y.Z_release.apk`.
   Options: `--dry` (unsigned test build, nothing copied), `--skip-install`, `--out <folder>`, `--force` (replace an existing APK).
3. `android/app/build.gradle` reads the signing settings and refuses to produce an unsigned release when they are missing.
Back up the key file somewhere safe and separate from its passwords: if it is lost, installed copies cannot be updated.

### 10.4 — Coach: voice
Version folder 10.4.0 (versionCode 46), copied from 10.3.0. Adds `@capacitor-community/speech-recognition` 6.0.1 (matches Capacitor 6) and the
RECORD_AUDIO and MODIFY_AUDIO_SETTINGS permissions. Voice code is in `www/js/voice.js` (`QPVoice`).
- Push-to-talk: a large "Hold to speak" button records while held (Space or Enter toggles it from a keyboard), up to 2 minutes.
- Transcription, chosen in Voice settings: on the phone with Android's own recogniser (works offline once the language is downloaded; the Web
  Speech API stands in when testing in a desktop browser), or by Gemini with the user's own key. For Gemini the recording is turned into a
  16 kHz mono WAV on the phone and sent with `QPAI.transcribe`; Claude does not accept audio. Recordings are never stored.
- Languages: English, 普通话 Mandarin, 粵語 Cantonese, Bahasa Melayu.
- The transcript always lands in the answer box to check and edit; nothing is sent until the person presses Send, and every message still goes
  through the on-device safety screen.
- Spoken questions: optional, read with the narration voice (Gemini speech, the voice chosen for Manifest narration), followed by a quiet
  pause of 0 to 20 seconds during which the microphone stays closed. "Read the question aloud" replays the current question.

### 10.3 — Coach: systemic thinking
Version folder 10.3.0 (versionCode 45), copied from 10.2.0. Coaching now has nine stages: a new "See the system 系统" stage sits after the
Satir iceberg and before the chart mirror, so the session looks inward first and then outward. Seven systems lenses (`SYSTEM_LENSES` in
`www/js/coach.js`), in QiPath's own words: Map the system 系统图, Patterns over events 模式, Loops 循环, Other perspectives 多视角 (circular
questions), Structures and beliefs 结构与信念 (events, patterns, structures, mental models), What the problem does 问题的功能, and Ripples and
leverage 杠杆. The prompt treats the problem as part of a living system, prefers circular causality to blame, and lets the system view
inform the principles and the chosen step. Each AI turn may name people in the coachee's system and a repeating loop; the screen keeps a
"Your system" map of them (up to 14 people and 6 loops), and the summary adds "The wider system". The coaching profile now also covers Spouse,
Parents, Colleagues, Bosses and Friends. Drafts from 10.2.0 resume at the right stage (`QPCoach.upgrade`).

### 10.2 — Coach 教练: guided mindset coaching
Version folder 10.2.0 (versionCode 44), copied from 10.1.0. A new Coach category runs a text coaching session with the user's own AI key
(`www/js/coach.js`, screen in `renderCoach` in `app.js`). The app holds eight stages (Arrive, Focus, Go deeper, Chart as a mirror, Five principles,
Insight, Commit, Close); each AI turn returns one short reflection and exactly one open question, the Satir iceberg layer it works on and the principle
used, and the stage advances within set minimum and maximum turns. Frameworks: mindfulness, Virginia Satir's iceberg (行为 to 自我) and the five life
principles of Chou Ting Wen 周鼎文 (事实, 序位, 平衡, 整体, 流动), described in QiPath's own words. A coaching profile from the Combined reading and the BaZi
analysis is offered to the AI as patterns to test, never as fate. Sessions in progress are kept as a device draft; finished ones are saved to the Journal
with a summary (title, insights, yearning, principles, commitment, follow-up) and appear in Outcomes.
Safety: every message is screened on the device before it is sent, and the AI also flags self-harm, abuse and serious health problems. A crisis stops
the session with fixed, tactful wording (never AI text), tap-to-call helplines for the detected country (14 countries, verified 12 Nov 2026), the
emergency number and tips for a coach on ending gently; it is not saved unless the person keeps it. A health concern shows the medical-care message
with End and Continue options. Voice input is not in this version.

### 10.1 — Manifest goals, stages and best-hour search
Version folder 10.1.0 (versionCode 43), copied from 10.0.0. From this version on, every code change goes into a new, incrementally numbered folder.
Strategy › Manifest now starts with a stage (Priming, Attunement or Activation) and one of 20 goals, from Intuition and Courage to Find a lost person,
Noble help and Agreements (`MANIFEST_GOALS` and `MANIFEST_STAGES` in `www/js/qmdj.js`). "Find the best hours" scores every hour and outer palace in a
3 to 31 day range (`searchManifest`) and lists the twelve best, each with the palace to sit with your back to, the direction to face, a 0 to 100 fit and
the reasons and cautions. Each palace is scored on how well its door, star, deity and heaven stem serve the goal, plus the palace quality used elsewhere,
with stage weights: Priming favours star and deity, Attunement door-palace harmony, Chief, Envoy and good structures, Activation a strong, timely door.
Five Disharmony hours are left out and night hours can be. The fit scale is calibrated on 7,680 palace-hours (median palace 50, top tenth about 75).
Any date and hour can still be chosen: the screen shows that hour chart, ranks its eight palaces for the goal (`manifestRank`), and a tap on the chart
or a row picks the palace. The script, steps, saved record and AI expansion carry the stage and goal. Joey Yap times these practices by Seven Stars
levels, which cannot be calculated yet, so the ranking is QiPath's own.

### 10.0 — New Qimen chart design
Every Qimen plate now uses a square board with a hexagram rim, a direction frame showing void and Horse Star markers, and palaces
laid out as heaven stem, star and deity above earth stem, door and number. The Destiny and Cast Qimen screens add a date banner and
pillar table, and hour charts add Asker and Focus Point panels.

### 10.0 — Rim hexagrams and flown numbers on the Qimen plate
Every Qimen plate now shows each palace's rim hexagram, formed from the Star's home trigram over the Door's home trigram,
with its Xuan Kong trigram number and period. The large number in each palace is the Ju placed in the centre and flown forward
in Luo Shu order. Both rules were worked out from Thrive chart samples, not from a published source. Rim pillars and the Seven Stars
levels are not included because their rules are still unknown.

### 10.0 — Combined reading

Destiny › Combined reads one birth chart across BaZi, Zi Wei, Qimen Destiny, Qi Zheng Si Yu and He Luo Li Shu for 34 life areas, each with a plain-English meaning, the evidence from each system, how firm it is and concrete steps (`www/js/combined.js`, wording in `combined-text.js`), with an optional AI reading. The result and its AI analysis can be saved to Journal › Saved Readings. Each system scores an area only where it has its own symbol, or says which nearest area it read instead, and the level is a plain average. That weighing is the app's own. He Luo speaks only on Self, Luck, Later life and Purpose. Together stays a separate screen.

### 10.0 — Qi Zheng Si Yu and He Luo Li Shu

Destiny now has two more natal systems. Qi Zheng Si Yu (`www/js/qizheng.js`) places the seven bodies from the Swiss Ephemeris tables and the four remainders on twelve palaces. Its palaces follow the solar terms, the Life palace uses the traditional hour count to 卯, 羅睺 and 計都 are the mean nodes as Chinese astrologers assign them, 月孛 is the mean lunar apogee, and 紫氣 follows a conventional 28-year circuit. It works for births from 1900 to 2100.

He Luo Li Shu (`www/js/heluo.js`) turns the pillars into early and later heaven hexagrams, finds the 元堂 line and lists the life periods. Sources disagree on small points, and neither system has been checked against a printed chart from a practitioner.

### 10.0 — Karmic Palace

Chart › Qimen Destiny now also labels the Karmic palace (因果) wherever the natal Envoy door (值使) has its home. The Thrive reports print no Karmic label, so this is inferred from their Contribution aspect, which fits this rule for all four people checked. It is saved with new charts.

### 10.0 — Zodiac, Mobility and Outcomes

Seasons › Zodiac gives all twelve signs for any year: Grand Duke position, the year stem's growth stage, relation to the year branch and common stem and branch stars (`www/js/zodiac.js`). The included markers match the 2027 sign slides on 12 of 12 signs; only one year of slides was available, and the slides' other stars are not included. The outlook word is this app's own weighing.

Space › Mobility places the nine palace nobles (九宮貴神) on the eight directions, forward for a Yang natal plate and backward for a Yin one, which matches 48 of 48 directions in six Thrive lists once the centre is given. The personal centre those reports use could not be derived, so the default is the year star and the person can choose another for each year. Theme notes are this app's own.

Journal › Outcomes lets you mark a saved reading as happened, partly or did not happen, with a note, and totals the results by kind. Numbers keep their own ledger in Numbers Lab.

### 10.0 — Seven categories

The bottom bar is now Destiny, Seasons, Strategy, Space, Reports, Numbers Lab and Journal, with each feature under its category (`NAV` in `www/js/app.js`). Now, Learn and Profile moved to the top bar. Zi Wei periods and the Qimen year and month plates moved out of the natal charts into Seasons. Saved readings moved from Profile to Journal, and Journal lists narrations on the device.

### 10.0 — New version folder

Copied from 9.32.0 with its uncommitted work (versionCode 42, versionName 10.0.0).

### 9.32 — Life palaces on the destiny chart

Chart › Qimen Destiny now labels Destiny, Wealth, Property, Relationships, Knowledge, Health, Family and Career on the natal plate, in the palace detail and in the saved record. Destiny is the Day Stem's palace. Wealth is 生门, Property 死门, Knowledge 杜门, Family 休门, Career 开门, Relationships 六合 and Health 天芮. The rule was read from the labelled natal charts in three Thrive 2027 reports and matches 24 of 24 placements.

### 9.32 — Manifest details and narration

The Manifest form takes what you specifically want to manifest and what you will give in return, one per line. Both are written into the script, the AI expansion and the saved record, and a change to them starts a fresh AI reading. An ask that mentions health also shows the medical care note.

The narration block creates two kinds of audio with Google's speech models and keeps them on the device: a Sage 64 to 1 countdown with a guided opening (made once, reused for every script) and a reading of the current script. The 64 to 1 countdown is this app's own arrangement, not a book rule. Doors are read by their English names, so 景门 and 惊门 cannot sound alike. Speech needs a Google Gemini key; someone using Claude for readings can add one in the narration block.

### 9.32 — New version folder

Copied from 9.31.0 with its uncommitted work. The entries below marked 9.31 from here down to Warcraft and the plate fixes were made after the 9.31.0 release APK, so they first ship in 9.32.0.

### 9.31 — Compendium 2nd Edition

Compared with the first edition, the app now follows the 2nd Edition (October 2015) where they differ on a rule or name: 飞鸟跌穴 also covers 丙 over 戊, 日旺 is 乙 in 巽 or 坎, 星旺 is 丁 in 巽 or 离, 人假 drops the row that repeated 地假, the Three Nobles Receive Envoy drop their stem pair rows, 飞宫 and 伏宫 also cover 戊 as the charts mark them, 玉女守门 needs 丁 on the earth plate, and stem pair names follow its stem chapters. The rating table is unchanged.

### 9.31 — Strategic Execution

`www/js/execution.js` and the Consult tab pick the seat or direction for one of five activities, following Joey Yap's Qi Men Dun Jia Strategic Executions, with its pit stop method for a destination in a weak direction. Ratings come from the Compendium's stem table. The book's written forecasts are not reproduced, and the ranking and notes are QiPath's own.

### 9.31 — Reading methods and symbol lists

The books use the Day Stem, Hour Stem, Useful God and Life Stem. Door, Star, Deity and Chief readings are not named as methods there, so the app now says they are its own lenses. The category lists follow the books: wealth reads Nine Earth, lost things Six Harmony, travel the Heart star and initiatives the Assistant star. Partnership is a new question, Budget also takes the book's loan rules, Travel has its land, sea and air readings, and the Chief and Envoy frame reads the Envoy.

### 9.31 — The day changes at midnight

`fourPillars` no longer moves the day at 23:00, following the Compendium (p.181-182), the Ten Thousand Year Calendar and the Compendium 2nd Edition's 11pm chart. 23:00–23:59 is the Late Rat hour: today's day, with the next day's Zi stem. This also changes the Day Master for births from 23:00 to 23:59. Hour pickers list the two Rat hours separately. The Warcraft book's charts use today's own Zi stem at that hour; `lateZi: false` gives that reading.

### 9.31 — Zhi Run repeats from the Ten Thousand Year Calendar

`LEAP_BLOCKS` in `systems.js` holds the 37 repeated 芒种 and 大雪 blocks from 1947 to 2049 in Joey Yap's calendar. The old nine-day rule matched 85.4% of the calendar's 7,286 yuan entries from 1945 to 2051, because the calendar sometimes repeats at seven or eight days. The table matches all but one. Dates outside those years still use the rule.

### 9.31 — Warcraft

`www/js/warcraft.js` and the Consult tab read an hour plate through Sun Tzu's 13 chapters, following Joey Yap's Qi Men Dun Jia Sun Tzu Warcraft: the 7 Criteria, Host and Guest, resources, deception, the Nine Dun, hazards and the battleground map. The book gives the method but no scoring, so the leans and the verdict are QiPath's own.

### 9.31 — Useful Gods from Forecasting Methods

Forecast now follows Joey Yap's two Forecasting Methods books where they have a matching section: lost objects read Six Harmony, marriage reads 乙 and 庚, promotion and job offers read the Open Door against the asker, and wealth reads 戊 against the Life Door. Lost people and objects turn the doors around. `QPSystems.forecastRules` takes a context with the structures, year stem and hour stem. Restructuring, logistics and budget have no matching section and stay as QiPath's own choices.

### 9.31 — Stem rules and over-frequent structures

Eight stem rules that were not in the compendium, or repeated another rule, are gone, and so are QiPath's own signals that hold on 70% or more of plates. 六仪入墓 now uses each stem's grave from the twelve-phase table and needs that branch in the date. 门入墓 now covers all eight doors. Forecast counts only the structures on the palaces it reads, because a whole-plate count cancels out, and reads door 伏吟 and 反吟 once for the plate. A door 反吟 plate always reads Unfavourable. The plate badge counts only rated structures.

### 9.31 — Forecasting rules from the compendium

`QPSystems.forecastRules(chart, topic, seats, hourBranch)` holds the Forecast panels from the door, star and deity pages, for marriage, career, wealth, deals, health, travel, exams and disputes. Forecast now reads the door on each symbol, with a stronger weight on the main one, and `DOOR_TOPIC` holds the doors the book turns around by topic. A star is read by its seasonal strength, and stems and deities by their own element. The 年命 method now finds the birth-year stem on the heaven plate. On Yang plates Grappling Hook and Red Phoenix stand in for White Tiger and Black Tortoise. The point values are QiPath's own. Health readings in Forecast and Oracle carry `QPSystems.HEALTH_CARE`, and the Oracle does not suggest waiting for a better moment on health. The AI prompts for Forecast get the same instruction.

### 9.31 — Stem pairs from the 十干剋應 tables

`www/js/structures.js` now holds the compendium's 100-pair tables (p.279-280), read through `QPData.stemCombo(heaven, earth)` and shown on each palace card. The 26 older pair rules take their name and rating from the tables, with source `stem_table`. Moderate pairs count as `special`. The other pairs are lookup only, so a palace does not always carry a structure.

### 9.31 — Nobles in their graves

`QPSystems.nobleGrave(stem, palace)` holds the 三奇入墓 table. The structure appears somewhere on most plates, so Forecast and Oracle only warn about a Noble the reading depends on: a symbol for the question, the asker's Day Stem or the matter's Hour Stem. Each Noble costs 1 point in Forecast and 0.5 in Oracle, once per reading; these are QiPath's own weights.

### 9.31 — Five Disharmony Hour warnings

`QPSystems.disharmony(dayStem, hourStem)` holds the 五不遇时 rule. The book gives it only minor weight in forecasting and places it mainly in date selection, so Forecast, Oracle and Tactical posture warn without changing their scores. The tools that suggest a time leave these hours out: ritual windows, super-windows, the structure scan, risk windows, the Jiazi hour pick, romance times and the Oracle's "better moment". The formation search still lists them.

### 9.31 — Door strength

`QPSystems.doorSeason` gives each door its eight-state season from the compendium's table, so `gateStrength` is now seasonal. `gatePalace` holds 门迫, 宫迫, 和, 义 or 比和. In `palaceQuality`, compelling now mutes a door in either direction, so a compelled bad door does less harm, as the book says. 门迫格, 宫迫格 and 门宫和义 no longer also count in the structure net. The factors in `doorForce` are QiPath's own weighting.

### 9.31 — Star strength, Host and Guest

`QPSystems.starSeason` rates the nine stars by solar month from the compendium's 九星四時旺相休囚 table, so `starStrength` no longer depends on the palace. The old star and palace relation is now `starPalace`. Each palace also has `hostGuest` (heaven plate star as Guest, the palace's native star as Host), and `hostGuestRead(chart, useHour)` gives the plate's read from the chief star and the Yin or Yang hour. Tactical posture now leads with this, and the mansions are shown as background. `palaceQuality` adds the star's season at a weight of 0.3 per rank, which is QiPath's own weighting.

### 9.31 — Structures rebuilt from the compendium (`www/js/structures.js`)

Section H's tables are now data rows (heaven stem, earth stem, door, deity, palace), and all 20 structures marked on the 22 Oct 2024 and 4 Feb 2025 reference charts are detected. Lodged stems count, and each pillar's 甲 reads as its 六儀. Older checks with no table in the compendium are kept as `signal` entries in the `special` category, so they no longer count as auspicious or hostile. `QPData.NOT_DETECTED` lists entries that have no usable rule. After changing rules, run `node tools/measure-formations.js` to refresh the rarity tables.

### 9.31 — Door names

景门 is always the Scenery Door and 惊门 the Fear Door, in the data and in AI readings. Both romanise as "Jing", so that spelling is not used for either door.

### 9.31 — Forecast palace search and structure names

`findPalace` reads stems from the heaven plate only, and 甲 resolves to the 六儀 that hides it, so the Day and Hour Stem seats are correct. 辛加乙 is now 白虎猖狂 (the older deity-and-door check is 白虎凶门, and the snake-and-Fire-star check is 腾蛇火星), 丁加癸 is 朱雀投江 and 癸加丁 is 腾蛇妖娇, as in the compendium.

### 9.31 — Direction in activations

Seated manifestation places the auspicious palace behind you (`manifestPlan`, `structureGoodFor`). The 7-star mat walk moves towards the palace. Task advice such as San Cai and the Now tab still gives a direction to face.

### 9.31 — Planets on the plate, and 7 Stars (`www/js/tianwen.js`, `QPTianwen`)

`overlay` maps true longitude to a branch (the classical twelve palaces: 子 is 300° to 330°, 戌 is 0° to 30°) and on to a Lo Shu palace, then rates each planet against the plate. `superWindows` scans for super-structures. Consult › 7 Stars has seven stages with an `audit` and a multi-year `horizon`, and `ritualWindows` finds clean hours for a 7-step walk, including an inward-looking Sage Path goal, with an AI-written, editable intention script (`QPAI.writeWalkScript`): 反吟 is always rejected, fast goals reject 伏吟, and consolidation accepts a stem and star 伏吟 with a warning when the palace holds a Noble or 戊 (Doors 伏吟 stays rejected). All of this follows the user's method notes and does not change other scores.

### 9.31 — The 28 constellations (`www/js/xiu.js`, `QPXiu`)

Day mansion from the 28-day cycle, hour mansion from 七元禽星, the classical 古度 widths laid on the luo pan with 虛 at due north, and the current sky from each mansion's 距星. Used in Qimen charts, Plan a task (the mansion's 宜/忌 lists, and hour mansions for timing), Feng Shui facing (`facing`, `sky`), birth profiles (`profile`), tactical posture (`posture`) and a Dipper route across the plate (`sevenStars`). The harmony, posture and profile readings are QiPath's own synthesis.

### 9.31 — Solar terms from the Swiss Ephemeris, true solar time, birth time zone, planets

- **Solar terms:** `tools/build-ephemeris.py` generates `www/js/ephem-terms.js` from the Swiss Ephemeris (via `pyswisseph`, Moshier mode). `QPAstro.termsForYear` reads it for 1890 to 2110; the older formula covers dates beyond that. `tools/verify-terms.py` checks the table against other sources.
- **True solar time:** Profile › Qimen charts, off by default. `QPCore.setTrueSolar(lon)` moves the day and hour pillars to local apparent solar time; year, month and term follow the actual moment.
- **Birth time zone:** `birth.zone` holds a named zone, read through `Intl` with its history, and `birth.lon` optionally applies true solar time to the birth chart. `QPCore.birthPillars(b, mins)` builds birth pillars.
- **Planets:** `www/js/ephem-planets.js` (1900 to 2100, loaded when needed) and `QPEphem.positions(jd)` show true longitudes on the Qimen chart. They are display only.
- **Licence:** the Swiss Ephemeris is AGPL or commercial. The app ships generated tables, not its code; check the licence before distributing.

### 9.31 — QiMen Oracle (Consult › Oracle)

`QPOracle.cast(user, topic, when)` answers one question on health, career, business or relationships: what is happening, why, and what to do, plus a better moment in the next 24 hours if there is one.
It reads `QPSystems.flyingQimen(p)`, the Flying Palace plate (飛宮): nine doors and nine deities moved through all nine palaces in Lo Shu order, forwards in Yang dun and backwards in Yin dun. No AI key is needed.

### 9.31 — Nayin assessment (Chart › Bazi)

`QPBazi.nayinAssessment(user, today)`: a macro-diagnostic kept apart from Day Master strength and the Ten Gods, which neither read it nor feed it. It covers structural harmony from Year to Hour, constitutional resilience and ten-year phases. The "Refines you" exceptions are labelled unverified, because 三命通會 論納音取象 does not state the rule, but they still count in the support and resilience results. The Year Nayin is the life sound (年命) for background, structure and phases; the Day Nayin is the self sound for temperament. `nayinMatch` compares both between two people on the Together screen, outside the compatibility score. The other pillars and every luck pillar are read against it by
the five-element cycle, with the traditional exceptions where control refines rather than harms. Also in the AI reading and the planner's birth chart page.

### 9.31 — Luck pillar start age fixed

`luckPillars` counted days to the nearest solar term of any kind. It now counts to the 節 that opens a solar month, as the rule requires, which
moves every start age. Checked against reference charts for two birth dates (start ages 8 and 0).

### 9.31 — Monthly report (Consult › Monthly)

One solar month in `www/js/monthly.js` (`QPMonthly`): an overview, seven themes each with a level from -100 to +100, advice chosen by the
ten god the month brings, a score for every day with the best and hardest days, plus money and reset days. It shares the planner's plates and PDF pages.

### 9.31 — Annual planner (Consult › Planner)

Twelve solar months from a chosen start, on screen and as an A4 PDF. `www/js/planner.js` (`QPPlanner`):

- `build(user, start)`: birth chart, Qimen birth plate, year plates, and for each month the plate, your position, directions,
  how the month pillar meets the birth chart, twelve life areas and the best days.
- A month's score is 0–100 with 50 neutral: each life area averages `QPBazi.areasMonth` (month pillar) and
  `QPQimen.areasOnPlate` (month plate), and the month averages the twelve areas. The scale is QiPath's own.
- `toPdf(plan)`: pages are drawn on a canvas and stored as JPEGs in a small hand-written PDF, so Chinese text needs no
  embedded font. The app saves through `@capacitor/filesystem` (cache) and `@capacitor/share`; a browser downloads the file.

### 9.31 — Year and month plate rule (Profile › Qimen charts)

Default `longRule: 'yearly'`: the year plate is 阴1 in 1864 and one ju lower each year; month plates by 符头 year are
子午卯酉 1, 寅申巳亥 4, 辰戌丑未 7. `'era'` keeps the earlier rule (year 1/4/7 by 60-year era; month 1/7/4). Checked against
reference year plates for 2023, 2025 and 2027 and reference month plates from Nov 2022 to Oct 2023 (寅申巳亥) and Dec 2024 to
Oct 2027 (辰戌丑未). No reference has covered 子午卯酉 months; 阴1 completes the 1, 4, 7 sequence.

### 9.31 — Twelve life areas in plain English, across Bazi, Zi Wei and Qimen Destiny

Career, Education, Relationship with spouse, Relatives, Children, Colleagues and bosses, Marriage, Health, Finance
(cash flow), Wealth (assets), Legal matters and Travel — each rated Strong / Steady / Weak (score −3..+3), with what it
means in plain words, what to do, and the chart signals under *Technical detail*. The areas and the advice for each
level (worded for a year, or for a lifelong pattern on birth charts) are shared (`QPBazi.AREAS`, `areaResults`);
each system supplies its own signals:

| Screen | Function | Signals |
|---|---|---|
| Chart › Forecast (any year) | `QPBazi.areasYear(user, a)` | the year's stem and main hidden ten gods, Four Harms by pillar, Noble People, 文昌, Peach Blossom, Sky Horse, 紅鸞/天喜, 財庫; plus the best months for each area |
| Chart › Elements | `QPBazi.areasNatal(user)` | ten-god element shares and Day Master strength, the spouse and children stars, natal clashes by pillar, 傷官見官, 財多身弱, 財庫, stars |
| Chart › Relations | `QPBazi.areasRelations(user)` | each clash, punishment, harm, destruction or union, by the areas its pillars govern; what the luck pillar and coming years set off |
| Chart › Together | `QPBazi.areasTogether(user, other)` | the elements the partner brings to each area of yours, spouse and year branches, spouse star, 紅鸞/天喜, Sky Horse |
| Chart › Zi Wei (birth board, flow year) | `QPFib.zwdsAreasNatal`, `zwdsAreasYear` | the area's palace(s), scored by `zwdsPeriod` and scaled to the 30th/70th percentile of 3,600 palaces; 化忌 and 擎羊/陀罗/天刑 in 官禄/父母 for legal. The flow year now has all twelve palaces. |
| Chart › Qimen Destiny (birth chart, year plate) | `QPQimen.areasDestiny`, `areasYearPlate` | each area's 用神 (开门/值符, 景门/丁/天辅, 乙/庚, 六合, the person's year/month/hour stems, 天心 against 天芮, 生门/戊/天任, 惊门/勾陈/朱雀/庚, Sky Horse/九天) against the person's seat, palace quality and void |

The AI readings of all eight screens carry the computed areas and return a `lifeAreas` list (outlook and advice per area),
shown as *Life areas*; readings saved before stay valid.

### 9.31 — Qimen ju by 置闰 (Zhi Run), hour void, Formations screen, detector fixes

Checked against a reference chart (2026-11-01 15:01, 阴遁6局, Zhi Run): the app had used only 拆补, which gives
阴遁5局 there because 己卯 starts an upper yuan six days before 立冬. With the ju corrected every outer palace — heaven
and earth stems (己 lodged with 天芮 and in 坤), stars, doors and deities — matched the reference.

- **置闰 is now the default** (`systems.js`, `zhiRun`). The ju runs in 15-day blocks from each upper-yuan 符头
  (甲子 己卯 甲午 己酉); blocks take the 24 terms in sequence, anchored on the latest 正授 block (a 符头 on its term's
  day); when 超神 passes nine days at 芒种 or 大雪 that term repeats (闰). Checked 2018–2035: no break in the term
  sequence, 闰 at 2019 芒种 and 大雪 2021, 2024, 2027, 2030, 2033. Whether the 闰 needs more than nine days or nine
  or more changes no chart from mid-2019 to mid-2036; the app uses more than nine.
- **Void on hourly plates is the hour's xun** by default (the reference marks 戌亥 on 乾), with the day's xun shown
  alongside. Day, month and year plates keep their own.
- **Five reference charts match palace for palace** (stems, stars, doors, deities, lodged centre stem, chief, envoy,
  void): 2026-11-01 15:01 阴遁6 (超神 into 立冬), 2026-10-31 15:01 阴遁2, 2026-10-07 06:01 阴遁9 (超神 into 寒露),
  2027-12-09 06:01 阴遁1 and 2027-12-12 06:01 阴遁4 (the repeated 大雪, 闰). 拆补 gets the two 超神 charts wrong.
- **腾蛇 spelling.** The plate writes the deity 腾蛇, but six lookups in `qmdj.js` used the variant 螣蛇 and never
  matched: `HOSTILE_DEITY`, the Health and Relationship threat agents, and the Together screen's disruptors. All now
  use 腾蛇. With 腾蛇 counting, Health strain's live threshold moved from 2.3 to 2.5 (30.8% of month and hour plates).
- **Profile › Qimen charts** switches the ju method (置闰 / 拆补) and the void (hour / day) for the device.

#### Consult › Formations (formerly Search)

Pick one or more formations — **Good** (auspicious, the default), Special, Challenging or All — filter by name or
purpose, and scan any date range up to a year. Each formation in the list shows its rarity; each selected one is
explained: what it is, what it favours, how often it occurs (share of hourly plates and about how many waking hours
a month, `QPQimen.formationInfo`), its seasonal strength this month, and how to use it. The scan covers every
double-hour in the range (a year in about 0.4 s), optionally waking hours only, and lists results strongest first —
ranked over the whole range, top 200 shown — or by date. Strength is the palace quality plus the formation's rarity
weight. Each result opens the palace, the full plate, a save, an AI reading and *Use this window for a manifestation*.

**Formation detector fixes** (`qpdata.js`, `systems.js`), found checking the 2027-12-09 and 2027-12-12 references:
- 门伏吟 and 星伏吟 compared elements with the palace instead of the home palace (开门 in 兑 7 was flagged though
  its home is 乾 6). They now use the home palaces; 门反吟 and 星反吟 are added. The plate-wide 伏吟格 and 反吟格
  now fire (`meta.fuYin` / `meta.fanYin`, from the heaven plate's shift). 2027-12-12 now reads 伏吟格 + 门反吟 and
  2027-12-09 门伏吟, as the reference shows.
- The chart now gives each deity its element (神门相生, 神煞相克), each stem its yin/yang, and the day and hour
  stems their element (时墓); 阴阳倒 accepts 阴遁/阳遁.
- `FORMATION_FREQ` (per palace) and the new `FORMATION_HOURLY` (per plate) were re-measured over 2,880 plates.
  Still never seen: 龙吟虎啸 and 五行缺 (they count palace elements, which never change), 伏断格 (asks one stem to
  differ from itself in yin/yang) and 三奇贵禄 (needs all three Wonders well placed at once). Chart
  screens show the method, the term the ju was taken from with its 超神/接气 days, and both voids.

### 9.30 — Daily Qimen structures: scan, digest, email and manifestation links

**Consult › Structures** scans every double-hour plate for the next 60 days (about 720 plates, roughly 0.15 s)
with `QPQimen.structureScan(from, days, fav)` and lists the strongest palace structures: today's, then the best
of the two months, at most two a day, waking hours (07:00–00:59) only. A palace is a structure when it is not
void and holds a rare auspicious formation, or one of the Three Wonders (乙丙丁) over an auspicious door. Its score
is the palace quality (door and its strength, star, deity, void, formations), the heaven stem's role, the person's
favourable elements, and each formation weighted by **rarity**: the common ones (星门相生, 吉门吉格, 三合格,
吉门合吉星, 门生宫, 直使相生 — each in 16–32% of palaces, measured over 1,440 plates) count for nothing, the
rare named ones (玉女守门, 青龙返首, 飞鸟跌穴, the 遁 formations) most. Each card says in plain words what the
structure is good for, lists the formations, door, deity, stems and star, and shows the hour's chart as a 3×3 grid.

- **Manifestation script, customised.** *Open the manifestation script* sets Consult › Manifest to that hour and
  palace. `manifestPlan` now returns `activations` — the three rarest formations, the heaven and earth stems, the
  door, deity, star and the palace element, each with what it means and how to activate it — shown as
  *Activate the strengths*; the script itself names the formations and the stem's role.
- **Daily notification.** Profile › Daily structures schedules a 06:00 notification for each of the next 60 days
  naming that day's strongest structure (`@capacitor/local-notifications` 6.1.3, ids 6000–6059, rescheduled each
  time the app opens). Tapping it opens Consult › Structures.
- **Deep links.** `qipath://structures` and `qipath://manifest?d=YYYY-MM-DD&h=HH&p=N&f=formationId`
  (`@capacitor/app` 6.0.3; intent filter in `AndroidManifest.xml`). A link that arrives before sign-in is applied
  after the PIN.

#### Setting up the 06:00 email

`.github/workflows/qimen-digest.yml` runs `tools/qimen-digest.js` at 22:00 UTC (06:00 SGT) with `TZ=Asia/Singapore`
and sends through Gmail. In the GitHub repository:

1. **Gmail app password.** Turn on 2-Step Verification for the sending Gmail account, then create an app password
   (Google Account › Security › App passwords). Never use the account password.
2. **Secrets** (Settings › Secrets and variables › Actions): `QP_SMTP_USER` (the sending Gmail address),
   `QP_SMTP_PASS` (the app password), `QP_MAIL_TO` (where the digest goes). Optional: `QP_BIRTH` as
   `1972-08-13 02:15 M` to weight palaces by that person's favourable elements, and `QP_LINK_BASE` (step 3).
3. **Links into the app.** Email apps will not open `qipath://` links, so the buttons go through
   `docs/open/index.html`. Turn on GitHub Pages (Settings › Pages › Deploy from branch › `main`, folder `/docs`).
   The workflow links to `https://<user>.github.io/<repo>/open/` by default; set `QP_LINK_BASE` only to use
   another address.
4. **Test it.** Actions › *Daily Qimen structures email* › *Run workflow*. Tick *preview* to download the email
   instead of sending it. To preview locally without sending:
   `DRY_RUN=1 node tools/qimen-digest.js` writes `qimen-digest.html`.

### 9.30 — Chart › Together: two charts read side by side (合婚)

A new **Together** tab under Chart compares the signed-in person with someone else and says, in plain
words, how to strengthen the relationship. `QPBazi.compatibility(a, b, opts)` in `bazi.js` reads:

| Finding | From |
|---|---|
| Your core natures | the two Day Masters: 天干五合, 天干相冲, same element, one feeding or controlling the other |
| What each brings the other | each chart's element shares against the other's favourable and unfavourable elements (用神) |
| Living together / day to day | the two day branches (spouse palace): 六合, 三合, 沖, 害, 刑, 破 |
| Families and friends | the two year branches |
| How you see each other | each Day Master as a ten god to the other |
| Attraction (partners) | Peach Blossom (桃花) across the charts, 紅鸞/天喜, and the classical spouse star |
| Intimacy (partners, opt-in) | Fire/Water balance, the spouse palaces, and each person's way of feeling close from their strongest element |
| The year together | both annual forecasts month by month: best three together, two to take care, home-friction and romance months |

Each finding carries *What to do*; the cautions and strongest positives become **Ways to strengthen the
relationship**. The overall band is *Naturally supportive*, *Good, with some effort* or *Needs deliberate
care* — never a verdict that a match will fail.

**Attraction, desire and intimacy (partners).** Each is rated *Strong*, *Steady* or *Weak* from two parts: the
level the birth charts fix (`compatibility().natal`, −2..+2 — attraction markers, Fire and Peach Blossom, the spouse
palaces, Water and the solitary stars) and this month's Qimen plate. `QPQimen.romancePlate(a, b, type, when)` reads
both Day Stem seats and the relationship symbols — 六合 union, 乙/庚 woman and man, 丁 Jade Maiden, 丙 and 景门
passion, 休门 ease — against the disruptors 玄武, 螣蛇, 白虎, 惊门 and void palaces. A *Weak* rating comes with
numbered counter-measures; every rating shows the reasons from both parts.

- **Desire and intimacy in detail.** `intimacyProfile(x)` in `bazi.js` reads, for each person: level of desire
  (Fire share, Peach Blossom, the output gods 食神/伤官, and Day Master strength for stamina), who initiates (yang
  Day Master leads, yin responds), pace and build-up, what arouses and what cools them, touch and setting (from the
  strongest element), best hours (the favourable elements' double-hours; late night dropped for a weak Day Master)
  and temperament (the most frequent ten god). `compatibility().desire` sets the two side by side — matching or
  different desire, who initiates, pace, setting the scene, shared hours — and the screen adds a plan for the
  strongest desire time from the Qimen scan. Frank and specific, never graphic.
- **Sexual attraction and compatibility (9.31; partners, both 18 or over by birth date).** `sexualProfile(x)` in
  `bazi.js` gives each adult's libido, sexual style, what turns them on and off, foreplay needs (strongest element),
  whether they lead or follow in bed (yang Day Master and 比劫/伤官 lead; 印/官 follow), how openly they talk about
  sex (食伤 vs 官印), 七杀 intensity, Peach Blossom magnetism, stamina and best hours. `compatibility().sexual`
  rates sexual chemistry (attraction markers, spouse palaces, Fire) and sets libido, leading, style and talking
  about sex side by side, with counter-measures when chemistry or libido needs work and the strongest desire time
  from the Qimen scan. Frank about sex, never a description of acts or anatomy; the AI reading follows the same rule.
- **Qimen remedies.** The plate names the direction to activate (the strongest of 六合, 丁, 休门, 景门 that is neither
  void nor hostile) and, from its element, the objects, colours, scents and words that strengthen it
  (`QPQimen.ELEMENT_REMEDY`); the element that controls it, and its words, weaken it. When the two seats control each
  other, the bridging element (通關) is named; directions holding 玄武, 白虎, 螣蛇 or 惊门 are to be avoided.
- **Date and time selection.** `QPQimen.romanceWindows(a, b, from, 30)` reads every double-hour plate for the next
  30 days (about 360 plates, under 0.1 s on a desktop), adds the day's branch against both natal day branches
  (clash −2, combination +1, Peach Blossom or 紅鸞/天喜 +1.5) and the hour's, and lists the six strongest and four
  weakest waking double-hours (07:00–00:59), one per day, plus the single best time for each dimension.
- **Profile › Relationship screen.** Two switches per profile: show the Together tab, and include attraction, desire
  and intimacy in partner readings (both on by default; `qipath.tgprefs.<profileId>`).
- **Privacy.** The other person's birth details are stored inside the signed-in profile
  (`qipath.together.<profileId>`), never as a profile of their own. Another profile on the device can be
  copied in only with that profile's PIN.
- **Relationship types.** Partner, family, friend or business; attraction and intimacy appear only for a
  partner, and intimacy only when its toggle is on.
  The relationship can be changed on the person's screen at any time (9.31); for anyone other than a partner the
  screen says why attraction, desire and intimacy are not shown.
- **AI reading.** `QPAI.analyseTogether` (registry key `together`) writes a plain-language reading with
  steps; with intimacy on it covers warmth, closeness and timing in respectful, non-explicit terms.

### 9.29 — Streamed AI calls, phone layout, plain-language annual forecasts

- **AI calls stream.** Gemini (`streamGenerateContent?alt=sse`) and Claude (`stream: true`) send the reply
  as it is written, so a long reading no longer sits silent until the WebView or network drops it. An
  attempt is cut off after 120 s with no data or 5 minutes in all; a dropped connection, a stall or a
  provider overload (5xx/529) is retried once if the first attempt failed within 2.5 minutes. Gemini 2.5
  thinking is capped (Flash 2048, Pro 4096, Flash-Lite off); Claude `max_tokens` rose from 8000 to 16000.
  A WebView without stream support falls back to the blocking request.
- **Phone layout.** Row keys may shrink and wrap (at most 45% of the row); nested tables stack. Below
  520 px the three annual forecasts (`.stack-sm`) stack key over value, left-aligned.
- **Plain language.** Each month in the Bazi and Qimen annual forecasts leads with *In plain words* and
  a *Counter-measures* answer (yes / light / none needed, with everyday steps, directions and the best
  60-JiaZi time); the working sits under *Technical detail*. The Bazi annual page opens with *The year
  at a glance*, and the threat check explains its verdicts. The annual AI prompts carry a plain-language
  rule, and the Bazi one returns a `countermeasures` field.

### 9.28 — 60-JiaZi timing in every counter check, automatically

| Counter check | Timing |
|---|---|
| Consult › Counter (full) | computed with the check, as before |
| Compact checks (3 annual pages, every module page) | filled in automatically after the page draws |
| Monthly Counter lines (3 annual pages) | filled in automatically, month by month |
| AI-only checks (Forecast luck pillars, Qimen Destiny, Ask) | computed when the reading is written, and passed to the AI |

- **The queue.** Timing casts many pilot plates, so the page draws first. A background queue then
  computes one check or month at a time, with a 60 ms pause between jobs, and skips anything that has
  left the page.
- **Measured.** The Bazi annual page drew in about 80 ms. The compact check and all 9 live months had
  their timing about 1.1 s later.
- **Links.** These read "working…" until filled, and can still be tapped.
- **Carried forward.** Computed timing flows into the screen's AI reading (counter text and month
  COUNTER lines) and into saved threat checks.

### 9.27 — Full 60-JiaZi timing in saved threat checks

- **What is saved.** Saving a threat check, from Consult › Counter or any compact check whose timing
  was opened, now stores the structured timing for each threat (`jiaziData`). That covers the defect
  and why, the mechanism, the target palace and branches, the day branches and the hour intent, and
  for every day its pillar, mechanism, best hour, reasons, flags and verified status.
- **How it shows.** The record viewer renders it the same way as the live page, rather than as the
  one-line summary stored before.
- **Older records.** Records saved before this keep their one-line "60-JiaZi timing" row.

### 9.26 — 60-JiaZi timing in the annual threat check

- **Where.** The compact Threat check on the three annual forecast pages gains a "60-JiaZi timing for
  these threats (next 30 days)" link when any threat is live. So does the Counter check that follows
  each module's AI reading.
- **What it shows.** For each live threat: the defect, the filling, combining or clashing days over the
  next 30 days from the check's moment, the best 五鼠遁 hour of each day, and the verification flags.
  This is the same engine as Consult › Counter.
- **On demand.** It runs on tap.
- **Carried forward.** Once computed, the timing is attached to the check on the screen:
  - "Save this threat check" then saves it.
  - The screen's AI reading includes it when regenerated, since the counter text now carries a
    60-JIAZI clause per threat.

### 9.25 — 60-JiaZi timing in the monthly counter checks

- **Where.** Every month with a live threat (Confirmed or Flare) in the Bazi, Zi Wei and Qimen annual
  forecasts gets a **"60-JiaZi timing for this month"** link under its Counter line.
- **What it computes**, for each live threat (`QPQimen.monthJiazi`):
  - the defect, read on that month's Qimen plate against the natal Day Stem's seat
  - the mechanism: a filling, combining or clashing day, with hazards contained
  - candidate days inside that month only (its 節 to the next)
  - the best 五鼠遁 hour of each day on pilot plates
  - the same verification as the full check: 刑 and 破 against the natal pillars and the target palace,
    and 主克客 at 开门 or the chief star
- **On demand.** It casts many pilot plates, so it runs on tap rather than at page load. It takes about
  10-60 ms per month in Node.
- **AI reading.** Once computed, the timing is added to that month's COUNTER line in the year's AI
  prompt (`threatMonthTextFull`), so regenerating the annual reading includes the verified execution
  days.

### 9.24 — 60-JiaZi timing of the counter-strategy (Consult › Counter)

Each live threat in the full counter check now gets a **60-JiaZi timing 甲子擇時** plan in four
steps.

1. **Target defect, at the threat symbol's palace on the active plate:**
   - **Emptiness:** the palace is void. Calls for a **filling day**, whose branch is the void branch.
   - **Conflict:** the palace presses on your seat, or 庚 or a hostile deity sits there. Calls for a
     **combining day**: 六合 or 三合 with the palace branch (貪合忘沖).
   - **Stagnation:** the stem there is in its grave (入墓, storage 未戌丑辰), or 死门 or 杜门
     locks a resource. Calls for a **clashing day** (沖).
   - **Hazards** (惊门, 天芮, 伤门) are never filled or clashed open. A void or entombed hazard
     is contained, and only an aggressive hazard is bound with a combining day.
2. **Days.** The next 30 days are scanned for day branches that perform the mechanism. Each listed day
   names the branch it acts on, for example "the 子 day three-combines (三合) with 辰".
3. **Hours.** All twelve hours of each candidate day, with stems by 五鼠遁 from the calendar, are cast
   as pilot plates. Each hour scores for:
   - the threat's intended stem in the hour: 戊 capital, 丁 strategy and documents, 乙 harmony and
     healing, 丙 momentum
   - that stem, or 杜门 or 六合 (Conflict), or 开门, 生门 or 休门 (other defects), arriving in the
     target palace
   - the strength of your seat
4. **Verification.** A day is flagged if its branch punishes (刑) or destroys (破) a natal branch or the
   target palace's branch. A filling day's self-punishment is exempt, since it is the void's own branch
   by design. An hour is flagged if 开门 or the chief star is controlled by its palace (主克客). Verified
   days are listed first. If none passes every check, the page says so and shows the best flagged ones.

The timing appears on each threat card. It is passed to the AI counter-measure plan, whose "timing"
section now leads with it (stamp moved to .jz), and it is saved in Threat check records. It is opt-in
(`jiazi: true`), so the compact summaries elsewhere stay fast. The full check, with 30 days of pilot
plates, takes about 1.5 s in the browser.

### 9.23 — Counter checks in every reading module

Every module that reads the person or a moment now carries the counter check.

**A block after the AI reading, which the AI reading also receives:**

| Screen | Moment tested | Focus |
|---|---|---|
| Almanac › Day | the selected day, at this hour | — |
| Chart › Elements | this double-hour | — |
| Chart › Relations | this double-hour | relationship, legal |
| Chart › Zi Wei (reading and forecast) | this double-hour | — |
| Chart › Feng Shui and plan audit | this double-hour | upheaval, health, financial |
| Consult › Search | the found structure's hour | — |
| Consult › Manifest | the manifestation window | — |
| Consult › Plan a task | the chosen day at midday | from the activity |
| Consult › Strategy | the plate computed | — |

**AI reading only.** These pages already show the check in their annual blocks, so only the AI reading
gains it:
- Chart › Forecast (luck pillars)
- Chart › Qimen Destiny
- Chart › Ask, focused by the words of the question

**Already covered:**
- Chart › Bazi, San Cai, Consult › Forecast, Consult › Qimen and Yijing (since 9.22)
- the three annual forecasts and their months, and Consult › Counter itself

**Not applicable:** Numbers (draw statistics), Learn and Profile do not read a person or a moment.

The cache stamps of the affected readings gained ".ct", so earlier readings stay stored as earlier
versions.

### 9.22 — Counter checks across the modules

A **Counter check 反制** block now follows the AI reading in five more places. Each tests the year's
threats (Bazi, Zi Wei and the Qimen year plate) on the Qimen plate of the moment that screen is about:

| Screen | Moment | Focus |
|---|---|---|
| Chart › Bazi | this double-hour | — |
| Consult › San Cai (full mandate) | the chosen execution window | from the goal |
| Consult › Forecast | the cast | from the matter type and the question |
| Consult › Qimen (cast chart) | the cast | — |
| Consult › Yijing | the cast | from the question |

**Focus.** Threats the matter bears on are marked "this matter" and listed first.
- The goal or matter type maps to threats: wealth → financial, career → friction, dispute → legal,
  marriage → relationship, travel → upheaval, and so on.
- Keywords in the question add to the focus: money, court, boss, health, partner, move and similar words.

**The module's AI reading** gets the check through `QPAI.withCounter`. It is placed before the field
list, with an instruction to fold the counter-measure into the advice wherever a threat bears on the
reading. The cache stamps of these readings gained ".ct", so earlier readings stay stored as
earlier versions.

**Each block** offers "Open the full check" (Consult › Counter, with the AI counter-measure plan) and
"Save this threat check".

The Counter tab, the annual pages and their months already had the check. Zi Wei and Qimen Destiny
carry it in their annual blocks.

### 9.21 — Counter checks month by month, and recalibrated threat detection

- **Monthly counter check.** Each month's row in the Bazi, Zi Wei and Qimen annual forecasts now ends
  with a **Counter** line. It shows the year's threats tested on that month's Qimen plate against your
  natal Day Stem: Confirmed (flagged by the year and live that month) or Flare (live that month only),
  with the symbol's direction and whether it presses on you. It also gives that month's Hide Door and
  the direction to work from, or "clear".
- **Zi Wei lunar months** take the solar month (立春-based) that contains their middle.
- **AI readings.** All three annual AI readings get the counter line for every month, and are told to
  name the counter-measure for live months. Their stamps moved on (Bazi v3, Qimen v2, Zi Wei v3).
- **Recalibration.** Hazard symbols (惊门, 天芮, 伤门) always mark their own palace as bad, so a
  palace-quality score called them "live" almost everywhere. A hazard is now scored by:
  - its strength in the palace (旺相 vs 休囚)
  - the hostile company it keeps
  - hostile structures there
  - whether it presses on you
  - whether it is void, which weakens it

  "Live" is now set per threat at about its 70th percentile over month and hour plates (2018-2033,
  several charts). Live rates are now 23-38% of months per threat, where before they ranged from 15%
  to 57% with health live in most months. This also applies to Consult › Counter and the annual
  threat summaries.

### 9.20 — Threat check on the annual forecast pages

All three annual forecasts (Chart › Forecast, Zi Wei and Qimen Destiny) now end with a compact
**Threat check 反制** for the selected year. It is tested against the plate of the current double-hour.

- **Each threat** shows its verdict and severity, the symbol's position on the board, the override, the
  element remedy and the next window to act.
- **Counter-measures.** When any threat is live, it adds the Hide Door, the directions to work from and
  the directions to avoid.
- **"Open the full check"** goes to Consult › Counter with the year filled in. That page adds the AI
  counter-measure plan and lets you choose a date and hour in that year.
- **"Save this threat check"** saves it as a Threat check record.
- **Shared code.** The record builder is shared with Consult › Counter, so saves from either place
  match.

### 9.19 — Counter: Qimen annual threats, and saving

- **The Qimen year plate is a third source.** Each threat's symbol is located on the year plate and
  tested against the natal Day Stem's seat, the same way as on the active plate. If it is live there
  (manifestation index 1.5 or more), half the index is added to the threat's severity, capped at 1.5.
- **The year seat counts too.** Its own door and deity add 0.75 to their classical threat:
  - doors: 惊门 → legal, 死门 → health, 伤门 → upheaval
  - deities: 玄武 → financial, 勾陈 and 朱雀 → legal, 白虎 → health, 螣蛇 → relationship
- **The AI plan names all three sources** and their annual verdicts.
- **Save this threat check.** A new record type, Threat check 反制, stores:
  - the active plate and your seat
  - the Hide Door and the directions to work from and avoid
  - every threat with its verdict, severity, evidence, board position, override, remedy and windows
  - the AI plan, if one is written before or after saving

  It opens in Profile › Saved records.

### 9.18 — Consult › Counter: annual threats onto the active Qimen plate

A new **Counter** tab connects the annual forecasts to the live board in four steps.

1. **Vulnerabilities (macro).** The annual Bazi and Zi Wei forecasts are scanned for six threats, each
   with a severity and its evidence:
   - **Financial drain:** Bazi wealth score, Rob Wealth (劫財), Zi Wei flow 财帛, 化忌 in 财帛.
   - **Legal exposure:** unsoftened punishments, 刑 or 破太歲, Hurting Officer, 化忌 in 交友 or 迁移.
   - **Executive friction:** Bazi career, Hurting Officer, harms on the Month pillar, Zi Wei 官禄.
   - **Health strain:** Bazi health, Zi Wei 疾厄.
   - **Relationship rupture:** Bazi relationships, Zi Wei 夫妻.
   - **Upheaval:** 沖太歲, a Day-pillar clash, Sky Horse, Zi Wei 迁移.
2. **Manifestation (micro).** Each threat is translated into its Qimen symbols and located on the
   active hour plate:
   - **Resources:** 生门 and 戊 (money), 开门 and the chief star (career), 六合 (relationships).
   - **Hazards:** 惊门, 景门 and 丁 (legal), 天芮 (health), 伤门 (upheaval).

   A manifestation index comes from the palace quality, hostile agents there (白虎 玄武 勾陈 螣蛇 朱雀,
   hostile doors, 庚, void) and whether the palace controls the asker's palace.
3. **Mismatch test and override:**
   - Annual threat and live on the board: **Confirmed**, so defend.
   - Annual threat, not live: **Latent**, so seize the window.
   - Board-only: **Flare**, so wait it out.
   - Neither: **Clear**, so proceed.
4. **Counter-measures:**
   - **Hide Door (杜门):** its position, and whether it is compromised by void, a hostile deity or 庚.
   - **Directions:** where to work from and what to avoid.
   - **Element remedy:** a bridging element (通關) when a palace presses on the asker; otherwise a hazard is
     drained or controlled and a resource is supported, preferring the person's favourable elements.
   - **Windows:** the next 3, 5 or 7 days are scanned two-hourly. A resource window is when the symbol
     is filled and strong; a hazard window is when it is contained (void or not pressing). A void
     resource marks stagnation, broken when the void fills.

The AI counter-measure plan uses the risk-assessor persona. It can be refined as "Consult · Counter
(threat check)" in Profile › AI prompts, and it is kept on the device like other readings.

### 9.17 — Qimen months in the Bazi annual forecast

The Bazi annual forecast (Chart › Forecast) now reads each month in both systems.

- **Side by side.** Each solar month shows the Bazi reading and the Qimen month plate together: where
  your natal Day Stem sits that month (direction, door, star, deity) and its palace score. Both series
  start at 立春 and are matched month by month on the month pillar.
- **Agreement flag.** Each month is marked:
  - "both favour": both scores +1 or more
  - "both caution": both -1 or less
  - "they disagree": one +1 or more, the other -1 or less
  - "mixed": anything else
- **Qimen year plate row.** The summary gains a row with your seat, the verdict and the best directions
  and directions to avoid.
- **AI reading.** The Bazi annual AI reading gets both series. It is told to call months firmly where
  the systems agree, to explain what each is saying where they disagree, and to name the Qimen
  direction for each month it recommends. Its stamp moved to v2.
- **Saved records** include the Qimen month and agreement for each month, and the Qimen year plate.
- **No built-in lean.** Over 5 charts × 25 years, Qimen month scores average -0.6 and Bazi +0.5, with
  similar spreads, so neither system leans one way by design.

### 9.16 — Zi Wei monthly forecast by 斗君

The Zi Wei annual forecast now reads every lunar month of the year (流月).

- **斗君.** Start at the year's branch as lunar month 1, count back to the birth lunar month, then
  count forward to the birth hour. That palace is lunar month 1, and each later month moves one palace
  clockwise. A leap month shares the palace and stem of the month before.
- **Each month shows:**
  - its dates (lunar months from the app's astronomical calendar)
  - its pillar (五虎遁 from the year stem) and palace
  - the natal palace and stars it lands on
  - the 化禄 and 化忌 of the month stem
  - a score: 0.618 × the month palace (三方四正 with the month's 四化) + 0.382 × the flow-year Life palace
  - "best" (top three) and "hardest" (bottom two) marks
- **AI reading.** The Zi Wei annual AI reading now gets the months and times its advice by them. Its
  stamp moved to v2, so a reading written without months stays under the old stamp and a fresh one is
  needed.
- **Saved records** include the 斗君 palace and the months.
- **Calendar checks.** Lunar New Year falls on 17 Feb 2026, 6 Feb 2027 and 26 Jan 2028, and 2028 has
  a leap 5th month. The 2026 丙 year opens with 庚寅.

### 9.15 — AI readings kept on the device, with earlier versions

**The problem.** AI readings used to be cached in session storage, which Android clears when it closes
the app. Every reading was lost on restart unless it had been saved to Records, and regenerating
replaced the previous reading.

**What happens now:**
- **Kept on the device.** Every AI reading is stored in the app's on-device storage, per profile,
  reading and stamp. It is shown straight away when the app is reopened, with no AI key and no new
  request needed.
- **Earlier versions kept.** Regenerating adds a new version instead of replacing the old one, and the
  last 5 versions are kept. A bar above each reading shows when it was written, which version it is
  and a picker for earlier versions. An earlier version is marked "kept for reference" and has a link
  back to the latest.
- **Older prompt settings.** A reading written under older prompt settings is still shown, with a
  note suggesting a regenerate. Before, it was hidden.
- **Deep dives too.** Deep-dive threads in Consult › Forecast are also kept on the device.
- **Running out of space.** When storage runs short, the readings written longest ago are removed
  first. Saved Records keep their own copy and are never removed this way.
- **Managing it.** Profile › "AI readings on this device" shows how many readings and versions are
  stored and the space used. A two-tap button deletes them for the current profile.

### 9.14 — Annual forecasts for Zi Wei and Qimen

Both tabs now have an **Annual forecast** block at the bottom, with the same year chips (this year to
nine ahead) and "Other year" box as the Bazi annual forecast.

**Chart › Zi Wei — 流年.**
- **Flow-year palaces:** the flow-year Life palace sits on the year branch, and the other flow palaces
  follow anticlockwise from it: Career 官禄, Wealth 财帛, Spouse 夫妻, Health 疾厄, Travel 迁移,
  Property 田宅 and Wellbeing 福德. Each shows the natal palace it lands on, its stars, and a score
  from its 三方四正 with the year stem's 四化.
- **Year score:** 0.618 × the flow-year Life palace + 0.382 × the 大限 in force.
- **The year's 四化:** each transformation is shown with the natal palace and the flow palace it lands in.
- **No months:** Zi Wei 流月 needs 斗君, so this block gives timing by season and leaves months to Bazi
  and Qimen.

**Chart › Qimen Destiny — 年盘.**
- **Your seat:** where your natal Day Stem sits on the year plate, with its door, star, deity, stems
  and structures, scored for quality. 甲 is read under its xun yi, and the centre stem through 天芮.
- **Quality score:** door +2, 0 or -2, plus door strength; star -1 to +1; deity -1 to +1; void -1.5;
  structures in the palace, net, capped at ±3; +0.5 if the palace element is favourable to you.
- **Directions:** where the year stem sits and how your palace relates to it, and the two best and two
  worst directions for the year.
- **Months:** the twelve month plates, each showing where you sit that month, with the best three and
  hardest two marked.
- **Year score:** 0.618 × your seat + 0.382 × the month average.

**Both:**
- An AI reading for each year, refinable as "Chart · Zi Wei and Qimen (annual)" in Profile › AI prompts.
- "Save this annual forecast" saves the year as an Annual forecast record. An AI reading written
  after saving is attached to it.

### 9.13 — Personalised Bazi annual forecast (Chart › Forecast)

A new **Annual forecast 流年** block sits at the top of Chart › Forecast. Pick this year or any of
the next nine with the chips, or type any year from 1900 to 2200. Each year runs from 立春 to 立春.

**What each year shows:**
- **The year pillar:** nayin, animal, and the ten god of the year stem and of each hidden stem.
- **Luck pillar:** the one in force that year.
- **Score and verdict:** 0.618 × year + 0.382 × luck pillar, as in the Fibonacci timeline.
- **Tai Sui:** 值, 沖, 刑, 破, 害 or 合太歲.
- **Four Harms and combinations:** the Four Harms against each natal pillar, Six Unions, frames the
  year completes, and a year stem that combines with the Day Master.
- **Stars the year branch switches on:** Noble People, Intelligence, Taiji, Peach Blossom, Sky Horse.
- **Areas of life:** career, wealth, relationships, health and study, each scored -3 to +3 with the
  rule behind it, plus the element and organs to look after.
- **Month by month:** the twelve solar months, each from the 節 that opens it, with its ten god and
  score, and the best three and hardest two marked.
- **AI reading:** a personalised year reading (theme, Tai Sui, each area of life, months, key dates,
  do and avoid lists). It can be refined as "Chart · Forecast (annual)" in Profile › AI prompts.
- **Saving:** "Save this annual forecast" stores the year under the new Annual forecast record type.

**Two engine corrections:**
- **Hidden stems (藏干):** three storage branches were wrong. 辰 had 戊乙甲 (now 戊乙癸), 未 had
  己乙甲 (now 己丁乙) and 戌 had 戊丁乙 (now 戊辛丁). This affects element counts, strength,
  roots and ten gods for any chart, luck pillar or year containing 辰, 未 or 戌.
- **Following charts (從格):** favourable elements now go with the dominant element and the element
  that produces it. Before, the code added the element the dominant one produces, which could list one
  element as both favourable and unfavourable. For example, a 從殺 chart showed "stem Wood
  favourable; stem Wood unfavourable". No element can now be on both lists.

### 9.12 — The Four Harms in Bazi (Chart › Relations)

- **Destruction (破) added.** Bazi relations now include all four of the Four Harms (四害): clash
  沖, punishment 刑, destruction 破 and harm 害. The six destruction pairs are 子酉, 午卯,
  巳申, 寅亥, 辰丑 and 戌未. A destruction pair that is also a Six Union (寅亥, 巳申) is
  flagged as a bond that holds on the surface while it weakens underneath.
- **Summary and destruction blocks.** The Relations page opens with a Four Harms summary that counts
  each kind in the natal chart, and gains a Destructions 破 block.
- **Four Harms in your timing.** For the current luck pillar, this year and next year, the page shows
  which of the four each sets off against which natal pillar, and what that pillar governs:
  - Year: family and elders
  - Month: career, parents and the working environment
  - Day: you and your spouse
  - Hour: children, projects and later life
- **Softened clashes.** A clash is marked "softened" when the incoming branch also combines with
  another natal branch (貪合忘沖).
- **AI reading.** The Relations AI reading gains "Destructions" and "The Four Harms in your timing"
  sections, and the Bazi summary given to every reading lists destructions.

### 9.11 — Deep dive saved with the forecast record

- **Saving a cast saves its thread.** "Save to my records" on a forecast now stores the deep-dive
  thread, together with the question type, time frame and options.
- **Follow-ups after saving are added.** Each one is added to the saved record, which shows "Added to
  your saved record". "Clear the deep dive" also clears it from the record.
- **The viewer shows it all.** In Profile › Saved records, a forecast shows the question framing and
  a **Deep dive** section with every follow-up and its answer.
- **Display fix.** The AI-reading section of a record no longer shows the internal notes list as
  "[object Object]".

### 9.10 — Deep dive on the same chart (Consult › Forecast)

Under the AI reading of a cast, **Deep dive on this chart** takes follow-up questions on the same
plate. The chart is not recast.

- **Suggested follow-ups.** They come from the reading's "Ask next" list, then from each deep dive's
  own suggestions. Tap one, or type your own.
- **Finding the subject on the plate.** Each follow-up is read by locating the symbol for its subject:
  - the Day Stem for you, and the Hour Stem for the matter or process
  - the Month Stem for peers and the counterparty, and the Year Stem for authorities
  - 庚 for a husband or rival, and 乙 for a wife
  - 戊 and 生门 for money, and 丁 and 景门 for documents
  - 开门 for the job, 六合 for the deal, 天芮 for illness, and 杜门 for what is hidden
- **Building on what came before.** The first reading and every earlier follow-up go into the prompt,
  so each answer goes a level deeper instead of repeating.
- **What each answer contains:** a short answer, what the chart shows, what to do, what to watch out
  for, the next step, and when to recast.
- **Limit.** One cast takes up to 6 follow-ups, and the sixth closes the session. A follow-up about a
  different matter is told it needs its own cast.
- **Storage.** The thread is kept for the session, and "Clear the deep dive" starts it over. The
  prompt is "Consult · Forecast deep dive" in Profile › AI prompts.

### 9.9 — Question Oracle recommends a reading method

Sharpening a question now also recommends one of the seven reading methods, with a one-line reason.
"Use this question", or an alternative, selects that method together with the question and the
matter type. The Oracle follows this guide:

| Question | Method |
|---|---|
| You and one other thing | Day Stem and Hour Stem (the default) |
| Fits one clean category, e.g. money, job, exam, illness, lost object | Useful God |
| What to do; most development and pathway questions | Doors |
| How a situation stands; most diagnosis questions | Stars |
| Other people's motives, trust, hidden agendas | Deities |
| Asking on someone else's behalf | Birth Year (年命) |
| Broad strategy and general surveys | Chief and Envoy |

### 9.8 — Question Oracle (Consult › Forecast)

The Question Oracle sharpens a question before the hour chart is cast, after the framework in Joey
Yap's "How to Read a QiMen Oracle Chart" session.

**Five question types,** shown as chips under the question box. Tapping one inserts a template:
- **Prediction:** will it happen?
- **Diagnosis:** why is it happening?
- **Pathway:** A or B — what am I not seeing about each? The reading must not choose for the person.
- **Development:** what do I need to know to make it work? This replaces "will I succeed?".
- **General survey:** the overall picture.

**Sharpen with the Question Oracle** (needs an AI key). It rewrites the question as one matter with one
time frame and an end date, plus exactly two options for a choice. It picks the matter type, explains
what it changed, lists up to two missing facts, and offers two alternative ways to ask. Tap "Use this
question" or an alternative to fill the box and set the framing. The matching prompt is
"Consult · Question Oracle" in Profile › AI prompts, and it reads your Qimen Learn notes.

**The forecast reading follows the framing.** The type, time frame and options go into the prompt, and
the reading is told how to answer that type. It now ends with **Ask next** (deeper follow-up questions)
and **When to ask again**.

**Repeat guard.** Casting the same question for the same matter within three days shows a notice to
act on the earlier reading first.

**Cache fix.** Forecast readings are now cached per question. Before this version, two different
questions cast in the same hour for the same matter type shared one cached reading.

### 9.7 — Qimen engine checked against the Comprehensive Qimen Dun Jia Guide

**One correction.** The centre palace (5) now holds only its earth-plate stem. 天禽 and the centre
stem have no place on the outer ring, so both ride with 天芮 (寄坤). The palace where 天芮 lands
shows 天芮 天禽 and both heaven stems. Before this version, the engine also drew 天禽 and a copy of
the centre stem inside palace 5, and did not show 天禽 next to 天芮.

**Confirmed unchanged against the guide:**
- the outer ring order 1→8→3→4→9→2→7→6
- stars and doors always turning clockwise, whatever the dun
- deities starting from the chief star's palace: clockwise in Yang Dun with 勾陈/朱雀, anticlockwise in Yin Dun with 白虎/玄武
- heaven stems following their stars
- the earth plate 戊己庚辛壬癸丁丙乙 laid from the ju palace, forwards in Yang Dun and backwards in Yin Dun
- the day changing at 23:00 (single Zi hour), since changed to midnight with a Late Rat hour
- Five Rats and Five Tigers
- the Guest/Host strength rule

### 9.6 — Learn notes in every reading, and dropped-connection handling

- **Every AI reading now reads your Learn notes.** The Almanac day reading and Plan a task use your Qimen and Bazi notes. Numbers uses your General notes, and the floor-plan reader uses your Feng Shui notes. Ask now draws on Bazi, Zi Wei and Qimen notes together, within one shared size limit.
- **Chinese notes match properly.** Matching used to split text only at spaces, so a run of Chinese counted as one long word. Chinese is now matched in overlapping two-character pieces (天芮死门 → 天芮, 芮死, 死门), so a note written in Chinese is found from the terms in the chart.
- **Each reading lists the notes it was given.** A "Your notes used" panel names them, or says that none matched.
- **Charting rules stay fixed.** The AI is told to use notes for what a configuration means, but never to apply a note that changes how a chart is calculated (pillars, ju, palaces, stars, doors, transformations, flying stars). It reads the chart exactly as the app calculated it, and may mention in one line that a note follows a different charting convention.
- **Dropped connections.** If a request to Gemini or Claude is cut off, the app now retries once. If the retry also fails, it checks whether the provider can be reached. If it can, the message says the long request was cut off after N seconds, rather than calling it a connection problem.

### 9.5 — prompt refinements saved per profile

Profile › AI prompts now saves to the profile that is signed in, so each person on the device keeps
their own refinements. It saves automatically as you type, and the Save button is still there. A
"Saved to this profile" note confirms each save. A profile that has no refinements of its own starts
from any set saved by an earlier build. The refinements are added to every AI reading, all 21
prompts including Ask. A changed refinement makes cached readings regenerate.

### 9.4 — Chart › Ask

A new **Ask** page at the end of the Chart tab takes a typed question, such as "What area of health
should I look after this year?" or "Should I resign before I have found a new job?". It reads the
question against all three systems in one AI call:

- **Bazi:** the full natal analysis, the current and next luck pillars, and the 8-year and 13-month
  scored timelines.
- **Zi Wei:** the whole board with brightness and minor stars, the current 大限, and the coming flow
  years with their 化禄 and 化忌.
- **Qi Men:** the destiny palace, Life Star, Life Gua and Day Master stars (Celestial Mentor included),
  plus the natal, current-year and current-month plates.

The answer leads with a verdict, a confidence figure and a direct answer. It then gives the action
plan, the reading from each system, timing, practical steps, cautions, the conflict ledger and
suggested follow-up questions. Five example questions fill the box with a tap.

Health answers point to areas to look after using the traditional five-element correspondences.
They never diagnose, and they send any symptom to a doctor. Decision answers depend on the practical
facts the person gives, such as whether an offer is in hand. The last 20 questions are kept on the
device and can be reopened or cleared. The prompt appears in Profile › AI prompts as "Chart · Ask".

### 9.3 — day, month and year Qimen plates

Before 9.3, the day, month and year charts put the governing pillar in the hour slot but kept the
hour chart's ju (the current solar term plus the 拆补 yuan). As a result, a "year" plate changed several
times within one year and a "month" plate changed within one month. Each scope now sets its own
dun and ju. The governing pillar still takes the hour position: the chief follows its stem, and the
envoy counts its branch from the xun head.

| Scope | Dun | Ju |
|---|---|---|
| Year | always 阴遁 | 60-year eras from 1864: upper 1, middle 4, lower 7 (1984–2043 is lower, 阴7) |
| Month | always 阴遁 | branch of the 符头 year (the latest 甲/己 year): 寅申巳亥 1, 子午卯酉 7, 辰戌丑未 4 |
| Day | by term | 冬至–立春 阳1, 雨水–清明 阳7, 谷雨–芒种 阳4, 夏至–立秋 阴9, 处暑–寒露 阴3, 霜降–大雪 阴6 |

Voids follow the governing pillar's xun. The month mapping is the majority rule (王瑞民's 阴遁7.1.4
table); a minority of texts swap 1 and 4.

Checked against the worked examples:
- Year 2004 甲申: 阴7, chief 天禽 in the centre.
- Month 丁巳 of 2003: 阴7, chief 天芮 landing in 坎.
- Day 2004-08-06 丁巳: 阴9, chief 天辅, envoy 杜门, 癸 in 震3.

Year and month plates are now constant across their period.

Hour-plate refinements:
- When the xun yi sits in the centre, the chief is now labelled 天禽 (lodged in 坤) rather than 天芮.
- **Celestial Mentor (天貴)** joins the Day Master stars. It is the Noble People (天乙) of the stem that
  combines with the Day Master (甲己 乙庚 丙辛 丁壬 戊癸), with the yang mentor listed first. For 丙 it uses
  辛, giving 寅 Tiger and 午 Horse.
- The centre stem now shows in two places: on the earth plate in 坤, and on the heaven plate riding
  with 天芮. A Day Stem that equals the centre stem finds its destiny palace there.

## Version 8


Version 8 adds the Fibonacci timing layer across Bazi, Zi Wei, Qimen, Yijing and San Cai; Zi Wei
timing (大限, 流年, 四化), star brightness and the fourteen minor stars; a quantitative layer (matrix and
tensor algebra, Markov chains, graph theory, Fourier analysis, Shannon entropy, game theory,
non-linear dynamics and fuzzy logic); a method trial that tests proposed lottery methods against
the archive; and a prompt framework, editable per reading on the Profile tab, behind every AI
analysis. Details are in the sections below.

A Chinese metaphysics timing companion for Android. It computes real charts from astronomical
data — no lookup tables, no stubbed values — and turns them into hourly, daily, weekly, monthly
and yearly guidance on what to do and what to hold back from.

Package: `com.qipath.pro`

---

## Branding

The mark is a cinnabar seal (朱文印) carrying 氣, ringed by a brass luopan band with the eight
trigrams around it — built from the app's own lacquer, cinnabar and gold-leaf palette so the icon
and the interface read as one thing.

`tools/make_icons.py` generates every asset from that single definition:

```bash
pip install pillow
python tools/make_icons.py
```

| Output | Purpose |
|---|---|
| `mipmap-*/ic_launcher.png` | legacy launcher icon, 5 densities (API < 26) |
| `mipmap-*/ic_launcher_round.png` | round launcher variant |
| `mipmap-*/ic_launcher_foreground.png` | adaptive-icon foreground, inset to the 72/108dp safe zone |
| `drawable-{port,land}-*/splash.png` | 11 launch screens, replacing the Capacitor defaults |
| `tools/playstore-icon-512.png` | Play Store listing icon |
| `www/img/logo.svg` | the same mark as vector, used in the app banner and sign-in screen |

The app is labelled **QiPath Pro** in `strings.xml` (launcher and task switcher), on the sign-in
screen, and in the top banner, where the logo sits beside the wordmark.

The script falls back to a geometric mark if no CJK font is installed, so the build never depends
on 氣 rendering on the machine doing the generating.

## Getting an APK

You do **not** need Android Studio. Push this folder to a GitHub repository and the included
workflow builds the APK for you.

1. Create a repo and push this folder to it.
2. Open the **Actions** tab. The `Build APK` workflow runs on push, or you can trigger it
   manually with **Run workflow**.
3. When it finishes, download the `QiPathPro-debug-apk` artifact from the run summary.
4. Unzip it and install the `.apk` on your phone. You will need to allow installation from
   unknown sources.

### Building from the command line

`local.properties` holds your Android SDK path. It is machine-specific and therefore not
committed, so a fresh copy of the project has nothing for Gradle to read and the build stops with
*SDK location not found*. Fix it once:

```bash
npm run setup:sdk                       # auto-detects the SDK and writes the file
npm run setup:sdk -- "D:/Android/Sdk"   # or point it somewhere explicit
```

Or write `android/local.properties` by hand:

```properties
sdk.dir=C:/Users/YourName/AppData/Local/Android/Sdk
```

Use **forward slashes**. This is a Java properties file, so a lone backslash is an escape character
and a Windows path written with `\` fails silently. Setting `ANDROID_HOME` works too, but open a
new terminal afterwards — the existing one keeps the old environment. Opening the `android` folder
in Android Studio once also writes the file for you.

### Building locally instead

Requires **JDK 17**, Node 20 and the Android SDK. JDK 21 will not work: Capacitor 6 ships
Gradle 8.2.1, which supports up to JDK 20, and fails on 21 with *Unsupported class file major
version 65*.

`npm install` must run before Gradle — `capacitor.settings.gradle` points at
`node_modules/@capacitor/android`, so a Gradle build without it cannot resolve the project.

```bash
npm install
npx cap sync android
cd android && ./gradlew assembleDebug
# APK lands in android/app/build/outputs/apk/debug/
```

### Opening in Android Studio

1. `npm install` in the project root **first**. Gradle resolves `:capacitor-android` out of
   `node_modules`, so a sync before installing fails. (The build now stops with that instruction
   rather than an opaque error.)
2. Open the **`android` folder**, not the repository root. The repo root has no `settings.gradle`,
   so Studio will not recognise it as a Gradle project.
3. Let Gradle sync, then **Run ▶** or *Build → Build Bundle(s) / APK(s) → Build APK(s)*.

Or from the root: `npx cap open android`.

The wrapper uses Gradle 8.9, which runs on JDK 17 through 22. **Recent Android Studio releases bundle
JDK 25, which Gradle 8.9 rejects** with *Unsupported class file major version 69*. Point Gradle at
JDK 21 instead: *Settings → Build, Execution, Deployment → Build Tools → Gradle → Gradle JDK*, or on the
command line set `JAVA_HOME` to a JDK 21 (or 17) before `./gradlew assembleDebug`. Version 8 was
built and verified this way with JDK 21.

The first build downloads `aapt2` and other Android build tools from Google's Maven repository, so
it needs a network connection once; later builds can run with `--offline`.

A ready-built debug APK, `QiPathPro-9.28.0-debug.apk` (versionCode 37, versionName 9.28.0), sits in the
project root. It was checked to contain every web asset, including the corrected Qimen engine.

Whenever you edit anything in `www/`, run `npx cap sync android` before rebuilding — Studio builds
from `android/app/src/main/assets/public`, not from `www`.

### Reviewing the screens

`QiPathPro-UI-review.html` renders all 19 screens live in phone frames from the real engine — the
charts and formations in it are computed on load, not screenshots. The frames are interactive.

Review mode is also available in the app itself: append `#review=<tab>` or `#review=<tab>:<segment>`
to the URL (for example `#review=consult:strategy`) to open one screen against a demo chart without
signing in.

### Running it as a web app

The whole app is plain HTML, CSS and JavaScript with no build step. Serve the `www` folder:

```bash
npx serve www
```

### Signing a release build

The workflow can produce an unsigned release APK, but Play Store distribution needs a keystore:

```bash
keytool -genkey -v -keystore qipath.keystore -alias qipath -keyalg RSA -keysize 2048 -validity 10000
```

Then add `signingConfigs` to `android/app/build.gradle` and store the credentials as GitHub
repository secrets rather than committing them.

---

## Dependency audit

`npm audit` reports **0 vulnerabilities**. Two transitive packages needed handling:

- `tar` — reached through Capacitor CLI 6. Forcing tar 7 breaks the CLI (its `tar.extract` export
  differs), so the fix is the CLI upgrade to 8.4.3+, which depends on a patched tar directly.
- `uuid` — reached through `@capacitor/cli → xcode → uuid@7.0.3`, which has a buffer bounds issue.
  `npm audit fix` cannot reach it, so `package.json` carries an `overrides` entry pinning uuid to
  `^11.1.1`. Verified afterwards that `npx cap sync android` still completes and the web assets
  copy correctly.

Nothing in `node_modules` ships inside the APK — it contains only the `www` assets and native code
— so these were build-machine risks rather than end-user ones, but they are cleared.

## Build verification

The project was audited against everything that breaks an Android build. All static checks pass:

| Check | Result |
|---|---|
| XML well-formedness | 12 files, all parse |
| Resource references | 15 references, all resolve |
| Launcher icons | present at all 5 densities, plus the adaptive vector |
| Package identity | `com.qipath.pro` consistent across capacitor config, `applicationId`, `namespace`, `strings.xml` and the Java package path |
| Web assets | all 17 `index.html` references exist in `assets/public`; `www` fully in sync |
| JavaScript | every shipped file passes `node --check` |
| Gradle scripts | 8 files, balanced structure |
| Gradle wrapper | jar present, `gradlew` executable |
| Workflow | valid YAML, 14 steps, artifact path matches the AGP output |
| Gradle / JDK | Gradle 8.9 runs on JDK 17 and JDK 21 |
| AGP consistency | 8.2.1 in the root, the cordova plugins module and the Capacitor module |
| Fresh clone | `settings.gradle` stops with a fix when `node_modules` is absent |
| Missing SDK | `settings.gradle` stops with the exact file, path and escaping rule needed |
| Line endings | `.gitattributes` keeps `gradlew` LF after a Windows checkout |

Five real build problems were found and fixed:

**JDK mismatch.** The workflow installed JDK 21, which Gradle 8.2.1 does not support. Pinned to
JDK 17.

**ES2020 syntax in the formation library.** `qpdata.js` was ported from TypeScript and used optional
chaining (`?.`). On any WebView older than Chrome 80 that is a *parse* error, not a runtime one — the
whole file fails to load and every Consult feature disappears silently, on an APK that built and
installed fine. The file is now transpiled to ES5 via `npm run build:es5`, and was verified
behaviourally identical: 240 charts and 7,293 formation hits compared between the original and the
ES5 build with zero differences.

**Gradle could not run on Android Studio's JDK.** Current Android Studio bundles JDK 21, and the
Gradle 8.2.1 wrapper Capacitor generates cannot run on it at all — a sync would fail immediately on
a stock install. The wrapper is now Gradle 8.9, which supports JDK 17 through 22. The Android Gradle
Plugin was deliberately left at 8.2.1: it is pinned to that version inside `@capacitor/android`,
and raising it in the root only would put two AGP versions on one classpath.

**A fresh clone failed its first sync with an opaque error.** Gradle resolves `:capacitor-android`
from `node_modules`, which does not exist until `npm install` runs. `settings.gradle` now stops
with that instruction and the exact path it expected.

**The generated instrumented test asserted the wrong package.** Capacitor's template checks for
`com.getcapacitor.app`; the app is `com.qipath.pro`, so pressing Run on that test in Studio failed.
Corrected.

The CI workflow now also runs `node --check` over every script before building, confirms `cap sync`
populated the assets, and unzips the finished APK to confirm the web bundle and formation library
are actually inside it.

## What is in it

**Now** — the current double-hour as a twelve-branch dial, with the Qimen gate, star and spirit
governing it, the favourable and unfavourable direction to face, and the day's twelve hours ranked.

**Almanac** — day, week, month and year views for **any date**, defaulting to today. Picking a date
re-reads all four horizons from it: the day itself, the seven days from it, its solar month and its
year. Day officer (建除十二神), duty spirit (黃道黑道),
lunar mansion (二十八宿), void branches, clashing sign, solar term, the day's hexagram, and monthly
and annual flying stars by sector.

**Chart** — six views:

- **Bazi** — Four Pillars with ten gods, plus the 滴天髓 frame (see below)
- **Elements** — the five elements read across seven domains of a life
- **Relations** — clashes, punishments, harms, unions, frames, stars and the twelve stages
- **Forecast** — luck pillars (大運) with exact handover dates, the Fibonacci timing layer
  (golden points, time zones, 8-year and 13-month projections, Fibonacci ages) and an AI forecast
- **Qimen Destiny** — the natal Qimen plate, cast from your birth moment and fixed for life
- **Zi Wei** — a Zi Wei Dou Shu board with the fourteen major stars, plus 大限 decade limits,
  流年 flow years and 四化 transformations, read through the Fibonacci timing layer, with an AI forecast
- **Feng Shui** — the building's Xuan Kong flying star natal chart, annual layer, afflictions, shape and placement
- **Compass** — a Period 9 luopan with live device heading
- **Property** — saved buildings, periods and facing bearings
- **Plan** — floor plan import, orientation and sector overlay

**Consult** — eight tools. Every one defaults to the current date and double-hour, lets you cast
for any other window, and can save its result as a record tied to your profile:

- **San Cai 三才** — the execution engine. See below.

- **Forecast** — ask a question, choose the matter type and the hour. The engine locates the Yong
  Shen (用神) governing that kind of question across 19 scenarios in 9 categories, reports where it
  sits, its relation to you (the Day Stem), whether it falls void, and the direction to act in,
  ending on Favourable / Workable / Guarded / Unfavourable. The cast plate is shown and every
  palace is tappable. Question, chart and AI reading save together as one record.
- **Search** — multi-select from all 133 formations, each with its description and category. Set a
  date range and the app finds every double-hour in it where those structures occur, naming the
  palace and showing its stems, star, door, deity, house branch, constellation, void and envoy.
  Any occurrence carries straight into Manifest, and can be saved with its AI reading.
- **Manifest** — pick the date, hour range, palace and what to ask for, and get the eight-step
  practice, the spoken script and the reciprocity that closes the exchange. Defaults to the current
  hour and the palace's own door; choosing a different register is allowed and the script says so.
- **Plan a task** — 43 TongShu activities across 9 groups, looking ahead 14, 30 or 60 days or to a
  chosen date. Tap any date for a sheet explaining why it scores as it does, with the twelve
  double-hours ranked by priority.
- **Strategy** — pick any date and hour and compute the auspicious, hostile and strategic
  structures present. Tap one for what it means here, how to use or avoid it, and what to weigh.
- **Qimen** — cast an hourly, day, month or year chart. The plate shows heaven and earth
  stems, star, door, deity, house branch, void, envoy and chief, with inner and outer palaces
  distinguished and every symbol rated 旺相休囚死 against its palace.
- **Yijing** — Plum Blossom casting for any moment: the primary, nuclear (互卦) and changed
  hexagrams, the 体用 judgement, 應期 timing, the Fibonacci timing layer, and an AI reading.

**Profile** — your chart details, API key entry for AI narrative analysis, and profile management
(switch, add, delete).

**Numbers** — chart-derived 4D numbers on Wednesday, Saturday and Sunday, and seven Toto numbers
on Monday and Thursday, following the Singapore Pools draw calendar. Locked with a countdown on
other days. Read the notice on that screen: these are a traditional flourish and carry no
predictive power over a random draw.

---

## Manifestation and the exchange

The Manifest screen builds its guidance from the actual plate rather than from a generic template.
The door in the chosen palace sets what can be asked for there (the Open Door invites an opening,
the Life Door growth, the Death Door a clean ending, and so on), the deity sets the register, and
the palace element sets the form the reciprocity takes.

The exchange is treated as central rather than decorative. Each element carries its own way of
returning the favour — Wood by planting or teaching, Fire by giving credit or making an
introduction, Earth by feeding or sheltering, Metal by giving material resources or settling a debt
early, Water by sharing knowledge or listening. The guidance asks for it within three days, without
an audience, and directed away from the matter you asked about, on the reasoning that reciprocity
which quietly benefits your own request is not an exchange.

The script itself is written to be spoken: it names where and when you stand, states the ask
plainly, acknowledges what you bring, names what you will give in return, and closes by releasing
the matter. An AI expansion is available if a key is configured, but the offline script is complete
on its own.

The app frames this honestly throughout. It is a focusing and commitment practice with a long
tradition behind it; it works on clarity and willingness to act inside a chosen window, and it is
preparation for doing the thing rather than a substitute for doing it.

## AI narrative analysis

The written readings are optional. Every chart, almanac reading and formation is computed on the
device and works with no key and no network. A key only powers the prose panels on
**Almanac · Day**, **Chart · Bazi** and **Chart · Zi Wei**.

Two providers are supported, chosen on the Profile tab:

| Provider | Get a key | Models offered |
|---|---|---|
| Google Gemini | aistudio.google.com/apikey | gemini-2.5-flash, gemini-2.5-pro, gemini-2.5-flash-lite, gemini-2.0-flash |
| Anthropic Claude | console.anthropic.com | claude-sonnet-5, claude-opus-5, claude-haiku-4-5 |

Narrative panels appear on Almanac · Day, Chart · Bazi, Chart · Zi Wei (a reading and a
forecast), Chart · Forecast, Consult · San Cai, Consult · Forecast, Consult · Yijing and
Consult · Manifest.

The five forecasting prompts (Chart · Forecast, Chart · Zi Wei forecast, Consult · San Cai,
Consult · Forecast, Consult · Yijing) share a
**precision protocol**. The model is told to reason through the anchor reading, then the Fibonacci
series, then where they agree or disagree, before answering; to cite the datum behind every claim;
to give timing only as exact dates and hour ranges copied from the computed timeline, never "soon",
and never a date the input does not contain; to give a confidence percentage derived from the
supplied agreement figure and capped at 90%; and to say which conclusions are classical and which
come from the timing layer. Each forecast returns a direct answer, a confidence figure, a list of
precise windows best-first, and the trough windows to avoid.

**Test connection** verifies a key by actually generating with it, not merely by listing models —
a model can appear in a key's list and still refuse `generateContent`. Candidates are tried in
preference order until one succeeds, and the working model plus the key's real model list are then
persisted, so an analysis uses exactly what was proven to work.

The built-in model list is only a guess; the key's own list is authoritative and is never
overwritten by it. Saving a key keeps the discovered list unless the key itself changes. For Gemini it calls the model-list
endpoint with a plain GET — no preflight, no structured-output config — so it isolates whether the
*key* is valid from whether a given model or request shape works. It then repopulates the model
dropdown with the models your key can actually run, and switches the selection if the current one
is not among them.

Failures are reported in plain language rather than as raw status codes: a rejected key, an API not
enabled on the Google project, a billing problem, an exhausted quota, an unavailable model, a
provider outage, and a network failure each say so specifically and say what to do.

### If the standalone HTML cannot reach the API

Opening `QiPathPro-standalone.html` straight from disk gives it a `file://` origin, and browsers
block cross-origin API calls from there. Everything else in the app still works, but the AI panels
will report a connection problem. Either serve the folder over http:

```bash
npx serve www      # then open the printed http://localhost address
```

or use the Android app, where the WebView runs on an `https://` scheme and the calls succeed. The
same origin restriction can also stop the browser persisting the key, in which case the app says so
rather than failing silently.

The prompts are ported from the web app's `generateDailyAiAnalysis`, Bazi and ZWDS functions, and
are fed the real computed chart: the detected formations with their palace numbers, the full
nine-palace layout with heaven and earth stems, the Dong Gong 宜/忌 lists, the ruling mansion, and
your own day master and favourable elements. A daily prompt runs to roughly 7,800 characters, so
the model is reasoning over your actual chart rather than writing generic horoscope copy.

Results are cached per profile per day in `sessionStorage`, so reopening a tab does not spend your
quota again. **Regenerate** forces a fresh call.

### Where the key lives

On the device, in `localStorage`, in plain text, sent directly to Google or Anthropic. There is no
QiPath server in the path. Usage bills to your own account. Two consequences worth being explicit
about: anyone with unlocked access to the phone can read the key, so remove it before handing the
device on; and never bake your own key into an APK you distribute, since it ships to every
installer. Each user should enter their own.

## Relationship to the web application

This app is built from the QiPath web application (the Base44 build) as reference. That app is a
React client over a hosted serverless backend: the metaphysics engines run server-side and the
narrative analysis calls Gemini. An APK that simply wrapped it would need the network, the hosted
backend and a Base44 subscription on every launch.

So the engines were reimplemented to run **on the device**, and the genuinely valuable hand-curated
domain data was ported across verbatim:

| Ported from the web app | Notes |
|---|---|
| Formation library (`formations.ts`) | All 133 格局 with their detection logic, reused unmodified |
| Dong Gong date selection (`dailyAlmanac.ts`) | 宜/忌 activity lists for each of the 12 officers |
| 28 mansions (`constellations28.ts`) | Per-mansion 宜/忌, element and directional group |
| Qimen metadata (`qmdjConstants.ts`) | Door, star, deity and palace tables incl. Yang/Yin deity variants |

The two engines were cross-checked and agree where it matters: the day-pillar anchor is identical
(2000-01-01 = 戊午), the Qimen Ju table per solar term is identical, both use 拆補 for the yuan,
and both use the same Meeus solar-longitude algorithm.

Two things were **not** carried over. The Gemini narrative analysis needs a network call and an API
key, so it is absent. And one value was deliberately not copied — see below.

### A bug found in the web application

`constellations28.ts` anchors the 28-mansion cycle at JDN 2461244 = index 23. That anchor is wrong.
Each mansion is fixed to a weekday by the seven-luminary rule (房 and 虚 are always Sunday, 角 always
Thursday, and so on). Tested over 700 consecutive days, the web app's anchor violates that rule on
**every single day**; the anchor used here satisfies it on all 700. Concretely, 2026-07-22 is a
Wednesday, so it must be a 水 mansion — this app gives 壁 (壁水貐, correct), the web app gives 柳
(柳土獐, a Saturday mansion). The code comment there is also internally inconsistent: it says index
23 is 星宿, but index 23 of its own array is 柳.

Worth fixing in the web app: set `ANCHOR_JDN = 2461244` with `ANCHOR_INDEX = 13`.

## San Cai execution 三才

The flagship feature, and the only one that runs all three engines against each other rather than
presenting them side by side. Three layers answer three different questions:

| | Domain | Engine | Question |
|---|---|---|---|
| **天 Heaven** | Date selection 擇日 | Officers, duty spirits, mansions + your Bazi | *When* |
| **地 Earth** | Flying Stars 飛星 | Annual and monthly stars + your Eight Mansions | *Where to sit* |
| **人 Man** | Qimen Dunjia 奇門 | Hour plate: door, star, deity, stems | *Which way to face* |

Earth and Man are deliberately separate answers: Earth places the body in a sector of the building,
Man orients the action within it. They frequently differ, and when the direction you must face
carries a hostile annual star the mandate says so explicitly — face it for the action, do not sit
in it.

**Eight objectives**, each defining what the three layers must supply: Wealth Manifestation, Career
Advancement, Conflict Resolution, Pitching a Pilot Initiative, Academic/Certification Success,
High-Stakes Negotiation, Launching or Opening, Ending or Restructuring. The objective determines the
required Qimen doors, stars, deities and stems, the Flying Star sectors sought, and the TongShu
activity used for date scoring — so changing the goal genuinely changes all three answers, not just
the wording.

**The Bazi filter is a filter, not a penalty.** A day clashing your own animal sign is excluded
outright before the hour scan runs, however good its Qimen plate looks, and the excluded days are
listed with the reason. Days scoring under 38/100 for the chosen activity are dropped the same way.

**Hours are restricted to 07:00–21:00 by default.** Every objective here describes an action taken
with other people, so a technically perfect 03:00 window is not an actionable one. The full twelve
double-hours remain available as an option.

**Scoring is calibrated to mean something.** Each layer is normalised to 0–100 and weighted
(Heaven 0.34, Earth 0.22, Man 0.44). Across 384 candidate windows the composite spread runs
43–83 with a median of 63, and *Exceptional* accounts for 1.3% — so the band is informative rather
than flattering.

Each of the top three windows opens into a full mandate: the three layer scores, why each was
chosen, the Flying Star grid with the sit-in and face-toward cells marked, the Qimen palace in full
detail, the plate, and the cautions. Saveable as a record, with an AI briefing that receives all
three layers.

## Feng Shui

Implemented from `docs/fengshui-spec.md`. The module now works on a **building**, not just a
calendar.

**Periods and the 24 mountains.** Period from the completion date, rolled at Lichun — a building
finished on 20 January 2024 is Period 8, not 9. The 24-mountain lookup uses the `+22.5` offset;
`+7.5` is the obvious guess and puts every chart one mountain out.

**Xuan Kong natal charts.** Period star to the centre, base water and mountain stars from the facing
and sitting palaces, each flying forward or reverse by the polarity of the mountain at the matching
yuan rank. Validated: Period 8 produces the textbook **6/6/6/6** distribution across all 24 facings,
and 子山午向 / 午山子向 match their published charts.

**Period 9 has no 旺山旺向 at any facing.** The base stars always land in complementary palaces,
which always carry opposite polarity, so they can never both fly reverse. Every building in this
period is one of the two double-star types. The app states this rather than sending users hunting
for a chart that does not exist, and the AI prompt carries the same instruction.

**Afflictions.** Tai Sui, Year Breaker, Three Killings and Five Yellow, drawn as arcs on the
compass. The app is explicit about the distinction most often reversed: Tai Sui may be sat against
but not faced; Three Killings may be faced but not sat against.

**The compass** shows calibration drift over the last few seconds, warns within 2° of a sector
boundary, and gives manual entry equal prominence. iOS permission is requested from inside the
gesture; Android heading is `360 − alpha`, iOS uses `webkitCompassHeading` without inversion.

### Floor plans

Six steps: import, orient, outline, centre, rooms, overlay. Orientation comes from a **measured
edge**, never the printed north arrow — the user draws a line along the facing wall and supplies its
true bearing, and `planNorth` follows.

**Two geometries, deliberately.** Star sectors are pie wedges from the centre; shape deficiency is
the 3×3 grid over the bounding rectangle. Wedge sampling scores a *perfect rectangle* at 51–76% and
would flag every rectangular flat as defective. Verified: a full rectangle reads 100% in all nine
cells, an L-shape isolates one missing corner, and rotating the plan moves that corner correctly.

**AI plan reading is proposed, not applied.** Vision models misread hand sketches and mirror-flip
symmetrical plans, so every room is confirmed by the user, carries a confidence, and the model is
instructed to report what it cannot read rather than guess.

### The audit (step 7)

A full property audit with cures, built in two layers so the AI expands findings rather than
inventing them.

**The engine layer is deterministic.** It computes findings from the chart, the rooms placed on the
plan and the shape of the outline: Five Yellow in the natal chart or visiting annually, afflicted
star combinations, missing corners with the palace each governs, chart-level problems (a reversed
chart, or which half a double-star chart leaves unsupported), and room-versus-sector conflicts — a
bedroom on a 5, a main door on a 2, a **toilet over the timely water star**, a bathroom or staircase
in the centre. Each finding carries its cause and a cure by element logic, ranked high, medium or
low. Verified across 72 period-and-facing combinations with no failures, and it still produces a
useful audit with no plan and no rooms at all.

**The AI layer adds what only the image shows.** The plan is sent as vision input alongside the
full computed chart, with instructions to treat the chart data as given and read the image for what
the numbers cannot reach: 穿堂煞 (door aligned with a window so qi runs straight through), a door
opening onto a toilet or stove, stove and sink clashing, a bed sharing a wall with a toilet, sharp
corners, stairs facing the entrance. It returns a verdict, plan observations, a room-by-room
assessment, and **cures ranked by priority with element, cost and what would make it worse**.

**The cure rule most often got wrong** is enforced in both layers: an Earth affliction (2 or 5) is
drained with **Metal and never fed with Fire**. Red, lighting and heat make it worse. The engine
states this and the prompt repeats it.

Cures are written by material and reasoning, not as shopping lists of ornaments, and the audit says
plainly when something can only be managed rather than corrected.

## The 滴天髓 layer

The Bazi module implements the analytical frame of 滴天髓 (Di Tian Sui) rather than a simple
element count, because a chart can be numerically balanced and still be unworkable.

**強弱 — strength, assessed three ways.** 得令 (month command, via the day master's stage in the
month branch), 得地 (roots in hidden stems) and 得勢 (visible allies) are reported separately, as
the classic does, rather than collapsed into one figure. A chart weak by season but strongly rooted
reads differently from the reverse.

**調候 — climatic regulation.** The full 120-entry table from 窮通寶鑑, indexed by day master and
month branch. This is the correction that matters most: a chart with tidy element proportions born
in deep winter is still frozen, and the reading says so when the regulator is absent.

**病藥 — illness and cure.** Where one element exceeds ~39% of the chart, it is named as the
disease and both remedies given: draining into what it produces, or direct control. The special
case 母慈滅子, where an over-abundant resource smothers rather than nourishes, is detected
separately and prescribed an outlet rather than more support.

**通關 — bridging.** Where two strong elements sit locked in a controlling relationship with the
mediating element nearly absent, that mediator is named. In this situation the bridge is worth more
than any amount of additional support, and it is promoted into the favourable set.

**從格 — following structures.** 從財, 從殺 and 從兒 are detected when the day master has no root,
does not command the month, and holds under ~22% of the chart. This inverts the usual advice, so
the reading flags it as provisional and says why.

**十二長生** — the day master's stage in each of the four branches, with the strength each lends.

### Five elements across a life

Seven domains — career, wealth, relationships, health, education, family, children — each read
from its governing ten gods and its palace, and scored. The readings reference the classical
patterns where they genuinely apply: 財多身弱 (wealth outweighing the day master), 食神生財
(output feeding wealth), 傷官配印 (output disciplined by resource). Health is framed as
constitution and habit, with symptoms deferred to a doctor.

### Punishments, clashes and stars

All branch and stem relations: 六沖 and 天干相冲, 三刑 including the self-punishments, 六害,
六合 and 天干五合, 三合 frames and 三會 directional frames — each reported with the pillars it
touches and what those pillars govern. Fifteen 神煞 are detected, including 天乙貴人, 文昌, 祿神,
羊刃, 桃花, 驛馬, 華蓋, 將星, 金輿, 孤辰/寡宿, 劫煞 and 亡神, grouped by whether they help,
complicate or warn.

Verified across 1,616 charts spanning 1930–2030 with no failures, and incidence rates that match
expectation — following structures at 1.9% (rare, as they should be), full three-branch punishments
at 8.5%, complete frames at 5.3%.

## Learn — the knowledge library

A seventh tab where you supply your own material and it is used in every relevant reading.

**What it does, stated exactly.** The app cannot train or fine-tune a model. Gemini and Claude are
stateless: nothing sent to them changes their weights, and nothing persists between calls. What this
does instead is store your material on the device and put the relevant parts into the prompt each
time a chart is read. That is **retrieval, not learning** — and the screen says so rather than
implying otherwise.

In practice it delivers most of what people want from "teaching the AI": the model reads your
school's rules, your teacher's notes and your own case records alongside the chart, and answers
inside that frame. It is durable because the notes are on the device, inspectable because you can
read exactly what was stored, and it stops at the edge of what you have given it.

**Adding material.** Paste text, or attach images (book pages, hand-drawn charts) and PDFs — both go
to the provider as vision input. The AI reads them and proposes structured notes: a title, a module,
a kind (method, rule, reference, case, glossary, preference) and a dense reusable body. You review
before anything is added, and it also reports **what the material does not settle**, which is more
useful than a clean summary.

Video is not accepted: neither provider takes it through this route. The app says so plainly and
suggests a transcript or key frames rather than failing obscurely.

**How it reaches the reading.** Notes are scoped by module and ranked by overlap with the question,
trimmed to a 6,000-character budget so they never crowd out the chart itself. Nine prompts pull from
it — Bazi, Elements, Relations, Zi Wei, Qimen forecast, Qimen destiny, structures, manifestation and
San Cai. The injected block instructs the model to follow your material where it conflicts with
general knowledge, to say which rule it is applying, and not to pretend it says more than it does.

Notes can be deactivated without deleting, and the whole library exports and imports as JSON.

## Qimen forecasting methods

Qimen is not one method. Practitioners differ on which symbol stands for the asker, which for the
matter, and therefore which relation answers the question. Rather than hard-code one school, Consult
› Forecast offers seven, and the reading states which frame produced it:

| Method | The matter is read from |
|---|---|
| 日干时干法 Day Stem and Hour Stem | The Hour Stem — the classical hour-chart frame |
| 用神法 Useful God | The symbol governing that category of question |
| 八门法 By Doors | The door governing the matter — action and human affairs |
| 九星法 By Stars | The star — conditions and disposition rather than action |
| 八神法 By Deities | The deity — intent, sanction, concealment, force |
| 年命法 By the Asker's Birth Year | The 年命 palace from the birth-year branch |
| 值符值使法 Chief and Envoy | The chief star as authority over the whole hour |

Each genuinely reads a symbol of its own kind — a category map supplies a star or deity when the
scenario itself carries none, so the star and deity methods cannot silently collapse back into the
door reading. For one wealth question the seven methods return six distinct symbols, and they can
disagree. That is the point of having them, and the AI is told to say so.

A note of kind **Method** in your library is injected into every Qimen reading, so your own school's
procedure overrides the built-in one.

## Fibonacci timing 斐波那契

Each system answers for one moment. The Fibonacci layer (`www/js/fibonacci.js`) asks where the
pivots are in time, the way a trader reads a price chart: Fibonacci time zones (1, 2, 3, 5, 8, 13,
21, 34, 55, 89 units from an anchor) and golden-section retracement (23.6, 38.2, 50, 61.8, 78.6 %).
The difference is that every point on the series is a real chart, recast and rescored by the
system's own engine. Nothing is a lookup table.

| | Anchor | Fibonacci series | Scored by |
|---|---|---|---|
| **Bazi** (Chart · Forecast) | Birth, and the current luck-pillar handover | Ages 1–89; months +1…+89 from the handover; 8 years (F6); 13 solar months (F7) | Each pillar against the natal chart — favourable and unfavourable elements, clashes with the day, month and year branches, six and three harmonies, stem unions |
| **Qimen** (Consult · Forecast) | The cast hour | +1, 2, 3, 5 … 89 double-hours, then +13, 21, 34 days | A full recast of the plate, read by the same scenario and method |
| **Yijing** (Consult · Yijing) | The cast hour | +1, 2, 3, 5 … 89 double-hours | A fresh Plum Blossom cast, judged by 体用 |
| **Zi Wei** (Chart · Zi Wei) | The current 大限 and birth | Golden points in the decade; years +1, 2, 3, 5, 8 from its start; 8 flow years; nominal ages 1–89 | The period palace's major stars across 三方四正 and the 四化 landing there |
| **San Cai** (Consult · San Cai) | Each candidate window | Follow-through: +1, 2, 3, 5, 8, 13 double-hours. Follow-ups: +1, 2, 3, 5, 8, 13, 21 days | The goal's Qimen layer; for follow-ups all three layers |

Three things are computed from every series:

- **Golden zones.** Each window is placed by where its score falls in the series' own range:
  Peak (≥78.6%), Golden (61.8–78.6%), Balanced, Retracement, Trough (<23.6%). "Golden" therefore
  means strong relative to the windows actually on offer, not against an arbitrary bar.
- **φ-weighted consensus.** The anchor counts 1 and each later window 0.618 of the one before, so
  near windows dominate. The **refined verdict** weighs the anchor 0.618 against the consensus 0.382.
- **Agreement and trend.** The share of windows on the same side as the refined verdict, and a
  least-squares slope across the series.

In Bazi, a foreground cycle is weighed 0.618 against its background 0.382 — the annual pillar
against the luck pillar, the month against the year. Inside the current luck pillar the 0.382, 0.5
and 0.618 points are dated; 0.5 is the traditional stem-to-branch handover.

Yijing also gains the classical Plum Blossom judgement it lacked: **体用** (the trigram without the
moving line is the self, the one with it is the matter), their element relation, the **互卦**
nuclear hexagram as the middle course, the changed trigram as the outcome, and the seasonal
strength of 体 in the cast month. **應期** timing reads the Xiantian numbers of the trigrams and the
cast total on the Fibonacci scale, and the Zeckendorf decomposition of the cast number (its unique
sum of non-consecutive Fibonacci terms) as pivot offsets.

**San Cai** is re-ranked by follow-through. The fifteen strongest candidates each have the goal's
Man layer recast on the Fibonacci double-hours after the window, and the refined composite swaps
the window's own Man score for that φ-consensus at 0.382 weight. A window whose plate collapses an
hour later ranks below one whose support carries on, because the matter started in it has to
keep moving. Each mandate also lists Fibonacci follow-up dates with all three layers rescored —
for the second meeting, the signature after the verbal yes, or the check-in. Days that clash the
user's sign are kept and capped at 30, so the schedule shows why a date is weak.

**Zi Wei** gained the timing it lacked. 大限 decade limits start at the 局 number and run forward
for a yang-year male or yin-year female, reverse otherwise. 流年 places each year's Life palace at
the palace of the year's branch. 四化 follows the common 中州 table (庚 has variants). Each period is
scored from the fourteen major stars across 三方四正 (palace 1.0, opposite 0.6, trines 0.4; an empty
palace borrows its opposite at 0.8) plus the period stem's 四化 landing in that field and the natal
四化 at half weight.

**The fourteen minor stars** are placed and scored: 六吉 (左辅, 右弼, 文昌, 文曲, 天魁, 天钺), 禄存
and 天马, and 六煞 (擎羊, 陀罗, 火星, 铃星, 地空, 地劫). Placement follows iztro and the classical
rhymes — 左辅 from 辰 forward by lunar month and 右弼 from 戌 backward; 文昌 from 戌 backward by
hour and 文曲 from 辰 forward; 魁钺 by year stem (甲戊庚牛羊…六辛逢马虎); 禄存 by year stem with
擎羊 one palace ahead and 陀罗 one behind; 天马 by the year-branch triad; 火星 and 铃星 from a
triad-set start, forward by hour; 地空 and 地劫 from 亥, backward and forward by hour. 文昌, 文曲,
火星, 铃星, 擎羊 and 陀罗 carry iztro brightness grades. A minor star counts at 0.75 of a major
one and is not borrowed by an empty palace; the 左右, 昌曲 and 魁钺 pairs meeting in a period's
三方四正 add +0.5 each, and 禄马交驰 (天马 with 禄存 or the period 化禄) adds +1. With 文昌, 文曲,
左辅 and 右弼 on the board, every 四化 now lands. Miscellaneous stars (天刑, 红鸾 and the rest) are
not placed.

**Brightness (庙旺得利平不陷)** weights every major star. The table is taken from the open-source
iztro library (MIT) and was checked against the 甲級星各宮廟旺利陷表 on 紫微斗數筆記, with rows
子, 午 and 寅 agreeing in full; schools differ in places, and this table never puts 紫微, 天府, 武曲
or 七杀 below 平. It follows the classical rule of thumb — 庙: 吉星极吉，凶星不凶; 陷: 吉星无用，
凶星最凶. A benign star is multiplied from ×1.5 at 庙 down to slightly negative at 陷; a volatile
star (廉贞, 七杀, 巨门, 破军) is tamed to mild support at 庙, neutral at 旺 and at full force at 陷;
贪狼 takes its sign from brightness alone. 化禄, 化权 and 化科 act more fully on a bright star, and
化忌 is cushioned on a bright star and aggravated on a fallen one. The grade is shown beside every
star on the board, in the palace lists and in the AI prompts.

体用, 互卦, 應期, 大限, 流年 and 四化 are classical. The Fibonacci intervals, golden zones and φ-weighting are a
QiPath synthesis layered on top, and every screen and AI reading says so. They make the timing
specific and traceable; they do not make a symbolic system into a measured one.

A fix made along the way: the Yijing engine flipped the moving line in place before returning, so
the screen drew the *changed* hexagram's lines under the primary hexagram's name, and the AI
prompt received the wrong line values. Both lines sets are now returned separately.

## The quantitative layer

`www/js/mathlab.js` applies four branches of mathematics to what the engines already compute.
None of it adds a claim to the tradition; it measures the symbolic system more precisely.

**Matrix algebra and tensors — Qimen (Consult › Forecast › Plate tensor).** The plate is a rank-3
tensor T[palace][layer][element] (9 × 5 × 5, one-hot per layer: heaven stem, earth stem, star, door,
deity). Contracting the layer mode gives V (9 × 5); A = (V·M·Vᵀ) ⊙ W is the palace influence
matrix, where M is the five-element interaction matrix (generates +1, controls −1, same +0.5) and W
the Lo Shu adjacency (edge 1, diagonal 0.5). The Perron eigenvector of the symmetrised supportive
part, by power iteration, marks the plate's energy hub; λ₁/|λ₂| (λ₂ by deflation, valid because the
matrix is symmetric) measures how concentrated it is; Frobenius norms of the supportive and
controlling parts give harmony against conflict. Contracting V with the asker's favourable vector
(+1 favourable, −1 unfavourable) ranks the palaces for that person. The rotation check confirms the
turning plate (转盘) is a pure ring permutation: on every plate tested, all 8 stars and all 8 doors
sit exactly at R^k of their home palaces.

**Markov chains — Qimen (Consult › Forecast › Markov dynamics).** The question is recast for 120
consecutive double-hours. Each verdict is a state (Favourable, Workable, Guarded, Unfavourable),
and the 4 × 4 transition matrix P is estimated from the 119 transitions with Laplace smoothing
(α = 0.5). From P: the stationary distribution (πP = π), n-step probabilities from the present state
(e·Pⁿ for n = 1, 3, 6, 12), the expected first-passage time to Favourable (solving h = 1 + P₀h on the
other three states by Gaussian elimination), the mean stay per state 1/(1−Pᵢᵢ), and the entropy
rate. The engine is deterministic, so the chain summarises how the reading moves; it does not claim
the hours are random.

**Graph theory — Bazi (Chart › Bazi › Network topology).** The eight characters are nodes. Edges
are 相生 and 相克 flows weighted by proximity (same pillar or touching 1.0, diagonal 0.6, two apart
0.5, remote 0.25), stem 五合 and clashes, branch 六合, 三合, 六冲, 六害 and 刑. Computed: PageRank on the
generating and combining flow (where qi accumulates), Brandes betweenness with distance = 1/weight
(the bridge character), harmony clusters by union–find on close contact, articulation points of the
close-contact graph, the Day Master's net flow (generated and peers in, minus pressure and drain),
and structural density. Element relations link every pair, so density counts only structural
relations. An SVG network draws the touching flows and every structural relation, with node size
proportional to PageRank.

**Fourier analysis and harmonic oscillators — Bazi and Qimen.** Chart › Forecast transforms 120
years of annual scores from birth (annual 0.618 + luck pillar 0.382); Consult › Forecast transforms
the question's 120 double-hours. The linear trend is removed by least squares first, and the
full-window term is excluded, so slow drift is not reported as a cycle. The four strongest
frequencies — one per spectral neighbourhood, to suppress leakage — become oscillators
A·cos(2πkt/N + φ) with period, amplitude, share of variance (Parseval) and current phase. Their sum
plus the trend is drawn against the actual series, and gives the next harmonic peak and trough.
Bazi and Qimen are built from 10-, 12- and 60-unit cycles, so the spectrum largely recovers those;
what it adds is which cycle dominates and where the present sits in its phase. A low share explained
is itself informative: it means hour-to-hour detail outweighs any rhythm.

Chart colours were checked with a palette validator on the app's dark surface: the score series
(#B8892A) and the harmonic fit (#4F8FC4) pass lightness, chroma, colour-vision-deficiency
separation (ΔE 20.9), normal-vision separation (ΔE 22.5) and contrast. The fit is also dashed, and
every chart has a legend, direct labels, a hover crosshair and a data-table view.

All three results feed the AI prompts: the Qimen forecast gains a "dynamics" section, the Bazi
forecast a "harmonics" section, and the Chart › Bazi reading a "network" section.

### Second wave: entropy, game theory, non-linear dynamics, fuzzy logic

On Consult › Forecast and Chart › Bazi every quantitative block now sits in one collapsible
**Quantitative analysis** group whose summary line carries the headline figures, so the reading
itself stays uncluttered.

**Shannon entropy — chart clarity.** H = −Σ p log₂ p, normalised by log₂ n, over the plate's
element balance, the distribution of supportive flow and the ten-day verdict mix (Qimen), or the
element shares, the PageRank distribution and the combination/conflict mix (Bazi; the last is left
out when a chart has neither, since it is undefined rather than clear). Raw entropy of five
near-equal shares sits near 1 for most charts, so it is reported as a **percentile** against a
reference population: 3,000 Bazi charts and 400 Qimen casts, generated reproducibly by
`tools/calibrate-entropy.js` (seed 20261018) and embedded as quantile tables in `mathlab.js`.

**Game theory — host against guest.** Qimen's 主 (earth plate, the side that holds) and 客 (heaven
plate, the side that moves first) define a 3 × 3 zero-sum game over Attack, Hold and Maneuver. Its
inputs come from the cast: the seat advantage a (element relation of the two palaces plus net
support, void penalties), the guest-over-host tilt t (heaven-plate strength of stems and stars minus
earth-plate strength of stems and doors), the host's rest advantage ½ (主逸客劳), the value of
striking a side in transit ½ (半渡而击), and each side's gain from moving to a better palace. The
table is antisymmetric under swapping sides. The mixed Nash equilibrium is found by fictitious
play — checked by indifference, and on rock-paper-scissors it returns ⅓ each at value 0 — along
with any pure saddle point, the maximin move and the best response to each move. A negative game
value is presented as damage limitation, with postponement as the better option.

**Non-linear dynamics — sensitivity and tipping points.** Fitting Lorenz equations to chart scores
would be decoration: the chart has no differential equations for them to describe. What applies is
measured instead. The engine is a discrete map of time, so its butterfly effect sits at boundaries.
For Qimen: the largest Lyapunov exponent by Rosenstein's method on a delay embedding (0 on a
periodic signal, 0.65 on the logistic map at r = 3.99, against a true ln 2 ≈ 0.69), the next step's
jump against the typical one, hours to the next solar term (where the whole plate re-casts),
bifurcations (single-step jumps of two or more verdict bands) and regimes by binary segmentation of
the mean. For Bazi: the chart recomputed with the birth time shifted by up to two hours either way,
flagging any shift that flips a pillar, the strength verdict or the favourable elements, plus the
distance to the hour, month (節) and day boundaries and the luck-pillar start's sensitivity
(about 5 days per hour of error).

**Fuzzy logic — graduated seasonal strength.** Each element has a trapezoidal membership over solar
longitude (Wood 315°–27°, Fire 45°–117°, Metal 135°–207°, Water 225°–297°, Earth the four 18°
土用 windows before each 立), softened over 8° at every boundary and summing to 1 everywhere.
旺相休囚死 become degrees and strength their weighted mean. Effective interactions use the product
t-norm: a controls b with force s_a·(1 − s_b). Chart › Bazi charts the Day Master's fuzzy strength
through the year against the crisp month-branch model; the fuzzy model cross-fades where the crisp
one jumps, and it limits Earth to the classical 土用 days rather than the whole 辰戌丑未 month.

### The same four frameworks on Zi Wei and San Cai

Each is mapped onto what the system actually decides, not copied from Qimen.

**Zi Wei (Chart › Zi Wei › Quantitative analysis).**
- *Game theory* — this flow year's Life-palace field against its 交友 field (friends, rivals,
  subordinates). Initiative comes from where the year's 化权 and 化忌 fall; Maneuver is valued by each
  side's 迁移 (movement) palace; the seat advantage is the difference of the two fields' scores. The
  payoff table and solver are shared with Qimen (`buildGame`).
- *Entropy* — how evenly the board's weight spreads across the twelve palaces, the mix of brightness
  grades and 吉 against 煞, ranked against 3,000 reference boards (now part of
  `tools/calibrate-entropy.js`).
- *Fuzzy logic* — the 大限 handover as a two-year cross-fade rather than a switch on a birthday,
  charted against the crisp step, with a flag when the person is inside a handover.
- *Non-linear dynamics* — the board recomputed with the birth time shifted up to two hours either way.
  The hour picks the Life palace, so Zi Wei is far more fragile than Bazi; a shift can move the Life
  palace, the 局, 紫微 and the Body palace. Life chapters come from binary segmentation of a five-year
  moving average of the 120-year flow-year series, with a Lyapunov exponent of that series.

**San Cai (each mandate's full sheet › Quantitative analysis).**
- *Game theory* — in a meeting the counterpart sits facing you, so their palace is the one opposite
  your facing palace on the same hour plate; the Qimen game is then solved across the table.
- *Fuzzy logic* — each layer maps to membership in "aligned" (40 → 70), combined by the minimum
  (Gödel t-norm) and the product. San Cai's premise is that all three layers agree, so the weakest
  layer should cap the result; the crisp composite is a weighted average that lets a strong layer
  mask a weak one, and the sheet says so when it does.
- *Entropy* — how decisive the window is: a Boltzmann distribution (τ = 4 points) over the top 20
  candidates, its normalised entropy, and the lead over the runner-up.
- *Non-linear dynamics* — what a one-double-hour slip costs, a Lyapunov exponent over 60 double-hours
  of the goal's Man layer, bifurcations, and whether a 節 near the window changes the monthly flying
  star and with it the best sector.

Both feed the AI: the Zi Wei forecast gains "stance" and "uncertainty" sections, and the San Cai
briefing gains "across the table" and "alignment, decisiveness and slippage".

### Matrix, graph, Markov and Fourier on Zi Wei and San Cai

**Zi Wei.**
- *Flying-star tensor and network* (宫干飞化). Each palace's stem flies its 禄, 权, 科 and 忌 to the
  palaces holding those stars — a rank-3 tensor T[source][target][transformation] (12 × 12 × 4).
  Contracting the transformation mode (禄 +3, 权 +2, 科 +1.5, 忌 −3) gives a 12 × 12 flow matrix whose
  column sums are each palace's net inflow; eigenvector centrality of the symmetrised supportive part
  gives the concentration λ₁/|λ₂|. The same flows as a directed graph give PageRank on 禄权科 (where
  support pools), the obstruction sink, betweenness, 自化 and 互化, and the 忌转忌 chain traced from
  the Life palace until it repeats. A circular diagram draws all 48 flows.
- *Markov chain* over the 120-year flow-year series (Flourishing, Supported, Mixed, Strained),
  estimated over the whole life and anchored on this year.
- *Fourier* over the same series. The flow-year Life palace rotates through twelve palaces and the
  四化 follow the ten stems, so 12- and 10-year cycles are built in; a strong 2-year term is the yin–yang
  alternation of the year stems.

**San Cai.**
- *Principal components.* The top 60 candidate windows form an n × 3 matrix of Heaven, Earth and Man
  scores; its covariance is eigendecomposed by power iteration with deflation. The first component
  names the layer that actually decides between windows, correlations expose trade-offs, and a layer
  with no variance (often Earth within one month) is reported as unable to change the ranking.
- *Campaign path.* Candidate windows are nodes of a time-ordered DAG with an edge wherever the next
  window falls 1–7 days later; dynamic programming finds the longest three-node path — the best
  opening, follow-up and close as a sequence.
- *Markov chain and Fourier* over the goal's Man layer for 120 double-hours from the window
  (Strong, Workable, Marginal, Weak).

## The prompt framework behind every AI reading

All twenty AI prompts pass through one framework in `www/js/ai.js`, applied centrally inside
`call()` so the readings cannot drift apart:

1. **Persona / role constraint.** Each reading has a role — quantitative strategist, risk assessor,
   tactical planner, statistician or knowledge analyst — and an explicit instruction that it is not
   a fortune teller: no destiny language, no guarantees, every recommendation actionable and
   falsifiable. The prompt's own domain role ("a master Bazi analyst") is kept, beneath the persona.
2. **Data anchor.** Use only the coordinates supplied — stems, branches, palaces, stars, doors,
   scores, percentiles, payoffs — cite them, and write "not in the data" rather than invent.
3. **Logic filter.** Conflicting signals (clash against combination, host against guest, an
   auspicious against a hostile structure, the anchor reading against a projection) go into a signed
   ledger: weight = strength × position × timing, summed to a net that decides.
4. **Output schema.** Every structured reading also returns an `actionPlan` of Action / Window /
   Risk / Contingency items and the `conflicts` ledger. They are added to the JSON schema sent to the
   model and rendered as cards above each reading.

| Reading | Default persona |
|---|---|
| Almanac · Day, Consult · San Cai, Search and Strategy, Manifest, Plan a task | Tactical planner |
| Chart · Bazi, Elements, Forecast, Qimen Destiny, Zi Wei, Consult · Forecast, Qimen, Yijing | Quantitative strategist |
| Chart · Relations, Feng Shui and the plan audit | Risk assessor |
| Numbers | Statistician |
| Learn, reading a floor plan | Knowledge analyst (extraction — no plan added) |

**Profile › AI prompts** lists all twenty. For each, choose the persona, switch the structured
output on or off, and add your own refinement; a refinement for every reading sits above them, and
**Preview the frame** shows exactly what will be sent. A signature of each prompt's version and
settings is part of the narrative cache key, so a changed prompt regenerates instead of serving a
reading written under the old one.

Consult › Qimen (cast chart) now has an AI reading of its own — the only analysis screen that lacked
one — fed with the plate, its formations and the plate tensor.

## The method trial (Numbers › Method trial)

Four methods proposed for narrowing 4D and TOTO are implemented faithfully in `www/js/drawmethods.js`
and replayed against the archive with the existing prediction-versus-actual ledger:

| Method | System | What it does |
|---|---|---|
| Bayesian + Monte Carlo | Bazi + Zi Wei | Uniform prior over digits updated by the draw moment's elements, the Day Master and the day's 化禄 palace; 4,000 (4D) or 1,500 (TOTO) simulated tickets, most frequent kept |
| Residues + CRT | San Cai | Heaven (day pillar), Earth (chief star's palace), Man (Day Master) as residues; the Chinese Remainder Theorem indexes the restricted subset |
| Persistent homology | Qimen | Palaces as a point cloud; H₀ bars of the hour and day plates; palaces persistent across both scales supply the digits |
| MDP + value iteration | Qimen + archive | Digit transitions learned from earlier draws only, rewarded by the draw plate's elements |

The trial compares each with the exact chance rate (hypergeometric for TOTO, 23-of-10,000 for 4D),
uses the exact binomial p-value (4D expects only about three hits in 300 draws, where a z-score is
unreliable), and applies a Bonferroni correction across the ten tests. Any result with nominal
p < 0.05 is then replayed automatically on older draws it was not scored on. The pattern-tracking
method only ever sees draws before the one it is predicting.

On the real archive (3,001 TOTO and 5,508 4D draws) every method was at chance after correction, both
before and after the version 9 engine fix. The closest call — Bayesian + Monte Carlo on TOTO, 18 hits in 289 draws against 8.9 expected, p 0.006 —
fell to 29 hits in 877 older draws (3.31% against 3.10% chance, p 0.70) when replicated: a streak,
which ten tests on a fair draw will produce. The screen frames the methods as entertainment and
explains why each cannot change the odds.

## Saved records

Every Consult screen and the Numbers screen has a save button. Records are scoped to the signed-in
profile, hold the full chart snapshot rather than a summary, and keep any AI narrative generated for
them. They are browsable and filterable by type under **Profile › Saved records**, and the whole set
can be exported as JSON.

## Keeping the draw archive current

A WebView cannot execute Python, and Singapore Pools sends no CORS header, so the phone can neither
run the scraper nor read the site. Automation therefore runs one step back, in CI:

`.github/workflows/update-draws.yml` runs `tools/sp_scraper.py` on the draw schedule (Mon, Wed,
Thu, Sat, Sun at 23:30 SGT), merges only new draws into `data/`, and commits them. GitHub then
serves that folder with `access-control-allow-origin: *`, which the app can read.

The app **syncs itself on launch**. If the archive is more than 20 hours old it fetches in the
background — your fork's `data/` folder first if `setOwnRepo()` has been pointed at it, then the
community dataset. Failures are silent, because a stale archive is not worth an error banner on
startup.

The workflow fails loudly rather than committing a header-only file over good data, so a layout
change on the source site surfaces as a red build instead of silent data loss.

## Prediction versus actual

The Numbers analysis replays the app's own derivation against every stored draw and sets it beside
the baseline that pure chance produces.

For Toto the baseline is hypergeometric — 7 numbers chosen against 6 drawn from 49 gives an
expected 0.857 matches per draw and a 3.10% chance of matching three or more. Over 289 replayed
draws the app achieved 4.15%, a z-score of **1.04**. For 4D, 4 sets against 23 prize numbers gives
a 0.92% baseline; observed 0.33%, z of **−1.06**.

Both are **indistinguishable from chance**, which is the correct and expected result. The observed
match distribution (0 matched in 107 draws, 1 in 117, 2 in 53, 3 in 12) gives a mean of 0.896
against the theoretical 0.857 — almost exactly what the mathematics predicts.

This ledger is the honest answer to "can it predict?", and it is more useful than a fabricated tip.
The AI prompt receives the full ledger and is explicitly instructed not to invent predicted numbers
and not to claim frequency analysis improves odds. Anything between roughly −2 and +2 on the
z-score is what random variation produces on its own.

## The draw archive

The Numbers screen has three tabs: today's chart-derived numbers, a **Past results** archive, and an
**Analysis** view.

### Where the data comes from

**Full history — downloaded in-app.** The community dataset at
[Singapore-Pools-Dataset](https://github.com/foooooooooooooooooooooooooootw/Singapore-Pools-Dataset)
logs every prize-winning 4D and TOTO number since 31 May 1986. `raw.githubusercontent.com` sends
`access-control-allow-origin: *`, so the app fetches it directly — no proxy, no pasting. Verified
against the live files: **5,508 4D draws** (126,418 prize numbers, 1986-05-31 to 2026-07-12) and
**3,001 TOTO draws** (1997-07-03 to 2026-07-13), parsed in about half a second and stored in ~1 MB.

The dataset carries two known upstream defects, both handled: 193 TOTO rows dated year `0001` and
5 rows of `NaN`. These are dropped rather than imported as garbage — 3199 − 193 − 5 = 3001, which
is exactly what the parser yields.

**Latest draws — the Python scraper.** `tools/sp_scraper.py` fetches from the official pages:

```bash
pip install requests beautifulsoup4 pandas lxml
python tools/sp_scraper.py --game both --last 20
python tools/sp_scraper.py --game 4d --merge 4d_prizes.csv   # append only new draws
```

It writes CSV in the dataset's own schema (`draw_number,number,date`), so its output imports
straight into the app and can also be committed to a fork of the dataset repo. Draw selection uses
the site's `?sppl=` parameter, which is base64 of `DrawNumber=<n>`. There is a 1.5 s delay between
requests; leave it in place.

**Why the scraper is a separate script rather than a button in the app:** singaporepools.com.sg
sends no `Access-Control-Allow-Origin` header, so no browser or WebView may read it. That is their
server's policy and no client-side change can work around it. The script runs outside the browser,
where the restriction does not apply. The app says exactly this rather than failing vaguely.

### Analysis, and one thing it gets right that most tools get wrong

**Singapore TOTO changed from 6-from-45 to 6-from-49 in October 2014.** Pooling both periods
compares 49 numbers against a uniform expectation when four of them did not exist for two thirds of
the archive. Doing so gives a chi-square of **594 on 48 df** — which would tell a user the draw looks
rigged. It is not; it is an artifact.

The app detects the boundary from the data rather than hard-coding it, analyses each format
separately, and defaults to the current one. Analysed correctly, both eras pass:

| Format | Draws | Chi-square | 5% threshold | Verdict |
|---|---|---|---|---|
| 6 from 49 (Oct 2014 onward) | 1,205 | 38.2 on 48 df | 65.2 | consistent with a fair draw |
| 6 from 45 (to Oct 2014) | 1,796 | 52.9 on 44 df | 60.5 | consistent with a fair draw |

The view also backtests the app's own chart-derived numbers against the archive and reports the hit
rate plainly.

**What the app will not do is tell you this improves your odds.** Draws are independent; a number
seen 176 times and one seen 119 times have exactly the same chance next time. The only real
consequence of number choice is prize *sharing* — popular combinations get split more often. That is
stated on screen and written into the AI prompt so the narrative cannot drift into encouraging the
gambler's fallacy.

## Accuracy

The calendrical core is computed, not tabulated, and was verified against published values:

| Check | Result |
|---|---|
| Solar terms | Within about 6 minutes of published times (Meeus solar longitude) |
| Lunar new year 2023–2026 | All exact |
| Leap months | 2023 闰二月 from 22 Mar, 2025 闰六月 from 25 Jul — both exact |
| Day pillar | 2000-01-01 = 戊午, matching the standard reference |
| Four pillars | 2000-01-01 noon = 己卯 丙子 戊午 戊午 |
| Year boundary | Rolls at Lichun to the minute, not 1 January |
| Qimen | 1,460 consecutive charts, all eight gates placed correctly |
| Qimen Ju table | Matches the web application's table for all 24 solar terms |
| Formations | 133 detectors run clean over 400 randomised charts |
| Mansion anchor | Satisfies the seven-luminary weekday rule on 700/700 days |
| Forecasting | 152 casts across all 19 scenarios, all producing findings |
| Search | 25 randomised criteria sets, zero criteria violations in any hit |
| Manifestation | 64 palace-and-hour combinations, all producing a complete script |

Timezone is taken from the device, so solar term and lunar month boundaries land on the correct
civil day wherever you are.

Conventions used, since traditions differ:

- The day pillar changes at midnight. 23:00–23:59 is the Late Rat hour: still today's day, with the next day's Zi stem.
- Qimen uses the 拆補 yuan method with a rotating (轉盤) plate.
- Zi Wei uses lunar month and day, so an accurate birth hour matters for the chart.
- Luck pillars use the three-days-to-one-year rule.

### Known limits

- The 28-mansion cycle is anchored to 2000-01-01 = 氐. This satisfies the seven-luminary weekday
  constraint, but almanacs differ on the epoch. If yours disagrees, change `XIU_ANCHOR` in
  `www/js/core.js`.
- The Gemini-written narrative analysis from the web app is not included; the app runs offline.
- Solar term times are accurate to minutes, not seconds. A birth within a minute or two of a
  term boundary should be checked against a specialist ephemeris.
- Zi Wei places the fourteen major stars and the twelve palaces. The minor stars and the four
  transformations (四化) are not implemented.
- Day master strength uses a transparent weighted seasonal model. It is a reasonable
  approximation, not a substitute for a practitioner's reading.

---

## Accounts and privacy

Profiles live in `localStorage` on the device. Nothing is uploaded and there is no server. The
PIN is hashed only to stop a casual glance at stored data — it is not cryptographic protection,
and a forgotten PIN cannot be recovered.

---

## Source layout

```
www/
  index.html
  css/app.css
  js/astro.js      Julian day, solar longitude, 24 terms, new moons, lunisolar calendar
  js/core.js       Ganzhi, four pillars, ten gods, day officers, mansions, duty spirits
  js/systems.js    Bazi analysis, Zi Wei, Qimen, Yijing, flying stars, date selection
  js/guidance.js   Five-horizon synthesis and the number module
  js/qpdata.js     Formation library and almanac tables ported from the web app
  js/bazi.js       Di Tian Sui frame, 調候 table, relations, 神煞, domain analysis
  js/qmdj.js       Yong Shen forecasting, formation search, manifestation planner
  js/sancai.js     San Cai orchestration: Heaven, Earth and Man cross-referenced
  js/draws.js      Draw archive: GitHub dataset fetch, CSV import, era-aware analysis
  js/records.js    Per-profile saved records
  js/library.js    Knowledge library: storage, retrieval, prompt injection
  js/fengshui.js   Periods, 24 mountains, natal charts, afflictions, plan geometry
  js/property.js   Saved buildings and floor plans
tools/
  sp_scraper.py    Singapore Pools scraper -> CSV in the dataset schema
  setup-sdk.js     Writes android/local.properties for command-line builds
  make_icons.py    Generates launcher icons, splash screens and the banner logo
  js/ai.js         Gemini and Claude clients, prompt builders, output schemas
  js/app.js        Profiles, routing, rendering
android/           Native project generated by Capacitor
```

---

## A note on what this is

These are traditional interpretive systems with a long history. The app implements them faithfully
and states its reasoning openly, but it does not treat their output as fact about the future. Use
it the way the traditions were used — as a structured prompt for deciding when to push and when to
wait — and keep your own judgement in front of it. Nothing here is medical, legal or financial
advice.
