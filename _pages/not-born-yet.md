---
layout: default
permalink: /not-born-yet/
title: Hello, I’m not born yet
title_zh: 你好，我还没出生
title_ja: こんにちは。まだ生まれていません
description: A crayon film you can interrupt. A model that has yet to be trained acts out what it is meant to become.
description_zh: 一支随时可以打断的蜡笔短片：一个还没训出来的模型，先演给你看它该长成什么样。
description_ja: いつでも「止まって」を押せるクレヨンアニメ。学習前のAIモデルが、めざす姿を演じます。
card: not-born-yet
quiet: true
# The film is assets/js/not-born-yet.js, with its voices, words and letters in assets/not-born-yet/. It makes what is named in
# data-makes (named there because tools/finish.py leaves out the styles of classes no page or script spells out); this page
# gives it the room and says what it is. The film writes on its stage in "ZCOOL KuaiLe", cut to the letters it uses; the
# Japanese page gives that name to Yusei Magic, a marker hand too, because the other one has no kana.
---

{% assign nby = site.data.not_born_yet[site.active_lang] %}
<style>@font-face{font-family:"ZCOOL KuaiLe";src:url("/assets/not-born-yet/letters.{{ site.active_lang }}.woff2") format("woff2");font-display:block}</style>
<div class="nby" data-lang="{{ site.active_lang }}" data-base="/assets/not-born-yet/" data-makes="nby-stage nby-canvas nby-wake nby-ends nby-again nby-turn nby-btn nby-cap nby-aside nby-keys nby-stop nby-go nby-bowl nby-slow nby-hint nby-off nby-foot nby-pop">
  <header class="nby-head">
    <h1 class="post-title">{{ nby.title }}</h1>
    <p class="post-description">{{ nby.lede }}</p>
  </header>
  <div class="nby-room"><noscript>{{ nby.noscript }}</noscript></div>
</div>
<script defer src="{{ '/assets/js/not-born-yet.js' | relative_url | bust_file_cache }}"></script>
<script>
  addEventListener('DOMContentLoaded', () => {
    // On a phone the words over the stage have been read once it is woken: up it goes, so that two rows of keys fit under it.
    const at = document.querySelector('.nby'), up = () => {
      const s = at.querySelector('.nby-stage'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (matchMedia('(max-width: 899.98px)').matches && s.getBoundingClientRect().bottom + 200 > innerHeight) s.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
    };
    NotBornYet.mount(at, { lang: at.dataset.lang, base: at.dataset.base, on: what => { window.LineKit?.tell('nby-' + what); if (what === 'wake') up(); } });
  });
</script>
