
// 브라우저 단위의 보조 제한입니다. 최종 중복 처리는 서버에서 수행합니다.
// 원래 일자 기준(UTC)을 유지하고 날짜가 바뀐 후 처음 열 때 키와 횟수를 교체합니다.
// 전화번호 원문 대신 브라우저별로 생성한 추출 불가 키의 HMAC만 저장합니다.
const submissionLimit = (() => {
  const today = () => new Date().toISOString().slice(0, 10);
  const dbName = "daily-form-limit-v1";
  let memory;
  function update(day, key, token) {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(dbName, 1);
      req.onupgradeneeded = () => req.result.createObjectStore("limit");
      req.onerror = req.onblocked = () => reject(new Error("storage unavailable"));
      req.onsuccess = () => {
        const db = req.result;
        const tx = db.transaction("limit", "readwrite");
        const store = tx.objectStore("limit");
        const get = store.get("daily");
        let record;
        tx.onabort = () => reject(new Error("storage unavailable"));
        tx.oncomplete = () => resolve(record);
        get.onsuccess = () => {
          record = get.result;
          if (!record || record.day !== day) {
            if (today() !== day || token) return;
            record = {day, key, counts: {}, last: 0};
            store.put(record, "daily");
          }
          if (token && record.day === day) {
            record.counts[token] = (record.counts[token] || 0) + 1;
            record.last = Date.now();
            store.put(record, "daily");
          }
        };
        db.close();
      };
    });
  }
  function bounded(promise) {
    let timer;
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error("storage timeout")), 1200);
    });
    return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
  }
  async function state(day) {
    if (!memory || memory.day !== day) {
      const key = await crypto.subtle.generateKey({name:"HMAC", hash:"SHA-256"}, false, ["sign"]);
      memory = {day, key, counts:{}, last:0};
    }
    try {
      const saved = await bounded(update(day, memory.key));
      if (saved && saved.day === day) memory = saved;
    } catch (_) { /* 저장이 차단된 경우 이 페이지의 메모리만 사용 */ }
    return memory;
  }
  const ready = state(today()).catch(() => null);
  return async phone => {
    try {
      await ready;
      const day = today();
      const current = await state(day);
      const digest = await crypto.subtle.sign("HMAC", current.key, new TextEncoder().encode(phone));
      const token = Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2,"0")).join("");
      return {
        count: current.counts[token] || 0,
        last: current.last,
        record: async () => {
          current.counts[token] = (current.counts[token] || 0) + 1;
          current.last = Date.now();
          try { await bounded(update(day, current.key, token)); } catch (_) {}
        }
      };
    } catch (_) {
      // 보조 제한을 사용할 수 없어도 서버 검증과 신청 처리는 유지합니다.
      return {count:0, last:0, record:async () => {}};
    }
  };
})();


    // ============================================================
    // 호경대부 보안 전송 설정
    // 브라우저에는 공개 가능한 Worker 주소만 둡니다.
    // Apps Script URL / Telegram Token / Backend Secret은 HTML에 없습니다.
    // ============================================================
    const WORKER_URL = "https://dream-secure-gateway.choemiseon696.workers.dev";
// 상담 신청 한 건에만 붙일 유입경로입니다. 별도의 서버 요청이나 저장은 하지 않습니다.
// 개인정보가 포함될 수 있는 전체 이전 URL 대신 외부 도메인만 사용합니다.
function getLeadTrafficSource() {
  const params = new URLSearchParams(window.location.search);
  const safeTag = function(value) {
    return String(value || "").replace(/[^a-zA-Z0-9가-힣_.-]/g, "").slice(0, 32);
  };
  const utmSource = safeTag(params.get("utm_source"));
  const utmMedium = safeTag(params.get("utm_medium"));
  if (utmSource) {
    return "UTM:" + utmSource + (utmMedium ? "/" + utmMedium : "");
  }
  try {
    const referer = new URL(document.referrer);
    const host = referer.hostname.toLowerCase();
    if (host && host !== window.location.hostname.toLowerCase()) {
      return host.slice(0, 120);
    }
  } catch (_ignored) {}
  return "출처 확인 불가";
}
const LEAD_TRAFFIC_SOURCE = getLeadTrafficSource();


    const ALLOW_AMOUNTS = [
      "50만원 ~ 100만원",
      "100만원 ~ 300만원",
      "300만원 ~ 500만원",
      "500만원 ~ 1000만원"
    ];

    const ALLOW_CONSULTS = [
      "생활자금 상담",
      "추가자금 상담",
      "상품 안내 상담"
    ];

    const ALLOW_TIMES = [
      "09:00 ~ 10:00",
      "10:00 ~ 11:00",
      "11:00 ~ 12:00",
      "12:00 ~ 13:00",
      "13:00 ~ 14:00",
      "14:00 ~ 15:00",
      "15:00 ~ 16:00",
      "16:00 ~ 17:00",
      "17:00 ~ 18:00"
    ];

    const BLOCKED_TEST_NAMES = [
      "test", "테스트", "tester", "admin", "nosecret",
      "wrongsecret", "emptysecret", "checktest", "null", "undefined"
    ];

    const BLOCKED_TEST_PHONES = [
      "01000000000",
      "01000010001",
      "01000010002",
      "01000010003",
      "01000010009",
      "01011111111",
      "01012345678",
      "01098765432",
      "01099999999",
      "01012121212",
      "01010101010"
    ];

    let isSubmitting = false;
    const PAGE_LOADED_AT = Date.now();

    function openModal(id){
      const el = document.getElementById(id);
      if(el){
        el.classList.add("active");
        document.body.style.overflow = "hidden";
      }
    }

    function closeModal(id){
      const el = document.getElementById(id);
      if(el){
        el.classList.remove("active");
        document.body.style.overflow = "";
      }
    }

    function closeModalOnBg(event, id){
      if(event.target && event.target.id === id){
        closeModal(id);
      }
    }

    document.addEventListener("keydown", function(e){
      if(e.key === "Escape"){
        closeModal("privacyModal");
        closeModal("termsModal");
      }
    });



    function cleanText(value){
      return String(value || "")
        .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
        .replace(/<[^>]*>/g, "")
        .replace(/[<>]/g, "")
        .replace(/javascript:/gi, "")
        .replace(/onerror/gi, "")
        .replace(/onload/gi, "")
        .replace(/src=/gi, "")
        .trim();
    }

    // 숫자 6자리뿐 아니라 실제 달력에 존재하는 월/일인지 확인합니다.
    // 두 자리 연도는 월/일 및 윤년 검사에만 사용하며, 연령 제한은 추가하지 않습니다.
    function isValidBirth(value){
      if(!/^[0-9]{6}$/.test(value)){
        return false;
      }

      const year = 2000 + Number(value.slice(0, 2));
      const month = Number(value.slice(2, 4));
      const day = Number(value.slice(4, 6));
      const date = new Date(Date.UTC(year, month - 1, day));

      return date.getUTCFullYear() === year &&
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === day;
    }

    function showBirthError(){
      const input = document.getElementById("birth");
      input.setAttribute("aria-invalid", "true");
      alert("생년월일을 정확히 작성해 주세요.\n예: 710101 (숫자 6자리)");
      input.focus();
      input.select();
    }


    function normalizePhone(value){
      return String(value || "").replace(/[^0-9]/g, "");
    }

    function isObviouslyFakePhone(phone){
      if(BLOCKED_TEST_PHONES.includes(phone)){
        return true;
      }

      const last8 = String(phone || "").slice(3);

      if(/^(\d)\1{7}$/.test(last8)){
        return true;
      }

      if(/^(\d{2})\1{3}$/.test(last8)){
        return true;
      }

      const sequences = [
        "12345678",
        "23456789",
        "98765432",
        "87654321",
        "01234567",
        "76543210"
      ];

      return sequences.includes(last8);
    }

    const phoneInput = document.getElementById("phone");
    if(phoneInput){
      phoneInput.addEventListener("input", function(){
        let value = this.value.replace(/[^0-9]/g, "").slice(0, 11);

        if(value.length < 4){
          this.value = value;
        }else if(value.length < 8){
          this.value = value.replace(/(\d{3})(\d+)/, "$1-$2");
        }else{
          this.value = value.replace(/(\d{3})(\d{4})(\d{0,4})/, "$1-$2-$3");
        }

        this.value = this.value.slice(0, 13);
      });
    }

    const birthInput = document.getElementById("birth");
    if(birthInput){
      // 긴 입력을 임의로 잘라 다른 생년월일로 만들지 않습니다.
      birthInput.addEventListener("input", function(){
        this.value = this.value.replace(/[^0-9]/g, "");
        this.removeAttribute("aria-invalid");
      });
      // required/pattern 검사가 submit보다 먼저 실행되는 경우도 안내합니다.
      birthInput.addEventListener("invalid", function(event){
        event.preventDefault();
        showBirthError();
      });
    }

    document.getElementById("applyForm").addEventListener("submit", async function(e){
      e.preventDefault();

      const name = cleanText(document.getElementById("name").value);
      const birth = cleanText(document.getElementById("birth").value);
      const phone = cleanText(document.getElementById("phone").value);
      const amount = cleanText(document.getElementById("amount").value);
      const consult = cleanText(document.getElementById("consult").value);
      const time = cleanText(document.getElementById("time").value);
      const agree = document.getElementById("agree").checked;
      const submitBtn = document.getElementById("submitBtn");
      const websiteField = cleanText(
        document.getElementById("websiteField").value
      );

      const cleanPhone = normalizePhone(phone);
      const lowerName = name.toLowerCase();

      if(!agree){
        alert("개인정보 수집 및 이용에 동의해주세요.");
        return;
      }

      if(!/^[가-힣a-zA-Z\s]{2,15}$/.test(name)){
        alert("이름을 정확히 입력해주세요.");
        return;
      }

      if(BLOCKED_TEST_NAMES.some(function(word){
        return lowerName.indexOf(word) !== -1;
      })){
        alert("정상적인 이름을 입력해주세요.");
        return;
      }

      if(!isValidBirth(birth)){
        showBirthError();
        return;
      }
      document.getElementById("birth").removeAttribute("aria-invalid");

      if(!/^010[0-9]{8}$/.test(cleanPhone)){
        alert("연락처를 010-0000-0000 형식으로 입력해주세요.");
        return;
      }

      if(isObviouslyFakePhone(cleanPhone)){
        alert("정상적인 연락처를 입력해주세요.");
        return;
      }

      if(!ALLOW_AMOUNTS.includes(amount)){
        alert("필요 금액을 다시 선택해주세요.");
        return;
      }

      if(!ALLOW_CONSULTS.includes(consult)){
        alert("상담 구분을 다시 선택해주세요.");
        return;
      }

      if(!ALLOW_TIMES.includes(time)){
        alert("통화 가능한 시간대를 선택해주세요.");
        document.getElementById("time").focus();
        return;
      }

      // 단순 자동 제출 방지
      if(Date.now() - PAGE_LOADED_AT < 1500){
        alert("잠시 후 다시 신청해주세요.");
        return;
      }

      const turnstileToken =
        String(window.__hokyungTurnstileToken || "");

      if(!turnstileToken){
        alert("보안 확인이 완료되지 않았습니다. 잠시 후 다시 시도해주세요.");
        return;
      }

      if(isSubmitting){
        alert("이미 접수 처리 중입니다. 잠시만 기다려주세요.");
        return;
      }

      isSubmitting = true;
      submitBtn.disabled = true;
      submitBtn.innerText = "접수 중...";

      const formData = new URLSearchParams();
      formData.append("turnstileToken", turnstileToken);
      formData.append("gender", "");
      formData.append("name", name);
      formData.append("birth", birth);
      formData.append("phone", cleanPhone);
      formData.append("time", time);
      formData.append("loanDelay", "");
      formData.append("telDelay", "");
      formData.append("amount", amount);
      formData.append("consult", consult);
      formData.append(
        "loadedMs",
        String(Date.now() - PAGE_LOADED_AT)
      );
      formData.append("hp", websiteField);
       formData.append("trafficSource", LEAD_TRAFFIC_SOURCE);

      try{
        const limit = await submissionLimit(cleanPhone);
        if (limit.count >= 2) {
          alert("이미 2회 접수된 번호입니다. 상담 연락을 기다려주세요.");
          return;
        }
        if (Date.now() - limit.last < 30000) {
          alert("짧은 시간에 반복 접수할 수 없습니다. 잠시 후 다시 시도해주세요.");
          return;
        }
        const response = await fetch(WORKER_URL, {
          credentials: "omit", redirect: "error", referrerPolicy: "no-referrer",
          method: "POST",
          headers: {
            "Content-Type":
              "application/x-www-form-urlencoded;charset=UTF-8"
          },
          body: formData.toString()
        });

        const responseText = await response.text();
        let result = null;

        try{
          result = JSON.parse(responseText);
        }catch(parseError){
          result = null;
        }

        // 서버에서 생년월일 오류를 반환해도 같은 안내를 표시합니다.
        if(/\bblocked_birth\b/i.test(responseText)){
          showBirthError();
          return;
        }

        if(!response.ok || !result || result.ok !== true){
          throw new Error("submit_rejected");
        }

        await limit.record();

        try { if(typeof gtag === "function"){
          gtag("event", "conversion", {
            "send_to": "AW-18126831450/vxoPCLPmiLQcENr-xcND",
            "value": 1.0,
            "currency": "KRW"
          });
        } } catch (_) { /* 전환 기록 실패는 접수 결과에 영향을 주지 않습니다. */ }

        alert("접수완료. 상담사 배정 후 연락드리겠습니다.");

        document.getElementById("applyForm").reset();
        document.getElementById("agree").checked = true;
        document.getElementById("websiteField").value = "";

      }catch(error){
        console.log("submit error");
        alert("접수 확인에 실패했습니다. 잠시 후 다시 시도해주세요.");

      }finally{
        isSubmitting = false;
        submitBtn.disabled = false;
        submitBtn.innerText = "상담 신청하기";

        window.__hokyungTurnstileToken = "";

        if(typeof turnstile !== "undefined"){
          try{
            turnstile.reset();
          }catch(resetError){}
        }
      }
    });

document.querySelector('[data-action="privacy"]').addEventListener("click", event => {
  event.preventDefault();
  openModal('privacyModal');
});
document.querySelector('[data-action="terms"]').addEventListener("click", event => {
  event.preventDefault();
  openModal('termsModal');
});
document.querySelector('[data-action="privacy-bg"]').addEventListener("click", event => {
  closeModalOnBg(event, 'privacyModal');
});
document.querySelector('[data-action="close-privacy"]').addEventListener("click", event => {
  closeModal('privacyModal');
});
document.querySelector('[data-action="terms-bg"]').addEventListener("click", event => {
  closeModalOnBg(event, 'termsModal');
});
document.querySelector('[data-action="close-terms"]').addEventListener("click", event => {
  closeModal('termsModal');
});
