const crypto = require('crypto');

const TYPE_SUMMARIES = {
  '84A': '84A (총 742세대) · A3 3억9,550~4억7,550만 / A4 3억9,500~4억9,100만 (확장비 800만)',
  '109A': '109A (A3 46세대) · 5억4,200~6억5,200만 (확장비 680만)',
  '109B': '109B (A3 135세대) · 5억2,500~6억4,200만 (확장비 760만)',
  '135A': '135A (A3 30세대) · 7억800~8억4,500만 (확장비 920만)',
  '135T': '135T (A3 6세대) · 8억4,600~8억6,400만 (확장비 570만)'
};

function digitsOnly(phone) {
  return String(phone || '').replace(/\D/g, '');
}

async function sendViaAligo({ receiver, msg, title }) {
  const params = new URLSearchParams({
    key: process.env.ALIGO_API_KEY || '',
    user_id: process.env.ALIGO_USER_ID || '',
    sender: digitsOnly(process.env.SMS_SENDER),
    receiver: digitsOnly(receiver),
    msg,
    msg_type: msg.length > 45 ? 'LMS' : 'SMS',
    title: title || '여수 소제 중흥S-클래스 우미린'
  });
  if (process.env.SMS_TESTMODE === 'Y') params.set('testmode_yn', 'Y');

  const res = await fetch('https://apis.aligo.in/send/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=utf-8' },
    body: params.toString()
  });
  return res.json();
}

async function sendViaSolapi({ receiver, msg, title }) {
  const apiKey = process.env.SOLAPI_API_KEY || '';
  const apiSecret = process.env.SOLAPI_API_SECRET || '';
  const date = new Date().toISOString();
  const salt = crypto.randomBytes(16).toString('hex');
  const signature = crypto
    .createHmac('sha256', apiSecret)
    .update(date + salt)
    .digest('hex');

  const res = await fetch('https://api.solapi.com/messages/v4/send', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `HMAC-SHA256 apiKey=${apiKey}, date=${date}, salt=${salt}, signature=${signature}`
    },
    body: JSON.stringify({
      message: {
        to: digitsOnly(receiver),
        from: digitsOnly(process.env.SMS_SENDER),
        text: msg,
        subject: title || '여수 소제 중흥S-클래스 우미린'
      }
    })
  });
  return res.json();
}

async function sendSms(payload) {
  const provider = (process.env.SMS_PROVIDER || 'aligo').toLowerCase();
  if (provider === 'solapi') return sendViaSolapi(payload);
  return sendViaAligo(payload);
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  try {
    const data = JSON.parse(event.body || '{}');
    const name = String(data.name || '').trim();
    const phone = digitsOnly(data.phone);
    const interestType = String(data.interestType || '상담 후 결정').trim();
    const consultMode = String(data.consultMode || '방문예약 + 사은품 신청').trim();
    const visitDate = String(data.visitDate || '미정').trim() || '미정';
    const callTime = String(data.callTime || '언제든 가능').trim();
    const message = String(data.message || '없음').trim() || '없음';
    const trafficChannel = String(data.trafficChannel || '').trim();
    const adKeyword = String(data.adKeyword || '').trim();
    const searchQuery = String(data.searchQuery || '').trim();
    const adDetail = String(data.adDetail || '').trim();

    if (!name || phone.length < 10) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Invalid name or phone' }) };
    }

    const adminPhone = digitsOnly(process.env.ADMIN_PHONE);
    const typeLine = TYPE_SUMMARIES[interestType] || `${interestType} · 상세 층별 분양가표 담당자 안내`;

    // 1. 담당자(대표님)에게 즉시 DB 문자 발송
    const attrLines = [];
    if (trafficChannel) attrLines.push(`유입: ${trafficChannel}`);
    if ((adKeyword && adKeyword !== '-') || (searchQuery && searchQuery !== '-')) {
      attrLines.push(`키워드/검색어: ${adKeyword || '-'} / ${searchQuery || '-'}`);
    }
    if (adDetail && adDetail !== '-') attrLines.push(`광고상세: ${adDetail}`);

    const adminMsg = [
      '[여수소제 신규DB]',
      `성함: ${name}`,
      `연락처: ${data.phone}`,
      `유형: ${consultMode}`,
      `관심타입: ${interestType}`,
      `통화시간: ${callTime}`,
      `방문희망: ${visitDate}`,
      `문의: ${message}`,
      ...attrLines
    ].join('\n');

    // 2. 고객에게 자동 회신 문자 (요약 정보 + 010 일반 휴대폰 통화 유도)
    const customerMsg = [
      '[여수 소제 중흥S-클래스 우미린]',
      `${name}님, 사전 방문예약이 정상 접수되었습니다.`,
      '',
      `■ 신청내용: ${consultMode}`,
      `■ 관심타입: ${typeLine}`,
      '■ 금융혜택: 분양가상한제 · 1차 계약금 1,000만원 · 중도금 60% 무이자',
      '',
      '※ 동·호수별 실시간 잔여 현황, 주택전시관 상세 위치 및 선착순 방문 사은품(계약자 특별 혜택 포함)은 수시 변동되어 잠시 후 전담 담당자가 대표번호가 아닌 일반 휴대폰 번호(010)로 1분만 간단히 안내드리겠습니다.',
      '※ 스팸으로 오인하지 마시고 010 전화를 꼭 받아주세요. 바로 통화를 원하시면 1666-6093으로 연락 주셔도 됩니다.'
    ].join('\n');

    const tasks = [];
    if (adminPhone) {
      tasks.push(sendSms({ receiver: adminPhone, msg: adminMsg, title: '[여수소제 신규DB]' }));
    }
    tasks.push(sendSms({ receiver: phone, msg: customerMsg, title: '여수 소제 중흥S-클래스 우미린 예약안내' }));

    const results = await Promise.allSettled(tasks);
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ok: true, results })
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ok: false, error: err.message })
    };
  }
};
