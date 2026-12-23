(function () {
  const { R, T, H, EQ, D, W, NOTE, TABLE, MC, MS, NUM, DER } = Course.h;

  Course.module({
    id: 'm8', n: 8, title: '超越下一个 token', short: '生成模型·RL·对齐', en: 'Beyond next-token: VAE, diffusion, RL, alignment', hours: '5 h',
    targets: [
      { id: '8a', text: 'VAE 与 ELBO：读懂 $\\log p(x)\\ge\\mathbb{E}_q[\\log p(x\\mid z)]-\\mathrm{KL}(q(z\\mid x)\\,\\|\\,p(z))$，能用 Jensen 和 KL 分解两种方式推出，知道重参数化梯度为什么成立' },
      { id: '8b', text: '扩散：读懂前向过程 $q(x_t\\mid x_{t-1})$、闭式 $q(x_t\\mid x_0)=\\mathcal{N}(\\sqrt{\\bar\\alpha_t}x_0,(1-\\bar\\alpha_t)I)$、噪声预测目标 $L_{\\text{simple}}$、它与 score $\\nabla\\log p$ 的关系，以及采样一步在做什么' },
      { id: '8c', text: 'RL 基础：MDP 记号 $(\\mathcal{S},\\mathcal{A},P,r,\\gamma)$、回报 $G_t$、$V^\\pi$、$Q^\\pi$、优势 $A=Q-V$；推出策略梯度（log-derivative trick），说明基线为何不改变期望' },
      { id: '8d', text: 'PPO：概率比 $r_t(\\theta)$、裁剪目标 $\\min(r_t\\hat A_t,\\mathrm{clip}(r_t,1-\\epsilon,1+\\epsilon)\\hat A_t)$ 按 $\\hat A$ 符号分情况读，KL 惩罚变体' },
      { id: '8e', text: '偏好对齐：Bradley–Terry 奖励模型损失、KL 正则 RLHF 目标、最优解 $\\pi^*\\propto\\pi_{\\mathrm{ref}}\\exp(r/\\beta)$、DPO 损失的推导与隐式奖励 $\\beta\\log\\frac{\\pi_\\theta}{\\pi_{\\mathrm{ref}}}$' },
    ],
    units: [
      /* ------------------------------------------------------------ 8.1 */
      {
        id: '8.1', title: '隐变量模型与 ELBO', en: 'Latent-variable models and the evidence lower bound', min: 25, t: ['8a'],
        blocks: [
          T`[[隐变量模型|latent-variable model]]：先采样不可观测的 $z\sim p(z)$，再生成 $x\sim p_\theta(x\mid z)$。似然需要把 $z$ 积分掉：

$$p_\theta(x)=\int p_\theta(x\mid z)\,p(z)\,dz .$$

当 $p_\theta(x\mid z)$ 是神经网络时这个积分没有闭式，于是后验 $p_\theta(z\mid x)=p_\theta(x\mid z)p(z)/p_\theta(x)$ 也算不出来。VAE 的做法：再训练一个[[编码器|encoder]] $q_\phi(z\mid x)$ 作为[[近似后验|approximate posterior]]（一个网络服务所有 $x$，称[[摊销推断|amortized inference]]），然后最大化 $\log p_\theta(x)$ 的一个可计算下界。`,
          D(R`⟦L:\mathcal{L}(\theta,\phi;x)⟧ = ⟦rec:\mathbb{E}_{⟦q:q_\phi(z\mid x)⟧}\big[⟦lik:\log p_\theta(x\mid z)⟧\big]⟧ ⟦minus:-⟧ ⟦kl:D_{\mathrm{KL}}\big(q_\phi(z\mid x)\,\|\,⟦prior:p(z)⟧\big)⟧`, {
            L: [R`ELBO（evidence lower bound，变分下界）`, R`标量，$\le\log p_\theta(x)$`, 'script L of theta, phi, x', R`对单个样本 $x$ 定义；训练时对数据集求和/平均并**最大化**（代码里最小化 $-\mathcal{L}$）`],
            rec: [R`重建项（reconstruction term）`, R`标量`, 'the expectation under q phi of z given x of log p theta of x given z', R`用编码出的 $z$ 解码回 $x$ 的平均对数似然；对 $z$ 取期望，$z$ 被积掉`],
            q: [R`编码器 / 近似后验`, R`$z$ 上的分布，常为 $\mathcal{N}(\mu_\phi(x),\mathrm{diag}\,\sigma^2_\phi(x))$`, 'q phi of z given x', R`期望的采样分布，依赖 $\phi$`],
            lik: [R`解码器对数似然`, R`标量（$z$ 的函数）`, 'log p theta of x given z', R`高斯解码器 ⇒ 负的缩放 MSE；伯努利解码器 ⇒ 负的 BCE`],
            minus: [R`减去正则项`, '—', 'minus', R`目标 = 重建得好 − 偏离先验的代价`],
            kl: [R`编码分布到先验的 KL`, R`标量 $\ge 0$`, 'K L of q phi of z given x from p of z', R`把每个 $x$ 的编码拉向先验；两者都是高斯时有闭式`],
            prior: [R`先验`, R`通常 $\mathcal{N}(0,I)$，无参数`, 'p of z', R`生成时从它采样 $z$`],
          }, {
            say: 'L of theta, phi, x equals the expectation under q phi of z given x of log p theta of x given z, minus the KL divergence from q phi of z given x to p of z.',
            gist: R`五问：**定义**；**标量**；$z$ 被期望积掉，结果是 $\theta,\phi,x$ 的函数；被优化的是 $\theta$（解码器）和 $\phi$（编码器）；含义：**重建项 − 先验 KL**。`,
            cite: R`Kingma & Welling, *Auto-Encoding Variational Bayes*, ICLR 2014, Eq. (3)（论文写作 $-D_{KL}(\cdot)+\mathbb{E}[\cdot]$，顺序相反、内容相同）。`,
          }),
          DER({
            title: R`推导一：Jensen 不等式`,
            goal: R`证明 $\log p_\theta(x)\ge\mathcal{L}(\theta,\phi;x)$。关键动作：在积分里乘除同一个 $q$，把积分变成 $q$ 下的期望。`,
            steps: [
              [R`\log p_\theta(x)=\log\int p_\theta(x,z)\,dz`, R`边缘化。`],
              [R`=\log\int q_\phi(z\mid x)\,\frac{p_\theta(x,z)}{q_\phi(z\mid x)}\,dz=\log\mathbb{E}_{q_\phi(z\mid x)}\!\left[\frac{p_\theta(x,z)}{q_\phi(z\mid x)}\right]`, R`乘以 $q/q=1$（要求凡 $p_\theta(x,z)>0$ 处都有 $q_\phi(z\mid x)>0$）。`],
              [R`\ge\mathbb{E}_{q_\phi(z\mid x)}\!\left[\log\frac{p_\theta(x,z)}{q_\phi(z\mid x)}\right]`, R`[[Jensen 不等式|Jensen's inequality]]：$\log$ 是凹函数，$\log\mathbb{E}[Y]\ge\mathbb{E}[\log Y]$。这一行就是 VAE 论文 Eq. (2) 的形式。`],
              [R`=\mathbb{E}_{q}\big[\log p_\theta(x\mid z)\big]+\mathbb{E}_{q}\!\left[\log\frac{p(z)}{q_\phi(z\mid x)}\right]`, R`$p_\theta(x,z)=p_\theta(x\mid z)\,p(z)$，$\log$ 拆开。`],
              [R`=\mathbb{E}_{q}\big[\log p_\theta(x\mid z)\big]-D_{\mathrm{KL}}\big(q_\phi(z\mid x)\,\|\,p(z)\big)`, R`$\mathbb{E}_q[\log(q/p)]$ 正是 KL 的定义，取负。`],
            ],
            end: R`Jensen 证明了“是下界”，但没告诉你**差多少**。下一个推导给出精确的差。`,
          }),
          DER({
            title: R`推导二：KL 分解（精确等式）`,
            goal: R`从“近似后验到真实后验的 KL”出发，得到 $\log p_\theta(x)=\mathcal{L}+\mathrm{KL}(q\,\|\,p_\theta(z\mid x))$。`,
            steps: [
              [R`D_{\mathrm{KL}}\big(q_\phi(z\mid x)\,\|\,p_\theta(z\mid x)\big)=\mathbb{E}_{q}\big[\log q_\phi(z\mid x)-\log p_\theta(z\mid x)\big]`, R`KL 定义。`],
              [R`=\mathbb{E}_{q}\big[\log q_\phi(z\mid x)-\log p_\theta(x,z)+\log p_\theta(x)\big]`, R`贝叶斯：$p_\theta(z\mid x)=p_\theta(x,z)/p_\theta(x)$。`],
              [R`=-\mathbb{E}_{q}\big[\log p_\theta(x,z)-\log q_\phi(z\mid x)\big]+\log p_\theta(x)`, R`$\log p_\theta(x)$ 不含 $z$，期望后不变。第一项是 $-\mathcal{L}$。`],
              [R`\log p_\theta(x)=\mathcal{L}(\theta,\phi;x)+D_{\mathrm{KL}}\big(q_\phi(z\mid x)\,\|\,p_\theta(z\mid x)\big)`, R`移项。这是 VAE 论文 Eq. (1)。`],
            ],
            end: R`三个推论：(1) KL $\ge 0$ ⇒ 下界；(2) 等号当且仅当 $q_\phi(z\mid x)=p_\theta(z\mid x)$；(3) 固定 $\theta$ 时 $\log p_\theta(x)$ 与 $\phi$ 无关，所以**对 $\phi$ 最大化 ELBO ⇔ 最小化 $\mathrm{KL}(q\,\|\,p(z\mid x))$**——这是反向 KL，对应第 5 章的 mode-seeking。`,
          }),
          W('elbo-gap'),
          MC({
            k: '概念', q: R`$\log p_\theta(x)-\mathcal{L}(\theta,\phi;x)$ 等于什么？`,
            o: [R`$D_{\mathrm{KL}}\big(q_\phi(z\mid x)\,\|\,p_\theta(z\mid x)\big)$`, R`$D_{\mathrm{KL}}\big(q_\phi(z\mid x)\,\|\,p(z)\big)$`, R`$D_{\mathrm{KL}}\big(p_\theta(z\mid x)\,\|\,q_\phi(z\mid x)\big)$`, R`恒为 0`],
            a: 0, e: R`缺口是近似后验到**真实后验**的 KL，方向是 $q\,\|\,p$。到**先验**的 KL 是 ELBO 内部的正则项，不是缺口。`,
          }),
          MS({
            k: '概念', q: R`选出所有正确的陈述。`,
            o: [R`对任意 $q_\phi$，$\mathcal{L}\le\log p_\theta(x)$`, R`$\mathcal{L}=\log p_\theta(x)$ 当且仅当 $q_\phi(z\mid x)=p_\theta(z\mid x)$`, R`固定 $\theta$，对 $\phi$ 最大化 $\mathcal{L}$ 等价于最小化 $\mathrm{KL}(q_\phi(z\mid x)\,\|\,p_\theta(z\mid x))$`, R`若 $q_\phi(z\mid x)=p(z)$，则 KL 正则项为 0，所以 ELBO 达到最大`],
            a: [0, 1, 2], e: R`前三条都直接来自 $\log p=\mathcal{L}+\mathrm{KL}(q\,\|\,p(z\mid x))$。最后一条错：$q=p(z)$ 让正则项为 0，但编码不再携带 $x$ 的信息，重建项通常很差；ELBO 最大处是 $q$ 等于真实后验，而不是先验。`,
          }),
          NUM({
            k: '计算', q: R`某样本 $\log p_\theta(x)=-3.2$，当前 ELBO $=-3.5$。$\mathrm{KL}(q_\phi(z\mid x)\,\|\,p_\theta(z\mid x))$ 是多少？`,
            a: 0.3, tol: 0.001, e: R`$\mathrm{KL}=\log p-\mathcal{L}=-3.2-(-3.5)=0.3$ nats。`,
          }),
        ],
      },
      /* ------------------------------------------------------------ 8.2 */
      {
        id: '8.2', title: '重参数化与高斯 VAE', en: 'Reparameterization and the Gaussian VAE', min: 20, t: ['8a'],
        blocks: [
          T`ELBO 对 $\phi$ 求梯度时，期望的**采样分布本身**依赖 $\phi$（第 0 章的老问题）：$\nabla_\phi\mathbb{E}_{q_\phi}[f(z)]\ne\mathbb{E}_{q_\phi}[\nabla_\phi f(z)]$。[[重参数化技巧|reparameterization trick]]把随机性挪到一个与 $\phi$ 无关的噪声上：

$$z=\mu_\phi(x)+\sigma_\phi(x)\odot\epsilon,\qquad \epsilon\sim\mathcal{N}(0,I).$$

于是 $\mathbb{E}_{q_\phi(z\mid x)}[f(z)]=\mathbb{E}_{\epsilon\sim\mathcal{N}(0,I)}\big[f(\mu_\phi(x)+\sigma_\phi(x)\odot\epsilon)\big]$，采样分布不再含 $\phi$，梯度可以进到期望里，反向传播穿过 $\mu_\phi,\sigma_\phi$。另一条路是 8.6 的 log-derivative（score-function）估计，同样无偏，但通常方差大得多。`,
          D(R`⟦Lt:\tilde{\mathcal{L}}(\theta,\phi;x^{(i)})⟧ \simeq ⟦kl:\frac{1}{2}⟦sumj:\sum_{j=1}^{J}⟧\Big(1+\log\big((\sigma_j^{(i)})^2\big)-(\mu_j^{(i)})^2-(\sigma_j^{(i)})^2\Big)⟧ + ⟦mc:\frac{1}{L}\sum_{l=1}^{L}⟧ ⟦lik:\log p_\theta\big(x^{(i)}\mid ⟦z:z^{(i,l)}⟧\big)⟧`, {
            Lt: [R`ELBO 的随机估计（SGVB 估计量）`, R`标量`, 'L tilde of theta, phi, x i', R`$\simeq$：这是一个无偏的蒙特卡洛估计（KL 部分精确，重建部分采样）`],
            kl: [R`$-\mathrm{KL}(q\,\|\,\mathcal{N}(0,I))$ 的闭式`, R`标量 $\le 0$`, 'one half the sum over j of one plus log sigma j squared minus mu j squared minus sigma j squared', R`对角高斯到标准高斯的 KL 取负；不需要采样`],
            sumj: [R`对隐变量维度求和`, R`$j\in\{1,\dots,J\}$`, 'sum over j from one to J', R`对角高斯 ⇒ KL 按维度相加`],
            mc: [R`$L$ 个样本的平均`, R`$l$ 是哑指标`, 'one over L times the sum over l', R`蒙特卡洛估计重建项；论文指出 batch 足够大时 $L=1$ 即可`],
            lik: [R`解码器对数似然`, R`标量`, 'log p theta of x i given z i l', R`对 $\theta$ 直接可导；对 $\phi$ 经由 $z$ 可导`],
            z: [R`重参数化样本`, R`$\mathbb{R}^J$`, 'z i l', R`$z^{(i,l)}=\mu^{(i)}+\sigma^{(i)}\odot\epsilon^{(l)}$，$\epsilon^{(l)}\sim\mathcal{N}(0,I)$`],
          }, {
            say: 'L tilde is approximately one half the sum over j of one plus log sigma j squared minus mu j squared minus sigma j squared, plus one over L times the sum over l of log p theta of x i given z i l.',
            gist: R`$\mu^{(i)},\sigma^{(i)}\in\mathbb{R}^J$ 是编码器对样本 $x^{(i)}$ 的输出。第一项是精确的 $-\mathrm{KL}$，第二项是重建项的采样估计。`,
            cite: R`Kingma & Welling, ICLR 2014, Eq. (10)。上标 $(i)$ 是样本编号，$(l)$ 是噪声样本编号——带括号的上标不是幂。`,
          }),
          DER({
            title: R`高斯 KL 的闭式（单维）`,
            goal: R`$q=\mathcal{N}(\mu,\sigma^2)$，$p=\mathcal{N}(0,1)$，求 $D_{\mathrm{KL}}(q\,\|\,p)$。`,
            steps: [
              [R`D_{\mathrm{KL}}(q\,\|\,p)=\mathbb{E}_q[\log q(z)-\log p(z)]`, ''],
              [R`\log q(z)=-\tfrac12\log(2\pi\sigma^2)-\frac{(z-\mu)^2}{2\sigma^2},\qquad \log p(z)=-\tfrac12\log(2\pi)-\frac{z^2}{2}`, R`写出两个对数密度，$\log 2\pi$ 会相消。`],
              [R`\mathbb{E}_q[(z-\mu)^2]=\sigma^2,\qquad \mathbb{E}_q[z^2]=\mu^2+\sigma^2`, R`方差定义；二阶矩 = 方差 + 均值²。`],
              [R`D_{\mathrm{KL}}=-\tfrac12\log\sigma^2-\tfrac12+\tfrac12(\mu^2+\sigma^2)=\tfrac12\big(\mu^2+\sigma^2-1-\log\sigma^2\big)`, R`代入合并。$J$ 维对角情形对 $j$ 求和，取负即上式第一项。`],
            ],
            end: R`检查：$\mu=0,\sigma=1$ 时为 0；$\sigma\to0$ 时 $-\log\sigma^2\to\infty$——编码器不能把方差缩成 0 来“作弊”。`,
          }),
          NOTE('eng', R`实现里编码器通常输出 $\log\sigma^2$（logvar）而不是 $\sigma$，保证正值且数值稳定：{{std = exp(0.5 * logvar)}}，{{z = mu + std * randn_like(std)}}，KL 项为 {{-0.5 * sum(1 + logvar - mu.pow(2) - logvar.exp())}}。`),
          MC({
            k: '概念', q: R`重参数化之所以能让梯度穿过采样，关键在于：`,
            o: [R`把 $\mathbb{E}_{q_\phi(z\mid x)}[f(z)]$ 改写成对一个**不依赖 $\phi$** 的分布 $p(\epsilon)$ 的期望，$z$ 变成 $\phi$ 的可微函数`, R`它让 $q_\phi$ 变成了离散分布`, R`它把 KL 项变成了闭式`, R`它去掉了期望，使目标变成确定性的`],
            a: 0, e: R`$z=g_\phi(\epsilon,x)$ 且 $\epsilon\sim p(\epsilon)$ 与 $\phi$ 无关 ⇒ $\nabla_\phi\mathbb{E}_{\epsilon}[f(g_\phi(\epsilon,x))]=\mathbb{E}_{\epsilon}[\nabla_\phi f(g_\phi(\epsilon,x))]$。期望仍在（仍要采样），离散分布恰恰**不能**这样重参数化；KL 闭式是另一件事。`,
          }),
          MC({
            k: '找错', q: R`某实现写 $z=\mu_\phi(x)+\sigma^2_\phi(x)\odot\epsilon$，$\epsilon\sim\mathcal{N}(0,I)$，并声称 $z\sim\mathcal{N}(\mu,\mathrm{diag}\,\sigma^2)$。问题在哪？`,
            o: [R`应乘标准差 $\sigma$ 而不是方差 $\sigma^2$；按此式 $z$ 的方差是 $\sigma^4$`, R`应该用 $\odot$ 以外的矩阵乘法`, R`$\epsilon$ 应取自均匀分布`, R`没有问题`],
            a: 0, e: R`$\mathrm{Var}(a\epsilon)=a^2$。要得到方差 $\sigma^2$，系数必须是 $\sigma$。论文与代码中 $\sigma$、$\sigma^2$、$\log\sigma^2$ 混用很常见，读式时先确认是哪一个。`,
          }),
          NUM({
            k: '计算', q: R`$J=2$，$q=\mathcal{N}\big(\mu,\mathrm{diag}(\sigma^2)\big)$，$\mu=(0.5,\,0)$，$\sigma^2=(1,\,0.25)$，先验 $\mathcal{N}(0,I)$。求 $D_{\mathrm{KL}}(q\,\|\,p)$（nats）。`,
            a: 0.443147, tol: 0.005, e: R`逐维 $\tfrac12(\mu_j^2+\sigma_j^2-1-\log\sigma_j^2)$：第 1 维 $\tfrac12(0.25+1-1-0)=0.125$；第 2 维 $\tfrac12(0+0.25-1+\log 4)=\tfrac12(-0.75+1.3863)=0.3181$。合计 $\approx0.4431$。`,
          }),
          MC({
            k: '读式', q: R`解码器取 $p_\theta(x\mid z)=\mathcal{N}\big(x;\,f_\theta(z),\,\sigma_x^2 I\big)$，$\sigma_x$ 固定。重建项 $\log p_\theta(x\mid z)$ 等于：`,
            o: [R`$-\frac{1}{2\sigma_x^2}\|x-f_\theta(z)\|_2^2+\text{const}$`, R`$-\|x-f_\theta(z)\|_1+\text{const}$`, R`$\frac{1}{2\sigma_x^2}\|x-f_\theta(z)\|_2^2$`, R`$-\sum_d x_d\log f_\theta(z)_d$`],
            a: 0, e: R`高斯对数密度的指数部分就是负的缩放平方误差，常数项不依赖 $\theta$。所以“高斯 VAE 的重建损失 = MSE”只是这个恒等式；$\sigma_x$ 决定 MSE 与 KL 的相对权重。最后一项形式对应类别/伯努利型解码器的交叉熵。`,
          }),
        ],
      },
      /* ------------------------------------------------------------ 8.3 */
      {
        id: '8.3', title: '扩散：前向加噪过程', en: 'Diffusion: the forward (noising) process', min: 25, t: ['8b'],
        blocks: [
          T`[[扩散模型|diffusion model]]（DDPM）也是隐变量模型：$x_1,\dots,x_T$ 是与数据 $x_0$ **同维**的隐变量。与 VAE 不同，“编码器”是**固定的、无参数**的[[前向过程|forward process]]：一条逐步加高斯噪声的马尔可夫链。记号：

- $\beta_t\in(0,1)$：第 $t$ 步加入的噪声方差，称[[方差日程|variance schedule]]；DDPM 用 $T=1000$，$\beta_t$ 从 $10^{-4}$ 线性增到 $0.02$。
- $\alpha_t:=1-\beta_t$，$\bar\alpha_t:=\prod_{s=1}^{t}\alpha_s$（累积乘积，随 $t$ 单调减）。`,
          D(R`⟦q:q(x_t\mid x_{t-1})⟧ := ⟦N:\mathcal{N}\big(⟦pt:x_t⟧;\ ⟦mean:\sqrt{1-\beta_t}\,x_{t-1}⟧,\ ⟦cov:\beta_t I⟧\big)⟧`, {
            q: [R`一步前向转移`, R`$x_t$ 上的条件分布`, 'q of x t given x t minus one', R`马尔可夫：只依赖上一步`],
            N: [R`高斯密度`, R`在点 $x_t$ 处求值`, 'the normal density at x t with mean root one minus beta t times x t minus one and covariance beta t I', R`分号前是求值点，分号后是参数`],
            pt: [R`求值点`, R`$\mathbb{R}^D$（与图像同维）`, 'x t', R`这一步之后的带噪样本`],
            mean: [R`均值：把上一步略微缩小`, R`$\mathbb{R}^D$`, 'square root of one minus beta t, times x t minus one', R`缩小系数 $\sqrt{1-\beta_t}<1$，信号逐步衰减`],
            cov: [R`协方差：各向同性噪声`, R`$D\times D$，$=\beta_t I$`, 'beta t times identity', R`每个坐标独立加方差 $\beta_t$ 的噪声`],
          }, {
            say: 'q of x t given x t minus one is defined as the normal density at x t, with mean square root of one minus beta t times x t minus one, and covariance beta t times the identity.',
            gist: R`为什么是 $\sqrt{1-\beta_t}$ 而不是 1：若 $\mathrm{Var}(x_{t-1})=1$，则 $\mathrm{Var}(x_t)=(1-\beta_t)\cdot1+\beta_t=1$。这叫[[方差保持|variance preserving]]：信号缩小、噪声补齐，总尺度不变。`,
            cite: R`Ho, Jain & Abbeel, *Denoising Diffusion Probabilistic Models*, NeurIPS 2020, Eq. (2)。`,
          }),
          T`一步一步地加噪太慢。好消息：高斯的线性组合仍是高斯，可以**一步跳到任意 $t$**。`,
          DER({
            title: R`闭式 $q(x_t\mid x_0)$`,
            goal: R`用重参数化写每一步：$x_t=\sqrt{\alpha_t}\,x_{t-1}+\sqrt{1-\alpha_t}\,\epsilon_{t-1}$，$\epsilon_{t-1}\sim\mathcal{N}(0,I)$ 相互独立。`,
            steps: [
              [R`x_t=\sqrt{\alpha_t}\Big(\sqrt{\alpha_{t-1}}\,x_{t-2}+\sqrt{1-\alpha_{t-1}}\,\epsilon_{t-2}\Big)+\sqrt{1-\alpha_t}\,\epsilon_{t-1}`, R`把 $x_{t-1}$ 展开一层。`],
              [R`=\sqrt{\alpha_t\alpha_{t-1}}\,x_{t-2}+\underbrace{\sqrt{\alpha_t(1-\alpha_{t-1})}\,\epsilon_{t-2}+\sqrt{1-\alpha_t}\,\epsilon_{t-1}}_{\text{两个独立零均值高斯之和}}`, ''],
              [R`\mathrm{Var}=\alpha_t(1-\alpha_{t-1})+(1-\alpha_t)=1-\alpha_t\alpha_{t-1}`, R`独立高斯相加：方差相加（每个坐标）。`],
              [R`x_t=\sqrt{\alpha_t\alpha_{t-1}}\,x_{t-2}+\sqrt{1-\alpha_t\alpha_{t-1}}\,\bar\epsilon,\qquad\bar\epsilon\sim\mathcal{N}(0,I)`, R`合并成一个噪声。形式与单步完全相同，只是 $\alpha$ 变成了乘积。`],
              [R`x_t=\sqrt{\bar\alpha_t}\,x_0+\sqrt{1-\bar\alpha_t}\,\epsilon,\qquad q(x_t\mid x_0)=\mathcal{N}\big(x_t;\sqrt{\bar\alpha_t}\,x_0,(1-\bar\alpha_t)I\big)`, R`归纳到 $x_0$。`],
            ],
            end: R`信号系数 $\sqrt{\bar\alpha_t}$ 与噪声系数 $\sqrt{1-\bar\alpha_t}$ 的平方和恒为 1。DDPM 的线性日程下 $\bar\alpha_{1000}\approx4\times10^{-5}$，所以 $q(x_T\mid x_0)\approx\mathcal{N}(0,I)$，几乎不含 $x_0$ 的信息。`,
          }),
          D(R`⟦q:q(x_t\mid x_0)⟧ = \mathcal{N}\big(x_t;\ ⟦mean:\sqrt{⟦ab:\bar\alpha_t⟧}\,x_0⟧,\ ⟦cov:(1-\bar\alpha_t)I⟧\big)`, {
            q: [R`$t$ 步合起来的转移（边缘化中间步）`, R`$x_t$ 上的条件分布`, 'q of x t given x zero', R`训练时直接用它采样任意 $t$ 的 $x_t$，无需模拟整条链`],
            mean: [R`信号部分`, R`$\mathbb{R}^D$`, 'square root of alpha bar t times x zero', R`原图被缩小到 $\sqrt{\bar\alpha_t}$ 倍`],
            ab: [R`累积保留率`, R`标量，$\bar\alpha_t=\prod_{s\le t}(1-\beta_s)$，从 1 单调降到约 0`, 'alpha bar t', R`$\bar\alpha_t/(1-\bar\alpha_t)$ 是该步的信噪比（SNR）`],
            cov: [R`噪声部分的协方差`, R`$D\times D$`, 'one minus alpha bar t, times identity', R`噪声方差随 $t$ 增长到约 1`],
          }, {
            say: 'q of x t given x zero equals the normal density at x t with mean root alpha bar t times x zero and covariance one minus alpha bar t times the identity.',
            gist: R`等价的采样写法：$x_t=\sqrt{\bar\alpha_t}\,x_0+\sqrt{1-\bar\alpha_t}\,\epsilon$。下一节的训练目标就建在这一行上。`,
            cite: R`Ho et al., NeurIPS 2020, Eq. (4)。`,
          }),
          W('diff-forward'),
          NUM({
            k: '计算', q: R`$\beta_1=\beta_2=0.1$。求 $\bar\alpha_2$。`,
            a: 0.81, tol: 0.001, e: R`$\bar\alpha_2=(1-\beta_1)(1-\beta_2)=0.9\times0.9=0.81$。注意不是 $1-\beta_1-\beta_2=0.8$。`,
          }),
          NUM({
            k: '计算', q: R`一维数据，$\bar\alpha_t=0.36$，$x_0=2$，抽到 $\epsilon=-0.5$。$x_t$ 是多少？`,
            a: 0.8, tol: 0.001, e: R`$x_t=\sqrt{0.36}\cdot2+\sqrt{0.64}\cdot(-0.5)=1.2-0.4=0.8$。`,
          }),
          MS({
            k: '概念', q: R`关于 DDPM 的前向过程，选出所有正确项。`,
            o: [R`它没有可学习参数（$\beta_t$ 固定为常数）`, R`它是马尔可夫链：$q(x_{1:T}\mid x_0)=\prod_{t=1}^{T}q(x_t\mid x_{t-1})$`, R`$\bar\alpha_t$ 随 $t$ 单调递增`, R`$q(x_t\mid x_0)$ 的均值与方差都只依赖 $x_0$ 和 $\bar\alpha_t$`],
            a: [0, 1, 3], e: R`$\bar\alpha_t$ 是小于 1 的数的累积乘积，随 $t$ **递减**。DDPM 论文提到 $\beta_t$ 也可学习，但实现中固定，因此前向过程（以及 ELBO 中的 $L_T$ 项）不含参数。`,
          }),
          MC({
            k: '读式', q: R`$\mathcal{N}(x_t;\,\sqrt{\bar\alpha_t}x_0,\,(1-\bar\alpha_t)I)$ 里分号的作用？`,
            o: [R`分号前是密度的求值点（随机变量的取值），分号后是均值与协方差参数`, R`分号前是参数，分号后是随机变量`, R`分号表示条件独立`, R`分号把两个独立分布隔开`],
            a: 0, e: R`$\mathcal{N}(x;\mu,\Sigma)$ 是“均值 $\mu$、协方差 $\Sigma$ 的高斯在 $x$ 处的密度”。不写求值点时 $\mathcal{N}(\mu,\Sigma)$ 表示分布本身，如 $x\sim\mathcal{N}(\mu,\Sigma)$。`,
          }),
        ],
      },
      /* ------------------------------------------------------------ 8.4 */
      {
        id: '8.4', title: '扩散：噪声预测、score 与采样', en: 'Noise prediction, the score, and one sampling step', min: 30, t: ['8b'],
        blocks: [
          T`[[反向过程|reverse process]]是学出来的：$p_\theta(x_{t-1}\mid x_t)=\mathcal{N}\big(x_{t-1};\mu_\theta(x_t,t),\sigma_t^2I\big)$，$\sigma_t^2$ 取固定值（$\beta_t$ 或 $\tilde\beta_t$）。ELBO 展开后每一项是两个高斯的 KL，本质是让 $\mu_\theta$ 匹配“已知 $x_0$ 时的真实后验均值”。DDPM 的关键选择是不直接预测均值，而用网络 $\epsilon_\theta(x_t,t)$ **预测加进去的噪声**：

$$\mu_\theta(x_t,t)=\frac{1}{\sqrt{\alpha_t}}\Big(x_t-\frac{\beta_t}{\sqrt{1-\bar\alpha_t}}\,\epsilon_\theta(x_t,t)\Big).$$

代回后 ELBO 的每一项变成带权重的噪声 MSE；去掉权重就是实际训练用的目标：`,
          D(R`⟦L:L_{\text{simple}}(\theta)⟧ := ⟦E:\mathbb{E}_{⟦t:t⟧,\,⟦x0:x_0⟧,\,⟦eps:\epsilon⟧}⟧\Big[\big\|\epsilon-⟦net:\epsilon_\theta\big(⟦xt:\sqrt{\bar\alpha_t}\,x_0+\sqrt{1-\bar\alpha_t}\,\epsilon⟧,\ t\big)⟧\big\|^2\Big]`, {
            L: [R`简化训练目标`, R`标量`, 'L simple of theta', R`对 $\theta$ 最小化；只依赖 $\theta$`],
            E: [R`对三个随机量取期望`, R`算子`, 'expectation over t, x zero and epsilon', R`实现：每步随机抽一个 batch，各样本独立抽 $t$ 和 $\epsilon$`],
            t: [R`时间步`, R`$t\sim\mathrm{Uniform}(\{1,\dots,T\})$`, 't', R`一个网络学会所有噪声水平`],
            x0: [R`干净数据`, R`$x_0\sim q(x_0)$，$\mathbb{R}^D$`, 'x zero', R`训练集样本`],
            eps: [R`真实噪声（回归目标）`, R`$\epsilon\sim\mathcal{N}(0,I)$，$\mathbb{R}^D$`, 'epsilon', R`既用于造 $x_t$，又是要预测的标签`],
            net: [R`噪声预测网络`, R`$\mathbb{R}^D\times\{1..T\}\to\mathbb{R}^D$`, 'epsilon theta of x t and t', R`通常是 U-Net / Transformer；输出与输入同形状`],
            xt: [R`用闭式一步造出的 $x_t$`, R`$\mathbb{R}^D$`, 'root alpha bar t x zero plus root one minus alpha bar t epsilon', R`就是 8.3 的 $q(x_t\mid x_0)$ 采样`],
          }, {
            say: 'L simple of theta is defined as the expectation over t, x zero and epsilon of the squared norm of epsilon minus epsilon theta of root alpha bar t x zero plus root one minus alpha bar t epsilon, and t.',
            gist: R`训练循环：抽 $x_0$、抽 $t$、抽 $\epsilon$ → 造 $x_t$ → 让网络从 $(x_t,t)$ 猜出 $\epsilon$ → 平方误差。去掉的权重是 $\frac{\beta_t^2}{2\sigma_t^2\alpha_t(1-\bar\alpha_t)}$（论文 Eq. 12）。`,
            cite: R`Ho et al., NeurIPS 2020, Eq. (14) 与 Algorithm 1。`,
          }),
          H`预测噪声 ≡ 估计 score`,
          T`[[score|score function]] 指对数密度对**输入**（不是参数）的梯度 $\nabla_x\log p(x)$：指向密度增大的方向。对条件高斯 $q(x_t\mid x_0)$ 直接求导：

$$\nabla_{x_t}\log q(x_t\mid x_0)=-\frac{x_t-\sqrt{\bar\alpha_t}\,x_0}{1-\bar\alpha_t}=-\frac{\epsilon}{\sqrt{1-\bar\alpha_t}}.$$

所以噪声与 score 只差一个负的缩放。对边缘分布 $q_t(x_t)$ 也成立（下面推导），于是 $s_\theta(x_t,t):=-\epsilon_\theta(x_t,t)/\sqrt{1-\bar\alpha_t}$ 就是 score 的估计——这把 DDPM 与 score-based 模型（Song et al.）连在一起。`,
          DER({
            title: R`最优 $\epsilon_\theta$ 给出边缘 score`,
            goal: R`固定 $t$，$L_{\text{simple}}$ 是关于 $\epsilon_\theta(\cdot,t)$ 的平方误差回归。`,
            steps: [
              [R`\epsilon^*_\theta(x_t,t)=\mathbb{E}[\epsilon\mid x_t]`, R`平方损失的最优预测是条件期望（对每个 $x_t$ 逐点最小化）。`],
              [R`\nabla_{x_t}\log q_t(x_t)=\frac{1}{q_t(x_t)}\int\nabla_{x_t}q(x_t\mid x_0)\,q(x_0)\,dx_0`, R`$q_t(x_t)=\int q(x_t\mid x_0)\,q(x_0)\,dx_0$；$\nabla\log q_t=\nabla q_t/q_t$，求导进积分。`],
              [R`=\int\frac{q(x_t\mid x_0)\,q(x_0)}{q_t(x_t)}\,\nabla_{x_t}\log q(x_t\mid x_0)\,dx_0`, R`用 $\nabla q=q\,\nabla\log q$。`],
              [R`=\mathbb{E}_{x_0\sim q(x_0\mid x_t)}\big[\nabla_{x_t}\log q(x_t\mid x_0)\big]`, R`分式恰是贝叶斯后验 $q(x_0\mid x_t)$：边缘 score = 条件 score 的后验平均。`],
              [R`=-\frac{\mathbb{E}[\epsilon\mid x_t]}{\sqrt{1-\bar\alpha_t}}`, R`代入条件 score $-\epsilon/\sqrt{1-\bar\alpha_t}$（$\epsilon$ 由 $x_t,x_0$ 唯一确定）。`],
              [R`\nabla_{x_t}\log q_t(x_t)=-\frac{\epsilon^*_\theta(x_t,t)}{\sqrt{1-\bar\alpha_t}}`, R`两式合并。`],
            ],
            end: R`结论：完美训练的噪声预测器，乘以 $-1/\sqrt{1-\bar\alpha_t}$，就是带噪数据分布 $q_t$ 的 score。这就是“去噪 score 匹配”（denoising score matching）的内容。`,
          }),
          NUM({
            k: '计算', q: R`一维，$\bar\alpha_t=0.75$，造 $x_t$ 时用的噪声 $\epsilon=0.5$。条件 score $\nabla_{x_t}\log q(x_t\mid x_0)$ 是多少？`,
            a: -1, tol: 0.001, e: R`$-\epsilon/\sqrt{1-\bar\alpha_t}=-0.5/\sqrt{0.25}=-0.5/0.5=-1$。符号为负：score 指向“去掉噪声”的方向。`,
          }),
          H`采样一步`,
          D(R`⟦lhs:x_{t-1}⟧ = ⟦scale:\frac{1}{\sqrt{\alpha_t}}⟧\Big(⟦xt:x_t⟧ - ⟦coef:\frac{1-\alpha_t}{\sqrt{1-\bar\alpha_t}}⟧\,⟦eps:\epsilon_\theta(x_t,t)⟧\Big) + ⟦noise:\sigma_t z⟧`, {
            lhs: [R`下一步（更干净）的样本`, R`$\mathbb{R}^D$`, 'x t minus one', R`从 $t=T$ 迭代到 $t=1$，最后得到 $x_0$`],
            scale: [R`放大，抵消前向的 $\sqrt{\alpha_t}$ 缩小`, R`标量 $>1$`, 'one over root alpha t', R`前向每步乘 $\sqrt{\alpha_t}$，反向除回来`],
            xt: [R`当前带噪样本`, R`$\mathbb{R}^D$`, 'x t', R`从 $x_T\sim\mathcal{N}(0,I)$ 开始`],
            coef: [R`去噪步长`, R`标量；$1-\alpha_t=\beta_t$`, 'one minus alpha t over root one minus alpha bar t', R`决定这一步减去多少预测噪声`],
            eps: [R`预测的噪声`, R`$\mathbb{R}^D$`, 'epsilon theta of x t and t', R`等价于沿 score 方向走：$-\epsilon_\theta\propto$ score`],
            noise: [R`重新注入的新鲜噪声`, R`$z\sim\mathcal{N}(0,I)$；$t=1$ 时 $z=0$`, 'sigma t times z', R`使每步是一次采样而非确定性映射；形式上像 Langevin 动力学`],
          }, {
            say: 'x t minus one equals one over root alpha t times the quantity x t minus one minus alpha t over root one minus alpha bar t times epsilon theta of x t and t, plus sigma t z.',
            gist: R`括号内是均值 $\mu_\theta(x_t,t)$：**减去预测的噪声，再放大**；最后加上方差 $\sigma_t^2$ 的随机扰动。`,
            cite: R`Ho et al., NeurIPS 2020, Algorithm 2 第 4 行；与 Eq. (11) 的 $\mu_\theta$ 一致（$1-\alpha_t=\beta_t$）。`,
          }),
          MC({
            k: '形状', q: R`图像为 $3\times64\times64$，$\epsilon_\theta(x_t,t)$ 的输出形状？`,
            o: [R`$3\times64\times64$，与 $x_t$ 相同`, R`标量（噪声水平）`, R`$T$ 维向量（对每个时间步一个值）`, R`$64\times64$`],
            a: 0, e: R`网络预测的是**整张噪声图** $\epsilon\in\mathbb{R}^D$；损失对所有像素求平方和。$t$ 是输入（经时间嵌入），不是输出。`,
          }),
          MC({
            k: '读式', q: R`Algorithm 2 规定最后一步 $t=1$ 时取 $z=0$。原因？`,
            o: [R`最后输出应是模型的均值预测，不再加入会损害样本的新噪声`, R`因为 $\sigma_1$ 未定义`, R`为了让训练更稳定`, R`因为 $\bar\alpha_1=0$`],
            a: 0, e: R`$z$ 的作用是让中间步成为随机转移；到最后一步再加噪声只会让输出带上无法再去除的噪声。DDPM 论文也写道：采样结束时“noiselessly”显示 $\mu_\theta(x_1,1)$。$\bar\alpha_1=1-\beta_1\approx1$，不是 0。`,
          }),
          MS({
            k: '概念', q: R`关于 $L_{\text{simple}}$，选出所有正确项。`,
            o: [R`每个训练样本只需一次网络前向，不必模拟 $t$ 步前向链`, R`它是 ELBO 各项去掉 $t$ 相关权重后的版本，因此不再严格等于变分下界`, R`$\epsilon$ 在式中出现两次：造输入、以及作回归目标；两处是同一个样本`, R`网络需要输出方差 $\sigma_t^2$`],
            a: [0, 1, 2], e: R`闭式 $q(x_t\mid x_0)$ 让任意 $t$ 一步到位。DDPM 把 $\Sigma_\theta$ 固定为 $\sigma_t^2I$，网络只输出 $\epsilon_\theta$（学习方差是后续工作的改进）。去权重后的目标更看重大 $t$（更难的去噪），论文发现样本质量更好。`,
          }),
        ],
      },
      /* ------------------------------------------------------------ 8.5 */
      {
        id: '8.5', title: 'RL 记号：回报、价值、优势', en: 'MDPs, returns, value functions, advantage', min: 20, t: ['8c'],
        blocks: [
          T`[[马尔可夫决策过程|Markov decision process, MDP]] $(\mathcal{S},\mathcal{A},P,r,\gamma)$：状态集、动作集、转移 $P(s'\mid s,a)$、奖励 $r(s,a)$、[[折扣因子|discount factor]] $\gamma\in[0,1]$。[[策略|policy]] $\pi_\theta(a\mid s)$ 是给定状态时动作上的分布。一条[[轨迹|trajectory]] $\tau=(s_0,a_0,r_0,s_1,a_1,r_1,\dots)$。

LLM 对应：状态 = 提示 + 已生成的 token，动作 = 下一个 token，转移是确定性的拼接。RLHF 常把整段回答看作一个动作、在结尾给一个奖励（InstructGPT 称之为 bandit 环境）。`,
          D(R`⟦G:G_t⟧ := ⟦sum:\sum_{k=0}^{\infty}⟧ ⟦disc:\gamma^{k}⟧\,⟦r:r_{t+k}⟧`, {
            G: [R`从 $t$ 起的折扣回报（return）`, R`随机标量`, 'G t', R`依赖之后的整条轨迹，所以是随机变量`],
            sum: [R`对未来步求和`, R`$k$ 为哑指标`, 'sum over k from zero to infinity', R`有限长回合时求和到回合结束`],
            disc: [R`折扣权重`, R`标量，$0\le\gamma\le1$`, 'gamma to the k', R`越远的奖励权重越小；$\gamma<1$ 也保证无穷和收敛`],
            r: [R`第 $t+k$ 步的奖励`, R`标量`, 'r sub t plus k', R`注意约定：有的书写 $R_{t+1}$ 表示执行 $a_t$ 后得到的奖励`],
          }, { say: 'G t is defined as the sum over k from zero to infinity of gamma to the k times r t plus k.', gist: R`递推形式：$G_t=r_t+\gamma G_{t+1}$。价值函数就是它的条件期望。` }),
          D(R`⟦V:V^{\pi}(s)⟧ = ⟦EV:\mathbb{E}_{\pi}\big[G_t\mid s_t=s\big]⟧,\qquad ⟦Q:Q^{\pi}(s,a)⟧ = ⟦EQ:\mathbb{E}_{\pi}\big[G_t\mid s_t=s,\,a_t=a\big]⟧,\qquad ⟦A:A^{\pi}(s,a)⟧ = Q^{\pi}(s,a)-V^{\pi}(s)`, {
            V: [R`状态价值（state value）`, R`$\mathcal{S}\to\mathbb{R}$`, 'V pi of s', R`从 $s$ 出发、之后都按 $\pi$ 行动的期望回报`],
            EV: [R`对之后的动作与转移取期望`, R`标量`, 'expectation under pi of G t given s t equals s', R`下标 $\pi$ 说明动作按 $\pi$ 采样，转移按 $P$`],
            Q: [R`动作价值（action value）`, R`$\mathcal{S}\times\mathcal{A}\to\mathbb{R}$`, 'Q pi of s and a', R`先固定执行 $a$，之后按 $\pi$`],
            EQ: [R`多条件一个 $a_t=a$`, R`标量`, 'expectation of G t given s t equals s and a t equals a', R`$V^\pi(s)=\mathbb{E}_{a\sim\pi(\cdot\mid s)}[Q^\pi(s,a)]$`],
            A: [R`优势（advantage）`, R`$\mathcal{S}\times\mathcal{A}\to\mathbb{R}$`, 'A pi of s and a', R`动作 $a$ 比“按 $\pi$ 平均”好多少；$\mathbb{E}_{a\sim\pi}[A^\pi(s,a)]=0$`],
          }, { say: 'V pi of s is the expected return given s t equals s; Q pi of s a additionally conditions on a t equals a; the advantage is Q minus V.', gist: R`上标 $\pi$ 是“在策略 $\pi$ 下”的意思，不是幂。最优版本 $V^*,Q^*$ 才涉及 $\max$。` }),
          T`[[贝尔曼方程|Bellman equation]]：$V^\pi(s)=\mathbb{E}_{a\sim\pi,\,s'\sim P}\big[r(s,a)+\gamma V^\pi(s')\big]$。用估计的 $V$ 构造 [[TD 误差|temporal-difference error]] $\delta_t=r_t+\gamma V(s_{t+1})-V(s_t)$；当 $V=V^\pi$ 时 $\mathbb{E}[\delta_t\mid s_t,a_t]=A^\pi(s_t,a_t)$，所以 $\delta_t$ 是优势的一个单样本估计。论文里带帽子的 $\hat A_t$ 就是某种这样的估计。`,
          NOTE('trap', R`$r$ 在 RL 论文中身兼数职：奖励 $r_t$、奖励函数 $r(s,a)$、奖励模型 $r_\phi(x,y)$，以及 PPO 的概率比 $r_t(\theta)$。看括号里的参数判断是哪一个。`),
          NUM({
            k: '计算', q: R`$\gamma=0.5$，从 $t=0$ 起的奖励依次为 $1,\,0,\,2$，之后回合结束。求 $G_0$。`,
            a: 1.5, tol: 0.001, e: R`$G_0=1+0.5\cdot0+0.25\cdot2=1.5$。`,
          }),
          NUM({
            k: '计算', q: R`$\gamma=0.9$，$V(s_t)=5$，$V(s_{t+1})=4$，$r_t=1$。TD 误差 $\delta_t$ 是多少？`,
            a: -0.4, tol: 0.001, e: R`$\delta_t=1+0.9\times4-5=-0.4$：这一步比价值函数预期的差一点，作为优势估计为负。`,
          }),
          MC({
            k: '概念', q: R`对任意策略 $\pi$ 与状态 $s$，$\mathbb{E}_{a\sim\pi(\cdot\mid s)}\big[A^\pi(s,a)\big]$ 等于：`,
            o: [R`$0$`, R`$V^\pi(s)$`, R`$\max_a Q^\pi(s,a)$`, R`$1$`],
            a: 0, e: R`$\mathbb{E}_a[Q^\pi(s,a)]-V^\pi(s)=V^\pi(s)-V^\pi(s)=0$。优势按 $\pi$ 平均为零，所以它衡量的是“相对平均”的好坏。`,
          }),
          MC({
            k: '找错', q: R`哪一个关系对**一般的**策略 $\pi$ 不成立？`,
            o: [R`$V^\pi(s)=\max_a Q^\pi(s,a)$`, R`$V^\pi(s)=\sum_a\pi(a\mid s)\,Q^\pi(s,a)$`, R`$G_t=r_t+\gamma G_{t+1}$`, R`$Q^\pi(s,a)=r(s,a)+\gamma\,\mathbb{E}_{s'\sim P(\cdot\mid s,a)}[V^\pi(s')]$`],
            a: 0, e: R`只有贪心策略（如最优策略 $\pi^*$）才满足 $V=\max_a Q$；一般 $\pi$ 的 $V^\pi$ 是 $Q^\pi$ 按 $\pi$ 的加权平均。最后一个式子在奖励 $r(s,a)$ 为确定性函数时成立。`,
          }),
        ],
      },
      /* ------------------------------------------------------------ 8.6 */
      {
        id: '8.6', title: '策略梯度与 log-derivative trick', en: 'Policy gradient and the log-derivative trick', min: 25, t: ['8c'],
        blocks: [
          T`目标是期望回报 $J(\theta)=\mathbb{E}_{\tau\sim p_\theta}[R(\tau)]$，$R(\tau)=\sum_t\gamma^t r_t$。难点同 8.2：**采样分布 $p_\theta(\tau)$ 依赖 $\theta$**，而奖励 $R$ 往往不可导（环境、人类打分、奖励模型的离散输入）。工具是一个恒等式：

$$\nabla_\theta p_\theta(\tau)=p_\theta(\tau)\,\nabla_\theta\log p_\theta(\tau).$$

它叫 [[log-derivative trick|log-derivative trick]]（也叫 score-function / likelihood-ratio 估计）。`,
          DER({
            title: R`策略梯度`,
            goal: R`求 $\nabla_\theta J(\theta)$，只用能采样、能对 $\log\pi_\theta$ 求导的量表示。`,
            steps: [
              [R`\nabla_\theta J=\nabla_\theta\int p_\theta(\tau)R(\tau)\,d\tau=\int\nabla_\theta p_\theta(\tau)\,R(\tau)\,d\tau`, R`$R(\tau)$ 不依赖 $\theta$；求导进积分。`],
              [R`=\int p_\theta(\tau)\,\nabla_\theta\log p_\theta(\tau)\,R(\tau)\,d\tau=\mathbb{E}_{\tau\sim p_\theta}\big[\nabla_\theta\log p_\theta(\tau)\,R(\tau)\big]`, R`log-derivative trick 把它变回一个期望——可以用采样估计。`],
              [R`\log p_\theta(\tau)=\log\rho(s_0)+\sum_{t}\log\pi_\theta(a_t\mid s_t)+\sum_t\log P(s_{t+1}\mid s_t,a_t)`, R`轨迹概率 = 初始分布 × 策略 × 转移的乘积；取 $\log$ 变和。`],
              [R`\nabla_\theta\log p_\theta(\tau)=\sum_{t}\nabla_\theta\log\pi_\theta(a_t\mid s_t)`, R`初始分布与环境转移不含 $\theta$，梯度为 0——**不需要环境模型**。`],
              [R`\nabla_\theta J=\mathbb{E}_{\tau}\Big[\sum_{t}\nabla_\theta\log\pi_\theta(a_t\mid s_t)\,R(\tau)\Big]`, R`这就是 REINFORCE（Williams, 1992）。`],
              [R`\nabla_\theta J=\mathbb{E}_{\tau}\Big[\sum_{t}\nabla_\theta\log\pi_\theta(a_t\mid s_t)\,\big(G_t-b(s_t)\big)\Big]`, R`两步降方差且不改期望：(1) 因果性——$a_t$ 不影响它之前的奖励，$R(\tau)$ 可换成从 $t$ 起的奖励 $\sum_{t'\ge t}\gamma^{t'}r_{t'}=\gamma^tG_t$（$\gamma=1$ 时即 $G_t$；$\gamma<1$ 时常见实现省掉 $\gamma^t$ 直接用 $G_t$，严格说略有偏差）；(2) 减去只依赖状态的[[基线|baseline]] $b(s_t)$（下面证明）。$b=V^\pi$ 时括号是优势的估计。`],
            ],
          }),
          DER({
            title: R`为什么基线不引入偏差`,
            goal: R`证明 $\mathbb{E}_{a\sim\pi_\theta(\cdot\mid s)}\big[\nabla_\theta\log\pi_\theta(a\mid s)\,b(s)\big]=0$。`,
            steps: [
              [R`=b(s)\sum_a\pi_\theta(a\mid s)\,\nabla_\theta\log\pi_\theta(a\mid s)`, R`$b(s)$ 不依赖 $a$，提出来。`],
              [R`=b(s)\sum_a\nabla_\theta\pi_\theta(a\mid s)=b(s)\,\nabla_\theta\sum_a\pi_\theta(a\mid s)`, R`反向使用 log-derivative trick；求和与求导交换。`],
              [R`=b(s)\,\nabla_\theta 1=0`, R`概率和恒为 1。`],
            ],
            end: R`要点：**score 的期望为零**，$\mathbb{E}_{a\sim\pi}[\nabla_\theta\log\pi_\theta(a\mid s)]=0$。所以任何不依赖 $a_t$ 的基线都不改期望；若 $b$ 依赖 $a_t$，这一步的“提出来”就不成立，一般会引入偏差。`,
          }),
          D(R`⟦g:\hat g⟧ = ⟦Et:\hat{\mathbb{E}}_t⟧\Big[⟦score:\nabla_\theta\log\pi_\theta(a_t\mid s_t)⟧\,⟦adv:\hat A_t⟧\Big]`, {
            g: [R`梯度估计`, R`与 $\theta$ 同形状`, 'g hat', R`对它做梯度**上升**`],
            Et: [R`经验平均`, R`算子`, 'empirical expectation over t', R`对一个 batch 里收集到的所有时间步取平均`],
            score: [R`对数策略的梯度（score）`, R`与 $\theta$ 同形状`, 'gradient of log pi theta of a t given s t', R`“让 $a_t$ 更可能”的方向`],
            adv: [R`优势估计`, R`标量，视为常数（不对它求导）`, 'A hat t', R`为正则提高 $a_t$ 的概率，为负则降低`],
          }, {
            say: 'g hat equals the empirical expectation over t of the gradient of log pi theta of a t given s t, times A hat t.',
            gist: R`论文 Eq. (2) 定义 $L^{PG}(\theta)=\hat{\mathbb{E}}_t[\log\pi_\theta(a_t\mid s_t)\hat A_t]$，其梯度就是 $\hat g$；代码里最小化 $-L^{PG}$，$\hat A_t$ 用 {{detach()}} 截断梯度。`,
            cite: R`Schulman et al., *Proximal Policy Optimization Algorithms*, 2017, Eq. (1)–(2)。`,
          }),
          W('pg-bandit'),
          MC({
            k: '概念', q: R`为什么不能直接写 $\nabla_\theta\mathbb{E}_{\tau\sim p_\theta}[R(\tau)]=\mathbb{E}_{\tau\sim p_\theta}[\nabla_\theta R(\tau)]$？`,
            o: [R`采样分布依赖 $\theta$；而且 $R(\tau)$ 本身不显含 $\theta$，右边恒为 0`, R`因为 $R$ 不是凸函数`, R`因为期望是无穷和`, R`其实可以，这正是策略梯度`],
            a: 0, e: R`$\theta$ 只通过“采到哪些轨迹”影响 $J$。把梯度直接移进去会丢掉这条路径（右边为 0）。log-derivative trick 正是把这条路径写成 $\nabla\log p_\theta$ 的权重。`,
          }),
          MS({
            k: '概念', q: R`在 $\sum_t\nabla_\theta\log\pi_\theta(a_t\mid s_t)\,(G_t-b)$ 中，下列哪些 $b$ 保持估计**无偏**？`,
            o: [R`常数 $b=c$`, R`状态价值估计 $b=V(s_t)$`, R`$b=Q(s_t,a_t)$`, R`任何依赖 $a_t$ 的函数`],
            a: [0, 1], e: R`无偏的条件是 $b$ 不依赖 $a_t$（可依赖 $s_t$）。用 $Q(s_t,a_t)$ 当基线时 $\mathbb{E}_a[\nabla\log\pi(a\mid s)Q(s,a)]$ 一般不为 0，会引入偏差。`,
          }),
          NUM({
            k: '计算', q: R`双臂老虎机，$\pi_\theta(a{=}1)=\sigma(\theta)=0.25$。采到 $a=1$，奖励 $r=2$，基线 $b=0$。单样本估计 $g=(r-b)\,\frac{\partial}{\partial\theta}\log\pi_\theta(a)$ 是多少？`,
            a: 1.5, tol: 0.001, e: R`$\log\sigma(\theta)$ 的导数是 $1-\sigma(\theta)=0.75$。$g=2\times0.75=1.5$。`,
          }),
        ],
      },
      /* ------------------------------------------------------------ 8.7 */
      {
        id: '8.7', title: 'PPO：裁剪的代理目标', en: 'PPO: the clipped surrogate objective', min: 25, t: ['8d'],
        blocks: [
          T`采一批轨迹很贵，希望用同一批数据做**多步**梯度更新。但更新几步后 $\pi_\theta$ 已不是采样策略 $\pi_{\theta_{\text{old}}}$，需要[[重要性采样|importance sampling]]修正，并防止走太远。PPO 的定义：

$$r_t(\theta)=\frac{\pi_\theta(a_t\mid s_t)}{\pi_{\theta_{\text{old}}}(a_t\mid s_t)},\qquad r_t(\theta_{\text{old}})=1.$$

未裁剪的代理目标 $L^{CPI}(\theta)=\hat{\mathbb{E}}_t[r_t(\theta)\hat A_t]$ 在 $\theta=\theta_{\text{old}}$ 处的梯度正好是策略梯度（因为 $\nabla_\theta r_t=r_t\nabla_\theta\log\pi_\theta$，在该点 $r_t=1$）。但无约束地最大化它会让更新过大。`,
          D(R`⟦L:L^{\mathrm{CLIP}}(\theta)⟧ = ⟦E:\hat{\mathbb{E}}_t⟧\Big[⟦min:\min\big(⟦un:r_t(\theta)\hat A_t⟧,\ ⟦cl:\mathrm{clip}\big(r_t(\theta),\,⟦band:1-\epsilon,\,1+\epsilon⟧\big)\hat A_t⟧\big)⟧\Big]`, {
            L: [R`裁剪代理目标`, R`标量，**最大化**`, 'L clip of theta', R`只在当前 batch 上定义；每轮重新采样后 $\theta_{\text{old}}$ 更新`],
            E: [R`对 batch 中的时间步取平均`, R`算子`, 'empirical expectation over t', R`$\hat{\ }$ 表示样本估计`],
            min: [R`取两者较小者`, R`标量`, 'the minimum of', R`得到未裁剪目标的**悲观下界**`],
            un: [R`未裁剪项（$L^{CPI}$ 的一项）`, R`标量`, 'r t of theta times A hat t', R`重要性加权的优势`],
            cl: [R`裁剪项`, R`标量`, 'clip of r t between one minus epsilon and one plus epsilon, times A hat t', R`$r_t$ 超出区间后不再随 $\theta$ 变化，梯度为 0`],
            band: [R`信任区间`, R`$\epsilon$ 是超参数，论文默认 $0.2$`, 'one minus epsilon, one plus epsilon', R`允许新旧策略概率比偏离 1 的范围`],
          }, {
            say: 'L clip of theta equals the empirical expectation over t of the minimum of r t of theta times A hat t, and clip of r t of theta between one minus epsilon and one plus epsilon, times A hat t.',
            gist: R`对单个时间步：它只在“让目标继续变好”的方向上截平，在“让目标变差”的方向上保留未裁剪的惩罚。`,
            cite: R`Schulman et al., *Proximal Policy Optimization Algorithms*, arXiv:1707.06347, 2017, Eq. (7)。`,
          }),
          TABLE(['情形', '$\\min$ 取到', '对 $r$ 的梯度', '含义'], [
            [R`$\hat A>0$，$r<1+\epsilon$`, R`$r\hat A$`, R`$\hat A$`, '照常提高该动作概率'],
            [R`$\hat A>0$，$r>1+\epsilon$`, R`$(1+\epsilon)\hat A$`, '0', '已经提高够了，不再奖励'],
            [R`$\hat A<0$，$r>1-\epsilon$`, R`$r\hat A$`, R`$\hat A$`, '照常降低该动作概率'],
            [R`$\hat A<0$，$r<1-\epsilon$`, R`$(1-\epsilon)\hat A$`, '0', '已经降低够了，不再奖励'],
          ]),
          W('ppo-clip'),
          NUM({
            k: '计算', q: R`$\epsilon=0.2$，$\hat A_t=2$，$r_t(\theta)=1.5$。这一项的 $\min(r\hat A,\mathrm{clip}(r)\hat A)$ 是多少？`,
            a: 2.4, tol: 0.001, e: R`$r\hat A=3$，$\mathrm{clip}(1.5,0.8,1.2)\hat A=1.2\times2=2.4$，取小者 $2.4$（裁剪生效，梯度为 0）。`,
          }),
          NUM({
            k: '计算', q: R`$\epsilon=0.2$，$\hat A_t=-1$，$r_t(\theta)=1.5$。这一项的值是多少？`,
            a: -1.5, tol: 0.001, e: R`$r\hat A=-1.5$，$\mathrm{clip}(r)\hat A=1.2\times(-1)=-1.2$，取小者 $-1.5$：**未裁剪**。坏动作的概率被提高了 50%，目标保留全部惩罚，梯度继续把 $r$ 往下压。`,
          }),
          MC({
            k: '概念', q: R`PPO 论文说 $L^{\mathrm{CLIP}}$ 是 $L^{CPI}$ 的“悲观下界”。这具体是指：`,
            o: [R`对每一项都有 $\min(r\hat A,\mathrm{clip}(r)\hat A)\le r\hat A$，且只在改动会让目标变好时才被截平`, R`它总是等于 $L^{CPI}$ 减去一个常数`, R`它是对数似然的下界`, R`它保证 KL 散度不超过 $\epsilon$`],
            a: 0, e: R`$\min$ 的定义保证不超过未裁剪项。裁剪不能严格保证 KL 或比率始终在区间内（多步更新仍可能越界），它只是去掉了越界的激励。`,
          }),
          T`另一种做法是把 KL 作为惩罚项，并自适应调节系数：

$$L^{KLPEN}(\theta)=\hat{\mathbb{E}}_t\Big[r_t(\theta)\hat A_t-\beta\,\mathrm{KL}\big[\pi_{\theta_{\text{old}}}(\cdot\mid s_t),\,\pi_\theta(\cdot\mid s_t)\big]\Big]$$

每轮算出 $d=\hat{\mathbb{E}}_t[\mathrm{KL}]$：若 $d<d_{\text{targ}}/1.5$ 则 $\beta\leftarrow\beta/2$；若 $d>1.5\,d_{\text{targ}}$ 则 $\beta\leftarrow2\beta$。论文实验中它不如裁剪版。实际训练（策略与价值共享网络时）最大化的是

$$L_t^{\mathrm{CLIP}+\mathrm{VF}+S}(\theta)=\hat{\mathbb{E}}_t\Big[L_t^{\mathrm{CLIP}}(\theta)-c_1L_t^{\mathrm{VF}}(\theta)+c_2\,S[\pi_\theta](s_t)\Big],$$

$L^{\mathrm{VF}}_t=(V_\theta(s_t)-V_t^{\text{targ}})^2$ 是价值函数的平方误差，$S$ 是熵奖励（鼓励探索）。`,
          MC({
            k: '读式', q: R`上式中价值损失前是减号、熵前是加号。原因？`,
            o: [R`整个目标要最大化：平方误差越小越好所以减去，熵越大（越探索）越好所以加上`, R`排版习惯，符号可互换`, R`因为 $c_1<0$`, R`熵是负数`],
            a: 0, e: R`先确定目标的优化方向（PPO 写的是最大化），再看每一项“想变大还是变小”。代码里最小化的 loss 是它的相反数：{{loss = -L_clip + c1 * L_vf - c2 * entropy}}。`,
          }),
        ],
      },
      /* ------------------------------------------------------------ 8.8 */
      {
        id: '8.8', title: '奖励模型与 KL 正则的 RLHF', en: 'Reward modeling and the KL-regularized RLHF objective', min: 25, t: ['8e'],
        blocks: [
          T`RLHF 三步：SFT → 用人类偏好训练[[奖励模型|reward model]] → 用 RL 优化策略。偏好数据是三元组 $(x,y_w,y_l)$：提示、被偏好的回答（win）、不被偏好的回答（lose）。[[Bradley–Terry 模型|Bradley–Terry model]] 假设偏好概率由奖励之差决定：

$$p^*(y_1\succ y_2\mid x)=\frac{\exp r^*(x,y_1)}{\exp r^*(x,y_1)+\exp r^*(x,y_2)}=\sigma\big(r^*(x,y_1)-r^*(x,y_2)\big).$$

（分子分母同除 $\exp r^*(x,y_1)$ 即得 sigmoid 形式。）对它做最大似然就得到奖励模型损失：`,
          D(R`⟦LR:\mathcal{L}_R(r_\phi,\mathcal{D})⟧ = ⟦neg:-⟧⟦E:\mathbb{E}_{(x,y_w,y_l)\sim\mathcal{D}}⟧\Big[⟦log:\log ⟦sig:\sigma\big(⟦diff:r_\phi(x,y_w)-r_\phi(x,y_l)⟧\big)⟧⟧\Big]`, {
            LR: [R`奖励模型损失`, R`标量，最小化`, 'L R of r phi and D', R`二分类负对数似然：“$y_w$ 胜”是标签`],
            neg: [R`负号`, '—', 'minus', R`最大化似然 ⇔ 最小化负对数似然`],
            E: [R`对偏好数据集取平均`, R`算子`, 'expectation over x, y w, y l drawn from D', R`$\mathcal{D}$ 是固定的人类比较数据`],
            log: [R`对数似然`, R`标量 $\le0$`, 'log sigma of the reward difference', R`$-\log\sigma(u)=\log(1+e^{-u})$，即 softplus$(-u)$`],
            sig: [R`BT 模型给出的“$y_w$ 胜”的概率`, R`$(0,1)$`, 'sigma of r phi of x y w minus r phi of x y l', R`logistic 函数 $\sigma(u)=1/(1+e^{-u})$`],
            diff: [R`奖励差（margin）`, R`标量`, 'r phi of x y w minus r phi of x y l', R`只有差值进入损失 ⇒ 奖励只确定到一个随 $x$ 变化的平移`],
          }, {
            say: 'L R equals minus the expectation over x, y w, y l from D of log sigma of r phi of x y w minus r phi of x y l.',
            gist: R`它就是以奖励差为 logit 的二元交叉熵。InstructGPT 的 Eq. (1) 相同，只是对每个提示的 $K$ 个回答取全部 $\binom{K}{2}$ 对、乘 $1/\binom{K}{2}$ 归一化。`,
            cite: R`Rafailov et al., *Direct Preference Optimization*, NeurIPS 2023, Eq. (1)–(2)；Ouyang et al., *Training language models to follow instructions with human feedback*, NeurIPS 2022, Eq. (1)。`,
          }),
          NUM({
            k: '计算', q: R`某对回答的奖励差 $r_\phi(x,y_w)-r_\phi(x,y_l)=1$。这一对的损失 $-\log\sigma(1)$ 是多少（nats）？`,
            a: 0.3133, tol: 0.002, e: R`$\sigma(1)=0.7311$，$-\ln0.7311=0.3133$。差为 0 时损失为 $\ln2\approx0.693$；差越大损失越接近 0。`,
          }),
          MC({
            k: '概念', q: R`把奖励模型对某个提示 $x$ 的所有输出都加上同一常数 $c(x)$，奖励模型损失会：`,
            o: [R`不变：损失只依赖奖励之差`, R`变大`, R`变小`, R`取决于 $c(x)$ 的符号`],
            a: 0, e: R`$r(x,y_w)+c-(r(x,y_l)+c)$ 不变。因此奖励的绝对值没有意义，InstructGPT 在做 RL 前用一个偏置把奖励归一化（让示范回答的平均分为 0）。`,
          }),
          NUM({
            k: '计算', q: R`InstructGPT 每个提示让标注者排序 $K=4$ 个回答。Eq. (1) 前面的归一化系数 $1/\binom{K}{2}$ 中，$\binom{K}{2}$ 等于多少？`,
            a: 6, tol: 0, e: R`$\binom{4}{2}=6$ 对比较。论文把同一提示的全部比较放在同一个 batch 元素里，避免同一回答被多次独立更新导致过拟合。`,
          }),
          T`第二阶段的优化问题是 KL 正则的奖励最大化（第 0 章 0.6 已用五问读过它）：

$$\max_{\pi_\theta}\ \mathbb{E}_{x\sim\mathcal{D},\,y\sim\pi_\theta(y\mid x)}\big[r_\phi(x,y)\big]-\beta\,D_{\mathrm{KL}}\big[\pi_\theta(y\mid x)\,\|\,\pi_{\mathrm{ref}}(y\mid x)\big].$$

实现中常把 KL 并入奖励：$r(x,y)=r_\phi(x,y)-\beta\big(\log\pi_\theta(y\mid x)-\log\pi_{\mathrm{ref}}(y\mid x)\big)$，再用 PPO 优化；InstructGPT 是**逐 token** 加这个 KL 惩罚。这个目标有闭式最优解：`,
          DER({
            title: R`KL 正则目标的最优策略`,
            goal: R`固定 $x$，在所有分布 $\pi(\cdot\mid x)$ 上最大化 $\mathbb{E}_{y\sim\pi}[r(x,y)]-\beta\,D_{\mathrm{KL}}(\pi\,\|\,\pi_{\mathrm{ref}})$。`,
            steps: [
              [R`=-\beta\,\mathbb{E}_{y\sim\pi}\Big[\log\frac{\pi(y\mid x)}{\pi_{\mathrm{ref}}(y\mid x)}-\frac{1}{\beta}r(x,y)\Big]`, R`把两项合进同一个期望，提出 $-\beta$。`],
              [R`=-\beta\,\mathbb{E}_{y\sim\pi}\Big[\log\frac{\pi(y\mid x)}{\pi_{\mathrm{ref}}(y\mid x)\exp\big(r(x,y)/\beta\big)}\Big]`, R`$\frac1\beta r=\log e^{r/\beta}$，并进分母。`],
              [R`Z(x):=\sum_y\pi_{\mathrm{ref}}(y\mid x)\exp\big(r(x,y)/\beta\big),\qquad\pi^*(y\mid x):=\frac{1}{Z(x)}\pi_{\mathrm{ref}}(y\mid x)\exp\big(r(x,y)/\beta\big)`, R`分母还不是概率分布；除以[[配分函数|partition function]] $Z(x)$ 归一化。$Z$ 只依赖 $x$。`],
              [R`=-\beta\,\mathbb{E}_{y\sim\pi}\Big[\log\frac{\pi(y\mid x)}{\pi^*(y\mid x)}\Big]+\beta\log Z(x)=-\beta\,D_{\mathrm{KL}}\big(\pi\,\|\,\pi^*\big)+\beta\log Z(x)`, R`分母写成 $Z(x)\pi^*$，把 $\log Z$ 拆出来（它与 $y$ 无关）。`],
              [R`\pi^*(y\mid x)=\frac{1}{Z(x)}\,\pi_{\mathrm{ref}}(y\mid x)\exp\Big(\frac{1}{\beta}r(x,y)\Big)`, R`第二项与 $\pi$ 无关；KL $\ge0$ 且仅在 $\pi=\pi^*$ 时为 0 ⇒ 这就是唯一最优解（DPO 论文 Eq. 4）。`],
            ],
            end: R`读法：**最优策略 = 参考模型按 $\exp(r/\beta)$ 重新加权**。$\beta\to\infty$ 时 $\pi^*\to\pi_{\mathrm{ref}}$；$\beta\to0$ 时质量集中到奖励最高的回答。$Z(x)$ 要对所有可能的回答求和，无法计算——下一节 DPO 正是绕开它。`,
          }),
          NUM({
            k: '计算', q: R`某提示只有两个候选回答，$\pi_{\mathrm{ref}}=(0.5,0.5)$，奖励 $r=(1,0)$，$\beta=1$。最优策略给第一个回答的概率 $\pi^*(y_1\mid x)$ 是多少？`,
            a: 0.7311, tol: 0.002, e: R`$\pi^*\propto(0.5e^{1},\,0.5e^{0})$，归一化得 $e/(e+1)\approx0.7311$。注意它不是 1：KL 惩罚让策略不会把全部概率放到最优回答上。`,
          }),
          MC({
            k: '概念', q: R`在 $\pi^*\propto\pi_{\mathrm{ref}}\exp(r/\beta)$ 中，若某回答 $\pi_{\mathrm{ref}}(y\mid x)=0$，则：`,
            o: [R`无论奖励多高，$\pi^*(y\mid x)=0$`, R`当奖励足够高时 $\pi^*(y\mid x)>0$`, R`$\pi^*(y\mid x)=1/Z(x)$`, R`$Z(x)=0$`],
            a: 0, e: R`乘法重加权保留参考模型的支撑集：参考模型认为不可能的回答，KL 正则的最优策略也不会产生。这是“不偏离参考模型太远”的一个精确含义。`,
          }),
        ],
      },
      /* ------------------------------------------------------------ 8.9 */
      {
        id: '8.9', title: 'DPO：把 RL 变成分类', en: 'Direct Preference Optimization', min: 25, t: ['8e'],
        blocks: [
          T`思路：8.8 给出“奖励 → 最优策略”的映射。把它**反过来**，用策略表示奖励，再代入 Bradley–Terry 的偏好似然；配分函数 $Z(x)$ 会在奖励之差中消掉，于是不需要显式的奖励模型，也不需要 RL 采样。`,
          DER({
            title: R`DPO 损失`,
            goal: R`从 $\pi^*(y\mid x)=\frac{1}{Z(x)}\pi_{\mathrm{ref}}(y\mid x)\exp\big(r(x,y)/\beta\big)$ 出发。`,
            steps: [
              [R`r(x,y)=\beta\log\frac{\pi^*(y\mid x)}{\pi_{\mathrm{ref}}(y\mid x)}+\beta\log Z(x)`, R`两边取对数，解出 $r$（DPO 论文 Eq. 5）。`],
              [R`r(x,y_w)-r(x,y_l)=\beta\log\frac{\pi^*(y_w\mid x)}{\pi_{\mathrm{ref}}(y_w\mid x)}-\beta\log\frac{\pi^*(y_l\mid x)}{\pi_{\mathrm{ref}}(y_l\mid x)}`, R`同一个 $x$ 的两个回答相减：$\beta\log Z(x)$ **消掉**。`],
              [R`p^*(y_w\succ y_l\mid x)=\sigma\Big(\beta\log\frac{\pi^*(y_w\mid x)}{\pi_{\mathrm{ref}}(y_w\mid x)}-\beta\log\frac{\pi^*(y_l\mid x)}{\pi_{\mathrm{ref}}(y_l\mid x)}\Big)`, R`BT 模型只用到奖励之差。偏好概率现在完全由策略表示。`],
              [R`\mathcal{L}_{\mathrm{DPO}}(\pi_\theta;\pi_{\mathrm{ref}})=-\mathbb{E}_{(x,y_w,y_l)\sim\mathcal{D}}\Big[\log\sigma\Big(\beta\log\frac{\pi_\theta(y_w\mid x)}{\pi_{\mathrm{ref}}(y_w\mid x)}-\beta\log\frac{\pi_\theta(y_l\mid x)}{\pi_{\mathrm{ref}}(y_l\mid x)}\Big)\Big]`, R`把 $\pi^*$ 换成待学的 $\pi_\theta$，对偏好数据做最大似然（与奖励模型损失同构）。`],
            ],
            end: R`本质：DPO 用 $\hat r_\theta(x,y)=\beta\log\frac{\pi_\theta(y\mid x)}{\pi_{\mathrm{ref}}(y\mid x)}$ 作为奖励模型去拟合 BT 偏好；这个奖励模型对应的 KL 正则最优策略恰好就是 $\pi_\theta$ 本身。`,
          }),
          D(R`⟦L:\mathcal{L}_{\mathrm{DPO}}(\pi_\theta;\pi_{\mathrm{ref}})⟧ = -⟦E:\mathbb{E}_{(x,y_w,y_l)\sim\mathcal{D}}⟧\Big[\log\sigma\Big(⟦rw:\beta\log\frac{\pi_\theta(y_w\mid x)}{⟦ref:\pi_{\mathrm{ref}}(y_w\mid x)⟧}⟧-⟦rl:\beta\log\frac{\pi_\theta(y_l\mid x)}{\pi_{\mathrm{ref}}(y_l\mid x)}⟧\Big)\Big]`, {
            L: [R`DPO 损失`, R`标量，对 $\theta$ 最小化`, 'L D P O of pi theta given pi ref', R`分号后的 $\pi_{\mathrm{ref}}$ 是固定的参数，不被训练`],
            E: [R`对离线偏好数据取平均`, R`算子`, 'expectation over x, y w, y l from D', R`不从 $\pi_\theta$ 采样——这是与 PPO 式 RLHF 的根本区别`],
            rw: [R`赢家的隐式奖励 $\hat r_\theta(x,y_w)$`, R`标量`, 'beta log pi theta of y w given x over pi ref of y w given x', R`策略相对参考模型把 $y_w$ 的概率提高了多少（对数，乘 $\beta$）`],
            ref: [R`参考模型概率`, R`$(0,1]$，冻结`, 'pi ref of y w given x', R`训练前可一次性预计算`],
            rl: [R`输家的隐式奖励 $\hat r_\theta(x,y_l)$`, R`标量`, 'beta log pi theta of y l given x over pi ref of y l given x', R`损失希望它比赢家的小`],
          }, {
            say: 'L D P O equals minus the expectation over x, y w, y l from D of log sigma of beta log pi theta of y w given x over pi ref of y w given x, minus beta log pi theta of y l given x over pi ref of y l given x.',
            gist: R`$\log\pi_\theta(y\mid x)=\sum_{t}\log\pi_\theta(y_t\mid x,y_{<t})$：序列的对数概率是各 token 对数概率之和。训练一步只需四次前向（两个模型 × 两个回答）。`,
            cite: R`Rafailov et al., *Direct Preference Optimization: Your Language Model is Secretly a Reward Model*, NeurIPS 2023, Eq. (7)。`,
          }),
          T`DPO 损失的梯度（论文 §4）把“更新在做什么”写得很清楚：

$$\nabla_\theta\mathcal{L}_{\mathrm{DPO}}=-\beta\,\mathbb{E}_{(x,y_w,y_l)\sim\mathcal{D}}\Big[\underbrace{\sigma\big(\hat r_\theta(x,y_l)-\hat r_\theta(x,y_w)\big)}_{\text{隐式奖励排错时权重大}}\big(\underbrace{\nabla_\theta\log\pi_\theta(y_w\mid x)}_{\text{提高 }y_w}-\underbrace{\nabla_\theta\log\pi_\theta(y_l\mid x)}_{\text{降低 }y_l}\big)\Big].$$`,
          W('dpo-loss'),
          NUM({
            k: '计算', q: R`$\beta=0.1$。某对样本 $\log\frac{\pi_\theta(y_w\mid x)}{\pi_{\mathrm{ref}}(y_w\mid x)}=2$，$\log\frac{\pi_\theta(y_l\mid x)}{\pi_{\mathrm{ref}}(y_l\mid x)}=-3$。这一对的 DPO 损失是多少？`,
            a: 0.4741, tol: 0.002, e: R`括号内 $=0.1\times(2-(-3))=0.5$，$-\log\sigma(0.5)=\log(1+e^{-0.5})\approx0.4741$。`,
          }),
          MC({
            k: '概念', q: R`训练开始时 $\pi_\theta=\pi_{\mathrm{ref}}$。此时每一对的 DPO 损失是：`,
            o: [R`$\log 2$，与 $\beta$ 无关`, R`0`, R`$\beta\log2$`, R`取决于奖励模型的输出`],
            a: 0, e: R`两个对数比都为 0 ⇒ $-\log\sigma(0)=\log2\approx0.693$；梯度权重 $\sigma(0)=0.5$。DPO 训练日志里损失从 0.693 开始下降就是这个原因。`,
          }),
          MC({
            k: '读式', q: R`下面哪个式子与 DPO 括号内的量**恒等**？`,
            o: [R`$\beta\Big(\log\frac{\pi_\theta(y_w\mid x)}{\pi_\theta(y_l\mid x)}-\log\frac{\pi_{\mathrm{ref}}(y_w\mid x)}{\pi_{\mathrm{ref}}(y_l\mid x)}\Big)$`, R`$\beta\log\frac{\pi_\theta(y_w\mid x)}{\pi_\theta(y_l\mid x)}$`, R`$\beta\log\frac{\pi_\theta(y_w\mid x)-\pi_\theta(y_l\mid x)}{\pi_{\mathrm{ref}}(y_w\mid x)-\pi_{\mathrm{ref}}(y_l\mid x)}$`, R`$\log\frac{\pi_\theta(y_w\mid x)^\beta}{\pi_{\mathrm{ref}}(y_l\mid x)^\beta}$`],
            a: 0, e: R`对数差重新分组：策略的“赢/输”对数比，减去参考模型的同一对数比。去掉参考项的版本少了一个**随样本对变化**的量，不是常数，不等价。`,
          }),
          MS({
            k: '概念', q: R`选出 DPO 训练**需要**的东西。`,
            o: [R`偏好三元组 $(x,y_w,y_l)$`, R`冻结的参考模型 $\pi_{\mathrm{ref}}$ 在 $y_w,y_l$ 上的对数概率`, R`一个单独训练的奖励模型 $r_\phi$`, R`训练中从 $\pi_\theta$ 在线采样新回答`],
            a: [0, 1], e: R`DPO 是离线的分类式目标：只需偏好数据与两个模型的对数概率。奖励模型被策略本身“隐式”表示，不需要 RL 采样循环。`,
          }),
          MC({
            k: '概念', q: R`DPO 梯度中的权重 $\sigma\big(\hat r_\theta(x,y_l)-\hat r_\theta(x,y_w)\big)$ 在什么情况下接近 1？`,
            o: [R`当前隐式奖励把输家排得明显高于赢家（排错了）`, R`隐式奖励已正确且间隔很大`, R`两个回答一样长`, R`$\beta$ 很大且排序正确`],
            a: 0, e: R`$\sigma(u)\to1$ 需要 $u=\hat r_l-\hat r_w\gg0$，即排序错误。排序正确且间隔大时权重趋于 0——这些样本几乎不再贡献梯度。`,
          }),
        ],
      },
    ],
    checkpoint: [
      MC({
        t: ['8a'], k: '读式', q: R`下列哪一个**等于** ELBO $\mathcal{L}(\theta,\phi;x)$？`,
        o: [R`$\mathbb{E}_{q_\phi(z\mid x)}\big[\log p_\theta(x,z)-\log q_\phi(z\mid x)\big]$`, R`$\mathbb{E}_{q_\phi(z\mid x)}\big[\log p_\theta(x\mid z)\big]+D_{\mathrm{KL}}\big(q_\phi(z\mid x)\,\|\,p(z)\big)$`, R`$\log p_\theta(x)+D_{\mathrm{KL}}\big(q_\phi(z\mid x)\,\|\,p_\theta(z\mid x)\big)$`, R`$\mathbb{E}_{p(z)}\big[\log p_\theta(x\mid z)\big]$`],
        a: 0, e: R`这是 VAE 论文 Eq. (2) 的形式：联合对数密度减编码器对数密度的期望。第二项 KL 的符号错了；第三项应是减号；第四项只是 $q$ 取先验 $p(z)$ 时的特例（此时 KL 项为 0），一般不等于给定 $q_\phi$ 的 ELBO。`,
      }),
      NUM({
        t: ['8a'], k: '计算', q: R`单维 $q(z\mid x)=\mathcal{N}(2,1)$，先验 $\mathcal{N}(0,1)$。$D_{\mathrm{KL}}(q\,\|\,p)$ 是多少？`,
        a: 2, tol: 0.001, e: R`$\tfrac12(\mu^2+\sigma^2-1-\log\sigma^2)=\tfrac12(4+1-1-0)=2$。方差相同时 KL 就是 $\tfrac12\mu^2$。`,
      }),
      MC({
        t: ['8a'], k: '概念', q: R`对 $q_\phi(z\mid x)=\mathcal{N}(\mu_\phi(x),\mathrm{diag}\,\sigma^2_\phi(x))$，重参数化给出的梯度是：`,
        o: [R`$\nabla_\phi\mathbb{E}_{q_\phi}[f(z)]=\mathbb{E}_{\epsilon\sim\mathcal{N}(0,I)}\big[\nabla_\phi f(\mu_\phi(x)+\sigma_\phi(x)\odot\epsilon)\big]$`, R`$\nabla_\phi\mathbb{E}_{q_\phi}[f(z)]=\mathbb{E}_{q_\phi}[\nabla_\phi f(z)]$，$z$ 视为常数`, R`$\nabla_\phi\mathbb{E}_{q_\phi}[f(z)]=\mathbb{E}_{q_\phi}[f(z)]\,\nabla_\phi\mu_\phi(x)$`, R`$\nabla_\phi\mathbb{E}_{q_\phi}[f(z)]=0$，因为 $f$ 不含 $\phi$`],
        a: 0, e: R`采样分布换成与 $\phi$ 无关的 $\mathcal{N}(0,I)$，$\phi$ 只出现在 $f$ 的参数里，梯度可以移入期望。把 $z$ 当常数求导会得到 0——丢掉了 $\phi$ 通过采样产生的影响。`,
      }),
      NUM({
        t: ['8b'], k: '计算', q: R`一维，$\bar\alpha_t=0.64$，$x_0=1$，$\epsilon=1$。$x_t=\sqrt{\bar\alpha_t}x_0+\sqrt{1-\bar\alpha_t}\,\epsilon$ 是多少？`,
        a: 1.4, tol: 0.001, e: R`$0.8\times1+0.6\times1=1.4$。`,
      }),
      MC({
        t: ['8b'], k: '概念', q: R`数据每个坐标方差为 1，且与噪声独立。在前向过程中，$x_t$ 每个坐标的边缘方差是：`,
        o: [R`恒为 1`, R`$\bar\alpha_t$`, R`$1-\bar\alpha_t$`, R`$1+\bar\alpha_t$`],
        a: 0, e: R`$\mathrm{Var}(\sqrt{\bar\alpha_t}x_0+\sqrt{1-\bar\alpha_t}\epsilon)=\bar\alpha_t\cdot1+(1-\bar\alpha_t)\cdot1=1$。这就是“variance preserving”。`,
      }),
      MC({
        t: ['8b'], k: '读式', q: R`由训练好的噪声预测器得到的 score 估计是：`,
        o: [R`$s_\theta(x_t,t)=-\epsilon_\theta(x_t,t)/\sqrt{1-\bar\alpha_t}$`, R`$s_\theta(x_t,t)=\epsilon_\theta(x_t,t)/\sqrt{\bar\alpha_t}$`, R`$s_\theta(x_t,t)=-\sqrt{1-\bar\alpha_t}\,\epsilon_\theta(x_t,t)$`, R`$s_\theta(x_t,t)=\nabla_\theta\epsilon_\theta(x_t,t)$`],
        a: 0, e: R`由 $\nabla_{x_t}\log q(x_t\mid x_0)=-\epsilon/\sqrt{1-\bar\alpha_t}$，且最优 $\epsilon_\theta$ 是 $\mathbb{E}[\epsilon\mid x_t]$。score 是对**输入** $x_t$ 的梯度，不是对参数的梯度。`,
      }),
      MS({
        t: ['8b'], k: '读式', q: R`在采样步 $x_{t-1}=\frac{1}{\sqrt{\alpha_t}}\big(x_t-\frac{1-\alpha_t}{\sqrt{1-\bar\alpha_t}}\epsilon_\theta(x_t,t)\big)+\sigma_tz$ 中，选出所有正确项。`,
        o: [R`括号连同前面的系数就是 $\mu_\theta(x_t,t)$`, R`$z$ 是新抽的 $\mathcal{N}(0,I)$ 噪声，不是网络输出`, R`$1-\alpha_t=\beta_t$`, R`$\epsilon_\theta(x_t,t)$ 是对 $x_{t-1}$ 的直接预测`],
        a: [0, 1, 2], e: R`网络预测的是噪声 $\epsilon$，不是 $x_{t-1}$；均值由它经过固定的仿射变换得到，再加上方差 $\sigma_t^2$ 的新鲜噪声。`,
      }),
      NUM({
        t: ['8c'], k: '计算', q: R`$\gamma=0.9$，从 $t=0$ 起奖励为 $0,\,0,\,10$，随后回合结束。求 $G_0$。`,
        a: 8.1, tol: 0.001, e: R`$G_0=0+0.9\cdot0+0.81\cdot10=8.1$。`,
      }),
      MC({
        t: ['8c'], k: '概念', q: R`“减去基线 $b(s_t)$ 不改变策略梯度的期望”，依赖的核心恒等式是：`,
        o: [R`$\mathbb{E}_{a\sim\pi_\theta(\cdot\mid s)}\big[\nabla_\theta\log\pi_\theta(a\mid s)\big]=0$`, R`$\mathbb{E}_{a\sim\pi}[Q^\pi(s,a)]=0$`, R`$\nabla_\theta V^\pi(s)=0$`, R`$\log\pi_\theta(a\mid s)\le0$`],
        a: 0, e: R`$\sum_a\pi\nabla\log\pi=\sum_a\nabla\pi=\nabla\sum_a\pi=\nabla1=0$。乘上不依赖 $a$ 的 $b(s)$ 仍为 0。`,
      }),
      MS({
        t: ['8c'], k: '读式', q: R`下列哪些式子都等于 $\nabla_\theta J(\theta)$（$J$ 为期望回报，有限长回合、不折扣 $\gamma=1$，$\tau\sim\pi_\theta$）？`,
        o: [R`$\mathbb{E}_\tau\big[\sum_t\nabla_\theta\log\pi_\theta(a_t\mid s_t)\,R(\tau)\big]$`, R`$\mathbb{E}_\tau\big[\sum_t\nabla_\theta\log\pi_\theta(a_t\mid s_t)\,G_t\big]$`, R`$\mathbb{E}_\tau\big[\sum_t\nabla_\theta\log\pi_\theta(a_t\mid s_t)\,(G_t-V^\pi(s_t))\big]$`, R`$\mathbb{E}_\tau\big[\sum_t\nabla_\theta\log P(s_{t+1}\mid s_t,a_t)\,R(\tau)\big]$`],
        a: [0, 1, 2], e: R`前三个依次是 REINFORCE、因果截断（reward-to-go）、加状态基线——期望相同，方差递减。环境转移 $P$ 不含 $\theta$，对它求梯度为 0，最后一个式子恒为 0。`,
      }),
      NUM({
        t: ['8d'], k: '计算', q: R`$\epsilon=0.1$，$\hat A_t=1$，$r_t(\theta)=1.3$。$\min\big(r_t\hat A_t,\ \mathrm{clip}(r_t,1-\epsilon,1+\epsilon)\hat A_t\big)$ 是多少？`,
        a: 1.1, tol: 0.001, e: R`$\min(1.3,\,1.1)=1.1$：裁剪项更小，梯度为 0。`,
      }),
      MC({
        t: ['8d'], k: '概念', q: R`$\hat A_t<0$ 时，单项 $L^{\mathrm{CLIP}}_t$ 对 $r_t$ 的梯度在哪个区域为 0？`,
        o: [R`$r_t<1-\epsilon$`, R`$r_t>1+\epsilon$`, R`$1-\epsilon<r_t<1+\epsilon$`, R`任何地方都不为 0`],
        a: 0, e: R`负优势要降低动作概率；一旦 $r_t<1-\epsilon$（已降够），$\min$ 取到常数 $(1-\epsilon)\hat A_t$，不再有激励。反方向 $r_t>1+\epsilon$ 时取的是未裁剪项，梯度照常。`,
      }),
      MC({
        t: ['8d'], k: '读式', q: R`PPO 的自适应 KL 惩罚版本中，一轮更新后测得 $d=\hat{\mathbb{E}}_t[\mathrm{KL}]=3\,d_{\text{targ}}$。下一轮 $\beta$ 如何变化？`,
        o: [R`$\beta\leftarrow2\beta$`, R`$\beta\leftarrow\beta/2$`, R`不变`, R`$\beta\leftarrow3\beta$`],
        a: 0, e: R`规则：$d>1.5\,d_{\text{targ}}$ 时加倍 $\beta$（策略走太远，加大惩罚）；$d<d_{\text{targ}}/1.5$ 时减半。`,
      }),
      NUM({
        t: ['8e'], k: '计算', q: R`两个候选回答，$\pi_{\mathrm{ref}}=(0.5,0.5)$，奖励 $r=(0,\ \ln3)$，$\beta=1$。KL 正则最优策略给第二个回答的概率是多少？`,
        a: 0.75, tol: 0.001, e: R`$\pi^*\propto(0.5e^{0},\,0.5e^{\ln3})=(0.5,1.5)$，归一化得 $(0.25,0.75)$。`,
      }),
      NUM({
        t: ['8e'], k: '计算', q: R`$\beta=0.5$，$\log\frac{\pi_\theta(y_w\mid x)}{\pi_{\mathrm{ref}}(y_w\mid x)}=1$，$\log\frac{\pi_\theta(y_l\mid x)}{\pi_{\mathrm{ref}}(y_l\mid x)}=-1$。DPO 损失是多少？`,
        a: 0.3133, tol: 0.002, e: R`$\beta\Delta=0.5\times2=1$，$-\log\sigma(1)=\log(1+e^{-1})\approx0.3133$。`,
      }),
      MC({
        t: ['8e'], k: '概念', q: R`DPO 推导中，配分函数 $Z(x)$ 之所以能消掉，是因为：`,
        o: [R`Bradley–Terry 偏好只依赖同一 $x$ 下两个回答的奖励之差，而 $\beta\log Z(x)$ 对两者相同`, R`$Z(x)=1$`, R`$\pi_{\mathrm{ref}}$ 是均匀分布`, R`作者用蒙特卡洛估计了 $Z(x)$`],
        a: 0, e: R`$r=\beta\log\frac{\pi^*}{\pi_{\mathrm{ref}}}+\beta\log Z(x)$；两个回答相减，$\beta\log Z(x)$ 抵消。代价是：DPO（和 BT 模型一样）只能确定奖励到一个依赖 $x$ 的平移。`,
      }),
    ],
  });
})();
