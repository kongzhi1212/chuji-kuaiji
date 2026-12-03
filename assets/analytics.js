/* 百度统计接入配置
   1. 登录 https://tongji.baidu.com
   2. 管理 > 网站列表 > 新增网站，域名填写 kongzhi1212.github.io
   3. 复制统计代码中 hm.js? 后面的 32 位站点 ID
   4. 把下面 BAIDU_TONGJI_ID 改成该 ID 后重新部署即可生效
   未填写 ID 时不会加载任何统计脚本。 */
window.BAIDU_TONGJI_ID = "";

(function () {
  "use strict";
  var siteId = String(window.BAIDU_TONGJI_ID || "").trim();
  if (!/^[a-f0-9]{32}$/i.test(siteId)) return;

  window._hmt = window._hmt || [];
  var script = document.createElement("script");
  script.async = true;
  script.src = "https://hm.baidu.com/hm.js?" + siteId;
  var first = document.getElementsByTagName("script")[0];
  if (first && first.parentNode) {
    first.parentNode.insertBefore(script, first);
  } else {
    document.head.appendChild(script);
  }
})();
