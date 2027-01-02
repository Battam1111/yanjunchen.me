---
layout: page
permalink: /publications/
title: Publications
title_zh: 论文
title_ja: 論文
# What the first-author papers ask, in the order of "The Accuracy Paradox in RLHF", "The Trace Is the State", "Action Shaping".
description: "All of Yanjun Chen's papers, peer-reviewed and preprints. The ones he leads as first author come from questions like these. Does a more accurate reward model teach better? When a team of agents succeeds, which message earned the credit? When can a policy do without the help it trained with? With collaborators, also language, speech, robotics and machine diagnosis."
description_zh: 陈彦筠的全部论文，正式发表的和预印本都在。一作的几篇，是从这样的问题来的：reward model 打分更准，教出来的模型就更好吗？一队 Agent 把事做成了，credit 该记给哪句话？训练时给策略的帮手，什么时候能撤掉？和别人合作的，还有语言、语音、机器人和机械故障诊断。
description_ja: 陳彦筠の全論文。査読論文とプレプリント。筆頭著者の論文は、こんな問いから始まっています。reward model の採点が正確なほど、良いモデルが育つのか。エージェントのチームがうまくいったとき、その貢献はどの発言にあるのか。訓練中に方策へ与えた助けは、いつ外せるのか。共著には、言語、音声、ロボット、機械の故障診断もあります。
nav: true
nav_order: 2
---

<!-- _pages/publications.md -->

<!-- Bibsearch Feature -->

{% include bib_search.liquid %}

## <span lang="en">Peer-reviewed</span><span lang="zh">同行评议论文</span><span lang="ja">査読論文</span>

<div class="publications">

{% bibliography --query @*[pub_type=peer_reviewed] %}

</div>

## <span lang="en">Preprints</span><span lang="zh">预印本</span><span lang="ja">プレプリント</span>

<div class="publications">

{% bibliography --query @*[pub_type=preprint] %}

</div>
