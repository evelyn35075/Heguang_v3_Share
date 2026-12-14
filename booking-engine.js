// 禾光洋食｜純前端訂位規則引擎（完整對應 Notebook 第 3 節 Booking 規則）
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.HeguangBooking = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const WELCOME = '禾光洋食您好';
  const DONE = '好的，已幫您訂位完成，感謝您的預訂，期待您的光臨！';
  const RETRY = '不好意思，可以請您再說一次嗎？';
  const CLOSED = '不好意思，我們那個時候休息唷！';
  const LUNCH_LATE = '不好意思，我們中午訂位最晚是一點唷！';
  const DINNER_LATE = '不好意思，我們晚上訂位最晚是八點半唷！';
  const MONDAY = '不好意思，我們週一公休唷！';
  const ASK_CHAIR = '請問小朋友需要兒童座椅嗎？';
  const TOO_MANY = '不好意思，兒童座椅數量不能超過小朋友人數。';
  const FULL = '不好意思，六點的靠窗座位客滿了，改成六點半可以嗎？';
  const EXAMPLE_PHONE = '0912345678';
  const WEEK = '一二三四五六日';
  const LUNCH = ['11:30', '12:00', '12:30', '13:00'];
  const DINNER = ['17:00', '17:30', '18:00', '18:30', '19:00', '19:30', '20:00', '20:30'];
  const SLOTS = LUNCH.concat(DINNER);
  const DATE_CHOICES = ['今天', '明天', '後天', '本週六', '本週日'];
  const SEATS = ['靠窗', '一般', '皆可'];

  // 簡易簡繁常見字對照（涵蓋訂位語句常見字）
  const S2T = {
    '点': '點', '号': '號', '周': '週', '两': '兩', '个': '個', '们': '們',
    '这': '這', '那': '那', '么': '麼', '请': '請', '问': '問', '订': '訂',
    '预': '預', '约': '約', '确': '確', '认': '認', '误': '誤', '对': '對',
    '错': '錯', '没': '沒', '有': '有', '无': '無', '查': '查', '询': '詢',
    '显': '顯', '示': '示', '时': '時', '间': '間', '钟': '鐘', '午': '午',
    '晚': '晚', '餐': '餐', '饭': '飯', '桌': '桌', '窗': '窗', '边': '邊',
    '户': '戶', '选': '選', '择': '擇', '偏': '偏', '爱': '愛', '欢': '歡',
    '儿': '兒', '童': '童', '椅': '椅', '张': '張', '数': '數', '量': '量',
    '超': '超', '过': '過', '需': '需', '补': '補', '改': '改', '换': '換',
    '为': '為', '称': '稱', '呼': '呼', '姓': '姓', '陈': '陳', '张': '張',
    '黄': '黃', '刘': '劉', '杨': '楊', '许': '許', '郑': '鄭', '谢': '謝',
    '罗': '羅', '简': '簡', '钟': '鍾', '苏': '蘇', '庄': '莊', '萧': '蕭',
    '叶': '葉', '赖': '賴', '吴': '吳', '赵': '趙', '卢': '盧', '颜': '顏',
    '孙': '孫', '邓': '鄧', '蒋': '蔣', '纪': '紀', '连': '連', '冯': '馮',
    '欧': '歐', '汤': '湯', '马': '馬', '温': '溫', '蓝': '藍', '邹': '鄒',
    '严': '嚴', '韩': '韓', '陆': '陸', '钱': '錢', '龙': '龍', '齐': '齊',
    '贺': '賀', '关': '關', '双': '雙', '机': '機', '话': '話', '号': '號',
    '码': '碼', '谢': '謝', '烦': '煩', '帮': '幫', '给': '給', '带': '帶',
    '来': '來', '进': '進', '还': '還', '开': '開', '关': '關', '停': '停',
    '满': '滿', '设': '設', '重': '重', '随': '隨', '意': '意', '关': '關',
    '系': '係', '实': '實', '资': '資', '料': '料', '栏': '欄', '项': '項'
  };

  function traditional(text) {
    const nfkc = String(text ?? '').normalize('NFKC');
    let out = '';
    for (const ch of nfkc) out += S2T[ch] || ch;
    return out.trim();
  }

  function numberZh(n) {
    n = parseInt(n, 10);
    const digits = '零一二三四五六七八九';
    if (n >= 0 && n < 10) return digits[n];
    if (n >= 10 && n < 100) {
      return (n >= 20 ? digits[Math.floor(n / 10)] : '') + '十' + (n % 10 ? digits[n % 10] : '');
    }
    return String(n).split('').map(x => digits[parseInt(x, 10)]).join('');
  }

  // 日期工具（不依賴本地時區，統一以 YYYY-MM-DD 純日期計算，台灣時間 UTC+8）
  function makeDay(y, m, d) {
    const dt = new Date(Date.UTC(y, m - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
      return null;
    }
    return { y, m, d };
  }

  function dayToNum(day) {
    return Date.UTC(day.y, day.m - 1, day.d);
  }

  function dayLt(a, b) { return dayToNum(a) < dayToNum(b); }
  function dayEq(a, b) { return a && b && a.y === b.y && a.m === b.m && a.d === b.d; }

  function addDays(day, delta) {
    const dt = new Date(Date.UTC(day.y, day.m - 1, day.d + delta));
    return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
  }

  // Python weekday(): Monday=0 ... Sunday=6
  function weekday(day) {
    const wd = new Date(Date.UTC(day.y, day.m - 1, day.d)).getUTCDay();
    return (wd + 6) % 7;
  }

  function nowTwParts() {
    const now = new Date(Date.now() + 8 * 3600 * 1000);
    return {
      day: { y: now.getUTCFullYear(), m: now.getUTCMonth() + 1, d: now.getUTCDate() },
      hhmm: String(now.getUTCHours()).padStart(2, '0') + ':' + String(now.getUTCMinutes()).padStart(2, '0')
    };
  }

  function todayTw() {
    return nowTwParts().day;
  }

  function servicePeriod(hhmm) {
    if (hhmm >= '11:30' && hhmm <= '14:00') return 'lunch';
    if (hhmm >= '17:00' && hhmm <= '21:30') return 'dinner';
    return '';
  }

  function timeProblem(day, hhmm) {
    if (day && weekday(day) === 0) return MONDAY;
    if (!hhmm) return '';
    if (hhmm >= '13:01' && hhmm <= '14:00') return LUNCH_LATE;
    if (hhmm >= '20:31' && hhmm <= '21:30') return DINNER_LATE;
    if (!servicePeriod(hhmm)) return CLOSED;
    return '';
  }

  function mealWords(t) {
    if (/午餐|中午|午間|午飯/.test(t)) return 'lunch';
    if (/晚餐|晚上|晚間|晚飯|傍晚|明晚|今晚|後晚/.test(t)) return 'dinner';
    return '';
  }

  const DIGITS_KEYS = '零〇一壹二貳兩两三參四肆五伍六陸七柒八捌九玖洞幺么拐勾ＯOo';
  const DIGITS_VALS = '001122223344556677889901179000';
  const DIGITS = {};
  for (let i = 0; i < DIGITS_KEYS.length; i++) DIGITS[DIGITS_KEYS[i]] = DIGITS_VALS[i];

  const NUM = '[零〇一二三四五六七八九十兩两0-9]+';

  function parseNumber(text) {
    let t = '';
    for (const c of text) t += DIGITS[c] !== undefined ? DIGITS[c] : c;
    if (t.includes('十')) {
      const idx = t.indexOf('十');
      const a = t.slice(0, idx);
      const b = t.slice(idx + 1);
      if ((a && !/^\d+$/.test(a)) || (b && !/^\d+$/.test(b))) return -1;
      return parseInt(a || '1', 10) * 10 + parseInt(b || '0', 10);
    }
    return /^\d+$/.test(t) ? parseInt(t, 10) : -1;
  }

  function parseDate(t, today) {
    const terms = [
      ['大後天', 3], ['後天', 2], ['後晚', 2], ['明天', 1], ['明晚', 1],
      ['明日', 1], ['今早', 0], ['明早', 1], ['今天', 0], ['今晚', 0], ['今日', 0]
    ];
    for (const [term, days] of terms) {
      if (t.includes(term)) return addDays(today, days);
    }
    let m = t.match(new RegExp(`(?:(\\d{4})[年/\\-])?(${NUM})[月/\\-](${NUM})(?:日|號)?`));
    if (m) {
      const y = m[1], mo = parseNumber(m[2]), d = parseNumber(m[3]);
      let dd = makeDay(y ? parseInt(y, 10) : today.y, mo, d);
      if (!dd) throw new Error('請提供有效的用餐日期，例如明天或後天。');
      if (!y && dayLt(dd, today)) {
        dd = makeDay(dd.y + 1, dd.m, dd.d);
      }
      if (!dd || dayLt(dd, today)) throw new Error('請提供有效的用餐日期，例如明天或後天。');
      return dd;
    }
    m = t.match(/(下下|下|這|本)?(?:個)?(?:週|周|星期|禮拜)([一二三四五六日天1-7])/);
    if (m) {
      const offset = m[1] || '';
      const wd = m[2];
      const k = /^\d$/.test(wd) ? parseInt(wd, 10) - 1 : WEEK.indexOf(wd.replace('天', '日'));
      let delta = k - weekday(today);
      if (offset === '下' || offset === '下下') delta += 7 * offset.length;
      if (delta < 0) delta += 7;
      return addDays(today, delta);
    }
    m = t.match(new RegExp(`(${NUM})(?:日|號)(?!碼)`));
    if (m) {
      const d = parseNumber(m[1]);
      for (const offset of [0, 1]) {
        const totalMonths = today.y * 12 + (today.m - 1) + offset;
        const y = Math.floor(totalMonths / 12);
        const mo = (totalMonths % 12) + 1;
        const dd = makeDay(y, mo, d);
        if (dd && !dayLt(dd, today)) return dd;
      }
      throw new Error('請提供有效的用餐日期，例如明天或後天。');
    }
    if (t.includes('昨天') || t.includes('前天')) {
      throw new Error('請說今天或以後的日期。');
    }
    return null;
  }

  function parseTime(t) {
    t = t.replace(/((?:週|周|星期|禮拜)[一二三四五六日天1-7])/g, '$1 ');
    t = t.replace(/(?<!\d)(\d{1,2})\.(5|半)(?!\d)/g, '$1點半');
    t = t.replace(/點鐘/g, '點').replace(/小時/g, '');
    const clock = t.match(/(?<!\d)(\d{1,2}):(\d{1,2})(?!\d)/);
    let h, m;
    if (clock) {
      h = parseInt(clock[1], 10);
      m = parseInt(clock[2], 10);
    } else {
      const match = t.match(new RegExp(`(${NUM})(?:點|時)(?!間)`));
      if (!match) return null;
      h = parseNumber(match[1]);
      const tail = t.slice(match.index + match[0].length);
      m = 0;
      if (tail.startsWith('半')) {
        m = 30;
      } else if (tail.startsWith('一刻') || tail.startsWith('三刻')) {
        m = tail[0] === '一' ? 15 : 45;
      } else if (!/^[ ，,、]/.test(tail)) {
        const val = tail.match(new RegExp(`^(${NUM})(分(?:鐘)?|個|位|人|大|小|名|張|桌|歲|號|月|日)?`));
        if (val) {
          let numeric = val[1];
          const unit = val[2] || '';
          if (unit && !unit.startsWith('分')) {
            numeric = (numeric.length > 1 && parseNumber(numeric.slice(0, -1)) >= 10) ? numeric.slice(0, -1) : '';
          }
          if (numeric) m = parseNumber(numeric);
        }
      }
    }
    if (!(h >= 0 && h <= 23) || !(m >= 0 && m <= 59)) {
      throw new Error('請說有效的時間，例如晚上六點半。');
    }
    const morning = /凌晨|清晨|早上|早晨|上午|早點|今早|明早|半夜/.test(t);
    if (morning && h === 12 && !t.includes('上午')) h = 0;
    if (h >= 1 && h <= 11 && !morning) {
      if (/下午|晚上|晚間|晚餐|晚飯|明晚|後晚|今晚|傍晚/.test(t)) {
        h += 12;
      } else if (h <= 10 && (!clock || clock[1].length === 1 || mealWords(t) === 'lunch')) {
        h += 12;
      }
    }
    if (h === 12 && /午夜|半夜|晚上|深夜/.test(t)) h = 0;
    return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
  }

  const CHILD = '(?:小朋友|小孩子|小孩兒?|小寶寶|小童|幼童|兒童(?!座椅|椅)|孩子|寶寶|嬰兒|小(?!時|姐|份|桌|菜|說|吃))';
  const ADULT = '(?:大人|成人|大(?!約|概|桌|家|後天|小))';
  const CLASSIFIER = '(?:個|位|名|人)?';

  function checkParty(n) {
    if (!(n >= 1 && n <= 8)) throw new Error('教學系統接受一到八位，請再說一次人數。');
    return n;
  }

  function partyInfo(t) {
    let text = t.replace(/三個?打兩小/g, '三大兩小');
    text = text.replace(/(點|時)([零〇一二三四五六七八九十兩两0-9]+)(?=[_，,、。]|分)/g, '$1_');
    text = text.replace(/([週周]|禮拜|星期)([一二三四五六日天1-7])/g, '$1$2_');
    text = text.replace(/(?<![0-9])\d{1,2}:\d{1,2}/g, '_');
    text = text.replace(/(點|時)(?:[一二三四五]十|[1-5][0-9])(?=[一二三四五六七八九兩1-9](?:位|個|名|人|大|小))/g, '$1_');
    const adults = text.match(new RegExp(`(${NUM})${CLASSIFIER}${ADULT}`));
    const kids = text.match(new RegExp(`(${NUM})${CLASSIFIER}${CHILD}`));
    let a = adults ? parseNumber(adults[1]) : null;
    let k = kids ? parseNumber(kids[1]) : null;
    if (/(?:沒有|沒帶|沒有帶|無|不帶|不含)(?:小朋友|小孩|兒童|孩子|寶寶)/.test(text)) {
      k = 0;
    } else if (k === null && /(?:小朋友|小孩子|小孩|兒童(?!座椅|椅)|孩子|寶寶|嬰兒|幼童)/.test(text)) {
      k = -1;
    }
    const masked = text.replace(new RegExp(`(${NUM})${CLASSIFIER}(?:${ADULT}|${CHILD})`, 'g'), '_');
    const total = masked.match(new RegExp(`(${NUM})(?:位|個人|人|名)(?!數)`));
    let n = total ? parseNumber(total[1]) : null;
    if (a !== null && k !== null && k >= 0) {
      if (n !== null && a + k !== n) throw new Error('請重新確認大人和小朋友的人數。');
      n = a + k;
    } else if (a !== null && k === null) {
      n = a;
    } else if (n !== null && k !== null && k >= 0) {
      if (k > n) throw new Error('請重新確認大人和小朋友的人數。');
      a = n - k;
    }
    if (n !== null) checkParty(n);
    if ((a !== null && a > 8) || (k !== null && k > 8)) {
      throw new Error('教學系統接受一到八位，請再說一次人數。');
    }
    return [n, a, k];
  }

  function chairNumber(t, standalone = false) {
    const noSet = new Set(['否', '沒有', '不', '免', '不用了', '不用謝謝', '不會', '沒關係']);
    if (/不用|不需要|不必|不要|不需|用不到|免了|不想要|都不用|沒需要|毋免|不安裝/.test(t) || noSet.has(t)) {
      return 0;
    }
    let m = t.match(new RegExp(`(${NUM})(?:張|把|台|座|個(?:兒童座椅|兒童椅|小孩椅))`));
    if (m) return parseNumber(m[1]);
    if (standalone) {
      m = t.match(new RegExp(`^(?:我|我們|麻煩|請|好|幫我|需要|要|給我|給|準備|共|是|會用到|來|再|改成|改為|想要|想要用)*(${NUM})(?:個|張|把|座|台|份)?(?:就好|好了|謝謝|就可以)?$`));
      if (m) return parseNumber(m[1]);
    }
    return null;
  }

  function parseSeat(t) {
    if (/不要靠窗|不用靠窗|一般|普通|非靠窗|不靠窗|不想靠窗/.test(t)) return '一般';
    if (/皆可|不限|不拘|都可以|都可|隨便|沒關係|沒偏好|沒有偏好|都行|沒有要求|都好|均可|隨意/.test(t)) return '皆可';
    if (/靠窗|窗邊|窗戶|窗旁|靠床|靠創|靠倉|靠川/.test(t)) return '靠窗';
    return '';
  }

  function fmtDate(day) {
    return day ? `${day.m} 月 ${day.d} 日（週${WEEK[weekday(day)]}）` : '';
  }

  function dateVoice(day) {
    return [numberZh(day.m) + '月' + numberZh(day.d) + '日', '週' + WEEK[weekday(day)]];
  }

  function sayTime(v, period = true) {
    const [h, m] = v.split(':').map(x => parseInt(x, 10));
    const p = (h >= 11 && h <= 13) ? '中午' : (h < 17 ? '下午' : '晚上');
    const extra = m === 30 ? '半' : (m ? (m < 10 ? '零' : '') + numberZh(m) + '分' : '');
    return (period ? p : '') + numberZh((h % 12) || 12) + '點' + extra;
  }

  const DEF_SURNAME = {
    '雙木林': '林', '双木林': '林', '雙目林': '林', '雙木臨': '林', '商木林': '林', '莊木林': '林',
    '雙木麟': '林', '霜木林': '林', '雙木凌': '林', '雙木淋': '林', '雙木琳': '林', '雙木霖': '林', '二木林': '林',
    '蔡英文的蔡': '蔡', '蔡英文的菜': '蔡', '草字頭的蔡': '蔡', '草頭蔡': '蔡',
    '耳東陳': '陳', '耳東晨': '陳', '耳東成': '陳', '耳東城': '陳', '耳東前': '陳', '耳朵的耳東西的東': '陳',
    '木子李': '李', '弓長張': '張', '口天吳': '吳', '三橫一豎王': '王',
    '言午許': '許', '金刀劉': '劉', '田黃黃': '黃', '古月胡': '胡', '雙人徐': '徐', '草頭黃': '黃', '立早章': '章',
    '三點水江': '江', '子小孫': '孫', '禾木程': '程', '文刀劉': '劉', '寶蓋宋': '宋', '走肖趙': '趙',
    '人可何': '何', '雨田雷': '雷', '草頭蘇': '蘇', '三點水洪': '洪'
  };

  const FAMILY = '陳林黃張李王吳劉蔡楊許鄭謝洪郭邱曾廖賴徐周葉蘇莊呂江何蕭羅高潘簡朱鍾彭游詹胡施沈余趙盧梁顔顏柯翁魏孫戴范方宋鄧杜傅侯曹薛丁卓阮馬董唐温溫藍石蔣古紀姚連馮歐程湯田康姜汪白鄒尤巫鐘黎涂龔嚴韓袁金童陸夏柳凃邵錢伍倪于楊饒易章祝華付龍齊雷段毛賀蕭詹秦錡包辛鮑郝郭曲任孟俞車溫凌花成呂歐蕭冉武艾關翟尹屈顧岳粘王蒲葛';

  function parseSurname(t) {
    for (const [pattern, surname] of [['lin', '林'], ['chen', '陳'], ['cai|tsai', '蔡'], ['wang', '王'], ['li|lee', '李']]) {
      if (new RegExp(`^(?:我姓|姓|我是|我叫)?(?:${pattern})(?![a-z])`, 'i').test(t)) return surname;
    }
    for (const [phrase, name] of Object.entries(DEF_SURNAME)) {
      if (t.includes(phrase)) return name;
    }
    let v = t.replace(/^(?:你好|您好|是的|好的)?(?:我姓|我叫|我的姓是|我叫做|本人姓|姓氏是|姓|我是|訂位人是|改成|改為)?/, '');
    v = v.replace(/(先生|小姐|女士|謝謝|就好|的姓|啦)$/, '');
    for (const name of ['歐陽', '司馬', '諸葛', '上官', '夏侯', '慕容', '皇甫', '張簡']) {
      if (v.startsWith(name)) return name;
    }
    if (v && FAMILY.includes(v[0]) && (
      v.length === 1 ||
      /^(?:我姓|姓|我叫|我是|改成|訂位人是)/.test(t) ||
      v.endsWith('的' + v[0])
    )) return v[0];
    if (v.length > 2 && v[v.length - 2] === '的' && FAMILY.includes(v[v.length - 1])) return v[v.length - 1];
    if (['琳', '霖', '臨', '林林'].includes(v)) return '林';
    if (['菜', '彩'].includes(v)) return '蔡';
    if (['晨', '成陳'].includes(v)) return '陳';
    return '';
  }

  function phoneDigits(t) {
    let raw = '';
    for (const x of t) raw += DIGITS[x] !== undefined ? DIGITS[x] : x;
    return (raw.match(/[0-9]/g) || []).join('');
  }

  function prettyPhone(x) {
    return x && x.length === 10 ? `${x.slice(0, 4)}-${x.slice(4, 7)}-${x.slice(7)}` : '';
  }

  function spokenPhone(x) {
    const zh = '零一二三四五六七八九';
    return prettyPhone(x).split('-').map(g => g.split('').map(i => zh[parseInt(i, 10)]).join('')).join('，');
  }

  const AFFIRM = new Set([
    '對', '對啊', '對的', '對對', '對對對', '是', '是的', '好', '好的', '好啊', '可以',
    '沒錯', '沒錯啊', '正確', '都正確', '是沒錯', '是正確的', '確認', '確認訂位',
    '正確確認訂位', '對確認訂位', '正確的', '對沒錯', '確認無誤', '資料正確',
    '沒問題', '確定', '對的沒錯', '沒錯確認訂位', '是的沒錯', '好確認訂位'
  ]);

  const STAGES = {
    start: '等待訂位', day: '待填日期', hour: '待選時段', party: '待填人數', seat: '待選座位',
    full: '待選時段', name: '待填姓氏', phone: '待填手機', review: '待確認', edit: '修改資料',
    success: '訂位成功', cancel: '確認取消', canceled: '已取消', title: '待選稱呼',
    chair: '兒童座椅', adults: '待填大人數', kids: '待填小朋友人數'
  };

  const QUESTIONS = {
    day: '請問想訂哪一天？', hour: '請問用餐時間是幾點？', party: '請問幾位用餐？',
    seat: '請問有座位偏好嗎？', chair: ASK_CHAIR, adults: '請問有幾位大人？',
    kids: '請問有幾位小朋友？', name: '請問貴姓？', edit: '請問要修改哪一項資料？',
    title: '請問怎麼稱呼您？可以說先生、小姐或不指定。'
  };

  const FIELD = { day: '日期', hour: '時間', party: '人數', seat: '座位', name: '姓氏', phone: '手機', title: '稱呼' };

  class Booking {
    constructor(baseDate = null) {
      this._reset(baseDate);
    }

    _reset(baseDate) {
      this.anchor = baseDate;
      this.stage = 'start';
      this.data = { day: '', hour: '', party: '', seat: '', name: '', phone: '', title: '', adults: null, children: null, chairs: null };
      this.last = '';
      this.previous = '';
      this.reply = WELCOME;
      this.error = false;
      this.code = '';
      this.suggest = '';
      this.period = '';
      this.dated = false;
      this.timeChanged = false;
      this.turns = 0;
      this.errors = 0;
      this.voiceTurns = 0;
      this.hadSuccess = false;
      this.saved = false;
      this.channels = new Set();
    }

    get today() { return this.anchor || todayTw(); }
    get customer() { return this.data.name + this.data.title; }

    say(stage, msg, err = false) {
      this.stage = stage;
      this.reply = msg;
      this.error = err;
      if (err) this.errors += 1;
      return this;
    }

    fail(msg) { return this.say(this.stage, '不好意思，' + msg, true); }
    retry() { return this.say(this.stage, RETRY, true); }

    slotStatus(hhmm) {
      const day = this.data.day;
      if (!day || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(hhmm || '')) return '未開放';
      if (weekday(day) === 0) return '公休';
      if (timeProblem(day, hhmm)) return '休息';
      const now = nowTwParts();
      if (dayLt(day, this.today) || (dayEq(day, this.today) && !this.anchor && hhmm <= now.hhmm)) return '已過';
      if (this.data.seat === '靠窗' && hhmm === '18:00') return '已滿';
      return '可訂';
    }

    available(hhmm) { return this.slotStatus(hhmm) === '可訂'; }
    slots() { return this.period === 'lunch' ? LUNCH : (this.period === 'dinner' ? DINNER : SLOTS); }

    partyLabel(spoken = false) {
      const d = this.data;
      if (!d.party) return '';
      let label = (d.party === 2 ? '兩' : numberZh(d.party)) + '位';
      if (d.chairs) {
        const count = spoken ? (d.chairs === 2 ? '兩' : numberZh(d.chairs)) : String(d.chairs);
        label += '（含' + count + '張兒童座椅）';
      }
      return label;
    }

    summary(spoken = false) {
      const d = this.data;
      const dt = spoken ? dateVoice(d.day).join('，') : fmtDate(d.day);
      const ph = spoken ? spokenPhone(d.phone) : prettyPhone(d.phone);
      return `${this.customer}，${dt}，${sayTime(d.hour)}，${this.partyLabel(spoken)}，${d.seat}。手機是 ${ph}。`;
    }

    request(field) {
      if (field === 'phone') return this.say(field, this.customer + '，請問手機號碼是？');
      return this.say(field, QUESTIONS[field]);
    }

    advance() {
      const d = this.data;
      this.suggest = '';
      const problem = d.day ? timeProblem(d.day, d.hour) : '';
      if (problem) return this.say(problem === MONDAY ? 'day' : 'hour', problem, true);
      if (d.day && !SLOTS.some(v => this.available(v))) {
        return this.say('day', '不好意思，今天沒有可預訂的時段了，請問要改哪一天？', true);
      }
      if (d.day && d.hour && this.slotStatus(d.hour) === '已過') {
        return this.say('hour', '不好意思，這個時段已經過了，請換個時間。', true);
      }
      if (d.children && d.chairs === null) return this.request('chair');
      if (d.children === -1) return this.request('kids');
      if (d.children && d.adults === null && !d.party) return this.request('adults');
      if (d.day && d.hour && this.slotStatus(d.hour) === '已滿') {
        this.suggest = '18:30';
        return this.say('full', FULL);
      }
      for (const k of ['day', 'hour', 'party', 'seat', 'name', 'phone']) {
        if (!d[k]) return this.request(k);
      }
      return this.say('review', this.summary() + '請問以上資料都正確嗎？');
    }

    setChairs(n) {
      const d = this.data;
      if (n < 0 || n > 8 || (d.children !== null && d.children >= 0 && n > d.children)) {
        return this.say('chair', TOO_MANY, true);
      }
      d.chairs = n;
      return this.advance();
    }

    updateGroup(t, info) {
      let [n, a, k] = info;
      const d = this.data;
      if (k === null && n !== null) {
        Object.assign(d, { party: n, adults: n, children: null, chairs: null });
        return;
      }
      if (k !== null) {
        if (n === null && a === null && d.party && !/改成|改為|重新/.test(t)) {
          if (/還有|再加|加上|另外|多帶|多了|再帶/.test(t) || (d.adults && !d.children && this.previous.includes('大人'))) {
            a = d.adults || d.party;
            if (k >= 0) n = checkParty(a + k);
          } else {
            n = d.party;
            if (k > n) throw new Error('請重新確認大人和小朋友的人數。');
            if (k >= 0) a = n - k;
          }
        }
        if (!k && !n && !a) throw new Error('請說一到八位。');
        Object.assign(d, { party: n || '', adults: a, children: k, chairs: null });
      }
    }

    submit(text, titleHint = '', channel = 'text') {
      this.previous = this.last;
      this.last = String(text ?? '').trim().slice(0, 200);
      let raw = traditional(this.last);
      raw = raw.replace(/(?<![0-9])(1?[0-9]|2[0-3])\.(?:5|半)(?![0-9])/g, '$1點半');
      raw = raw.replace(/(\d{1,2}:\d{2})(?=[^0-9]|$)/g, '$1_');
      let t = raw.replace(/[^\p{L}\p{N}_:/\-]/gu, '').replace(/^_+|_+$/g, '');
      t = t.replace(/(?<=確認)定(?:位|為)|(?<=查詢)定(?:位|為)|(?<=取消)定(?:位|為)/g, '訂位');
      const d = this.data;
      this.turns += 1;
      this.channels.add(channel);
      if (channel === 'mic') this.voiceTurns += 1;
      this.dated = false;
      this.error = false;
      this.timeChanged = false;
      const audio = channel === 'mic' || channel === 'clip';

      if (!t || /^(?:呃|喂|嗯|啊|欸|誒|唔|哈|哦|謝謝|字幕|請訂閱|感謝收看|謝謝觀看|我|我要|我想|我想要|我姓|姓|你好嗎)+$/.test(t)) {
        return this.retry();
      }
      if (['重新開始', '重來', '重新訂位', '重設'].includes(t)) {
        this._reset(this.anchor);
        return this;
      }
      if (this.stage === 'cancel') {
        if (['確認取消', '確定取消', '取消訂位', '確定', '沒錯', '對', '確認'].includes(t)) {
          return this.say('canceled', '好的，已經取消訂位。');
        }
        if (['保留訂位', '不要取消', '不取消', '不用', '不要', '否', '返回', '取消操作', '不對'].includes(t)) {
          return this.say('success', '已為您保留原訂位。');
        }
        return this.retry();
      }
      if (['查詢', '查詢訂位', '我要查詢訂位', '我想查詢訂位', '請幫我查詢訂位', '查看訂位', '我的訂位', '查詢我的訂位'].includes(t)) {
        if (this.stage === 'success') return this.say('success', this.summary());
        return this.fail('本頁目前沒有有效的已完成訂位。');
      }
      if (/^(?:請|我要|我想|請幫我|幫我)?取消(?:我的)?訂位$/.test(t)) {
        if (this.stage === 'success') return this.say('cancel', '確定要取消這筆訂位嗎？請說確認取消或保留訂位。');
        if (this.stage === 'canceled') return this.fail('這筆訂位已取消。');
        return this.say('canceled', '已停止這次訂位，沒有送出任何資料。');
      }
      if (this.stage === 'success' || this.stage === 'canceled') return this.retry();
      if (this.stage === 'review' && AFFIRM.has(t)) {
        if (!this.available(d.hour) || (d.children && d.chairs === null)) return this.advance();
        this.code = 'HG-' + String(100 + Math.floor(Math.random() * 900));
        this.hadSuccess = true;
        return this.say('success', DONE);
      }
      if (this.stage === 'full' && AFFIRM.has(t)) {
        d.hour = this.suggest;
        return this.advance();
      }
      if (this.stage === 'full' && ['不要', '不行', '不用', '不對', '不好', '其他時段'].includes(t)) {
        d.hour = '';
        this.suggest = '';
        return this.request('hour');
      }
      if (['修改', '修改資料', '資料不對', '不對', '有錯', '不正確', '我要修改', '錯了', '不對我要修改', '我要修改資料', '更改資料'].includes(t)) {
        return this.request('edit');
      }
      if (this.stage === 'review' && (t.includes('不對') || t.includes('不正確') || t.includes('先不要')) && !/改成|改為/.test(t)) {
        return this.request('edit');
      }
      if ((t === '修改兒童座椅' || t === '更改兒童座椅') && d.children) return this.request('chair');
      for (const [k, label] of Object.entries(FIELD)) {
        if (new RegExp(`^(?:我要|我想|請幫我|請|幫我)?(?:修改|重填|更改|改|換)(?:一下)?(?:用餐)?${label}(?:號碼|偏好)?$`).test(t)) {
          if (k === 'phone' && !d.name) return this.request('name');
          if (k === 'hour') this.period = '';
          return this.request(k);
        }
      }

      if (this.stage === 'chair' || (d.children && /兒童座椅|兒童椅/.test(t) && !t.includes('大人'))) {
        if (/(?:一兩|一二|兩三|二三|三四|四五|五六|六七|七八|一[或到至]兩|兩[或到至]三)(?:張|把|個|座|台)/.test(t)) {
          return this.retry();
        }
        const count = chairNumber(t, true);
        if (count !== null) return this.setChairs(count);
        if (AFFIRM.has(t) || /^(?:是|好|我|我們|要|會|需要|都要|謝謝|麻煩|有|的|啊|喔|唷|請|幫我|準備|兒童座椅)+$/.test(t)) {
          if (t.includes('都要') && d.children > 0) return this.setChairs(d.children);
          return this.say('chair', '請問需要幾張兒童座椅？');
        }
      }
      if (this.stage === 'adults' || this.stage === 'kids') {
        const m = t.match(new RegExp(`^(?:有|共|還有|大人|小孩|小朋友)*(${NUM})(?:個|位|人|名|個人|位大人|個大人|個小孩|位小朋友|大人|小孩|小朋友)?$`));
        if (m) {
          const val = parseNumber(m[1]);
          let a = this.stage === 'adults' ? val : d.adults;
          const k = this.stage === 'kids' ? val : d.children;
          if (d.party && a === null) a = d.party - k;
          if ((a !== null && a < 0) || k < 0 || (a || 0) + k > 8 || (a || 0) + k === 0) {
            return this.fail('請重新確認大人和小朋友的人數。');
          }
          Object.assign(d, { children: k, adults: a, party: a !== null ? a + k : '' });
          if ((d.chairs || 0) > k) {
            d.chairs = null;
            return this.say('chair', TOO_MANY, true);
          }
          return this.advance();
        }
      }
      if (AFFIRM.has(t)) return this.retry();
      const explicit = ['先生', '小姐', '女士', '不指定'].find(s => t.includes(s)) || '';
      if (explicit && d.name && (t.includes('稱呼') || ['先生', '小姐', '女士', '不指定', '改成先生', '改成小姐'].includes(t) || this.stage === 'title')) {
        d.title = explicit === '不指定' ? '' : explicit;
        return this.advance();
      }
      const digits = phoneDigits(t);
      const caller = /我姓|姓氏/.test(t) || Object.keys(DEF_SURNAME).some(k => t.includes(k));
      const dateOrTime = /月|週|星期|禮拜|明天|後天|明晚|今天|點|時|位|大人|成人|小孩|小朋友|兒童|孩子|嬰兒|寶寶|幼童|午餐|中午|晚上|晚餐|靠窗|皆可|一般|:|大.+小|[0-9]\/[0-9]/.test(t);
      const phoneAttempt = this.stage === 'phone' || t.includes('手機') || t.includes('電話') || (digits.length >= 7 && d.name);
      if (phoneAttempt && !caller && !dateOrTime) {
        if (!/^09[0-9]{8}$/.test(digits)) {
          if (audio || !digits) return this.retry();
          return this.fail('請說出 09 開頭的十碼手機號碼。');
        }
        if (!d.name) return this.request('name');
        d.phone = digits;
        return this.advance();
      }
      if (caller || (this.stage === 'name' && !dateOrTime)) {
        const family = parseSurname(t);
        if (!family) return this.retry();
        d.name = family;
        d.title = explicit
          ? (explicit === '不指定' ? '' : explicit)
          : (['先生', '小姐', '女士'].includes(titleHint) ? titleHint : '');
        return this.advance();
      }
      if (['全部時段', '所有時段', '顯示全部時段'].includes(t) && d.day) {
        this.period = '';
        if (weekday(d.day) === 0) return this.advance();
        return this.request('hour');
      }

      let day, hour, period, group, seat;
      try {
        day = parseDate(t, this.today);
        if (day) this.dated = true;
        let words = raw.replace(/(?<=[零〇一二三四五六七八九十兩两0-9])[\s,，、。；;]+(?=[零〇一二三四五六七八九十兩两0-9])/g, '_');
        words = words.replace(/\s+/g, '');
        hour = parseTime(words);
        period = mealWords(t);
        group = partyInfo(words);
        seat = parseSeat(t);
        if (this.stage === 'party' && new RegExp(`^${NUM}個?$`).test(t)) {
          const n = checkParty(parseNumber(t.replace(/個$/, '')));
          group = [n, n, null];
        }
        if ((this.stage === 'hour' || this.stage === 'full') && /^\d{4}$/.test(t)) {
          hour = parseTime(t.slice(0, 2) + ':' + t.slice(2));
        }
        if (this.stage === 'seat' && ['沒有', '不用', '都好', '隨意', '無', '沒差', '都沒差'].includes(t)) seat = '皆可';
        if (group[0] !== null || group[1] !== null || group[2] !== null) this.updateGroup(t, group);
      } catch (exc) {
        this.dated = false;
        return this.fail(exc.message);
      }
      if (day) d.day = day;
      if (seat) d.seat = seat;
      this.timeChanged = Boolean(hour || period) && channel !== 'button';
      if (hour) {
        d.hour = hour;
        this.period = servicePeriod(hour) || period;
      } else if (period) {
        this.period = period;
        if (d.hour && servicePeriod(d.hour) !== period) d.hour = '';
      }
      if (group[2] && /座椅|兒童椅|張/.test(t)) {
        const chairs = chairNumber(t);
        if (chairs !== null) return this.setChairs(chairs);
      }
      const changed = Boolean(day || hour || period || seat || group[0] !== null || group[1] !== null || group[2] !== null);
      if (changed) {
        const cut = /(?:還有|然後|加上|還要|以及|跟|和|我要|需要|幫我|是|想要|我想|我姓|日期是|小朋友有|點多|點幾|幾點|大概|禮拜|星期|這週|下週|個|月|:)$/.test(t);
        const fragment = new RegExp(`(?:晚上|中午|晚餐|午餐|下午|明天|今天|後天|早上)(${NUM})$`).test(t);
        const trailing = audio && new RegExp(`(?:點半?|[0-9]{1,2}:[0-9]{2}|[，,、])\\s*[,，、]\\s*${NUM}[。.]?$`).test(raw);
        const unfinishedGroup = audio && new RegExp(`(?:個大人|位大人|大人|大|個小孩|位小朋友)(?:跟|加|及|和)?${NUM}$`).test(t);
        if ((cut || fragment || trailing || unfinishedGroup) && !timeProblem(d.day, d.hour)) {
          this.advance();
          return this.retry();
        }
        return this.advance();
      }
      if (
        this.stage === 'start' &&
        /^(?:你好|您好|請|我|我們|想要|想|要|幫我|可以|麻煩|一下|訂位|訂桌|用餐|預訂|定位|訂餐|預約|訂個位|訂位子|嗎|謝謝)+$/.test(t) &&
        /訂位|訂桌|用餐|預訂|定位|訂餐|你好|您好|預約|訂個位/.test(t)
      ) {
        return this.advance();
      }
      return this.retry();
    }

    replyParts() {
      const d = this.data;
      const intro = this.dated && d.day ? dateVoice(d.day) : [];
      if (d.phone && (this.stage === 'review' || this.stage === 'success') && this.reply.startsWith(this.customer + '，') && this.reply.includes('手機是')) {
        const seatWord = { '靠窗': '靠窗座位', '一般': '一般座位', '皆可': '座位皆可' }[d.seat];
        const parts = [this.customer, ...dateVoice(d.day), sayTime(d.hour), (d.party === 2 ? '兩' : numberZh(d.party)) + '位'];
        if (d.chairs) parts.push('含' + (d.chairs === 2 ? '兩' : numberZh(d.chairs)) + '張兒童座椅');
        parts.push(seatWord, '手機是', ...spokenPhone(d.phone).split('，'));
        if (this.stage === 'review') parts.push('請問以上資料都正確嗎？');
        return parts;
      }
      if (this.stage === 'phone' && this.reply.endsWith('，請問手機號碼是？')) {
        return [...intro, this.customer, '請問手機號碼是？'];
      }
      return [...intro, this.reply];
    }

    state() {
      const d = Object.assign({}, this.data);
      d.day = fmtDate(d.day);
      d.phone = prettyPhone(d.phone);
      d.partyLabel = this.partyLabel();
      const voice = this.replyParts();
      const spoken = voice.join('，').replace(/09 開頭/g, '零九開頭');
      const dateEcho = (this.dated && d.day && !this.reply.startsWith(this.customer + '，' + d.day)) ? d.day : '';
      const show = Boolean(d.day) && (this.dated || this.timeChanged || ['hour', 'full', 'day'].includes(this.stage));
      return {
        data: d,
        stage: this.stage,
        label: STAGES[this.stage],
        last: this.last,
        reply: this.reply,
        spoken,
        voiceParts: voice,
        code: this.code,
        error: this.error,
        suggest: this.suggest,
        customer: this.customer,
        period: this.period,
        dateEcho,
        showSlots: show,
        dateChoices: DATE_CHOICES,
        seatChoices: SEATS,
        slots: d.day ? this.slots().map(v => ({ value: v, available: this.available(v), reason: this.slotStatus(v) })) : [],
        turns: this.turns,
        errors: this.errors,
        mic: this.voiceTurns,
        complete: this.hadSuccess,
        recorded: this.saved,
        channels: Array.from(this.channels).sort()
      };
    }
  }

  return {
    Booking,
    makeDay,
    WELCOME, DONE, RETRY, CLOSED, LUNCH_LATE, DINNER_LATE, MONDAY, ASK_CHAIR, TOO_MANY, FULL, EXAMPLE_PHONE
  };
});
