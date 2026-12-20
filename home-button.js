/* Nút "Trang chủ" nổi ở góc trái dưới mỗi trang bài.
   Thêm vào trang bài bằng: <script src="home-button.js"></script>
   (bài trong thư mục con thì dùng đường dẫn tương đối, ví dụ ../../home-button.js) */
(function () {
  var me = document.currentScript;
  var home = new URL("index.html", me ? me.src : location.href);
  var path = decodeURIComponent(location.pathname).toLowerCase();
  if (path.indexOf("/practice/") > -1) home.hash = "listening/practice";
  else if (path.indexOf("/writing/") > -1) home.hash = "writing2";
  else if (path.indexOf("reading") > -1) home.hash = "reading";
  else home.hash = "listening";

  function add() {
    if (document.getElementById("hb-home")) return;
    var css = document.createElement("style");
    css.textContent =
      "#hb-home{position:fixed;left:10px;bottom:44px;z-index:9998;display:inline-flex;align-items:center;gap:6px;" +
      "min-height:40px;padding:0 16px 0 12px;border-radius:99px;background:#1b4a8c;color:#fff;text-decoration:none;" +
      "font:600 14px/1 'Be Vietnam Pro',system-ui,'Segoe UI',Arial,sans-serif;box-shadow:0 6px 16px -6px rgba(17,49,95,.55);" +
      "transition:background .2s,transform .2s}" +
      "#hb-home:hover{background:#e0262f;transform:translateY(-2px)}" +
      "#hb-home:focus-visible{outline:3px solid #2ba3de;outline-offset:3px}" +
      "#hb-home svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}" +
      "@media print{#hb-home{display:none}}";
    document.head.appendChild(css);
    var a = document.createElement("a");
    a.id = "hb-home";
    a.href = home.href;
    a.title = "Về trang chủ";
    a.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h5v-6h4v6h5V9.5"/></svg>Trang chủ';
    document.body.appendChild(a);
  }
  if (document.body) add(); else document.addEventListener("DOMContentLoaded", add);
})();
