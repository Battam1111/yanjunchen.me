---
layout: default
permalink: /is-your-po-taken/
title: Is your PO taken?
title_zh: 你的 PO 有人起过了吗
title_ja: その PO、もう使われてる？
description: "Naming your RL method something-PO? More than 2,300 arXiv papers since 2024 did. Type the letters before PO and see who already has the name."
description_zh: "给 RL 方法起名前先查个重：2024 年以来，arXiv 上有 2,300 多篇论文给自己的方法起名叫 XXPO。输入 PO 前面的字母，看看有没有人用过。"
description_ja: "強化学習の手法に「〇〇PO」と名づける前に。2024 年以降、arXiv の論文 2,300 本以上が自分の手法にそう名づけました。PO の前の文字を入れると、先に使った論文がわかります。"
card: is-your-po-taken
quiet: true # no music by itself: the first thing one does here is to write on the board, and many open it at work
# A blackboard where a visitor writes a name and the papers that gave it to themselves stand up (the short address is /po).
# Everything of it is made elsewhere and brought here by 07_homepage/05_tools/po_take.py of our own repo: the program and its
# data in assets/po/, its styles in _sass/site/_po.scss, its words and the numbers in them in _data/po.json. What stands below
# is the same page in plain text, for whoever does not run the program and for search engines; the program takes its place.
# data-makes names the classes the program puts there, because tools/finish.py leaves out styles that no page spells out.
---

{% assign w = site.data.po[site.active_lang] %}{% assign p = site.data.po.plain[site.active_lang] %}
{% capture rows %}/assets/po/rows.{% if site.active_lang == 'zh' %}zh{% else %}en{% endif %}.json{% endcapture %}
<style>
  @font-face { font-family: "ZCOOL KuaiLe"; src: url("{{ '/assets/po/letters.woff2' | bust_file_cache }}") format("woff2"); font-display: block; }
  /* The board while the program and its papers are on their way, where it will hang; the room under it is kept. */
  .po-wait { position: relative; min-height: 690px; }
  .po-wait::before { content: ""; position: absolute; inset: 8px 150px auto 8px; height: 168px; background: #23201c radial-gradient(120% 130% at 50% 35%, #332e28, transparent 70%); }
  @media (max-width: 719.98px) { .po-wait { min-height: 620px; } .po-wait::before { right: 92px; height: 116px; } }
</style>
<div class="po" id="po" data-makes="{{ site.data.po.makes }}">
  <section class="po-room">
    <div class="po-head">
      <h1>{{ w.title }}</h1>
      <p class="po-lede">{{ p.lede }}</p>
    </div>
    <div class="po-wait"></div>
  </section>
  <section class="po-part">
    <h2>{{ p.h1 }}</h2>
  </section>
  <section class="po-part">
    <h2>{{ p.h2 }}</h2>
  </section>
  <section class="po-part">
    <h2>{{ w.h3 }}</h2>
    <p>{{ p.p3 }}</p>
    <p>{{ p.mine }}</p>
  </section>
  <section class="po-part po-known">
    <h2>{{ p.h4 }}</h2>
    <p>{{ w.p4 }}</p>
    <ol>
      {% for k in site.data.po.known %}
        <li><b class="po-n">{{ k.n }}</b><strong>{{ k.name }}</strong><span>{% if site.active_lang == 'zh' %}{{ k.zh }}{% else %}{{ k.en }}{% endif %}</span></li>
      {% endfor %}
    </ol>
  </section>
  <section class="po-part po-how">
    <h2>{{ w.h5 }}</h2>
    <p>{{ w.how }}</p>
    <p>{{ w.missing }} <a href="/assets/po/data.json" download>{{ w.data }}</a></p>
    <p class="po-by">{{ p.by }}</p>
  </section>
</div>
{% comment %} What the program says in the face of the headings. Nobody is shown this: tools/finish.py cuts that face to the characters it finds in headings. {% endcomment %}
<template><h2>{{ w.many }}{{ w.manyOld }}{{ w.oldOnly }}{{ w.once }}{{ w.free }}{{ w.grand }}</h2></template>
<script type="application/json" id="po-words">{{ w | jsonify }}</script>
<script>
  (() => {
    const at = document.getElementById('po'), lang = document.documentElement.lang, papers = fetch('{{ rows | bust_file_cache }}').then(r => r.json());
    papers.catch(() => at.querySelector('.po-wait')?.remove()); // the plain page stays
    addEventListener('DOMContentLoaded', () => { // after crayon.js, whose pen it draws with
      const s = document.createElement('script');
      s.src = '{{ '/assets/po/po.js' | bust_file_cache }}';
      s.onload = async () => PO.mount(at, {
        lang, data: await papers, words: { [lang]: JSON.parse(document.getElementById('po-words').textContent) }, home: '/',
        links: { page: 'https://yanjunchen.me/po', file: '/assets/po/data.json' },
        on: what => window.LineKit?.tell('po-' + what), // po-call: somebody called a name. Never which one: it may be the one they are about to use
      });
      document.body.append(s);
    });
  })();
</script>
