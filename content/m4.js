(function () {
  const { R, T, H, EQ, D, W, NOTE, TABLE, MC, MS, NUM, DER } = Course.h;

  Course.module({
    id: 'm4', n: 4, title: '概率与统计', short: '概率统计', en: 'Probability & statistics', hours: '5 h',
    targets: [
      { id: '4a', text: '随机变量、pmf / pdf / CDF、联合 / 边缘 / 条件分布；读懂 $p(x)=\\int p(x,z)\\,dz$；分清 $p$ 与 $P$，知道密度可以大于 1' },
      { id: '4b', text: '贝叶斯公式与概率链式法则 $p(x_{1:T})=\\prod_t p(x_t\\mid x_{<t})$；独立、条件独立、i.i.d.' },
      { id: '4c', text: '期望、方差、协方差矩阵；期望线性性、全期望公式、$\\mathrm{Var}(aX+b)=a^2\\mathrm{Var}(X)$、$\\mathrm{Cov}(Ax)=A\\Sigma A^\\top$' },
      { id: '4d', text: '常见分布：Bernoulli、Categorical（one-hot 写法 $\\prod_k \\pi_k^{y_k}$）、均匀、高斯（单变量与多元密度逐项读、协方差几何）' },
      { id: '4e', text: '大数定律、蒙特卡洛估计及其 $O(1/\\sqrt N)$ 误差、重要性采样（权重 $p/q$）' },
      { id: '4f', text: 'MLE / MAP（高斯先验 = L2，Laplace 先验 = L1）；隐变量模型 $p(x)=\\sum_z p(x\\mid z)p(z)$；MLE ⇒ MSE、MLE ⇒ 交叉熵' },
      { id: '4g', text: '重参数化 $z=\\mu+\\sigma\\odot\\varepsilon$；马尔可夫链：转移矩阵、平稳分布 $\\pi P=\\pi$' },
    ],
    units: [
      /* ---------------------------------------------------------------- 4.1 */
      {
        id: '4.1', title: '随机变量与分布', en: 'Random variables, pmf, pdf, CDF', min: 20, t: ['4a'],
        blocks: [
          T`论文几乎从不写样本空间 $\Omega$，只写 $X\sim p$。你需要随时分清三个对象：

- [[概率质量函数|probability mass function, pmf]]（离散）：$p(x)=P(X=x)\in[0,1]$，$\sum_x p(x)=1$。
- [[概率密度函数|probability density function, pdf]]（连续）：$P(a\le X\le b)=\int_a^b p(x)\,dx$。**$p(x)$ 本身不是概率**，单位是“每单位 $x$ 的概率”，可以大于 1。
- [[累积分布函数|cumulative distribution function, CDF]]：$F(x)=P(X\le x)$，连续时 $p(x)=F'(x)$。

$P(\cdot)$、$\Pr[\cdot]$、$\mathbb{P}(\cdot)$ 作用于**事件**；小写 $p(\cdot)$ 是质量/密度**函数**。ML 论文常把 pmf 与 pdf 统一写成 $p$，求和与积分也互相代用。`,
          NOTE('trap', R`**参数名重载**：$p(x)$ 和 $p(z)$ 通常是**两个不同的函数**（$p_X$ 与 $p_Z$），只靠自变量的名字区分。所以 $p(x)$ 里的 $x$ 不能随手改名——这与 $\sum_j$ 的哑指标正好相反。严格写法是 $p_X(x)$，论文几乎都省略。`),
          T`两个随机变量时，三种分布互相转换：[[联合分布|joint]] $p(x,z)$、[[边缘分布|marginal]] $p(x)$、[[条件分布|conditional]] $p(x\mid z)$。`,
          D(R`⟦px:p(x)⟧ = ⟦int:\int⟧ ⟦joint:p(x,z)⟧\,⟦dz:dz⟧ = \int ⟦cond:p(x\mid z)⟧\,⟦pz:p(z)⟧\,dz`, {
            px: [R`边缘分布（marginal）`, R`$x$ 的函数，$\int p(x)\,dx=1$`, 'p of x', R`把 $z$ “边缘化”掉之后只关于 $x$ 的分布`],
            int: [R`对 $z$ 积分（离散时为 $\sum_z$）`, R`绑定 $z$`, 'integral over z', R`把 $z$ 的所有可能取值加总；$z$ 是哑变量`],
            joint: [R`联合分布（joint）`, R`$(x,z)$ 的函数`, 'p of x comma z', R`$x$ 与 $z$ 同时取某值的密度`],
            dz: [R`积分变量`, '—', 'd z', R`标明对谁积分——读式时先找它`],
            cond: [R`条件分布（conditional）`, R`对每个固定的 $z$，是 $x$ 的分布`, 'p of x given z', R`定义为 $p(x,z)/p(z)$；生成模型里常称“解码器 / 似然”`],
            pz: [R`$z$ 的边缘分布`, R`$z$ 的函数`, 'p of z', R`隐变量模型里是先验 prior`],
          }, {
            say: 'p of x equals the integral of p of x comma z d z, which equals the integral of p of x given z times p of z d z.',
            gist: R`**边缘化**（marginalization）：联合分布对不关心的变量积分（求和）。第二个等号只是乘法规则 $p(x,z)=p(x\mid z)p(z)$。这一行是所有隐变量模型（VAE、扩散、混合模型）的起点。`,
          }),
          MC({
            k: '概念', q: R`$X\sim\mathcal{N}(0,0.1^2)$，其密度在 0 处约为 $p(0)\approx3.99$。这说明什么？`,
            o: [R`没有问题：密度可以大于 1，只要 $\int p(x)\,dx=1$`, R`写错了：概率不可能大于 1`, R`$X$ 有 3.99 的概率等于 0`, R`说明这不是合法分布，需要重新归一化`],
            a: 0, e: R`$p(0)=\frac{1}{0.1\sqrt{2\pi}}\approx3.99$。对连续变量，$P(X=0)=0$；$p(0)$ 只表示 0 附近单位长度上的概率密度。分布越窄，峰越高。`,
          }),
          NUM({
            k: '计算', q: R`二元变量的联合分布：$p(X{=}0,Y{=}0)=0.3$，$p(0,1)=0.1$，$p(1,0)=0.2$，$p(1,1)=0.4$。求 $p(X{=}1\mid Y{=}1)$。`,
            a: 0.8, tol: 0.005, e: R`$p(Y{=}1)=0.1+0.4=0.5$（边缘化 $X$），$p(X{=}1\mid Y{=}1)=0.4/0.5=0.8$。`,
          }),
          MC({
            k: '读式', q: R`论文写 $F_X(t)=\Pr[X\le t]$，并说 $X$ 有密度 $f_X$。下列哪个成立？`,
            o: [R`$f_X(t)=\frac{d}{dt}F_X(t)$`, R`$f_X(t)=\Pr[X=t]$`, R`$F_X(t)=\frac{d}{dt}f_X(t)$`, R`$F_X(t)\le f_X(t)$ 恒成立`],
            a: 0, e: R`CDF 是密度的积分 $F_X(t)=\int_{-\infty}^t f_X(s)\,ds$，所以密度是 CDF 的导数。连续变量时 $\Pr[X=t]=0$。`,
          }),
          MS({
            k: '概念', q: R`选出所有**一定**成立的陈述（$x,z$ 连续）。`,
            o: [R`$\int p(x\mid z)\,dx=1$ 对每个 $z$ 成立`, R`$\int p(x\mid z)\,dz=1$`, R`$p(x\mid z)=p(x,z)/p(z)$（$p(z)>0$）`, R`$p(x)\le1$`],
            a: [0, 2], e: R`条件分布是 $x$ 的分布，所以对 $x$ 积分为 1；对条件变量 $z$ 积分没有理由为 1。密度可以大于 1。`,
          }),
        ],
      },
      /* ---------------------------------------------------------------- 4.2 */
      {
        id: '4.2', title: '贝叶斯公式与链式法则', en: 'Bayes, chain rule, independence', min: 20, t: ['4b'],
        blocks: [
          D(R`⟦post:p(z\mid x)⟧ = \frac{⟦lik:p(x\mid z)⟧\;⟦prior:p(z)⟧}{⟦ev:p(x)⟧}`, {
            post: [R`后验（posterior）`, R`$z$ 上的分布（$x$ 固定）`, 'p of z given x', R`看到数据 $x$ 后对 $z$ 的信念`],
            lik: [R`似然（likelihood）`, R`作为 $z$ 的函数时**不是**分布`, 'p of x given z', R`$z$ 能多好地解释观测到的 $x$`],
            prior: [R`先验（prior）`, R`$z$ 上的分布`, 'p of z', R`看数据前对 $z$ 的信念`],
            ev: [R`证据 / 边缘似然（evidence, marginal likelihood）`, R`标量（$x$ 固定时）`, 'p of x', R`$=\int p(x\mid z)p(z)\,dz$，与 $z$ 无关的归一化常数；通常难算`],
          }, {
            say: 'p of z given x equals p of x given z times p of z, over p of x.',
            gist: R`分母不依赖 $z$，所以论文常写 $p(z\mid x)\propto p(x\mid z)\,p(z)$——“后验 ∝ 似然 × 先验”。难点永远在 $p(x)$：它是一个积分，这就是变分推断和 MCMC 存在的原因。`,
          }),
          NUM({
            k: '计算', q: R`某病患病率 1%。检测灵敏度 $P(+\mid D)=0.99$，假阳性率 $P(+\mid \neg D)=0.05$。求 $P(D\mid +)$。`,
            a: 1 / 6, tol: 0.005, e: R`$P(+)=0.99\times0.01+0.05\times0.99=0.0099+0.0495=0.0594$，$P(D\mid+)=0.0099/0.0594=1/6\approx0.167$。先验很小时，后验被它压住——这就是 base-rate 效应。`,
          }),
          T`乘法规则反复使用，得到**概率链式法则**（chain rule of probability）。它对任意联合分布**恒成立**，不需要任何独立性假设：`,
          D(R`⟦lhs:p(x_{1:T})⟧ = ⟦prod:\prod_{t=1}^{T}⟧ ⟦cond:p(⟦xt:x_t⟧\mid ⟦prefix:x_{<t}⟧)⟧`, {
            lhs: [R`整个序列的联合概率`, R`标量（给定序列时）`, 'p of x one through T', R`$x_{1:T}=(x_1,\dots,x_T)$`],
            prod: [R`对时间步连乘`, R`$t$ 是哑指标`, 'product over t from one to T', R`取对数后变成求和：$\log p(x_{1:T})=\sum_t\log p(x_t\mid x_{<t})$`],
            cond: [R`下一个元素的条件分布`, R`$x_t$ 上的分布`, 'p of x t given x less than t', R`语言模型每一步输出的就是它`],
            xt: [R`第 $t$ 个 token`, R`离散符号`, 'x t', '—'],
            prefix: [R`前缀 $x_1,\dots,x_{t-1}$`, R`序列；$t=1$ 时为空`, 'x less than t', R`$x_{<1}$ 为空，第一项就是 $p(x_1)$`],
          }, {
            say: 'p of x one to T equals the product over t of p of x t given x less than t.',
            gist: R`自回归语言模型 = 用一个网络参数化每个因子 $p_\theta(x_t\mid x_{<t})$。分解本身是精确的；模型的近似只在“每个条件分布学得准不准”。`,
          }),
          T`在此之上才是**假设**：

- [[独立|independence]]：$p(x,y)=p(x)p(y)$，记 $X\perp\!\!\!\perp Y$。
- [[条件独立|conditional independence]]：$p(x,y\mid z)=p(x\mid z)\,p(y\mid z)$，记 $X\perp\!\!\!\perp Y\mid Z$。条件独立与独立互不蕴含。
- [[独立同分布|i.i.d., independent and identically distributed]]：数据集似然 $p(\mathcal{D})=\prod_{i=1}^N p(x_i)$，于是对数似然是 $\sum_i$。
- [[马尔可夫假设|Markov assumption]]：$p(x_t\mid x_{<t})=p(x_t\mid x_{t-1})$——把链式法则截短。`,
          MC({
            k: '概念', q: R`写出 $p(x_{1:T})=\prod_t p(x_t\mid x_{<t})$ 需要什么假设？`,
            o: [R`不需要任何假设，对任何联合分布都成立`, R`$x_t$ 之间相互独立`, R`马尔可夫性`, R`序列平稳`],
            a: 0, e: R`这是乘法规则的重复应用，是恒等式。独立会把它化成 $\prod_t p(x_t)$，马尔可夫会化成 $\prod_t p(x_t\mid x_{t-1})$——那些才是假设。`,
          }),
          MC({
            k: '翻译', q: R`$x\perp\!\!\!\perp y\mid z$ 的正确翻译？`,
            o: [R`给定 $z$ 后，$x$ 与 $y$ 独立：$p(x,y\mid z)=p(x\mid z)p(y\mid z)$`, R`$x$ 与 $y$ 独立，且都与 $z$ 独立`, R`$x$ 与 $y$ 正交`, R`$x$ 与 $y$ 独立，因此也在给定 $z$ 后独立`],
            a: 0, e: R`条件独立只断言“在 $z$ 已知时”的独立。经典反例：两个独立硬币 $x,y$，$z=x\oplus y$；给定 $z$ 后 $x,y$ 完全相关。`,
          }),
          MC({
            k: '读式', q: R`论文写“assume $\{x_i\}_{i=1}^N$ are i.i.d. draws from $p_\theta$”，接下来最可能出现哪一行？`,
            o: [R`$\log p_\theta(\mathcal{D})=\sum_{i=1}^N\log p_\theta(x_i)$`, R`$\log p_\theta(\mathcal{D})=\log\sum_{i=1}^N p_\theta(x_i)$`, R`$p_\theta(\mathcal{D})=\sum_{i=1}^N p_\theta(x_i)$`, R`$p_\theta(\mathcal{D})=p_\theta(x_1)$`],
            a: 0, e: R`独立 ⇒ 联合 = 乘积；同分布 ⇒ 每个因子都是同一个 $p_\theta$。取对数把乘积变成求和，数值上也避免下溢。`,
          }),
        ],
      },
      /* ---------------------------------------------------------------- 4.3 */
      {
        id: '4.3', title: '期望、方差、协方差', en: 'Expectation, variance, covariance', min: 25, t: ['4c'],
        blocks: [
          T`$\mathbb{E}_{x\sim p}[f(x)]=\sum_x p(x)f(x)$ 或 $\int p(x)f(x)\,dx$。要记牢的只有几条：

- **线性性**：$\mathbb{E}[aX+bY+c]=a\,\mathbb{E}[X]+b\,\mathbb{E}[Y]+c$，**不需要独立**。
- **乘积**：$\mathbb{E}[XY]=\mathbb{E}[X]\,\mathbb{E}[Y]$ 当且仅当 $\mathrm{Cov}(X,Y)=0$（独立是充分条件）。
- **方差**：$\mathrm{Var}(X)=\mathbb{E}[(X-\mu)^2]=\mathbb{E}[X^2]-\mu^2$；$\mathrm{Var}(aX+b)=a^2\mathrm{Var}(X)$。
- $\mathrm{Var}(X+Y)=\mathrm{Var}(X)+\mathrm{Var}(Y)+2\,\mathrm{Cov}(X,Y)$。于是 $N$ 个 i.i.d. 的均值 $\bar X$ 有 $\mathrm{Var}(\bar X)=\sigma^2/N$。
- **全期望**（law of total expectation / tower rule）：$\mathbb{E}[X]=\mathbb{E}_Z\big[\mathbb{E}[X\mid Z]\big]$。`,
          NOTE('paper', R`嵌套期望 $\mathbb{E}_{x\sim\mathcal{D}}\,\mathbb{E}_{y\sim\pi(\cdot\mid x)}[r(x,y)]$ 就是全期望的写法：先对每个 $x$ 在内层平均 $y$，再在外层平均 $x$。合写成 $\mathbb{E}_{x\sim\mathcal{D},\,y\sim\pi(\cdot\mid x)}$ 意思相同。`),
          NUM({ k: '计算', q: R`$\mathrm{Var}(X)=4$。求 $\mathrm{Var}(3X-1)$。`, a: 36, tol: 0.01, e: R`常数平移不改变方差，缩放按平方：$3^2\times4=36$。` }),
          NUM({ k: '计算', q: R`$X_1,\dots,X_{50}$ i.i.d.，方差 $\sigma^2=2$。求样本均值 $\bar X$ 的方差。`, a: 0.04, tol: 0.0005, e: R`$\mathrm{Var}(\bar X)=\frac{1}{N^2}\sum_i\mathrm{Var}(X_i)=\sigma^2/N=2/50=0.04$。标准差按 $1/\sqrt N$ 缩小——4.6 节的蒙特卡洛误差就从这里来。` }),
          T`向量随机变量 $x\in\mathbb{R}^d$ 的二阶统计量是[[协方差矩阵|covariance matrix]]：`,
          D(R`⟦Sig:\Sigma⟧ = ⟦E:\mathbb{E}⟧\big[⟦outer:⟦c:(x-\mu)⟧⟦cT:(x-\mu)^\top⟧⟧\big]`, {
            Sig: [R`协方差矩阵`, R`$\mathbb{R}^{d\times d}$，对称、半正定`, 'Sigma', R`$\Sigma_{ij}=\mathrm{Cov}(x_i,x_j)$，对角线是各维方差`],
            E: [R`对 $x$ 的分布取期望`, R`逐元素作用于矩阵`, 'expectation', R`矩阵的期望 = 每个元素的期望`],
            outer: [R`外积`, R`$(d\times1)(1\times d)=d\times d$`, 'x minus mu times x minus mu transpose', R`单个样本的“偏差外积”，秩 1`],
            c: [R`中心化向量`, R`$\mathbb{R}^d$`, 'x minus mu', R`$\mu=\mathbb{E}[x]$`],
            cT: [R`其转置`, R`$1\times d$`, 'x minus mu transpose', R`列向量 × 行向量 = 矩阵（不是内积！）`],
          }, {
            say: 'Sigma equals the expectation of x minus mu times x minus mu transpose.',
            gist: R`注意是 $(x-\mu)(x-\mu)^\top$（外积，$d\times d$），不是 $(x-\mu)^\top(x-\mu)$（内积，标量 $=\mathrm{tr}\,\Sigma$ 的单样本版本）。$\Sigma$ 半正定：对任意 $a$，$a^\top\Sigma a=\mathrm{Var}(a^\top x)\ge0$。`,
          }),
          DER({
            title: R`线性变换的协方差 $\mathrm{Cov}(Ax+b)=A\Sigma A^\top$`,
            goal: R`$x$ 均值 $\mu$、协方差 $\Sigma$；$y=Ax+b$，$A\in\mathbb{R}^{k\times d}$。求 $\mathrm{Cov}(y)$。这条用于多元高斯采样、重参数化、线性层的初始化分析。`,
            steps: [
              [R`\mathbb{E}[y]=A\mu+b`, R`期望线性性。`],
              [R`y-\mathbb{E}[y]=A(x-\mu)`, R`$b$ 被中心化消掉。`],
              [R`\mathrm{Cov}(y)=\mathbb{E}\big[A(x-\mu)(x-\mu)^\top A^\top\big]`, R`用 $(Av)^\top=v^\top A^\top$。`],
              [R`=A\,\mathbb{E}\big[(x-\mu)(x-\mu)^\top\big]A^\top=A\Sigma A^\top`, R`常数矩阵可移出期望（线性性）。形状：$(k\times d)(d\times d)(d\times k)=k\times k$。`],
            ],
            end: R`标量特例：$\mathrm{Var}(ax+b)=a^2\sigma^2$。若 $\Sigma=I$，则 $\mathrm{Cov}(Ax)=AA^\top$——这就是 $x=\mu+L\varepsilon$ 能采出协方差 $LL^\top$ 的原因。`,
          }),
          MC({ k: '形状', q: R`$x\in\mathbb{R}^d$ 协方差 $\Sigma$，$W\in\mathbb{R}^{k\times d}$。$\mathrm{Cov}(Wx)$ 的形状与表达式？`, o: [R`$k\times k$，$W\Sigma W^\top$`, R`$d\times d$，$W^\top\Sigma W$`, R`$k\times k$，$W^\top\Sigma W$`, R`$k\times d$，$W\Sigma$`], a: 0, e: R`$Wx\in\mathbb{R}^k$，协方差必是 $k\times k$；$(k\times d)(d\times d)(d\times k)$ 只有 $W\Sigma W^\top$ 形状对得上。` }),
          MC({ k: '找错', q: R`某推导写道：“由期望线性性，$\mathbb{E}[XY]=\mathbb{E}[X]\,\mathbb{E}[Y]$。”问题在哪？`, o: [R`线性性只管加法和数乘；乘积可拆需要 $X,Y$ 不相关（例如独立）`, R`没有问题`, R`应为 $\mathbb{E}[XY]=\mathbb{E}[X]+\mathbb{E}[Y]$`, R`期望不能作用于乘积`], a: 0, e: R`$\mathbb{E}[XY]-\mathbb{E}[X]\mathbb{E}[Y]=\mathrm{Cov}(X,Y)$。反例：$Y=X$，$\mathbb{E}[X^2]\ne(\mathbb{E}X)^2$ 除非方差为 0。` }),
          NUM({ k: '计算', q: R`$Z\sim\mathrm{Bernoulli}(0.3)$。给定 $Z=1$ 时 $\mathbb{E}[X\mid Z{=}1]=10$，给定 $Z=0$ 时 $\mathbb{E}[X\mid Z{=}0]=2$。求 $\mathbb{E}[X]$。`, a: 4.4, tol: 0.01, e: R`全期望：$\mathbb{E}[X]=0.3\times10+0.7\times2=4.4$。` }),
        ],
      },
      /* ---------------------------------------------------------------- 4.4 */
      {
        id: '4.4', title: '常见分布：Bernoulli、Categorical、均匀、高斯', en: 'Common distributions', min: 25, t: ['4d'],
        blocks: [
          T`论文把分布写成“参数 → 密度”的公式，并常用指数技巧把分段定义写成一行：`,
          TABLE(['分布', '质量 / 密度', '均值', '方差', '论文用途'], [
            [R`[[伯努利|Bernoulli]] $\mathrm{Bern}(\pi)$`, R`$\pi^{y}(1-\pi)^{1-y},\ y\in\{0,1\}$`, R`$\pi$`, R`$\pi(1-\pi)$`, '二分类、奖励模型的偏好概率'],
            [R`[[类别分布|Categorical]] $\mathrm{Cat}(\boldsymbol\pi)$`, R`$\prod_{k=1}^K\pi_k^{y_k}$，$y$ 为 one-hot`, '—', '—', '分类、下一 token 分布'],
            [R`均匀 $\mathcal{U}(a,b)$`, R`$\frac{1}{b-a}\,\mathbb{1}[a\le x\le b]$`, R`$\frac{a+b}{2}$`, R`$\frac{(b-a)^2}{12}$`, '初始化、扩散的时间步 $t$'],
            [R`高斯 $\mathcal{N}(\mu,\sigma^2)$`, R`$\frac{1}{\sqrt{2\pi\sigma^2}}e^{-\frac{(x-\mu)^2}{2\sigma^2}}$`, R`$\mu$`, R`$\sigma^2$`, '噪声、先验、VAE、扩散'],
          ]),
          T`取对数后，指数技巧的意义就出来了：$\log\mathrm{Bern}(y;\pi)=y\log\pi+(1-y)\log(1-\pi)$——这正是**二元交叉熵**的相反数；$\log\mathrm{Cat}(y;\boldsymbol\pi)=\sum_k y_k\log\pi_k=\log\pi_c$（$c$ 是真实类别），因为 one-hot 只留下一项。`,
          D(R`⟦N:\mathcal{N}(x;\mu,\sigma^2)⟧ = ⟦Z:\frac{1}{\sqrt{2\pi\sigma^2}}⟧\, ⟦exp:\exp\!\Big(⟦q:-\frac{⟦sq:(x-\mu)^2⟧}{⟦two:2\sigma^2⟧}⟧\Big)⟧`, {
            N: [R`高斯密度在 $x$ 处的值`, R`标量 $>0$`, 'N of x semicolon mu comma sigma squared', R`分号后是参数；第二个参数是**方差**`],
            Z: [R`归一化常数`, R`标量，单位与 $1/x$ 相同`, 'one over root two pi sigma squared', R`保证总面积为 1；$\sigma$ 越小峰越高`],
            exp: [R`形状项`, R`$(0,1]$`, 'exp of minus x minus mu squared over two sigma squared', R`在 $x=\mu$ 取最大值 1`],
            q: [R`对数密度的可变部分`, R`标量 $\le0$`, 'minus x minus mu squared over two sigma squared', R`$\log\mathcal{N}$ 是 $x$ 的二次函数——这是“高斯 ⇔ 平方损失”的根源`],
            sq: [R`到均值的平方距离`, R`标量`, 'x minus mu squared', '—'],
            two: [R`以方差为尺度`, R`标量`, 'two sigma squared', R`距离以 $\sigma$ 为单位度量`],
          }, {
            say: 'N of x given mu and sigma squared equals one over root two pi sigma squared, times exp of minus x minus mu squared over two sigma squared.',
            gist: R`对数形式最常用：$\log\mathcal{N}(x;\mu,\sigma^2)=-\frac{(x-\mu)^2}{2\sigma^2}-\frac12\log(2\pi\sigma^2)$。`,
          }),
          NOTE('trap', R`$\mathcal{N}(\mu,\sigma^2)$ 第二个参数在数学写法里是**方差**；但 {{torch.distributions.Normal(loc, scale)}} 和 {{numpy.random.normal(loc, scale)}} 的第二个参数是**标准差**。也有论文写 $\mathcal{N}(\mu,\sigma)$ 指标准差——遇到要看上下文或维度。`),
          W('gauss1d'),
          NUM({ k: '计算', q: R`$X\sim\mathcal{U}(0,0.25)$。其密度在区间内的值是多少？`, a: 4, tol: 0.001, e: R`$1/(b-a)=1/0.25=4$。又一个“密度大于 1”的例子。` }),
          NUM({ k: '计算', q: R`$\mathcal{N}(0,0.2^2)$ 的峰值密度 $p(0)$ 是多少？（保留 3 位小数）`, a: 1 / (0.2 * Math.sqrt(2 * Math.PI)), tol: 0.003, e: R`$\frac{1}{0.2\sqrt{2\pi}}\approx1.995$。` }),
          MC({ k: '读式', q: R`真实类别 $c=3$（共 $K=5$ 类），one-hot $y$。$\log\prod_{k=1}^{5}\pi_k^{y_k}$ 等于？`, o: [R`$\log\pi_3$`, R`$\sum_{k=1}^5\log\pi_k$`, R`$3\log\pi_3$`, R`$\log\sum_k y_k$`], a: 0, e: R`$y_k=0$ 的因子都是 $\pi_k^0=1$，只剩 $\pi_3^1$。所以分类的负对数似然就是 $-\log\pi_c$。` }),
          MC({ k: '概念', q: R`$y\in\{0,1\}$，模型输出 $\hat p=\sigma(z)$。$-\log\mathrm{Bern}(y;\hat p)$ 是？`, o: [R`$-y\log\hat p-(1-y)\log(1-\hat p)$（二元交叉熵）`, R`$(y-\hat p)^2$`, R`$-\log\hat p$，与 $y$ 无关`, R`$\hat p^y+(1-\hat p)^{1-y}$`], a: 0, e: R`对 $\hat p^{y}(1-\hat p)^{1-y}$ 取负对数。$y=1$ 时剩 $-\log\hat p$，$y=0$ 时剩 $-\log(1-\hat p)$。` }),
        ],
      },
      /* ---------------------------------------------------------------- 4.5 */
      {
        id: '4.5', title: '多元高斯与协方差几何', en: 'Multivariate Gaussian', min: 25, t: ['4d', '4c'],
        blocks: [
          D(R`⟦N:\mathcal{N}(x;\mu,\Sigma)⟧ = ⟦pi:(2\pi)^{-d/2}⟧\,⟦det:|\Sigma|^{-1/2}⟧\,\exp\!\Big(⟦quad:-\tfrac12\,⟦dev:(x-\mu)^\top⟧⟦prec:\Sigma^{-1}⟧(x-\mu)⟧\Big)`, {
            N: [R`$d$ 维高斯密度`, R`$x,\mu\in\mathbb{R}^d$，$\Sigma\in\mathbb{R}^{d\times d}$`, 'N of x semicolon mu comma Sigma', R`$\Sigma$ 必须对称正定`],
            pi: [R`维度相关的常数`, R`标量`, 'two pi to the minus d over two', R`每一维贡献一个 $1/\sqrt{2\pi}$`],
            det: [R`行列式项`, R`标量`, 'determinant of Sigma to the minus one half', R`$|\Sigma|$ 是“体积”；分布越散，峰越低。$|\cdot|$ 在这里是**行列式**，不是绝对值`],
            quad: [R`二次型（quadratic form）`, R`标量 $\le0$`, 'minus one half x minus mu transpose Sigma inverse x minus mu', R`等密度面就是这个二次型取常数的椭球`],
            dev: [R`偏差的转置`, R`$1\times d$`, 'x minus mu transpose', R`行向量；整个二次型 $(1\times d)(d\times d)(d\times1)=1\times1$`],
            prec: [R`精度矩阵（precision）`, R`$d\times d$`, 'Sigma inverse', R`方差大的方向被“打折”：同样的偏差，在方差大的方向上代价更小`],
          }, {
            say: 'N of x given mu and Sigma equals two pi to the minus d over two, times the determinant of Sigma to the minus one half, times exp of minus one half x minus mu transpose Sigma inverse x minus mu.',
            gist: R`对数形式：$\log\mathcal{N}=-\frac12(x-\mu)^\top\Sigma^{-1}(x-\mu)-\frac12\log|\Sigma|-\frac d2\log2\pi$。$d=1$ 时退化为上一节的式子。`,
          }),
          T`三个必须一眼认出的特例：

- **各向同性**（isotropic）$\Sigma=\sigma^2 I$：$\log\mathcal{N}=-\frac{\|x-\mu\|^2}{2\sigma^2}+\text{const}$——平方欧氏距离。
- **对角**（diagonal）$\Sigma=\mathrm{diag}(\sigma_1^2,\dots,\sigma_d^2)$：密度分解为 $\prod_j\mathcal{N}(x_j;\mu_j,\sigma_j^2)$。VAE 编码器输出的就是这种。
- **一般 $\Sigma$**：等密度线是椭圆，主轴沿 $\Sigma$ 的特征向量，半轴长 $\propto\sqrt{\lambda_i}$。

对**联合高斯**，不相关 ⇔ 独立（一般分布只有 独立 ⇒ 不相关）。采样：若 $\Sigma=LL^\top$（Cholesky），则 $x=\mu+L\varepsilon,\ \varepsilon\sim\mathcal{N}(0,I)$——由上一节 $\mathrm{Cov}(L\varepsilon)=LL^\top$ 得到。`,
          W('gauss2d'),
          MC({ k: '形状', q: R`$(x-\mu)^\top\Sigma^{-1}(x-\mu)$ 的类型？`, o: [R`标量`, R`$d$ 维向量`, R`$d\times d$ 矩阵`, R`取决于 $\Sigma$ 是否对角`], a: 0, e: R`$(1\times d)(d\times d)(d\times1)=1\times1$。若写成 $(x-\mu)(x-\mu)^\top$ 才是矩阵。` }),
          NUM({ k: '计算', q: R`$d=2$，$x\sim\mathcal{N}(0,I)$。求 $\log p(0)$（自然对数）。`, a: -Math.log(2 * Math.PI), tol: 0.005, e: R`二次型为 0，$|I|=1$，只剩 $-\frac d2\log2\pi=-\log2\pi\approx-1.838$。` }),
          MC({ k: '概念', q: R`$\Sigma=\mathrm{diag}(4,1)$。等密度椭圆两条半轴长度之比（$x_1$ 方向 : $x_2$ 方向）？`, o: [R`$2:1$`, R`$4:1$`, R`$1:2$`, R`$16:1$`], a: 0, e: R`半轴按**标准差**缩放：$\sqrt4:\sqrt1=2:1$。方差比是 4:1。` }),
          MC({ k: '概念', q: R`$\Sigma$ 的非对角元 $\Sigma_{12}>0$ 意味着？`, o: [R`$x_1$ 偏大时 $x_2$ 也倾向偏大，椭圆主轴斜率为正（向右上倾斜）`, R`$x_1$ 与 $x_2$ 独立`, R`$x_1$ 的方差大于 $x_2$`, R`$\Sigma$ 不再半正定`], a: 0, e: R`$\Sigma_{12}=\mathrm{Cov}(x_1,x_2)>0$ 表示正相关。在交互图里把 $\rho$ 拖到正值即可看到。` }),
        ],
      },
      /* ---------------------------------------------------------------- 4.6 */
      {
        id: '4.6', title: '蒙特卡洛与重要性采样', en: 'Monte Carlo & importance sampling', min: 25, t: ['4e'],
        blocks: [
          T`[[大数定律|law of large numbers]]：i.i.d. 样本均值收敛到期望。ML 里几乎所有“$\mathbb{E}$ 算不出来”的地方都换成样本均值：`,
          D(R`⟦E:\mathbb{E}_{x\sim p}[f(x)]⟧ ⟦approx:\approx⟧ ⟦est:\frac{1}{N}\sum_{i=1}^{N} f(⟦xi:x^{(i)}⟧)⟧,\quad ⟦iid:x^{(i)}\overset{\text{i.i.d.}}{\sim} p⟧`, {
            E: [R`待求的期望`, R`标量（或向量，逐元素）`, 'the expectation over x drawn from p of f of x', R`通常是高维积分，没有闭式`],
            approx: [R`蒙特卡洛近似`, '—', 'is approximately', R`估计量是**随机的**；换一组样本结果就变`],
            est: [R`蒙特卡洛估计量（Monte Carlo estimator）`, R`随机标量`, 'one over N sum over i of f of x i', R`**无偏**：其期望恰为左边；方差 $=\mathrm{Var}_p[f]/N$`],
            xi: [R`第 $i$ 个样本`, R`与 $x$ 同类型`, 'x superscript i', R`上标带括号 = 样本编号`],
            iid: [R`采样方式`, R`独立同分布`, 'x i drawn i i d from p', R`必须从 $p$ 本身采样；否则见下面的重要性采样`],
          }, {
            say: 'The expectation over x drawn from p of f of x is approximately one over N times the sum over i of f of x i, with x i drawn i i d from p.',
            gist: R`标准误差 $=\sigma_f/\sqrt N$：**精度提高 10 倍要 100 倍样本**。minibatch 梯度 $\frac1B\sum_{i\in\mathcal{B}}\nabla\ell_i$ 就是全数据梯度的蒙特卡洛估计。`,
          }),
          W('mcest'),
          NUM({ k: '计算', q: R`$\sigma_f=2$，$N=400$。蒙特卡洛估计的标准误差？`, a: 0.1, tol: 0.001, e: R`$2/\sqrt{400}=2/20=0.1$。` }),
          MC({ k: '概念', q: R`想把蒙特卡洛估计的标准误差减半，需要多少样本？`, o: [R`4 倍`, R`2 倍`, R`$\sqrt2$ 倍`, R`8 倍`], a: 0, e: R`误差 $\propto1/\sqrt N$。$1/\sqrt{4N}=\frac12\cdot1/\sqrt N$。` }),
          T`当无法从 $p$ 采样、或 $p$ 下 $f$ 的方差太大（稀有事件）时，换一个[[提议分布|proposal distribution]] $q$ 采样，再用权重纠正：`,
          D(R`⟦lhs:\mathbb{E}_{x\sim p}[f(x)]⟧ = ⟦rhs:\mathbb{E}_{x\sim q}\Big[⟦w:\frac{p(x)}{q(x)}⟧ f(x)\Big]⟧ \approx ⟦est:\frac1N\sum_{i=1}^N ⟦wi:w_i⟧\, f(x^{(i)})⟧,\quad x^{(i)}\sim q`, {
            lhs: [R`目标期望（在 $p$ 下）`, R`标量`, 'expectation under p of f', '—'],
            rhs: [R`同一个量，改在 $q$ 下写`, R`标量`, 'expectation under q of p over q times f', R`恒等式：$\int q\frac{p}{q}f=\int pf$；要求 $q(x)>0$ 凡 $p(x)f(x)\ne0$ 处`],
            w: [R`重要性权重（importance weight）`, R`标量 $\ge0$`, 'p of x over q of x', R`$q$ 过采样的区域降权，欠采样的区域升权`],
            est: [R`重要性采样估计量`, R`随机标量`, 'one over N sum of w i f of x i', R`无偏；方差取决于 $q$ 选得好不好`],
            wi: [R`第 $i$ 个样本的权重`, R`标量`, 'w i', R`$=p(x^{(i)})/q(x^{(i)})$`],
          }, {
            say: 'The expectation under p of f equals the expectation under q of p over q times f, approximately one over N sum of w i f of x i, with x i drawn from q.',
            gist: R`PPO 的 $\frac{\pi_\theta(a\mid s)}{\pi_{\theta_{\text{old}}}(a\mid s)}$、离策略 RL、扩散中的似然估计，都是这个比值。$q$ 的尾部比 $p$ 轻时，权重会爆炸，方差可能无穷。`,
          }),
          W('impsamp'),
          NOTE('paper', R`若 $p$ 只知道到常数（$p=\tilde p/Z$），用[[自归一化重要性采样|self-normalized importance sampling]]：$\hat\mu=\frac{\sum_i\tilde w_i f(x^{(i)})}{\sum_i\tilde w_i}$，$\tilde w_i=\tilde p(x^{(i)})/q(x^{(i)})$。$Z$ 在分子分母中消掉；代价是有偏（但一致）。`),
          NUM({ k: '计算', q: R`$p=\mathcal{N}(0,1)$，$q=\mathcal{N}(1,1)$。样本 $x=0$ 的重要性权重 $w=p(0)/q(0)$？`, a: Math.exp(0.5), tol: 0.005, e: R`$p(0)\propto e^0$，$q(0)\propto e^{-1/2}$，归一化常数相同，$w=e^{1/2}\approx1.649$。` }),
          MC({ k: '概念', q: R`用重要性采样估计 $\mathbb{E}_p[f]$，哪种 $q$ 最危险？`, o: [R`$q$ 的尾部比 $p$ 轻得多（如 $p$ 是重尾而 $q$ 是窄高斯）`, R`$q$ 的尾部比 $p$ 重`, R`$q=p$`, R`$q$ 把更多质量放在 $|f|p$ 大的区域`], a: 0, e: R`$q\ll p$ 的区域权重 $p/q$ 巨大且很少被采到，估计量方差可能无穷。理论最优 $q^*\propto|f|\,p$。$q=p$ 退化为普通蒙特卡洛，不危险。` }),
        ],
      },
      /* ---------------------------------------------------------------- 4.7 */
      {
        id: '4.7', title: '最大似然：MSE 与交叉熵从哪来', en: 'Maximum likelihood ⇒ MSE, cross-entropy', min: 25, t: ['4f'],
        blocks: [
          D(R`⟦hat:\hat\theta_{\text{MLE}}⟧ = ⟦arg:\arg\max_{\theta}⟧\ ⟦sum:\sum_{i=1}^{N}⟧ ⟦ll:\log p_\theta(y_i\mid x_i)⟧ = \arg\min_\theta ⟦nll:-\frac1N\sum_{i=1}^N\log p_\theta(y_i\mid x_i)⟧`, {
            hat: [R`最大似然估计（maximum likelihood estimate）`, R`参数向量`, 'theta hat M L E', R`帽子 = 由数据估出来的`],
            arg: [R`取最大值的位置`, R`算子`, 'arg max over theta', R`返回参数，不是最大值`],
            sum: [R`i.i.d. ⇒ 对数似然可加`, R`$i$ 是哑指标`, 'sum over i', R`来自 $\log\prod_i=\sum_i\log$`],
            ll: [R`单样本对数似然`, R`标量`, 'log p theta of y i given x i', R`判别式模型只建模 $p(y\mid x)$`],
            nll: [R`平均负对数似然（NLL）`, R`标量`, 'negative log likelihood', R`乘以 $-\frac1N$ 不改变 $\arg$ 的位置，只把 max 变 min`],
          }, {
            say: 'theta hat MLE equals the arg max over theta of the sum over i of log p theta of y i given x i, equivalently the arg min of the average negative log likelihood.',
            gist: R`**损失函数 = 选一个噪声模型 $p_\theta(y\mid x)$ 再取 NLL**。下面两个推导说明你熟悉的两个损失就是两个分布假设。`,
          }),
          DER({
            title: R`高斯噪声 ⇒ 均方误差（MSE）`,
            goal: R`假设 $y=f_\theta(x)+\varepsilon$，$\varepsilon\sim\mathcal{N}(0,\sigma^2)$，$\sigma$ 固定。证明 MLE 等价于最小化 $\sum_i(y_i-f_\theta(x_i))^2$。`,
            steps: [
              [R`p_\theta(y\mid x)=\mathcal{N}\big(y;\,f_\theta(x),\,\sigma^2\big)`, R`噪声模型把 $y$ 的条件分布定为以预测为均值的高斯。`],
              [R`-\log p_\theta(y_i\mid x_i)=\frac{(y_i-f_\theta(x_i))^2}{2\sigma^2}+\frac12\log(2\pi\sigma^2)`, R`代入一维高斯的对数密度。`],
              [R`\sum_i -\log p_\theta(y_i\mid x_i)=\frac{1}{2\sigma^2}\sum_i\big(y_i-f_\theta(x_i)\big)^2+\frac N2\log(2\pi\sigma^2)`, R`对 i.i.d. 样本求和。`],
              [R`\arg\min_\theta\ \text{NLL}=\arg\min_\theta\ \sum_i\big(y_i-f_\theta(x_i)\big)^2`, R`第二项与 $\theta$ 无关；正因子 $\frac{1}{2\sigma^2}$ 不改变最优点。`],
            ],
            end: R`若 $\sigma$ 也要学（异方差回归），$\log\sigma^2$ 项不能扔，损失变成 $\frac{(y-f)^2}{2\sigma^2(x)}+\frac12\log\sigma^2(x)$。Laplace 噪声则给出 L1 / MAE。`,
          }),
          DER({
            title: R`类别分布 ⇒ 交叉熵`,
            goal: R`分类器输出 $\boldsymbol\pi_\theta(x)=\mathrm{softmax}(z_\theta(x))\in\Delta^{K-1}$，标签 one-hot $y$。证明 NLL 就是交叉熵损失。`,
            steps: [
              [R`p_\theta(y\mid x)=\prod_{k=1}^K \pi_{\theta,k}(x)^{y_k}`, R`Categorical 的 one-hot 写法。`],
              [R`-\log p_\theta(y\mid x)=-\sum_{k=1}^K y_k\log\pi_{\theta,k}(x)`, R`对数把乘积变成求和、指数变成系数。`],
              [R`=-\log\pi_{\theta,c}(x)`, R`one-hot 只保留真实类 $c$。`],
              [R`=-z_c+\log\sum_{k}e^{z_k}`, R`代入 softmax：$\log\pi_c=z_c-\log\sum_k e^{z_k}$（log-sum-exp）。`],
            ],
            end: R`$-\sum_k y_k\log\pi_k$ 就是 $H(y,\boldsymbol\pi)$——标签分布与模型分布的**交叉熵**（第 5 章）。语言模型的损失是同一件事在每个位置上做一次。`,
          }),
          NUM({ k: '计算', q: R`抛 10 次硬币，7 次正面。Bernoulli 参数 $\pi$ 的 MLE？`, a: 0.7, tol: 0.001, e: R`$\log L(\pi)=7\log\pi+3\log(1-\pi)$，求导令零：$7/\pi=3/(1-\pi)\Rightarrow\pi=0.7$。即样本频率。` }),
          MC({ k: '概念', q: R`回归时把 MSE 换成 MAE（$|y-\hat y|$），对应的噪声假设是？`, o: [R`Laplace 噪声 $p(\varepsilon)\propto e^{-|\varepsilon|/b}$`, R`高斯噪声`, R`均匀噪声`, R`Bernoulli 噪声`], a: 0, e: R`$-\log$ Laplace 密度 $=|y-f|/b+\text{const}$。损失 = 负对数噪声密度。` }),
          MC({ k: '读式', q: R`为什么论文最小化**平均** NLL $-\frac1N\sum_i\log p_\theta$，而不是最大化似然 $\prod_i p_\theta$？`, o: [R`同一个最优解；对数把乘积变成和（数值不下溢、梯度可分解），$\frac1N$ 让损失尺度与数据量无关`, R`两者最优解不同，NLL 更好`, R`似然不可导`, R`因为 $p_\theta$ 可能大于 1`], a: 0, e: R`$\log$ 单调递增，$\arg\max$ 不变。$N$ 个小于 1 的数相乘会迅速下溢到 0。` }),
        ],
      },
      /* ---------------------------------------------------------------- 4.8 */
      {
        id: '4.8', title: 'MAP、正则化与隐变量', en: 'MAP, priors as regularizers, latent variables', min: 20, t: ['4f'],
        blocks: [
          T`[[最大后验|maximum a posteriori, MAP]]：在 MLE 上加一项对数先验。由贝叶斯，$\log p(\theta\mid\mathcal{D})=\log p(\mathcal{D}\mid\theta)+\log p(\theta)-\log p(\mathcal{D})$，最后一项与 $\theta$ 无关：`,
          EQ(R`\hat\theta_{\text{MAP}}=\arg\max_\theta\ \Big[\sum_{i=1}^N\log p(y_i\mid x_i,\theta)+\log p(\theta)\Big]`, 'theta hat MAP equals the arg max over theta of the sum of log likelihoods plus log p of theta.'),
          DER({
            title: R`高斯先验 ⇒ L2 正则（weight decay 的贝叶斯解释）`,
            goal: R`先验 $\theta\sim\mathcal{N}(0,\tau^2 I)$，似然同 4.7 的高斯噪声模型。写出 MAP 对应的损失。`,
            steps: [
              [R`\log p(\theta)=-\frac{\|\theta\|_2^2}{2\tau^2}+\text{const}`, R`各向同性高斯的对数密度。`],
              [R`-\log p(\theta\mid\mathcal{D})=\frac{1}{2\sigma^2}\sum_i\big(y_i-f_\theta(x_i)\big)^2+\frac{1}{2\tau^2}\|\theta\|_2^2+\text{const}`, R`负对数似然 + 负对数先验。`],
              [R`\arg\min_\theta\ \sum_i\big(y_i-f_\theta(x_i)\big)^2+\lambda\|\theta\|_2^2,\qquad \lambda=\frac{\sigma^2}{\tau^2}`, R`整体乘以 $2\sigma^2$。`],
            ],
            end: R`先验越窄（$\tau\downarrow$），$\lambda$ 越大。Laplace 先验 $p(\theta_j)\propto e^{-|\theta_j|/b}$ 同理给出 $\lambda\|\theta\|_1$（稀疏）。注意：Adam 中的 L2 与 AdamW 的权重衰减并不等价（第 6 章）。`,
          }),
          MC({ k: '概念', q: R`MAP 中把先验从 $\mathcal{N}(0,\tau^2I)$ 换成 Laplace$(0,b)$，正则项变成？`, o: [R`$\lambda\|\theta\|_1$`, R`$\lambda\|\theta\|_2^2$`, R`$\lambda\|\theta\|_\infty$`, R`没有正则项`], a: 0, e: R`$-\log$ Laplace $=\sum_j|\theta_j|/b+\text{const}$。` }),
          MC({ k: '概念', q: R`数据量 $N\to\infty$ 时，MAP 与 MLE 的关系？`, o: [R`趋于一致：似然项随 $N$ 增长，先验项固定`, R`MAP 始终更偏向先验`, R`MLE 不再收敛`, R`两者之差恒为 $\log p(\theta)$`], a: 0, e: R`$\sum_{i=1}^N\log p$ 有 $N$ 项，$\log p(\theta)$ 只有一项；数据足够多时先验被淹没。` }),
          T`[[隐变量模型|latent variable model]]：假设每个观测 $x$ 由看不见的 $z$ 生成。模型给的是联合分布，似然要边缘化：`,
          D(R`⟦lhs:\log p_\theta(x)⟧ = ⟦log:\log⟧ ⟦sum:\sum_{z}⟧ ⟦lik:p_\theta(x\mid z)⟧\,⟦prior:p(z)⟧`, {
            lhs: [R`对数边缘似然（log evidence）`, R`标量`, 'log p theta of x', R`MLE 要最大化的量`],
            log: [R`对数在求和**外面**`, '—', 'log of', R`$\log\sum\ne\sum\log$，不能拆成可分项——所以 MLE 通常没有闭式解`],
            sum: [R`对隐变量求和（连续时为积分）`, R`绑定 $z$`, 'sum over z', R`$z$ 可能是类别（混合模型）或 $\mathbb{R}^k$ 向量（VAE）`],
            lik: [R`生成分布 / 解码器`, R`$x$ 上的分布`, 'p theta of x given z', R`给定隐变量时数据长什么样`],
            prior: [R`隐变量先验`, R`$z$ 上的分布`, 'p of z', R`如 $\mathcal{N}(0,I)$ 或 $\mathrm{Cat}(\pi)$`],
          }, {
            say: 'log p theta of x equals log of the sum over z of p theta of x given z times p of z.',
            gist: R`高斯混合：$p(x)=\sum_{k=1}^K\pi_k\mathcal{N}(x;\mu_k,\Sigma_k)$。连续 $z$ 时积分通常不可算，于是用 EM 或变分下界（ELBO，第 8 章）绕开 $\log\int$。`,
          }),
          MC({ k: '找错', q: R`某推导写：$\log\sum_z p(x\mid z)p(z)=\sum_z\log p(x\mid z)+\sum_z\log p(z)$。错在哪？`, o: [R`$\log$ 不能穿过求和；只有 $\log$ 乘积才能拆成和`, R`没有错`, R`$p(z)$ 应在 $\log$ 外`, R`应为 $\prod_z$`], a: 0, e: R`$\log(a+b)\ne\log a+\log b$。“$\log\sum$” 难以优化正是隐变量模型需要 EM / ELBO 的原因。Jensen 不等式给的是 $\log\mathbb{E}\ge\mathbb{E}\log$ 这个方向的下界。` }),
          NUM({ k: '计算', q: R`两成分一维混合：$p(x)=0.3\,\mathcal{N}(x;0,1)+0.7\,\mathcal{N}(x;4,1)$。求 $\mathbb{E}[x]$。`, a: 2.8, tol: 0.01, e: R`全期望：$0.3\times0+0.7\times4=2.8$。` }),
        ],
      },
      /* ---------------------------------------------------------------- 4.9 */
      {
        id: '4.9', title: '重参数化与马尔可夫链', en: 'Reparameterization; Markov chains', min: 25, t: ['4g'],
        blocks: [
          T`问题：要对 $\phi$ 求 $\nabla_\phi\,\mathbb{E}_{z\sim q_\phi}[f(z)]$。采样分布依赖 $\phi$，梯度不能直接移进期望（0.4 节）。对位置-尺度族（高斯等），把随机性挪到一个**不依赖参数**的噪声上：`,
          D(R`⟦z:z⟧ = ⟦mu:\mu_\phi(x)⟧ + ⟦sig:\sigma_\phi(x)⟧ ⟦odot:\odot⟧ ⟦eps:\varepsilon⟧,\qquad ⟦noise:\varepsilon\sim\mathcal{N}(0,I)⟧`, {
            z: [R`隐变量样本`, R`$\mathbb{R}^k$`, 'z', R`分布恰为 $\mathcal{N}(\mu_\phi,\mathrm{diag}(\sigma_\phi^2))$`],
            mu: [R`编码器输出的均值`, R`$\mathbb{R}^k$`, 'mu phi of x', R`$\phi$ 的确定性函数，可求导`],
            sig: [R`编码器输出的标准差`, R`$\mathbb{R}^k$，$>0$`, 'sigma phi of x', R`实践中网络输出 $\log\sigma^2$，再取 $\sigma=\exp(\frac12\log\sigma^2)$ 保证为正`],
            odot: [R`逐元素乘（Hadamard）`, R`$\mathbb{R}^k\times\mathbb{R}^k\to\mathbb{R}^k$`, 'elementwise times', R`对角协方差对应逐元素缩放；满协方差时换成 $L\varepsilon$`],
            eps: [R`标准噪声`, R`$\mathbb{R}^k$`, 'epsilon', R`所有随机性都在这里，与 $\phi$ 无关`],
            noise: [R`噪声分布`, R`固定分布`, 'epsilon drawn from N zero I', R`采样分布不再依赖 $\phi$`],
          }, {
            say: 'z equals mu phi of x plus sigma phi of x elementwise times epsilon, with epsilon drawn from a standard normal.',
            gist: R`于是 $\nabla_\phi\,\mathbb{E}_{z\sim q_\phi}[f(z)]=\mathbb{E}_{\varepsilon\sim\mathcal{N}(0,I)}\big[\nabla_\phi f(\mu_\phi+\sigma_\phi\odot\varepsilon)\big]$：期望的分布不含 $\phi$，梯度可以移进去，再用蒙特卡洛估计。这就是 [[重参数化技巧|reparameterization trick]]（VAE；扩散的 $x_t=\sqrt{\bar\alpha_t}x_0+\sqrt{1-\bar\alpha_t}\,\varepsilon$ 是同一写法）。`,
          }),
          MC({ k: '概念', q: R`为什么不能直接对“从 $\mathcal{N}(\mu_\phi,\sigma_\phi^2)$ 采样”这个操作反向传播？`, o: [R`采样结果作为 $\phi$ 的函数没有定义好的路径导数；重参数化把它写成 $\phi$ 的可导确定函数 + 独立噪声`, R`因为高斯不可导`, R`因为 $\sigma$ 可能为负`, R`其实可以，重参数化只是为了加速`], a: 0, e: R`另一条路是 score-function / log-derivative 估计 $\mathbb{E}[f\,\nabla\log q_\phi]$（第 8 章，策略梯度用它），它对离散变量也适用，但方差通常更大。` }),
          MC({ k: '读式', q: R`编码器输出 $(\mu,\ \ell)$，其中 $\ell=\log\sigma^2$。正确的采样式？`, o: [R`$z=\mu+\exp(\tfrac12\ell)\odot\varepsilon$`, R`$z=\mu+\ell\odot\varepsilon$`, R`$z=\mu+\exp(\ell)\odot\varepsilon$`, R`$z=\mu\odot\exp(\ell)+\varepsilon$`], a: 0, e: R`$\sigma=\sqrt{\sigma^2}=\exp(\frac12\log\sigma^2)$。用 $\exp(\ell)$ 会把方差当标准差用。` }),
          H`马尔可夫链`,
          T`[[马尔可夫链|Markov chain]]：$p(x_{t+1}\mid x_{1:t})=p(x_{t+1}\mid x_t)$。有限状态时用[[转移矩阵|transition matrix]] $P_{ij}=\Pr(X_{t+1}=j\mid X_t=i)$，**每行和为 1**。把分布写成行向量 $\pi_t$，则 $\pi_{t+1}=\pi_t P$，$\pi_t=\pi_0P^t$。[[平稳分布|stationary distribution]]满足 $\pi P=\pi$（$P^\top$ 的特征值 1 对应的特征向量）。不可约、非周期的有限链从任意起点收敛到唯一的 $\pi$。

在 ML 里：MCMC 采样（设计一条以目标分布为平稳分布的链）、扩散的前向过程（每步只依赖上一步）、RL 的 MDP、PageRank。`,
          W('markov'),
          NUM({ k: '计算', q: R`两状态链 $P=\begin{bmatrix}0.9&0.1\\0.5&0.5\end{bmatrix}$。平稳分布中状态 1 的概率 $\pi_1$？`, a: 5 / 6, tol: 0.005, e: R`$\pi_1=0.9\pi_1+0.5\pi_2$ 且 $\pi_1+\pi_2=1$ ⇒ $0.1\pi_1=0.5\pi_2$ ⇒ $\pi_1=5\pi_2$ ⇒ $\pi=(5/6,1/6)$。` }),
          MC({ k: '读式', q: R`论文用列向量约定写 $p_{t+1}=Tp_t$，其中 $T_{ij}=\Pr(X_{t+1}=i\mid X_t=j)$。$T$ 满足？`, o: [R`每**列**和为 1`, R`每**行**和为 1`, R`对称`, R`行列都和为 1`], a: 0, e: R`列向量约定下 $T$ 是行约定矩阵的转置：$T=P^\top$，所以列和为 1（column-stochastic）。看到转移矩阵先确认是哪种约定。` }),
        ],
      },
    ],
    checkpoint: [
      MC({ t: ['4a'], k: '概念', q: R`$X$ 连续、有密度 $p$。下列哪个量**一定**在 $[0,1]$ 内？`, o: [R`$\int_{a}^{b}p(x)\,dx$`, R`$p(x)$`, R`$p(x)/p(y)$`, R`$\log p(x)$ 的相反数`], a: 0, e: R`只有积分（区间概率）是概率。密度值本身可以大于 1。` }),
      NUM({ t: ['4a'], k: '计算', q: R`$p(x,y)$：$p(0,0)=0.1$，$p(0,1)=0.3$，$p(1,0)=0.2$，$p(1,1)=0.4$。求 $p(Y{=}1\mid X{=}0)$。`, a: 0.75, tol: 0.005, e: R`$p(X{=}0)=0.1+0.3=0.4$，$0.3/0.4=0.75$。` }),
      MC({ t: ['4b'], k: '读式', q: R`下列哪一式用了**额外的假设**（不是恒等式）？`, o: [R`$p(x_{1:T})=\prod_t p(x_t\mid x_{t-1})$`, R`$p(x_{1:T})=\prod_t p(x_t\mid x_{<t})$`, R`$p(z\mid x)\propto p(x\mid z)p(z)$`, R`$p(x)=\int p(x\mid z)p(z)\,dz$`], a: 0, e: R`把 $x_{<t}$ 截成 $x_{t-1}$ 是一阶马尔可夫假设。其余三式对任意分布成立。` }),
      NUM({ t: ['4b'], k: '计算', q: R`垃圾邮件占 20%。词 “free” 在垃圾邮件中出现概率 0.5，在正常邮件中 0.05。看到 “free” 时是垃圾邮件的后验概率？`, a: 0.1 / 0.14, tol: 0.005, e: R`$\frac{0.5\times0.2}{0.5\times0.2+0.05\times0.8}=\frac{0.1}{0.14}\approx0.714$。` }),
      MC({ t: ['4c'], k: '形状', q: R`$x\in\mathbb{R}^d$。$\mathbb{E}[(x-\mu)^\top(x-\mu)]$ 等于？`, o: [R`$\mathrm{tr}(\Sigma)$，一个标量`, R`$\Sigma$`, R`$|\Sigma|$`, R`$d$`], a: 0, e: R`内积版本是标量：$\mathbb{E}\sum_j(x_j-\mu_j)^2=\sum_j\Sigma_{jj}=\mathrm{tr}\,\Sigma$。外积版本才是 $\Sigma$。` }),
      NUM({ t: ['4c'], k: '计算', q: R`$X,Y$ 独立，$\mathrm{Var}(X)=1$，$\mathrm{Var}(Y)=4$。求 $\mathrm{Var}(2X-Y+5)$。`, a: 8, tol: 0.01, e: R`独立 ⇒ 协方差为 0：$4\cdot1+(-1)^2\cdot4=8$。常数不影响方差。` }),
      MC({ t: ['4d'], k: '读式', q: R`$\log\mathcal{N}(x;\mu,\sigma^2 I)$（$x\in\mathbb{R}^d$）等于？`, o: [R`$-\frac{\|x-\mu\|_2^2}{2\sigma^2}-\frac d2\log(2\pi\sigma^2)$`, R`$-\frac{\|x-\mu\|_2^2}{2\sigma^2}-\frac12\log(2\pi\sigma^2)$`, R`$-\frac{\|x-\mu\|_2}{2\sigma}-d\log\sigma$`, R`$-\frac{\|x-\mu\|_2^2}{2\sigma^2}$，精确相等`], a: 0, e: R`$|\sigma^2I|=\sigma^{2d}$，$-\frac12\log\sigma^{2d}-\frac d2\log2\pi=-\frac d2\log(2\pi\sigma^2)$。常数项依赖 $d$。` }),
      MC({ t: ['4d'], k: '概念', q: R`二维高斯 $\Sigma=\begin{bmatrix}1&0.9\\0.9&1\end{bmatrix}$ 的等密度线形状？`, o: [R`沿 $y=x$ 方向拉长的细长椭圆`, R`圆`, R`沿 $y=-x$ 方向拉长的椭圆`, R`沿坐标轴的椭圆`], a: 0, e: R`特征值 $1\pm0.9$，大特征值 1.9 对应特征向量 $(1,1)/\sqrt2$，半轴比 $\sqrt{1.9/0.1}\approx4.4$。` }),
      MC({ t: ['4e'], k: '概念', q: R`用 $B=64$ 的 minibatch 梯度代替全数据梯度。若改成 $B=256$，梯度估计的标准差大约？`, o: [R`减半`, R`变为 1/4`, R`不变`, R`变为 1/16`], a: 0, e: R`标准误差 $\propto1/\sqrt B$：$\sqrt{64/256}=1/2$。` }),
      MC({ t: ['4e'], k: '读式', q: R`下列哪一式是 $\mathbb{E}_{x\sim p}[f(x)]$ 的重要性采样估计（$x^{(i)}\sim q$）？`, o: [R`$\frac1N\sum_i\frac{p(x^{(i)})}{q(x^{(i)})}f(x^{(i)})$`, R`$\frac1N\sum_i\frac{q(x^{(i)})}{p(x^{(i)})}f(x^{(i)})$`, R`$\frac1N\sum_i p(x^{(i)})f(x^{(i)})$`, R`$\frac1N\sum_i f(x^{(i)})$`], a: 0, e: R`$\mathbb{E}_p[f]=\int q\frac pq f=\mathbb{E}_q[\frac pq f]$。权重是 目标/提议。` }),
      MC({ t: ['4f'], k: '概念', q: R`回归损失 $\sum_i(y_i-f_\theta(x_i))^2+\lambda\|\theta\|_2^2$ 对应的概率模型？`, o: [R`高斯噪声似然 + 零均值高斯先验下的 MAP`, R`Laplace 噪声 + 高斯先验的 MAP`, R`高斯噪声的 MLE（无先验）`, R`Bernoulli 似然 + Laplace 先验`], a: 0, e: R`平方误差 ⇔ 高斯噪声；$\|\theta\|_2^2$ ⇔ 高斯先验；$\lambda=\sigma^2/\tau^2$。` }),
      MC({ t: ['4f'], k: '找错', q: R`“对类别标签，NLL 为 $-\sum_k\log\pi_k$。” 错在哪？`, o: [R`漏了 one-hot 系数：应为 $-\sum_k y_k\log\pi_k=-\log\pi_c$`, R`应为 $-\sum_k\pi_k\log\pi_k$`, R`应为 $\sum_k(y_k-\pi_k)^2$`, R`没有错`], a: 0, e: R`$\prod_k\pi_k^{y_k}$ 的对数是 $\sum_k y_k\log\pi_k$。$-\sum_k\pi_k\log\pi_k$ 是模型分布的熵，不是损失。` }),
      MC({ t: ['4f'], k: '概念', q: R`为什么隐变量模型的 $\log p_\theta(x)=\log\int p_\theta(x\mid z)p(z)\,dz$ 难以直接最大化？`, o: [R`积分通常无闭式，且 $\log$ 在积分外不能拆开`, R`因为 $p(z)$ 不可导`, R`因为 $x$ 是离散的`, R`因为它总是等于 0`], a: 0, e: R`这正是 EM 与变分推断（ELBO）的动机。` }),
      MC({ t: ['4g'], k: '读式', q: R`下列哪个是 $z\sim\mathcal{N}(\mu,\Sigma)$ 的正确重参数化（$\Sigma=LL^\top$）？`, o: [R`$z=\mu+L\varepsilon,\ \varepsilon\sim\mathcal{N}(0,I)$`, R`$z=\mu+\Sigma\varepsilon$`, R`$z=\mu+L^\top L\varepsilon$`, R`$z=L(\mu+\varepsilon)$`], a: 0, e: R`$\mathrm{Cov}(L\varepsilon)=LL^\top=\Sigma$。$\Sigma\varepsilon$ 的协方差是 $\Sigma^2$。` }),
      MC({ t: ['4g'], k: '概念', q: R`行随机矩阵 $P$ 的平稳分布 $\pi$ 是？`, o: [R`满足 $\pi P=\pi$ 的概率行向量，即 $P^\top$ 对应特征值 1 的（归一化）特征向量`, R`$P$ 的第一行`, R`满足 $P\pi=\pi$ 的任意向量`, R`$P$ 的最大奇异向量`], a: 0, e: R`$\pi P=\pi\iff P^\top\pi^\top=\pi^\top$。$P\mathbf 1=\mathbf 1$ 只说明行和为 1。` }),
    ],
  });
})();
