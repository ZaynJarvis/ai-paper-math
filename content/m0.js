(function () {
  const { R, T, H, EQ, D, W, NOTE, TABLE, MC, MS, NUM, DER } = Course.h;

  Course.module({
    id: 'm0', n: 0, title: '读式方法', short: '读式方法', en: 'How to read a formula', hours: '1 h',
    targets: [
      { id: '0a', text: '先判断公式是哪种陈述：定义 $:=$、恒等式、优化问题、期望、界 $\\le$、近似 $\\approx$、正比 $\\propto$' },
      { id: '0b', text: '逐个符号说出类型与形状（标量 / $\\mathbb{R}^d$ 向量 / $n\\times d$ 矩阵 / 分布 / 集合 / 函数）' },
      { id: '0c', text: '分清自由指标与求和（哑）指标，说出结果依赖哪些量' },
      { id: '0d', text: '分清数据、随机变量、参数、超参数；说出期望“对谁取”、优化“对谁优化”' },
      { id: '0e', text: '按字体与修饰约定（粗体、花体、黑板体、帽子、星号、波浪）预判符号类别' },
    ],
    units: [
      {
        id: '0.1', title: '读式五问', en: 'Five questions before meaning', min: 15, t: ['0a', '0b'],
        blocks: [
          T`看公式头晕，几乎总是因为**同时**在解析语法、类型和含义。把它拆成固定顺序的五问，每一问只做一件事：

1. **骨架**：这是哪种陈述？找主关系符：$:=$ 定义，$=$ 恒等/方程，$\min/\max/\arg\min$ 优化，$\le$ 界，$\approx$ 近似，$\propto$ 正比（差一个归一化常数）。
2. **类型与形状**：每个符号是标量、向量、矩阵、分布、集合还是函数？形状是多少？
3. **指标**：哪些指标被 $\sum$、$\prod$、$\mathbb{E}$、$\max$ 消掉（哑指标），哪些留在结果里（自由指标）？
4. **随机性与优化变量**：谁是随机变量、谁是数据、谁是参数？期望对谁取、优化对谁做？
5. **含义**：现在才问“它在说什么”，并用一句中文复述。`,
          NOTE('key', R`前四问都是**机械**的，不需要懂概念就能做完。真正的理解在第 5 问，但它依赖前四问——这就是为什么“直接读懂”会晕。`),
          T`用一个你一定见过的式子演示。悬停（手机上点按）公式的每个部分：`,
          D(R`⟦L:\mathcal{L}(\theta)⟧ ⟦def::=⟧ ⟦avg:-\frac{1}{N}⟧ ⟦sum:\sum_{i=1}^{N}⟧ ⟦log:\log ⟦p:p_\theta(⟦y:y_i⟧ \mid ⟦x:x_i⟧)⟧⟧`, {
            L: [R`损失（loss），参数 $\theta$ 的函数`, R`标量 $\mathbb{R}$`, 'script L of theta', R`把整套参数映成一个数，训练就是让它变小`],
            def: [R`定义号`, '—', 'is defined as', R`左边是新名字，右边是它的定义；不是需要证明的结论`],
            avg: [R`取平均并取负`, R`标量`, 'minus one over N', R`$N$ 个样本取平均；负号把“最大化对数似然”变成“最小化损失”`],
            sum: [R`对样本求和`, R`$i$ 是哑指标`, 'sum over i from one to N', R`$i$ 被求和消掉，结果不依赖 $i$`],
            log: [R`对数似然（log-likelihood）`, R`标量，$\le 0$（离散 $y$ 时）`, 'log p theta of y i given x i', R`模型给正确答案的概率越高，它越接近 0`],
            p: [R`条件概率（模型输出）`, R`$[0,1]$ 中的数`, 'p theta of y i given x i', R`参数为 $\theta$ 的模型认为“给定 $x_i$，标签是 $y_i$”的概率`],
            y: [R`第 $i$ 个样本的标签`, R`离散类别 / token`, 'y sub i', R`数据，固定不动`],
            x: [R`第 $i$ 个样本的输入`, R`如 $\mathbb{R}^d$ 向量或 token 序列`, 'x sub i', R`数据，固定不动`],
          }, {
            say: 'L of theta is defined as minus one over N times the sum from i equals one to N of log p theta of y i given x i.',
            gist: R`五问答案：**定义**；结果是**标量**；$i$ 是**哑指标**；$x_i,y_i$ 是**数据**、$\theta$ 是**参数**；含义：**平均负对数似然**（NLL）。`,
          }),
          T`注意第 3 问的结论直接告诉你“$\mathcal{L}$ 只依赖 $\theta$（和数据集）”——左边写 $\mathcal{L}(\theta)$ 正是这个意思。**左边写出的参数列表就是自由变量清单**，这是检查自己有没有读错的最快方法。`,
          MC({
            k: '骨架', q: R`下式是哪种陈述？$$p(z\mid x) \propto p(x\mid z)\,p(z)$$`,
            o: [R`两边相等的恒等式`, R`作为 $z$ 的函数，左右只差一个不依赖 $z$ 的正常数因子`, R`定义了 $p(z\mid x)$`, R`近似关系，误差可忽略`],
            a: 1,
            e: R`$\propto$ 读作 “is proportional to”。这里省掉的常数是 $1/p(x)$——它不依赖 $z$，所以把右边对 $z$ 归一化就得到左边（贝叶斯公式）。看到 $\propto$ 要立刻问：**对哪个变量**成正比？`,
          }),
          MC({
            k: '骨架', q: R`$$\hat\theta = \arg\max_{\theta}\ \sum_{i=1}^{N}\log p_\theta(x_i)$$ 中 $\hat\theta$ 是什么？`,
            o: [R`对数似然的最大值（一个数）`, R`使对数似然最大的参数值`, R`对数似然对 $\theta$ 的梯度`, R`所有参数值的集合`],
            a: 1,
            e: R`$\arg\max$ 返回**取得最大值的位置**（参数），$\max$ 返回**最大值本身**。帽子 $\hat{\ }$ 通常表示“由数据估计出来的”。`,
          }),
          MC({
            k: '骨架', q: R`论文写 $$\mathrm{KL}(q\,\|\,p) \ge 0,$$ 作者在做什么？`,
            o: [R`定义 KL`, R`给出一个不等式性质（界），可能需要证明或引用`, R`给出近似`, R`给出优化目标`],
            a: 1,
            e: R`$\ge$/$\le$ 是**界**（bound）。读到界要问两件事：**何时取等**（这里：$q=p$ 时），以及**作者拿它做什么**（常见：把难算的量换成可优化的下界，如 ELBO）。`,
          }),
        ],
      },
      {
        id: '0.2', title: '类型与形状先行', en: 'Types and shapes first', min: 15, t: ['0b'],
        blocks: [
          T`形状是你的**类型检查器**。工程上你在 PyTorch 里早就这么做；读论文时缺的只是“把符号当变量声明来读”的习惯。规则只有几条：

- $x\in\mathbb{R}^d$：**列向量**（$d\times 1$）。$x^\top$ 是行向量（$1\times d$）。论文默认向量是列向量，除非另有说明。
- $W\in\mathbb{R}^{m\times n}$：$m$ 行 $n$ 列。$Wx$ 要求 $x\in\mathbb{R}^n$，结果在 $\mathbb{R}^m$。
- 矩阵乘法 $(a\times b)(b\times c)=(a\times c)$：**内侧维度相消，外侧维度留下**。
- 内积 $x^\top y$ 是标量；外积 $x y^\top$ 是矩阵。
- $f:\mathbb{R}^n\to\mathbb{R}^m$ 声明了函数的输入与输出类型。`,
          D(R`⟦h:h⟧ = ⟦act:\sigma(⟦Wx:⟦W:W⟧⟦x:x⟧⟧ + ⟦b:b⟧)⟧`, {
            h: [R`隐藏层输出`, R`$\mathbb{R}^{m}$`, 'h', R`$m$ 维特征`],
            act: [R`逐元素激活`, R`$\mathbb{R}^m\to\mathbb{R}^m$`, 'sigma of W x plus b', R`$\sigma$ 作用在向量上时，默认**逐元素**（elementwise）`],
            Wx: [R`线性变换`, R`$(m\times n)(n\times 1)=m\times 1$`, 'W x', R`把 $n$ 维输入映到 $m$ 维`],
            W: [R`权重矩阵`, R`$\mathbb{R}^{m\times n}$`, 'W', R`参数`],
            x: [R`输入`, R`$\mathbb{R}^{n}$`, 'x', R`列向量`],
            b: [R`偏置`, R`$\mathbb{R}^{m}$`, 'b', R`必须与 $Wx$ 同形状才能相加`],
          }, { say: 'h equals sigma of W x plus b.', gist: R`先把每个符号的形状写在旁边，再读意思。形状对不上，往往说明你误解了符号（或者论文用的是行向量约定）。` }),
          NOTE('trap', R`**行向量约定**：很多 Transformer 论文把 $n$ 个 token 堆成 $X\in\mathbb{R}^{n\times d}$（每行一个 token），于是写 $XW$ 而不是 $Wx$。两种约定互为转置：$(Wx)^\top = x^\top W^\top$。看到 $XW_Q$ 就知道是行约定，$W\in\mathbb{R}^{d\times d_k}$。`),
          MC({
            k: '形状', q: R`$X\in\mathbb{R}^{n\times d}$，$W\in\mathbb{R}^{d\times k}$。$XW$ 的形状？`,
            o: [R`$n\times k$`, R`$d\times d$`, R`$k\times n$`, R`未定义`],
            a: 0, e: R`$(n\times d)(d\times k)$：内侧 $d$ 相消，得 $n\times k$。每一行（一个 token）被映到 $k$ 维。`,
          }),
          MC({
            k: '形状', q: R`$x,y\in\mathbb{R}^d$。下列哪一个是 $d\times d$ 矩阵？`,
            o: [R`$x^\top y$`, R`$x y^\top$`, R`$\|x-y\|_2$`, R`$x\odot y$`],
            a: 1, e: R`$x y^\top$：$(d\times1)(1\times d)=d\times d$，外积（outer product）。$x^\top y$ 是标量，$\|\cdot\|$ 是标量，$x\odot y$ 是逐元素乘，仍是 $\mathbb{R}^d$。`,
          }),
          MC({
            k: '形状', q: R`$f:\mathbb{R}^{n}\to\mathbb{R}$。它的梯度 $\nabla f(x)$ 是什么形状？`,
            o: [R`标量`, R`$\mathbb{R}^n$ 向量`, R`$n\times n$ 矩阵`, R`$1\times 1$`],
            a: 1, e: R`标量函数对 $n$ 维输入的梯度与输入同形状：$\nabla f(x)\in\mathbb{R}^n$。（二阶导 Hessian 才是 $n\times n$。）第 3 章会系统讲。`,
          }),
        ],
      },
      {
        id: '0.3', title: '指标：谁被消掉，谁留下', en: 'Free vs. bound indices', min: 15, t: ['0c'],
        blocks: [
          T`$\sum_j$、$\prod_j$、$\max_j$、$\mathbb{E}_z$、$\int\cdot\,dz$ 都会**绑定**一个变量：它只在算子内部有意义，可以随意改名（$\sum_j a_j=\sum_k a_k$），称为[[哑指标|dummy / bound index]]。没被绑定的指标是[[自由指标|free index]]，结果依赖它。`,
          D(R`⟦hi:h_{⟦i:i⟧}⟧ = ⟦sum:\sum_{⟦j:j⟧=1}^{n}⟧ ⟦Wij:W_{ij}⟧\, ⟦xj:x_j⟧`, {
            hi: [R`输出的第 $i$ 个分量`, R`标量；全体 $h\in\mathbb{R}^m$`, 'h sub i', R`左边出现 $i$，所以这是“对每个 $i$”成立的 $m$ 个等式`],
            i: [R`自由指标`, R`$i\in\{1,\dots,m\}$`, 'i', R`左右两边都必须出现（且只能出现一次未被求和）`],
            sum: [R`对 $j$ 求和`, R`绑定 $j$`, 'sum over j from one to n', R`$j$ 在结果里消失`],
            j: [R`哑指标`, R`$j\in\{1,\dots,n\}$`, 'j', R`改名成 $k$ 意思不变`],
            Wij: [R`矩阵第 $i$ 行第 $j$ 列元素`, R`标量`, 'W i j', R`第一个下标是行，第二个是列`],
            xj: [R`输入的第 $j$ 个分量`, R`标量`, 'x sub j', '—'],
          }, { say: 'h i equals the sum over j of W i j times x j.', gist: R`这就是 $h=Wx$ 的分量形式。**检查规则：等号两边的自由指标集合必须相同**——左边 $\{i\}$，右边 $W_{ij}x_j$ 求和后也只剩 $\{i\}$。` }),
          NOTE('paper', R`物理与部分 ML 论文使用[[爱因斯坦求和约定|Einstein summation]]：**重复出现的指标默认求和**，$\sum$ 被省掉，即 $h_i = W_{ij}x_j$。这正是 {{torch.einsum('ij,j->i', W, x)}} 的来源。看到式子里重复指标却没有 $\sum$，先想到这个约定。`),
          MC({
            k: '指标', q: R`$$s = \sum_{i=1}^{n}\sum_{j=1}^{n} x_i A_{ij} x_j$$ 的结果是什么？`,
            o: [R`$n$ 维向量，依赖 $i$`, R`$n\times n$ 矩阵`, R`标量 $x^\top A x$`, R`依赖 $j$ 的标量`],
            a: 2, e: R`$i,j$ 都被求和绑定，没有自由指标 ⇒ 标量。这就是二次型 $x^\top A x$。`,
          }),
          MC({
            k: '指标', q: R`下面哪个式子**指标不一致**（一定写错了）？`,
            o: [R`$C_{ik} = \sum_j A_{ij}B_{jk}$`, R`$y_i = \sum_j A_{ij}x_j + b_i$`, R`$z_i = \sum_j A_{ij}x_j + b_j$`, R`$s = \sum_i a_i b_i$`],
            a: 2, e: R`$z_i=\sum_j A_{ij}x_j + b_j$ 中，$b_j$ 的 $j$ 在 $\sum$ 外部——它不是被求和的那个 $j$，而是一个没有定义的自由指标；右边自由指标为 $\{i,j\}$，左边只有 $\{i\}$。`,
          }),
          MC({
            k: '指标', q: R`$$\mathrm{softmax}(z)_i = \frac{e^{z_i}}{\sum_{j} e^{z_j}}$$ 分母依赖 $i$ 吗？`,
            o: [R`依赖，因为整个式子是第 $i$ 个分量`, R`不依赖：$j$ 被求和，分母对所有 $i$ 相同`, R`只在 $i=j$ 时依赖`],
            a: 1, e: R`分母是对 $j$ 的和，是一个对所有分量共用的归一化常数 $Z$。所以 softmax 的输出各分量之比只取决于 $z_i - z_k$：$\frac{p_i}{p_k}=e^{z_i-z_k}$。`,
          }),
        ],
      },
      {
        id: '0.4', title: '随机变量、数据、参数', en: 'Random variables vs. parameters', min: 15, t: ['0d'],
        blocks: [
          T`ML 公式里的量分四种，读式时给每个符号贴上标签：

- [[数据|data]]：给定、固定，如训练集中的 $x_i$。
- [[随机变量|random variable]]：在 $\mathbb{E}$、$\Pr$、$\sim$ 中出现，会被期望**积分掉**。
- [[参数|parameters]]：被优化的量，通常是 $\theta,\phi,W$，常写在下标 $p_\theta$ 或分号后 $p(x;\theta)$。
- [[超参数|hyperparameters]]：人为设定的常数，如 $\beta,\lambda,\eta,\tau,\epsilon$。

**期望的下标说明对谁积分**：$\mathbb{E}_{z\sim q}[f(z)]=\int q(z)f(z)\,dz$。积分后 $z$ 消失——它和 $\sum_j$ 的 $j$ 一样是哑变量。`,
          D(R`⟦E:\mathbb{E}_{⟦z:z⟧\sim ⟦q:q_{⟦phi:\phi⟧}(z\mid ⟦x:x⟧)⟧}⟧\big[\,⟦lp:\log p_{⟦th:\theta⟧}(x\mid z)⟧\,\big]`, {
            E: [R`对 $z$ 取期望`, R`算子；结果是标量`, 'the expectation over z drawn from q phi of z given x', R`$z$ 在这里被积分掉，结果只依赖 $x,\phi,\theta$`],
            z: [R`随机变量（隐变量）`, R`如 $\mathbb{R}^k$`, 'z', R`哑变量，结果中不出现`],
            q: [R`采样分布`, R`$z$ 上的条件分布`, 'q phi of z given x', R`期望按它加权；它依赖参数 $\phi$，这会让求梯度变麻烦（第 4、8 章：重参数化）`],
            phi: [R`参数（编码器）`, R`向量`, 'phi', R`被优化`],
            x: [R`数据`, R`一个样本`, 'x', R`固定的观测值`],
            lp: [R`被平均的量：对数似然`, R`标量（$z$ 的函数）`, 'log p theta of x given z', R`对每个 $z$ 算一个数，再按 $q$ 加权平均`],
            th: [R`参数（解码器）`, R`向量`, 'theta', R`被优化`],
          }, { say: 'The expectation, over z drawn from q phi of z given x, of log p theta of x given z.', gist: R`这是 VAE 的“重建项”。不必懂 VAE 也能读出：**结果是 $x$、$\phi$、$\theta$ 的函数，不是 $z$ 的函数**。` }),
          NOTE('trap', R`$\mathbb{E}$ 的下标有多种写法，含义相同：$\mathbb{E}_{z\sim q}[\cdot]$、$\mathbb{E}_{q(z)}[\cdot]$、$\mathbb{E}_q[\cdot]$、$\mathbb{E}[\cdot]$（省略时要从上下文推断对谁取）。有时下标只写变量 $\mathbb{E}_z$，分布靠上下文。`),
          MC({
            k: '随机性', q: R`$$J(\theta)=\mathbb{E}_{x\sim\mathcal{D}}\,\mathbb{E}_{y\sim\pi_\theta(\cdot\mid x)}\big[r(x,y)\big]$$ 中 $J$ 依赖哪些量？`,
            o: [R`$x$ 和 $y$`, R`只有 $\theta$（以及固定的 $\mathcal{D}$ 与 $r$）`, R`$\theta$ 和 $y$`, R`$x$、$y$、$\theta$`],
            a: 1, e: R`$x$ 和 $y$ 都在期望里被积分掉。$\pi_\theta(\cdot\mid x)$ 中的 $\cdot$ 是“这里放被采样的变量”的占位符。这是 RL 目标：采样回答的平均奖励。`,
          }),
          MS({
            k: '标签', q: R`在 $$\min_{\theta}\ \frac{1}{N}\sum_{i=1}^{N}\big(f_\theta(x_i)-y_i\big)^2 + \lambda\|\theta\|_2^2$$ 中，选出所有**被优化的量**。`,
            o: [R`$\theta$`, R`$x_i, y_i$`, R`$\lambda$`, R`$N$`],
            a: [0], e: R`只有 $\min$ 下标里的 $\theta$ 被优化。$x_i,y_i$ 是数据；$\lambda$ 是超参数（正则强度）；$N$ 是样本数。`,
          }),
          MC({
            k: '随机性', q: R`$p(x;\theta)$ 和 $p(x\mid\theta)$ 的区别？`,
            o: [R`前者 $\theta$ 是普通参数；后者暗示 $\theta$ 也被当作随机变量（贝叶斯视角）`, R`完全无区别，纯排版偏好`, R`前者是联合分布`, R`后者表示 $x$ 是参数`],
            a: 0, e: R`分号 $;$ 表示“由……参数化”，竖线 $\mid$ 表示“条件于随机变量”。频率学派论文常用 $p(x;\theta)$ 或 $p_\theta(x)$；贝叶斯论文写 $p(x\mid\theta)$，因为 $\theta$ 有先验 $p(\theta)$。实际很多论文混用，不必过度解读。`,
          }),
        ],
      },
      {
        id: '0.5', title: '字体与修饰约定', en: 'Typographic conventions', min: 10, t: ['0e'],
        blocks: [
          T`论文的字体本身就是类型标注。下表是**常见**约定——不是强制，作者会在 Notation 段声明，但默认按此猜。`,
          TABLE(['写法', '通常表示', '例'], [
            [R`小写斜体 $x$`, '标量（或不区分时的向量）', R`$x,\ \lambda,\ t$`],
            [R`小写粗体 $\mathbf{x}$`, '向量', R`$\mathbf{x}\in\mathbb{R}^d$`],
            [R`大写粗体/大写 $\mathbf{W}, W$`, '矩阵', R`$W_Q,\ \mathbf{X}$`],
            [R`花体 $\mathcal{D},\mathcal{L},\mathcal{N}$`, '集合、数据集、损失、分布族', R`$\mathcal{N}(\mu,\sigma^2)$`],
            [R`黑板粗体 $\mathbb{R},\mathbb{E},\mathbb{P}$`, '数集、期望、概率', R`$\mathbb{R}^{n\times d}$`],
            [R`帽子 $\hat\theta,\hat y$`, '估计值 / 预测值', R`$\hat y = f_\theta(x)$`],
            [R`星号 $\theta^*,\pi^*$`, '最优解', R`$\theta^*=\arg\min_\theta\mathcal{L}$`],
            [R`波浪 $\tilde x$`, '扰动/加噪/近似/提议的版本', R`$\tilde x = x+\epsilon$`],
            [R`横线 $\bar x$`, '均值，或复共轭', R`$\bar x=\frac1n\sum x_i$`],
            [R`上标 $x^{(i)}$`, '第 $i$ 个样本（括号区分于幂）', R`$x^{(i)}$ vs $x^2$`],
            [R`下标 $x_t, x_{<t}$`, '时间步 / 分量 / 前缀', R`$p(x_t\mid x_{<t})$`],
          ]),
          NOTE('trap', R`$x^2$ 是平方，$x^{(2)}$ 是第 2 个样本，$x_2$ 是第 2 个分量或第 2 步，$x^{2}_{t}$ 可能是“第 $t$ 步的平方”。上标不带括号时，先默认是幂。`),
          MC({
            k: '约定', q: R`一篇论文写 $\tilde{y}\sim q(\tilde y\mid y)$，$\tilde y$ 最可能是什么？`,
            o: [R`真实标签的估计值`, R`由 $y$ 经某种扰动/采样得到的版本（如加噪、标签平滑后的样本）`, R`最优标签`, R`$y$ 的均值`],
            a: 1, e: R`波浪号常表示“加噪 / 扰动 / 代理”的版本，并且这里还明确写了它从 $q(\cdot\mid y)$ 采样。帽子才是估计值，星号是最优。`,
          }),
          MC({
            k: '约定', q: R`$\mathcal{N}(x;\mu,\Sigma)$ 中的 $\mathcal{N}$ 是什么？`,
            o: [R`自然数集`, R`正态（高斯）分布的密度，在点 $x$ 处求值`, R`样本数`, R`一个神经网络`],
            a: 1, e: R`花体 $\mathcal{N}$ 是高斯分布族；$\mathcal{N}(x;\mu,\Sigma)$ 表示均值 $\mu$、协方差 $\Sigma$ 的高斯在 $x$ 处的密度值。自然数集是黑板体 $\mathbb{N}$。`,
          }),
        ],
      },
      {
        id: '0.6', title: '实战：一个没学过的公式', en: 'Walkthrough on an unfamiliar formula', min: 15, t: ['0a', '0b', '0c', '0d'],
        blocks: [
          T`下面是 RLHF 的标准目标（DPO 论文 Eq. 3 的形式）。你可能还没学过 RLHF——正好用来证明五问不依赖背景知识。先自己做五问，再悬停核对。`,
          D(R`⟦max:\max_{⟦pi:\pi_\theta⟧}⟧\ ⟦E:\mathbb{E}_{⟦x:x\sim\mathcal{D}⟧,\ ⟦y:y\sim\pi_\theta(y\mid x)⟧}⟧\big[⟦r:r_\phi(x,y)⟧\big] ⟦minus:-⟧ ⟦beta:\beta⟧\,⟦kl:\mathbb{D}_{\mathrm{KL}}\big[\pi_\theta(y\mid x)\,\|\,⟦ref:\pi_{\mathrm{ref}}(y\mid x)⟧\big]⟧`, {
            max: [R`优化：对策略最大化`, R`骨架 = 优化问题`, 'maximize over pi theta', R`被优化的是策略 $\pi_\theta$（实际就是参数 $\theta$）`],
            pi: [R`策略（policy）`, R`给定 $x$ 时 $y$ 上的分布`, 'pi theta', R`这里就是语言模型：给提示 $x$，生成回答 $y$`],
            E: [R`对 $x,y$ 取期望`, R`算子`, 'expectation over x from D and y from pi theta', R`$x,y$ 被积分掉`],
            x: [R`提示，从数据集采样`, R`随机变量`, 'x drawn from D', R`$\mathcal{D}$ 是提示的数据集/分布`],
            y: [R`回答，从当前策略采样`, R`随机变量`, 'y drawn from pi theta of y given x', R`采样分布依赖被优化参数——求梯度需要特殊技巧（第 8 章）`],
            r: [R`奖励模型的打分`, R`标量`, 'r phi of x y', R`$\phi$ 是奖励模型参数，此处**固定**（不在 max 下标里）`],
            minus: [R`减号：惩罚项`, '—', 'minus', R`目标 = 奖励 − 惩罚`],
            beta: [R`超参数`, R`标量 $>0$`, 'beta', R`惩罚强度：越大越贴近参考模型`],
            kl: [R`KL 散度`, R`标量 $\ge 0$`, 'K L divergence between pi theta and pi ref', R`衡量新策略偏离参考策略多远（第 5 章）`],
            ref: [R`参考策略`, R`固定分布`, 'pi ref', R`通常是 SFT 后的模型，冻结`],
          }, {
            say: 'Maximize over pi theta the expected reward r phi of x y, with x from D and y from pi theta, minus beta times the KL divergence between pi theta and pi ref.',
            gist: R`五问：**优化问题**；目标是**标量**；$x,y$ 是**被积掉的随机变量**；只有 $\theta$ 被优化，$\phi$、$\pi_{\mathrm{ref}}$、$\beta$ 固定；含义：**在不偏离参考模型太远的前提下最大化奖励**。`,
            cite: R`Rafailov et al., *Direct Preference Optimization*, NeurIPS 2023, Eq. (3)。KL 项里的 $\mathbb{E}_x$ 被作者省略在外层期望里。`,
          }),
          MC({
            k: '综合', q: R`上式中，如果把 $\beta$ 调大，最优策略会怎样？`,
            o: [R`更激进地追求奖励`, R`更接近 $\pi_{\mathrm{ref}}$`, R`与 $\beta$ 无关`, R`奖励模型 $r_\phi$ 会改变`],
            a: 1, e: R`$\beta$ 乘在被减去的 KL 上；KL 越大越受罚。$\beta\uparrow$ ⇒ 偏离参考模型代价更高 ⇒ 最优策略更接近 $\pi_{\mathrm{ref}}$。`,
          }),
          MC({
            k: '综合', q: R`下式中哪个量是**随机变量**？ $$\mathcal{L}_{\text{simple}}(\theta)=\mathbb{E}_{t,\,x_0,\,\epsilon}\Big[\big\|\epsilon-\epsilon_\theta\big(\sqrt{\bar\alpha_t}\,x_0+\sqrt{1-\bar\alpha_t}\,\epsilon,\ t\big)\big\|^2\Big]$$`,
            o: [R`只有 $\epsilon$`, R`$t$、$x_0$、$\epsilon$ 都是`, R`$\theta$`, R`$\bar\alpha_t$`],
            a: 1, e: R`期望下标列出了 $t, x_0, \epsilon$，三者都被积分掉；$\mathcal{L}$ 只依赖 $\theta$（左边写了）。$\bar\alpha_t$ 是由 $t$ 决定的预设常数（噪声日程）。这是 DDPM 的训练目标，第 8 章拆解。`,
          }),
          NOTE('key', R`以后每章的拆解公式都按这五问组织。读论文时卡住，回到第 1 问重来：**主关系符是什么？左边列了哪些自由变量？**`),
        ],
      },
    ],
    checkpoint: [
      MC({ t: ['0a'], k: '骨架', q: R`$$\mathrm{ELBO}(x) := \mathbb{E}_{q(z\mid x)}[\log p(x,z)-\log q(z\mid x)] \le \log p(x)$$ 这一行包含哪两种陈述？`, o: [R`定义 + 不等式（界）`, R`优化 + 近似`, R`恒等式 + 正比`, R`定义 + 近似`], a: 0, e: R`$:=$ 定义了 ELBO，$\le$ 断言它是 $\log p(x)$ 的下界。` }),
      MC({ t: ['0a'], k: '骨架', q: R`$$\pi(a\mid s)\propto \exp\big(Q(s,a)/\tau\big)$$ 省略的归一化常数依赖什么？`, o: [R`$a$`, R`$s$（和 $\tau$），不依赖 $a$`, R`什么都不依赖`, R`$Q$ 的参数`], a: 1, e: R`对 $a$ 归一化：$Z(s)=\sum_{a'}\exp(Q(s,a')/\tau)$，$a'$ 是哑变量，所以 $Z$ 依赖 $s$ 和 $\tau$，不依赖 $a$。` }),
      MC({ t: ['0b'], k: '形状', q: R`$Q\in\mathbb{R}^{n\times d}$，$K\in\mathbb{R}^{m\times d}$。$QK^\top$ 的形状？`, o: [R`$n\times m$`, R`$d\times d$`, R`$m\times n$`, R`$n\times d$`], a: 0, e: R`$(n\times d)(d\times m)=n\times m$：每个 query 与每个 key 一个分数。` }),
      MC({ t: ['0b'], k: '形状', q: R`$\theta\in\mathbb{R}^p$，$\mathcal{L}:\mathbb{R}^p\to\mathbb{R}$。更新 $\theta \leftarrow \theta-\eta\nabla_\theta\mathcal{L}$ 中，$\eta$ 的类型？`, o: [R`标量`, R`$\mathbb{R}^p$`, R`$p\times p$ 矩阵`, R`分布`], a: 0, e: R`$\eta$ 是学习率（标量超参数）。若是 $p\times p$ 矩阵就成了预条件（preconditioning），论文会明确写出。` }),
      MC({ t: ['0c'], k: '指标', q: R`$$a_{ij}=\frac{\exp(s_{ij})}{\sum_{k=1}^{m}\exp(s_{ik})}$$ 对哪个指标归一化（哪个方向的和为 1）？`, o: [R`对 $j$：每行 $\sum_j a_{ij}=1$`, R`对 $i$：每列和为 1`, R`对 $k$：结果依赖 $k$`, R`对整个矩阵：所有元素和为 1`], a: 0, e: R`分母对 $k$ 求和、$k$ 取代的是第二个下标的位置 ⇒ 每个固定的 $i$（行）在 $j$ 上归一化。这就是注意力矩阵的“按行 softmax”。` }),
      MC({ t: ['0c'], k: '指标', q: R`$$y_t=\sum_{s\le t}\alpha_{ts}\,v_s$$ 中 $y_t$ 依赖哪些 $v$？`, o: [R`所有 $v_s$`, R`只有 $v_t$`, R`$v_1,\dots,v_t$`, R`$v_t,\dots,v_T$`], a: 2, e: R`求和范围 $s\le t$：只看过去和当前。这就是因果（causal）注意力的指标写法。` }),
      MC({ t: ['0d'], k: '随机性', q: R`$$\nabla_\theta\,\mathbb{E}_{x\sim p_{\text{data}}}[\ell(\theta;x)]$$ 中，为什么可以把 $\nabla_\theta$ 移进期望里？`, o: [R`因为采样分布 $p_{\text{data}}$ 不依赖 $\theta$`, R`因为 $\ell$ 是凸的`, R`因为 $x$ 是离散的`, R`永远不能移`], a: 0, e: R`期望的权重 $p_{\text{data}}(x)$ 与 $\theta$ 无关，求导与积分可交换（在常规正则条件下）。若采样分布依赖 $\theta$（如 $\mathbb{E}_{y\sim\pi_\theta}$），就需要 log-derivative trick 或重参数化。` }),
      MS({ t: ['0d'], k: '标签', q: R`$$\mathcal{L}(\theta)=-\mathbb{E}_{(x,y)\sim\mathcal{D}}\Big[\log\frac{\exp(f_\theta(x)^\top g(y)/\tau)}{\sum_{y'\in\mathcal{B}}\exp(f_\theta(x)^\top g(y')/\tau)}\Big]$$ 选出所有**在 $\mathcal{L}$ 中被积分或求和消掉**的量。`, o: [R`$x$`, R`$y$`, R`$y'$`, R`$\tau$`, R`$\theta$`], a: [0, 1, 2], e: R`$x,y$ 被期望积掉，$y'$ 被分母求和消掉；$\tau$ 是超参数（温度），$\theta$ 是自由变量（左边写了）。这是对比损失 InfoNCE 的形式，第 7 章拆解。` }),
      MC({ t: ['0e'], k: '约定', q: R`$\theta^\star$ 与 $\hat\theta$ 的通常区别？`, o: [R`$\theta^\star$：理论最优/真值；$\hat\theta$：由有限数据得到的估计`, R`二者相同`, R`$\hat\theta$ 是最优，$\theta^\star$ 是估计`, R`$\theta^\star$ 是复共轭`], a: 0, e: R`星号 = 最优（或真实参数），帽子 = 估计。论文中“$\hat\theta\to\theta^\star$”讲的就是一致性。注意：复共轭在物理/信号处理中也用 $z^*$，在 RoPE 等复数推导里要看上下文。` }),
      MC({ t: ['0e'], k: '约定', q: R`一篇论文同时出现 $\mathbf{x}_t$ 和 $x^{(i)}$。最合理的读法？`, o: [R`$\mathbf{x}_t$：第 $t$ 步（时间）的向量；$x^{(i)}$：第 $i$ 个样本`, R`两者都是幂`, R`$x^{(i)}$ 是 $x$ 的 $i$ 次方`, R`$\mathbf{x}_t$ 是 $\mathbf{x}$ 的第 $t$ 个标量分量`], a: 0, e: R`粗体 + 下标 $t$ 通常是序列/时间步的向量（粗体说明它本身是向量，不是分量）；带括号的上标是样本编号。` }),
    ],
  });
})();
