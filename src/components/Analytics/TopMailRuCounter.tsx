import Script from "next/script";

const TOP_MAIL_RU_COUNTER_ID = "3781036";

const topMailRuCounterScript = `
var _tmr = window._tmr || (window._tmr = []);
_tmr.push({id: "${TOP_MAIL_RU_COUNTER_ID}", type: "pageView", start: (new Date()).getTime()});
(function (d, w, id) {
  if (d.getElementById(id)) return;
  var ts = d.createElement("script"); ts.type = "text/javascript"; ts.async = true; ts.id = id;
  ts.src = "https://top-fwz1.mail.ru/js/code.js";
  var f = function () {var s = d.getElementsByTagName("script")[0]; s.parentNode.insertBefore(ts, s);};
  if (w.opera == "[object Opera]") { d.addEventListener("DOMContentLoaded", f, false); } else { f(); }
})(document, window, "tmr-code");
`;

export default function TopMailRuCounter() {
  return (
    <>
      <Script
        id="top-mail-ru-counter"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{ __html: topMailRuCounterScript }}
      />
      <noscript>
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`https://top-fwz1.mail.ru/counter?id=${TOP_MAIL_RU_COUNTER_ID};js=na`}
            style={{ position: "absolute", left: "-9999px" }}
            alt="Top.Mail.Ru"
          />
        </div>
      </noscript>
    </>
  );
}
