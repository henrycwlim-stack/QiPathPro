/*
 * QiPath Pro: the user's country (where they live), kept on the profile.
 *
 * One setting feeds every screen that needs a country: Health & Longevity (life tables), Coaching (helplines) and the
 * Insights reports (national turning points next to the world and regional ones). When the profile has none, the
 * country is inferred from the birth time zone, then from this device's time zone.
 *
 * National turning points are years that pushed most lives in that country one way: +1 a broad boom or opening,
 * -1 a recession, crisis or disaster. They are rounded to a single year and kept to well-documented events.
 */
(function (global) {
  'use strict';
  // code: [name, region]
  var LIST = {
    SG: ['Singapore', 'Asia'], MY: ['Malaysia', 'Asia'], HK: ['Hong Kong', 'Asia'], CN: ['China', 'Asia'], TW: ['Taiwan', 'Asia'],
    ID: ['Indonesia', 'Asia'], TH: ['Thailand', 'Asia'], PH: ['Philippines', 'Asia'], VN: ['Vietnam', 'Asia'], JP: ['Japan', 'Asia'],
    KR: ['South Korea', 'Asia'], IN: ['India', 'Asia'], AU: ['Australia', 'Oceania'], NZ: ['New Zealand', 'Oceania'],
    GB: ['United Kingdom', 'Europe'], US: ['United States', 'Americas'], CA: ['Canada', 'Americas'], OTHER: ['Another country', '']
  };
  var ORDER = ['SG', 'MY', 'HK', 'CN', 'TW', 'ID', 'TH', 'PH', 'VN', 'JP', 'KR', 'IN', 'AU', 'NZ', 'GB', 'US', 'CA', 'OTHER'];
  var ZONE = { 'Asia/Singapore': 'SG', 'Asia/Kuala_Lumpur': 'MY', 'Asia/Kuching': 'MY', 'Asia/Hong_Kong': 'HK', 'Asia/Shanghai': 'CN',
    'Asia/Taipei': 'TW', 'Asia/Jakarta': 'ID', 'Asia/Makassar': 'ID', 'Asia/Bangkok': 'TH', 'Asia/Manila': 'PH', 'Asia/Ho_Chi_Minh': 'VN',
    'Asia/Saigon': 'VN', 'Asia/Tokyo': 'JP', 'Asia/Seoul': 'KR', 'Asia/Kolkata': 'IN', 'Asia/Calcutta': 'IN', 'Pacific/Auckland': 'NZ',
    'Europe/London': 'GB', 'Pacific/Honolulu': 'US' };
  function fromZone(tz) {
    if (!tz) return null;
    if (ZONE[tz]) return ZONE[tz];
    if (/^Australia\//.test(tz)) return 'AU';
    if (/^America\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax|St_Johns|Regina|Montreal)/.test(tz)) return 'CA';
    if (/^America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Indiana|Boise)/.test(tz)) return 'US';
    return null;
  }
  function device() { try { return fromZone(Intl.DateTimeFormat().resolvedOptions().timeZone || ''); } catch (e) { return null; } }
  /** The user's country: the profile setting, else the birth zone, else this device. { code, name, region, source }. */
  function of(user) {
    var c = user && user.country && LIST[user.country] ? user.country : null, src = 'profile';
    if (!c) { c = user && user.birth ? fromZone(user.birth.zone) : null; src = 'birth'; }
    if (!c) { c = device(); src = 'device'; }
    if (!c) { c = 'OTHER'; src = 'none'; }
    return { code: c, name: LIST[c][0], region: LIST[c][1], source: src };
  }
  function options(sel) {
    return ORDER.map(function (k) { return '<option value="' + k + '"' + (k === sel ? ' selected' : '') + '>' + LIST[k][0] + '</option>'; }).join('');
  }

  var EVENTS = {
    SG: [[1985, -1, 'Singapore\'s first post-independence recession'], [2001, -1, 'the 2001 recession, Singapore\'s worst until then'],
      [2007, 1, 'the 2007 property and stock boom'], [2010, 1, 'record growth of over 14% after the crisis']],
    MY: [[1986, -1, 'the 1985–86 commodity recession'], [1998, -1, 'the ringgit crisis and capital controls'], [2010, 1, 'the post-crisis rebound'],
      [2015, -1, 'the 1MDB scandal and the ringgit slump']],
    HK: [[1983, -1, 'the currency crisis before the dollar peg'], [1993, 1, 'the early-1990s property and stock boom'], [1997, -1, 'the handover year crash'],
      [2003, -1, 'SARS and the deflation trough'], [2007, 1, 'the 2007 stock market peak'], [2019, -1, 'the year of mass protests']],
    CN: [[1989, -1, 'the 1989 crisis and crackdown'], [1992, 1, 'Deng Xiaoping\'s southern tour and the reform boom'], [2001, 1, 'entry to the WTO'],
      [2021, -1, 'the property crisis (Evergrande)'], [2022, -1, 'the year of city lockdowns']],
    TW: [[1990, -1, 'the stock market crash'], [1999, -1, 'the Chi-Chi earthquake'], [2001, -1, 'Taiwan\'s 2001 recession'],
      [2010, 1, 'over 10% growth after the crisis'], [2021, 1, 'the semiconductor boom']],
    ID: [[1998, -1, 'the krismon crisis and the fall of Suharto'], [2004, -1, 'the Indian Ocean tsunami'], [2010, 1, 'the commodities and consumer boom']],
    TH: [[1988, 1, 'the late-1980s boom'], [1997, -1, 'the baht crisis'], [2006, -1, 'the 2006 coup'], [2011, -1, 'the great floods'], [2014, -1, 'the 2014 coup']],
    PH: [[1984, -1, 'the debt crisis after the Aquino assassination'], [1991, -1, 'the Pinatubo eruption and power crisis'], [2012, 1, 'the high-growth years'],
      [2013, -1, 'Typhoon Haiyan']],
    VN: [[1986, 1, 'Doi Moi reforms'], [1995, 1, 'normalised US ties and the investment boom'], [2007, 1, 'entry to the WTO'], [2011, -1, 'the inflation crisis']],
    JP: [[1988, 1, 'the bubble economy at its height'], [1990, -1, 'the bubble bursting'], [1995, -1, 'the Kobe earthquake'], [1997, -1, 'the bank failures'],
      [2011, -1, 'the Tohoku earthquake and tsunami'], [2013, 1, 'Abenomics']],
    KR: [[1988, 1, 'the Seoul Olympics boom'], [1997, -1, 'the IMF crisis'], [2003, -1, 'the credit-card crisis'], [2010, 1, 'the export-led rebound']],
    IN: [[1991, -1, 'the balance-of-payments crisis'], [2005, 1, 'the mid-2000s growth boom'], [2016, -1, 'demonetisation']],
    AU: [[1983, -1, 'the early-1980s recession'], [1991, -1, 'the recession "we had to have"'], [2006, 1, 'the mining boom'], [2020, -1, 'the bushfires and COVID']],
    NZ: [[1987, -1, 'the share-market crash, hit harder than most'], [2011, -1, 'the Christchurch earthquake']],
    GB: [[1979, -1, 'the Winter of Discontent'], [1992, -1, 'Black Wednesday'], [2000, 1, 'the long late-1990s expansion'], [2016, -1, 'the Brexit vote'],
      [2022, -1, 'the cost-of-living crisis']],
    US: [[1982, -1, 'the early-1980s recession'], [1997, 1, 'the late-1990s boom'], [2001, -1, '9/11 and the recession'], [2008, -1, 'the subprime collapse']],
    CA: [[1982, -1, 'the early-1980s recession'], [1991, -1, 'the early-1990s recession'], [2015, -1, 'the oil-price collapse']]
  };
  function events(code) { return (EVENTS[code] || []).map(function (e) { return { y: e[0], dir: e[1], what: e[2], scope: LIST[code][0] }; }); }

  global.QPCountry = { LIST: LIST, ORDER: ORDER, of: of, fromZone: fromZone, device: device, options: options, events: events, EVENTS: EVENTS };
})(typeof window !== 'undefined' ? window : globalThis);
