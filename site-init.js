// 브라우저 단계에서 타 사이트의 화면 삽입을 제한합니다.
if (window.self === window.top) {
  document.documentElement.removeAttribute("data-top-only");
}

// 이전 버전의 전화번호 기반 신청 기록만 삭제합니다.
try { localStorage.removeItem("hokyungSubmitCounts"); } catch (_) {}
try { localStorage.removeItem("hokyungLastSubmitAt"); } catch (_) {}

    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
    gtag('config', 'AW-18126831450');


    window.__hokyungTurnstileToken = "";

    function onTurnstileSuccess(token){
      window.__hokyungTurnstileToken = String(token || "");
    }

    function onTurnstileExpired(){
      window.__hokyungTurnstileToken = "";
    }

    function onTurnstileError(){
      window.__hokyungTurnstileToken = "";
    }
