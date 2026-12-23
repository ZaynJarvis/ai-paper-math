(function () {
  const { R, T, H, EQ, D, W, NOTE, TABLE, MC, MS, NUM, DER } = Course.h;

  Course.module({
    id: 'm5', n: 5, title: '信息论', short: '信息论', en: 'Information theory', hours: '2.5 h',
    targets: [
      { id: '5a', text: '熵、交叉熵、KL 的定义及关系 $H(p,q)=H(p)+\\mathrm{KL}(p\\|q)$；bits 与 nats（$\\log_2$ vs $\\ln$）' },
      { id: '5b', text: 'KL 的性质：$\\ge0$、不对称、支撑集问题；前向 $\\mathrm{KL}(p\\|q)$（mode-covering）vs 反向 $\\mathrm{KL}(q\\|p)$（mode-seeking），并知道论文里各用在哪' },
      { id: '5c', text: '条件熵、互信息 $I(X;Y)=H(X)-H(X\\mid Y)=\\mathrm{KL}(p(x,y)\\|p(x)p(y))$、JS 散度' },
      { id: '5d', text: '等价链：最小化 NLL = 最小化交叉熵 = 最小化 $\\mathrm{KL}(p_{\\text{data}}\\|p_\\theta)$；困惑度 = $\\exp$(平均 token NLL)' },
      { id: '5e', text: '常用闭式：两个高斯之间的 KL（单变量、对角多元、VAE 的 KL 项）；Bernoulli / Categorical / 高斯的熵' },
    ],
    units: [
      /* ---------------------------------------------------------------- 5.1 */
      {
        id: '5.1', title: '熵', en: 'Entropy; bits vs nats', min: 20, t: ['5a', '5e'],
        blocks: [
          T`一个结果的[[信息量|surprisal, self-information]]是 $-\log p(x)$：越不可能，越“意外”。[[熵|entropy]]是平均意外度：`,
          D(R`⟦H:H(p)⟧ = ⟦neg:-⟧⟦sum:\sum_{x}⟧ ⟦px:p(x)⟧\,⟦log:\log p(x)⟧ = ⟦E:\mathbb{E}_{x\sim p}\big[-\log p(x)\big]⟧`, {
            H: [R`分布 $p$ 的熵`, R`标量 $\ge0$（离散时）`, 'H of p', R`是**分布**的函数，不是某个样本的函数；也常写 $H(X)$`],
            neg: [R`负号`, '—', 'minus', R`$\log p\le0$，取负后熵非负`],
            sum: [R`对所有结果求和`, R`$x$ 是哑变量`, 'sum over x', R`连续时换成积分，得到微分熵`],
            px: [R`权重：结果的概率`, R`$[0,1]$`, 'p of x', R`约定 $0\log0=0$`],
            log: [R`对数概率`, R`$\le0$`, 'log p of x', R`底数决定单位：$\ln$ → nats，$\log_2$ → bits`],
            E: [R`期望形式`, R`标量`, 'expectation under p of minus log p of x', R`熵 = 按 $p$ 采样时平均的负对数概率`],
          }, {
            say: 'H of p equals minus the sum over x of p of x log p of x, the expected negative log probability under p.',
            gist: R`$K$ 个结果时 $0\le H(p)\le\log K$：确定性分布为 0，均匀分布取到 $\log K$。`,
          }),
          T`**单位**：ML 代码里 {{log}} 是自然对数，结果是 [[奈特|nats]]；信息论 / 压缩文献常用 $\log_2$，单位是 [[比特|bits]]。换算 $H_{\text{bits}}=H_{\text{nats}}/\ln2$。论文里的 $\log$ 底数通常不写，看上下文：损失值、困惑度计算默认 nats，“bits per byte / per character” 显式用 bits。

常用闭式：

- Bernoulli$(\pi)$：$H=-\pi\log\pi-(1-\pi)\log(1-\pi)$，$\pi=0.5$ 时最大，为 1 bit $=\ln2$ nats。
- 均匀分布（$K$ 个结果）：$H=\log K$。
- 一维高斯：微分熵 $h=\frac12\log(2\pi e\sigma^2)$；$d$ 维 $h=\frac12\log\big((2\pi e)^d|\Sigma|\big)$。**微分熵可以为负**（$\sigma$ 很小时），它没有“平均编码长度”的直接解释。`,
          NUM({ k: '计算', q: R`8 个等概率结果的熵，以 bits 为单位？`, a: 3, tol: 0.001, e: R`$\log_2 8=3$。编码 8 个等概率符号需要 3 bit。` }),
          NUM({ k: '计算', q: R`$p=(\tfrac12,\tfrac14,\tfrac14)$ 的熵，以 bits 为单位？`, a: 1.5, tol: 0.001, e: R`$\frac12\cdot1+\frac14\cdot2+\frac14\cdot2=1.5$ bits（$-\log_2\frac12=1$，$-\log_2\frac14=2$）。` }),
          MC({ k: '换算', q: R`某论文报告熵 2.0 nats。换成 bits 约是？`, o: [R`2.885`, R`1.386`, R`4.0`, R`0.693`], a: 0, e: R`$2/\ln2\approx2.885$。nats → bits 除以 $\ln 2\approx0.693$（bits 数更大，因为 bit 是更小的单位）。` }),
          MC({ k: '概念', q: R`$X\sim\mathcal{N}(0,0.01^2)$ 的微分熵约为 $-3.19$ nats。这说明？`, o: [R`正常：微分熵可以为负，它不是离散熵的直接推广`, R`计算错误：熵永远非负`, R`说明 $X$ 是确定性的`, R`应取绝对值`], a: 0, e: R`$\frac12\ln(2\pi e\cdot10^{-4})\approx\frac12(2.838-9.210)\approx-3.19$。连续时“熵”依赖于坐标尺度，只有差值（如 KL、互信息）才有尺度无关的含义。` }),
        ],
      },
      /* ---------------------------------------------------------------- 5.2 */
      {
        id: '5.2', title: '交叉熵与 KL 散度', en: 'Cross-entropy and KL divergence', min: 25, t: ['5a'],
        blocks: [
          T`用一个**错误的**分布 $q$ 去编码来自 $p$ 的数据，平均要付出 [[交叉熵|cross-entropy]] $H(p,q)=-\sum_x p(x)\log q(x)$。比最优的 $H(p)$ 多出来的部分就是 [[KL 散度|Kullback–Leibler divergence]]：`,
          D(R`⟦KL:\mathrm{KL}(⟦p:p⟧\,\|\,⟦q:q⟧)⟧ = ⟦sum:\sum_x p(x)⟧\,⟦ratio:\log\frac{p(x)}{q(x)}⟧ = ⟦ce:H(p,q)⟧ - ⟦h:H(p)⟧`, {
            KL: [R`从 $q$ 到 $p$ 的 KL 散度`, R`标量 $\ge0$，可为 $+\infty$`, 'K L of p from q, or K L p parallel q', R`读作 “KL of $p$ from $q$” 或 “KL between $p$ and $q$”；参数**顺序重要**`],
            p: [R`第一个参数：期望所依据的分布`, R`分布`, 'p', R`通常是“真”分布 / 数据分布`],
            q: [R`第二个参数：近似分布`, R`分布`, 'q', R`通常是模型`],
            sum: [R`按 $p$ 加权`, R`$=\mathbb{E}_{x\sim p}$`, 'sum over x of p of x', R`期望总是对**第一个**参数取`],
            ratio: [R`对数似然比`, R`可正可负`, 'log of p over q', R`单点可以为负，但加权平均后 $\ge0$`],
            ce: [R`交叉熵`, R`标量`, 'H of p comma q', R`$=-\mathbb{E}_p[\log q]$`],
            h: [R`$p$ 的熵`, R`标量`, 'H of p', R`与 $q$ 无关的常数`],
          }, {
            say: 'K L of p parallel q equals the sum over x of p of x log p of x over q of x, which equals the cross entropy H of p comma q minus the entropy H of p.',
            gist: R`$H(p,q)=H(p)+\mathrm{KL}(p\|q)$：**交叉熵 = 熵 + KL**。$p$ 固定时（训练数据分布），最小化交叉熵与最小化 KL 完全等价——差的是常数 $H(p)$。`,
          }),
          NOTE('say', R`$\mathrm{KL}(p\|q)$、$D_{\mathrm{KL}}(p\,\|\,q)$、$\mathbb{D}_{\mathrm{KL}}[p\|q]$ 都是同一个东西。双竖线 $\|$ 在这里是分隔符，不是范数。交叉熵也写 $H(p;q)$、$\mathrm{CE}(p,q)$；注意 $H(X,Y)$ 在别处表示**联合熵**——靠参数是分布还是随机变量区分。`),
          W('catkl'),
          NUM({ k: '计算', q: R`$p=(0.5,0.5)$，$q=(0.9,0.1)$。求 $\mathrm{KL}(p\|q)$（nats，3 位小数）。`, a: 0.5 * Math.log(0.5 / 0.9) + 0.5 * Math.log(0.5 / 0.1), tol: 0.003, e: R`$0.5\ln\frac{0.5}{0.9}+0.5\ln\frac{0.5}{0.1}=0.5(-0.588)+0.5(1.609)\approx0.511$。注意第一项为负，但总和非负。` }),
          NUM({ k: '计算', q: R`同上，求反方向 $\mathrm{KL}(q\|p)$（nats，3 位小数）。`, a: 0.9 * Math.log(0.9 / 0.5) + 0.1 * Math.log(0.1 / 0.5), tol: 0.003, e: R`$0.9\ln1.8+0.1\ln0.2=0.529-0.161\approx0.368$。与 $0.511$ 不同：KL 不对称。` }),
          MC({ k: '读式', q: R`标签 one-hot $y$（真实类 $c$），模型 $\hat{\boldsymbol p}$。$H(y,\hat{\boldsymbol p})$ 与 $\mathrm{KL}(y\|\hat{\boldsymbol p})$ 的关系？`, o: [R`相等，都等于 $-\log\hat p_c$，因为 $H(y)=0$`, R`$H(y,\hat p)$ 更大，差 $\log K$`, R`KL 为无穷`, R`两者无关`], a: 0, e: R`one-hot 分布是确定性的，熵为 0，所以交叉熵与 KL 相同。这就是为什么分类损失叫“交叉熵”也可以说是 KL。` }),
          MS({ k: '概念', q: R`选出所有正确陈述。`, o: [R`$H(p,q)\ge H(p)$`, R`$H(p,q)=H(q,p)$`, R`$H(p,p)=H(p)$`, R`$\mathrm{KL}(p\|q)$ 的每一项 $p(x)\log\frac{p(x)}{q(x)}$ 都非负`], a: [0, 2], e: R`$H(p,q)-H(p)=\mathrm{KL}\ge0$。交叉熵不对称。KL 的单项可以为负（$q(x)>p(x)$ 处），只有总和非负。` }),
        ],
      },
      /* ---------------------------------------------------------------- 5.3 */
      {
        id: '5.3', title: 'KL 的性质：非负、不对称、方向', en: 'Properties; forward vs reverse KL', min: 25, t: ['5b'],
        blocks: [
          DER({
            title: R`$\mathrm{KL}(p\|q)\ge0$（Gibbs 不等式）`,
            goal: R`用 Jensen 不等式：$\log$ 是凹函数，$\mathbb{E}[\log Y]\le\log\mathbb{E}[Y]$。`,
            steps: [
              [R`-\mathrm{KL}(p\|q)=\mathbb{E}_{x\sim p}\Big[\log\frac{q(x)}{p(x)}\Big]`, R`把比值翻过来，负号吸收进去。`],
              [R`\le\log\mathbb{E}_{x\sim p}\Big[\frac{q(x)}{p(x)}\Big]`, R`Jensen（凹函数，不等号向下）。`],
              [R`=\log\sum_{x:\,p(x)>0}q(x)\le\log1=0`, R`$p$ 把分母消掉；$q$ 在 $p$ 支撑集上的质量不超过 1。`],
            ],
            end: R`取等号当且仅当 $q/p$ 为常数且 $q$ 的质量全在 $p$ 的支撑集上，即 $p=q$。同一个 Jensen 步骤在第 8 章给出 ELBO。`,
          }),
          T`**不对称**意味着方向就是建模选择。拆开看两个方向各自惩罚什么：

- **前向** $\mathrm{KL}(p\|q)=\mathbb{E}_{p}\big[\log p-\log q\big]$：在 $p$ 有质量而 $q\approx0$ 的地方，$-\log q\to\infty$。于是 $q$ 必须**覆盖** $p$ 的全部支撑——[[质量覆盖|mass-covering / mean-seeking]]。
- **反向** $\mathrm{KL}(q\|p)=\mathbb{E}_{q}\big[\log q-\log p\big]$：在 $q$ 有质量而 $p\approx0$ 的地方被重罚；$q$ 不去的地方不罚。于是 $q$ 宁可缩进一个峰——[[寻峰|mode-seeking / zero-forcing]]。
- 支撑集：若存在 $x$ 使 $p(x)>0=q(x)$，则 $\mathrm{KL}(p\|q)=\infty$。`,
          W('klfit'),
          TABLE(['论文中的 KL', '方向', '采样自', '行为'], [
            [R`MLE / 交叉熵训练`, R`$\mathrm{KL}(p_{\text{data}}\|p_\theta)$ 前向`, '数据', '覆盖所有模式，可能在模式间“抹平”'],
            [R`变分推断 / VAE 的 ELBO`, R`$\mathrm{KL}(q_\phi(z\mid x)\|p(z\mid x))$ 反向`, R`$q_\phi$`, '近似后验偏窄、低估不确定性'],
            [R`RLHF / PPO 的约束`, R`$\mathrm{KL}(\pi_\theta\|\pi_{\text{ref}})$`, R`$\pi_\theta$（在线生成）`, '惩罚生成参考模型认为不可能的文本'],
            [R`知识蒸馏（常见写法）`, R`$\mathrm{KL}(p_T\|p_S)$ 前向`, '教师分布', '学生覆盖教师的全部概率质量'],
          ]),
          NOTE('key', R`判断方向的最快方法：**期望对谁取，谁就是第一个参数**。在线 RL 里样本来自当前策略 $\pi_\theta$，所以能直接估计的是 $\mathrm{KL}(\pi_\theta\|\pi_{\text{ref}})=\mathbb{E}_{y\sim\pi_\theta}[\log\pi_\theta(y)-\log\pi_{\text{ref}}(y)]$。`),
          MC({ k: '概念', q: R`用单峰高斯 $q$ 拟合一个分得很开的双峰 $p$，最小化 $\mathrm{KL}(q\|p)$ 的结果最可能是？`, o: [R`$q$ 落在其中一个峰上，方差与该峰相近`, R`$q$ 均值在两峰中间，方差很大`, R`$q$ 与 $p$ 完全相同`, R`KL 为无穷，无解`], a: 0, e: R`反向 KL 是 mode-seeking。最小化前向 $\mathrm{KL}(p\|q)$ 才会得到横跨两峰的宽高斯（矩匹配）。` }),
          MC({ k: '概念', q: R`$p=(0.5,0.5,0)$，$q=(0.5,0.25,0.25)$。哪个 KL 是无穷？`, o: [R`$\mathrm{KL}(q\|p)$`, R`$\mathrm{KL}(p\|q)$`, R`两个都是`, R`都不是`], a: 0, e: R`$\mathrm{KL}(q\|p)$ 包含 $q_3\log\frac{q_3}{p_3}=0.25\log\frac{0.25}{0}=\infty$。$\mathrm{KL}(p\|q)$ 中 $p_3=0$ 那一项按 $0\log0=0$ 计，有限。` }),
          MC({ k: '读式', q: R`DPO / RLHF 论文写 $\beta\,\mathbb{D}_{\mathrm{KL}}[\pi_\theta(y\mid x)\,\|\,\pi_{\text{ref}}(y\mid x)]$。期望对谁取？`, o: [R`$y\sim\pi_\theta(\cdot\mid x)$`, R`$y\sim\pi_{\text{ref}}(\cdot\mid x)$`, R`$y$ 来自偏好数据集`, R`$x\sim\pi_\theta$`], a: 0, e: R`第一个参数是 $\pi_\theta$，所以 $\mathbb{E}_{y\sim\pi_\theta}\big[\log\frac{\pi_\theta(y\mid x)}{\pi_{\text{ref}}(y\mid x)}\big]$。` }),
          MC({ k: '找错', q: R`“KL 是两个分布之间的距离，所以 $\mathrm{KL}(p\|q)=\mathrm{KL}(q\|p)$，且满足三角不等式。” 哪里错？`, o: [R`KL 既不对称也不满足三角不等式，不是度量（metric）；它是散度（divergence）`, R`只有三角不等式错`, R`只有对称性错`, R`没有错`], a: 0, e: R`KL 只满足非负与“$=0\iff p=q$”。需要真正的度量时用 $\sqrt{\mathrm{JS}}$、Wasserstein 或 total variation。` }),
        ],
      },
      /* ---------------------------------------------------------------- 5.4 */
      {
        id: '5.4', title: '条件熵、互信息、JS', en: 'Conditional entropy, mutual information, JS', min: 20, t: ['5c'],
        blocks: [
          T`[[条件熵|conditional entropy]] $H(Y\mid X)=-\mathbb{E}_{(x,y)\sim p}[\log p(y\mid x)]$：知道 $X$ 后 $Y$ 平均还剩多少不确定性。链式法则 $H(X,Y)=H(X)+H(Y\mid X)$，且 $H(Y\mid X)\le H(Y)$（条件化不增熵，平均意义上）。`,
          D(R`⟦I:I(X;Y)⟧ = ⟦hx:H(X)⟧ - ⟦hxy:H(X\mid Y)⟧ = ⟦kl:\mathrm{KL}\big(⟦joint:p(x,y)⟧\,\|\,⟦prod:p(x)\,p(y)⟧\big)⟧`, {
            I: [R`互信息（mutual information）`, R`标量 $\ge0$`, 'I of X semicolon Y', R`分号分隔两个随机变量；对称：$I(X;Y)=I(Y;X)$`],
            hx: [R`$X$ 原本的不确定性`, R`标量`, 'H of X', '—'],
            hxy: [R`知道 $Y$ 后 $X$ 剩下的不确定性`, R`标量`, 'H of X given Y', R`差值 = 观察 $Y$ 带来的信息`],
            kl: [R`联合分布与“独立假设”的 KL`, R`标量`, 'K L of the joint from the product of marginals', R`衡量偏离独立的程度`],
            joint: [R`真实的联合分布`, R`$(x,y)$ 上的分布`, 'p of x comma y', '—'],
            prod: [R`边缘乘积`, R`$(x,y)$ 上的分布`, 'p of x times p of y', R`若 $X,Y$ 独立，联合就等于它`],
          }, {
            say: 'I of X semicolon Y equals H of X minus H of X given Y, which equals the K L divergence of p of x comma y from p of x times p of y.',
            gist: R`$I(X;Y)=0\iff X\perp\!\!\!\perp Y$。对比学习的 InfoNCE 损失是 $I(X;Y)$ 的一个下界（第 7 章）；信息瓶颈、表示学习论文都在操作这个量。`,
          }),
          NUM({ k: '计算', q: R`$p(0,0)=p(1,1)=0.4$，$p(0,1)=p(1,0)=0.1$。求 $I(X;Y)$（nats，3 位小数）。`, a: 0.8 * Math.log(1.6) + 0.2 * Math.log(0.4), tol: 0.003, e: R`边缘都是 $(0.5,0.5)$，$p(x)p(y)=0.25$。$I=2\cdot0.4\ln\frac{0.4}{0.25}+2\cdot0.1\ln\frac{0.1}{0.25}=0.376-0.183\approx0.193$ nats。` }),
          MC({ k: '概念', q: R`$Y=f(X)$ 是 $X$ 的确定性函数（$X$ 离散）。下列哪个成立？`, o: [R`$H(Y\mid X)=0$，所以 $I(X;Y)=H(Y)$`, R`$I(X;Y)=0$`, R`$H(X\mid Y)=0$ 总成立`, R`$I(X;Y)=H(X)+H(Y)$`], a: 0, e: R`给定 $X$，$Y$ 完全确定。$I=H(Y)-H(Y\mid X)=H(Y)$。$H(X\mid Y)=0$ 要求 $f$ 可逆。` }),
          T`[[JS 散度|Jensen–Shannon divergence]] 把 KL 对称化、有界化：`,
          EQ(R`\mathrm{JS}(p\|q)=\tfrac12\,\mathrm{KL}\big(p\,\|\,m\big)+\tfrac12\,\mathrm{KL}\big(q\,\|\,m\big),\qquad m=\tfrac12(p+q)`, 'J S of p and q equals one half K L of p from m plus one half K L of q from m, where m is the average of p and q.', R`对称；$0\le\mathrm{JS}\le\log2$；混合分布 $m$ 在两者任一有质量处都 $>0$，所以永远有限。原始 GAN 的最优判别器下，生成器目标等价于最小化 $2\,\mathrm{JS}(p_{\text{data}}\|p_g)-\log4$。`),
          MC({ k: '计算', q: R`$p$ 与 $q$ 支撑集完全不相交时，$\mathrm{JS}(p\|q)$ 等于？`, o: [R`$\log2$`, R`$\infty$`, R`0`, R`$\tfrac12$`], a: 0, e: R`在 $p$ 的支撑上 $m=p/2$，$\mathrm{KL}(p\|m)=\mathbb{E}_p[\log2]=\log2$；同理另一项，平均后仍是 $\log2$。这正是 JS 在不相交分布上梯度消失的原因。` }),
          MS({ k: '概念', q: R`选出所有**对称**的量（交换两个参数不变）。`, o: [R`$I(X;Y)$`, R`$\mathrm{JS}(p\|q)$`, R`$\mathrm{KL}(p\|q)$`, R`$H(p,q)$`], a: [0, 1], e: R`KL 和交叉熵都不对称；互信息和 JS 对称。` }),
        ],
      },
      /* ---------------------------------------------------------------- 5.5 */
      {
        id: '5.5', title: 'NLL = 交叉熵 = KL；困惑度', en: 'Why NLL is cross-entropy; perplexity', min: 20, t: ['5d'],
        blocks: [
          DER({
            title: R`最大似然 ⇔ 最小化 $\mathrm{KL}(p_{\text{data}}\|p_\theta)$`,
            goal: R`说明三种说法——最小化 NLL、最小化交叉熵、最小化前向 KL——指向同一个 $\theta$。`,
            steps: [
              [R`\mathrm{KL}(p_{\text{data}}\|p_\theta)=\mathbb{E}_{x\sim p_{\text{data}}}[\log p_{\text{data}}(x)]-\mathbb{E}_{x\sim p_{\text{data}}}[\log p_\theta(x)]`, R`按定义拆开。`],
              [R`=-H(p_{\text{data}})+H(p_{\text{data}},p_\theta)`, R`第一项是负熵，与 $\theta$ 无关；第二项是交叉熵。`],
              [R`\arg\min_\theta\mathrm{KL}(p_{\text{data}}\|p_\theta)=\arg\min_\theta H(p_{\text{data}},p_\theta)=\arg\min_\theta\ \mathbb{E}_{x\sim p_{\text{data}}}[-\log p_\theta(x)]`, R`去掉常数不改变 $\arg\min$。`],
              [R`\approx\arg\min_\theta\ -\frac1N\sum_{i=1}^N\log p_\theta(x_i)`, R`用训练集的经验分布 $\hat p_{\text{data}}=\frac1N\sum_i\delta_{x_i}$ 代替 $p_{\text{data}}$（蒙特卡洛）。这就是平均 NLL。`],
            ],
            end: R`所以“交叉熵损失”“负对数似然”“最小化前向 KL”是同一个目标的三个名字。损失值能降到的下限是 $H(p_{\text{data}})$（数据本身的熵），而不是 0。`,
          }),
          T`语言模型的版本：对一个长 $T$ 的序列，链式法则给出 $\log p_\theta(x_{1:T})=\sum_t\log p_\theta(x_t\mid x_{<t})$。按 token 平均后取指数，就是[[困惑度|perplexity, PPL]]：`,
          D(R`⟦ppl:\mathrm{PPL}⟧ = ⟦exp:\exp⟧\Big(⟦avg:-\frac{1}{T}\sum_{t=1}^{T}⟧ ⟦lp:\log p_\theta(x_t\mid x_{<t})⟧\Big)`, {
            ppl: [R`困惑度`, R`标量 $\ge1$`, 'perplexity', R`越低越好；与词表大小、分词方式强相关，不同 tokenizer 的 PPL 不能直接比`],
            exp: [R`指数（与对数底配套）`, '—', 'exp of', R`损失用 $\ln$ 就用 $e^{(\cdot)}$；用 $\log_2$ 就用 $2^{(\cdot)}$。结果相同`],
            avg: [R`按 token 平均的负号`, R`$t$ 是哑指标`, 'minus one over T sum over t', R`整体就是每 token 的平均 NLL（= 交叉熵损失值）`],
            lp: [R`第 $t$ 个真实 token 的对数概率`, R`标量 $\le0$`, 'log p theta of x t given x less than t', R`teacher forcing：条件是真实前缀，不是模型生成的`],
          }, {
            say: 'Perplexity equals exp of minus one over T times the sum over t of log p theta of x t given x less than t.',
            gist: R`直觉：**等效分支数**。若模型每步在 $k$ 个 token 上均匀犹豫，PPL $=k$；对词表 $V$ 均匀猜测时 PPL $=|V|$。PPL 是各 token 概率的**几何平均的倒数**：$\mathrm{PPL}=\big(\prod_t p_\theta(x_t\mid x_{<t})\big)^{-1/T}$。`,
          }),
          NUM({ k: '计算', q: R`验证集平均 token 交叉熵损失为 2.0（nats）。困惑度？`, a: Math.exp(2), tol: 0.01, e: R`$e^{2}\approx7.389$。` }),
          NUM({ k: '计算', q: R`模型给一个 3-token 序列的真实 token 依次分配概率 $0.5,\ 0.25,\ 0.125$。困惑度？`, a: 4, tol: 0.01, e: R`$(0.5\times0.25\times0.125)^{-1/3}=(1/64)^{-1/3}=4$。` }),
          MC({ k: '换算', q: R`报告 “1.0 bits per byte (BPB)”。若改用 nats per byte，是多少？`, o: [R`$\ln2\approx0.693$`, R`$1/\ln2\approx1.443$`, R`$e\approx2.718$`, R`1.0（单位不影响）`], a: 0, e: R`$1\text{ bit}=\ln2\text{ nats}$。nats 数 = bits 数 × $\ln2$。` }),
          MC({ k: '概念', q: R`训练集上交叉熵损失无法降到 0 的根本原因（即使模型容量无限、过拟合除外）？`, o: [R`下界是 $H(p_{\text{data}})$：数据本身的不确定性（同一前缀之后有多种合理续写）`, R`softmax 永远不会输出 1`, R`学习率太小`, R`KL 永远为正`], a: 0, e: R`交叉熵 $=H(p_{\text{data}})+\mathrm{KL}$，模型最多把 KL 压到 0。（在有限训练集上记忆每个样本可以接近 0，但那是对经验分布而言。）` }),
        ],
      },
      /* ---------------------------------------------------------------- 5.6 */
      {
        id: '5.6', title: '闭式：高斯之间的 KL', en: 'Closed forms: Gaussian KL', min: 20, t: ['5e'],
        blocks: [
          DER({
            title: R`$\mathrm{KL}\big(\mathcal{N}(\mu_1,\sigma_1^2)\,\|\,\mathcal{N}(\mu_2,\sigma_2^2)\big)$`,
            goal: R`利用 $\log\mathcal{N}(x;\mu,\sigma^2)=-\log\sigma-\frac{(x-\mu)^2}{2\sigma^2}-\frac12\log2\pi$，期望对 $x\sim\mathcal{N}(\mu_1,\sigma_1^2)$ 取。`,
            steps: [
              [R`\mathrm{KL}=\mathbb{E}_{1}\Big[\log\frac{\sigma_2}{\sigma_1}-\frac{(x-\mu_1)^2}{2\sigma_1^2}+\frac{(x-\mu_2)^2}{2\sigma_2^2}\Big]`, R`两个对数密度相减，$\frac12\log2\pi$ 抵消。`],
              [R`\mathbb{E}_1\big[(x-\mu_1)^2\big]=\sigma_1^2`, R`方差定义。`],
              [R`\mathbb{E}_1\big[(x-\mu_2)^2\big]=\sigma_1^2+(\mu_1-\mu_2)^2`, R`$x-\mu_2=(x-\mu_1)+(\mu_1-\mu_2)$，交叉项期望为 0。`],
              [R`\mathrm{KL}=\log\frac{\sigma_2}{\sigma_1}+\frac{\sigma_1^2+(\mu_1-\mu_2)^2}{2\sigma_2^2}-\frac12`, R`代入并合并：$-\frac{\sigma_1^2}{2\sigma_1^2}=-\frac12$。`],
            ],
            end: R`检查：$\mu_1=\mu_2,\ \sigma_1=\sigma_2$ 时为 0。均值差以**第二个**分布的方差为尺度——不对称的来源。`,
          }),
          T`对角多元高斯的 KL 是逐维之和（各维独立，对数密度可加）。VAE 中 $q_\phi(z\mid x)=\mathcal{N}(\mu,\mathrm{diag}(\sigma^2))$，先验 $p(z)=\mathcal{N}(0,I)$，代入 $\mu_2=0,\sigma_2=1$：`,
          D(R`⟦kl:\mathrm{KL}\big(q_\phi(z\mid x)\,\|\,\mathcal{N}(0,I)\big)⟧ = ⟦half:\frac12⟧⟦sum:\sum_{j=1}^{k}⟧\big(⟦mu:\mu_j^2⟧ + ⟦var:\sigma_j^2⟧ ⟦one:- 1⟧ ⟦lv:- \log\sigma_j^2⟧\big)`, {
            kl: [R`VAE 的正则项`, R`标量 $\ge0$`, 'K L of q phi of z given x from the standard normal', R`方向是 $\mathrm{KL}(q\|p)$（反向），期望对 $q$ 取`],
            half: [R`系数`, R`标量`, 'one half', R`来自 $\log\frac{\sigma_2}{\sigma_1}=-\frac12\log\sigma_1^2$ 和 $\frac{1}{2\sigma_2^2}$`],
            sum: [R`对隐变量的 $k$ 个维度求和`, R`$j$ 是哑指标`, 'sum over j from one to k', R`对角协方差 ⇒ 各维独立 ⇒ KL 可加`],
            mu: [R`均值偏离 0 的代价`, R`标量 $\ge0$`, 'mu j squared', R`把编码拉向原点`],
            var: [R`方差项`, R`标量 $>0$`, 'sigma j squared', R`与 $-\log\sigma_j^2$ 合起来在 $\sigma_j^2=1$ 时最小`],
            one: [R`常数`, R`标量`, 'minus one', R`使 $\mu=0,\sigma=1$ 时整体为 0`],
            lv: [R`负对数方差`, R`标量`, 'minus log sigma j squared', R`方差趋于 0 时 $\to+\infty$：阻止后验塌成点`],
          }, {
            say: 'The K L of q phi of z given x from the standard normal equals one half times the sum over j of mu j squared plus sigma j squared minus one minus log sigma j squared.',
            gist: R`代码里常见 {{-0.5 * torch.sum(1 + logvar - mu.pow(2) - logvar.exp())}}——同一个式子，符号全部翻了一次。Kingma & Welling, *Auto-Encoding Variational Bayes* (2014), Appendix B。`,
          }),
          W('gausskl'),
          NUM({ k: '计算', q: R`$\mathrm{KL}\big(\mathcal{N}(1,1)\,\|\,\mathcal{N}(0,1)\big)$ = ？`, a: 0.5, tol: 0.002, e: R`$\log1+\frac{1+1}{2}-\frac12=0.5$。等方差时 $\mathrm{KL}=\frac{(\mu_1-\mu_2)^2}{2\sigma^2}$。` }),
          NUM({ k: '计算', q: R`$\mathrm{KL}\big(\mathcal{N}(0,4)\,\|\,\mathcal{N}(0,1)\big)$ = ？（nats，3 位小数）`, a: Math.log(0.5) + 4 / 2 - 0.5, tol: 0.003, e: R`$\sigma_1=2,\sigma_2=1$：$\log\frac12+\frac{4}{2}-\frac12\approx-0.693+1.5=0.807$。` }),
          MC({ k: '找错', q: R`某 VAE 实现：{{kl = 0.5 * torch.sum(mu.pow(2) + logvar.exp() - 1 - logvar.exp().log())}}，其中 {{logvar}} $=\log\sigma^2$。它与标准式相比？`, o: [R`数学上等价（$\log\exp(\ell)=\ell$），只是多余地绕了一圈`, R`错误：应为 $\exp(\frac12\ell)$`, R`错误：符号反了`, R`错误：少了 $\frac12$`], a: 0, e: R`$\sigma^2=\exp(\ell)$，$\log\sigma^2=\ell$。式子正确但浪费一次 exp/log，且可能损失精度——直接写 {{- logvar}}。` }),
          MC({ k: '读式', q: R`对角多元高斯 $q=\mathcal{N}(\mu_q,\mathrm{diag}(s_q^2))$、$p=\mathcal{N}(\mu_p,\mathrm{diag}(s_p^2))$，$\mathrm{KL}(q\|p)$ 是？`, o: [R`$\sum_j\Big[\log\frac{s_{p,j}}{s_{q,j}}+\frac{s_{q,j}^2+(\mu_{q,j}-\mu_{p,j})^2}{2s_{p,j}^2}-\frac12\Big]$`, R`$\prod_j$ 各维 KL`, R`$\sum_j\frac{(\mu_{q,j}-\mu_{p,j})^2}{2}$`, R`各维 KL 的最大值`], a: 0, e: R`独立维度的联合密度是乘积，对数是求和，所以 KL 是逐维之和。` }),
        ],
      },
    ],
    checkpoint: [
      NUM({ t: ['5a'], k: '计算', q: R`$p=(0.25,0.25,0.25,0.25)$。$H(p)$ 以 bits 计？`, a: 2, tol: 0.001, e: R`$\log_2 4=2$。` }),
      MC({ t: ['5a'], k: '读式', q: R`$H(p,q)-H(p)$ 等于？`, o: [R`$\mathrm{KL}(p\|q)$`, R`$\mathrm{KL}(q\|p)$`, R`$I(p;q)$`, R`$H(q)$`], a: 0, e: R`$-\mathbb{E}_p\log q+\mathbb{E}_p\log p=\mathbb{E}_p\log\frac pq$。期望对 $p$ 取，$p$ 是第一个参数。` }),
      NUM({ t: ['5a'], k: '换算', q: R`某损失为 $\ln 2$ nats。换成 bits 是多少？`, a: 1, tol: 0.001, e: R`除以 $\ln2$：恰为 1 bit。` }),
      MC({ t: ['5b'], k: '概念', q: R`变分推断最小化 $\mathrm{KL}(q\|p)$ 得到的近似后验，典型偏差是？`, o: [R`过于集中（低估方差），只捕捉部分模式`, R`过于分散（高估方差）`, R`无偏`, R`总是均匀分布`], a: 0, e: R`反向 KL 是 mode-seeking / zero-forcing：$q$ 不敢把质量放到 $p$ 小的地方。` }),
      MC({ t: ['5b'], k: '概念', q: R`模型对某个在训练数据中出现的 token 分配概率恰为 0。训练时交叉熵损失会？`, o: [R`变为无穷：前向 KL 要求 $q>0$ 凡 $p>0$ 处`, R`不受影响`, R`变为 0`, R`变为负数`], a: 0, e: R`$-\log0=\infty$。softmax 输出严格为正，所以实践中只是很大，不会真的无穷（除非 mask 或数值下溢）。` }),
      MC({ t: ['5b'], k: '读式', q: R`$\mathrm{KL}(\pi_\theta\|\pi_{\text{ref}})$ 的单样本估计（$y\sim\pi_\theta$）是？`, o: [R`$\log\pi_\theta(y)-\log\pi_{\text{ref}}(y)$`, R`$\log\pi_{\text{ref}}(y)-\log\pi_\theta(y)$`, R`$\frac{\pi_\theta(y)}{\pi_{\text{ref}}(y)}$`, R`$\pi_\theta(y)\log\pi_\theta(y)$`], a: 0, e: R`$\mathbb{E}_{y\sim\pi_\theta}[\log\pi_\theta(y)-\log\pi_{\text{ref}}(y)]$，样本来自第一个参数，单样本取括号内的值（无偏，但单个值可能为负）。` }),
      NUM({ t: ['5c'], k: '计算', q: R`$X,Y$ 独立，$H(X)=1.2$。求 $I(X;Y)$。`, a: 0, tol: 0.001, e: R`独立 ⇒ $p(x,y)=p(x)p(y)$ ⇒ KL 为 0。` }),
      MC({ t: ['5c'], k: '读式', q: R`下列哪一式**不等于** $I(X;Y)$？`, o: [R`$H(X)+H(Y\mid X)$`, R`$H(Y)-H(Y\mid X)$`, R`$H(X)+H(Y)-H(X,Y)$`, R`$\mathrm{KL}(p(x,y)\|p(x)p(y))$`], a: 0, e: R`$H(X)+H(Y\mid X)=H(X,Y)$ 是联合熵（链式法则），不是互信息。` }),
      MC({ t: ['5c'], k: '概念', q: R`JS 散度相对 KL 的两个优点？`, o: [R`对称，且有界（$\le\log2$），支撑集不重叠时也有限`, R`可微且凸`, R`满足 $\mathrm{JS}=\mathrm{KL}^2$`, R`等于互信息`], a: 0, e: R`$m=\frac12(p+q)$ 在任一分布有质量处都为正，所以两项 KL 都有限。` }),
      NUM({ t: ['5d'], k: '计算', q: R`模型对词表 $|V|=50{,}000$ 做均匀预测。每 token 交叉熵（nats）？`, a: Math.log(50000), tol: 0.01, e: R`$-\log\frac{1}{50000}=\ln50000\approx10.82$。对应 PPL $=50000$。新初始化的 LM 损失大约从这里开始。` }),
      MC({ t: ['5d'], k: '概念', q: R`两个模型在同一验证集上：A 的平均 NLL 为 3.0 nats，B 为 2.9 nats。PPL 之比 $\mathrm{PPL}_A/\mathrm{PPL}_B$？`, o: [R`$e^{0.1}\approx1.105$`, R`$3.0/2.9\approx1.034$`, R`$0.1$`, R`$e^{3}/2.9$`], a: 0, e: R`$e^{3.0}/e^{2.9}=e^{0.1}$。损失的小差距在 PPL 上是乘性的。` }),
      MC({ t: ['5d'], k: '找错', q: R`“我们最小化 $\mathrm{KL}(p_\theta\|p_{\text{data}})$，等价于最大似然。” 问题在哪？`, o: [R`方向反了：MLE 等价于前向 $\mathrm{KL}(p_{\text{data}}\|p_\theta)$；反向 KL 需要 $p_{\text{data}}$ 的密度值，通常不可得`, R`没有问题，KL 对称`, R`MLE 等价于 JS`, R`应为 $\mathrm{KL}(p_{\text{data}}\|p_{\text{data}})$`], a: 0, e: R`前向 KL 只需要从 $p_{\text{data}}$ 采样并计算 $\log p_\theta$，这正是训练集能提供的。` }),
      NUM({ t: ['5e'], k: '计算', q: R`VAE 某一维：$\mu=0$，$\sigma^2=e^{-2}$（即 $\log\sigma^2=-2$）。这一维的 $\mathrm{KL}(q\|\mathcal{N}(0,1))$（nats，3 位小数）？`, a: 0.5 * (0 + Math.exp(-2) - 1 + 2), tol: 0.003, e: R`$\frac12(\mu^2+\sigma^2-1-\log\sigma^2)=\frac12(0+0.135-1+2)\approx0.568$。` }),
      MC({ t: ['5e'], k: '概念', q: R`Bernoulli$(\pi)$ 的熵在何处最大？最大值（nats）？`, o: [R`$\pi=0.5$，$\ln2\approx0.693$`, R`$\pi=0.5$，1`, R`$\pi=1$，$\ln2$`, R`$\pi=0$，0`], a: 0, e: R`对称凹函数，在 0.5 处取到 1 bit $=\ln2$ nats。` }),
    ],
  });
})();
