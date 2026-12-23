(function () {
  const { R, T, H, EQ, D, W, NOTE, TABLE, MC, MS, NUM, DER, CITE } = Course.h;

  Course.module({
    id: 'm7', n: 7, title: 'LLM 中的数学', short: 'LLM 数学', en: 'The math of large language models', hours: '7 h',
    targets: [
      { id: '7a', text: 'Token 与嵌入：词表 $V$、嵌入矩阵 $E\\in\\mathbb{R}^{|V|\\times d}$，查表 = one-hot 乘矩阵；输出 logits $z=hW_U$ 与权重共享' },
      { id: '7b', text: '自回归分解 $p(x)=\\prod_t p(x_t\\mid x_{<t})$、LM 目标（平均 token NLL）、teacher forcing、困惑度' },
      { id: '7c', text: 'softmax、温度 $T$、top-$k$、top-$p$ 的公式与作用；logit 平移不变性；logits 上的交叉熵梯度 $p-y$' },
      { id: '7d', text: '缩放点积注意力与多头：每个张量的形状、为何除以 $\\sqrt{d_k}$、因果 mask、$O(n^2d)$ 复杂度' },
      { id: '7e', text: '位置编码：正弦 PE 公式；RoPE（二维旋转 / 复数乘法），推出 $q_m^\\top k_n$ 只依赖 $m-n$' },
      { id: '7f', text: '残差流、LayerNorm 与 RMSNorm 公式、FFN；参数量 $\\approx 12Ld^2+|V|d$ 与训练算力 $\\approx 6ND$' },
      { id: '7g', text: 'LoRA（$W_0+\\frac{\\alpha}{r}BA$，$B=0$ 初始化）、量化（scale / zero-point）、蒸馏（温度化 KL 与 $T^2$）' },
      { id: '7h', text: 'InfoNCE（批内负样本、$\\tau$、即 $N$ 类交叉熵、$\\log N$ 界）、嵌入检索（点积 / 余弦 / L2 的关系，MIPS、ANN）、校准（ECE、温度缩放）' },
    ],
    units: [
      /* ------------------------------------------------------------------ */
      {
        id: '7.1', title: 'Token、嵌入与输出 logits', en: 'Tokens, embeddings, logits', min: 20, t: ['7a'],
        blocks: [
          T`[[分词器|tokenizer]]把文本变成 id 序列 $x_1,\dots,x_T$，每个 $x_t\in\{1,\dots,|V|\}$，$V$ 是[[词表|vocabulary]]。本章统一用**行约定**：一个序列的隐状态堆成 $H\in\mathbb{R}^{T\times d}$，每行一个 token（与 Transformer 论文一致）。

[[嵌入矩阵|embedding matrix]] $E\in\mathbb{R}^{|V|\times d}$ 的第 $v$ 行 $e_v$ 就是 token $v$ 的向量。“查表”在数学上是 one-hot 行向量乘矩阵：`,
          D(R`⟦H:H^{(0)}⟧ = ⟦O:O⟧\,⟦E:E⟧ ⟦P:+\,P⟧`, {
            H: [R`第 0 层隐状态（残差流起点）`, R`$\mathbb{R}^{T\times d}$`, 'H zero', R`第 $t$ 行是第 $t$ 个 token 的初始表示`],
            O: [R`one-hot 矩阵`, R`$\{0,1\}^{T\times |V|}$，每行恰一个 1`, 'O', R`第 $t$ 行在第 $x_t$ 列为 1`],
            E: [R`嵌入矩阵（参数）`, R`$\mathbb{R}^{|V|\times d}$`, 'E', R`$OE$ 的第 $t$ 行 = $E$ 的第 $x_t$ 行 $e_{x_t}$`],
            P: [R`位置嵌入`, R`$\mathbb{R}^{T\times d}$`, 'plus P', R`GPT-2 式可学习位置向量，逐行相加；RoPE 类模型没有这一项（见 7.7）`],
          }, { say: 'H zero equals O times E, plus P.', gist: R`$OE$ 只是**定义**查表；实现里是按 id 取行（gather），代价 $O(Td)$，而真乘 one-hot 要 $O(T|V|d)$。` }),
          T`最后一层（再过一个 norm）得到 $h_t\in\mathbb{R}^{1\times d}$，乘[[反嵌入矩阵|unembedding]] $W_U\in\mathbb{R}^{d\times|V|}$ 得到 [[logits|logits]]——每个候选 token 一个未归一化分数：`,
          D(R`⟦z:z_t⟧ = ⟦h:h_t⟧\,⟦WU:W_U⟧,\qquad ⟦tie:W_U = E^\top⟧\ \Rightarrow\ ⟦zv:z_{t,v} = \langle h_t,\, e_v\rangle⟧`, {
            z: [R`第 $t$ 个位置的 logits`, R`$\mathbb{R}^{1\times |V|}$`, 'z t', R`送进 softmax 得到 $p_\theta(x_{t+1}\mid x_{\le t})$`],
            h: [R`最后一层隐状态（第 $t$ 行）`, R`$\mathbb{R}^{1\times d}$`, 'h t', R`已“读完”前缀 $x_{\le t}$ 的表示`],
            WU: [R`输出投影`, R`$\mathbb{R}^{d\times |V|}$`, 'W U', R`每一列对应一个词表 token`],
            tie: [R`权重共享（weight tying）`, R`约束`, 'W U equals E transpose', R`输入嵌入与输出投影用同一个矩阵，省 $|V|d$ 个参数`],
            zv: [R`对 token $v$ 的打分`, R`标量`, 'z t v equals the inner product of h t and e v', R`共享后，logit 就是 $h_t$ 与 $v$ 的嵌入的点积：越“对齐”越可能`],
          }, { say: 'z t equals h t times W U; with W U equal to E transpose, the logit of token v is the inner product of h t and e v.', cite: R`Vaswani et al., *Attention Is All You Need*, 2017, §3.4：两层嵌入与 pre-softmax 线性层共享权重，嵌入层再乘 $\sqrt{d_{\text{model}}}$。` }),
          NOTE('eng', R`你做嵌入检索时用的“query·doc 点积”，和这里“隐状态·token 嵌入”是同一个运算：语言模型的最后一步本质上就是对整张词表做一次最大内积打分，再 softmax。`),
          MC({
            k: '形状', q: R`一个 batch：$H\in\mathbb{R}^{B\times T\times d}$，$W_U\in\mathbb{R}^{d\times |V|}$。logits 张量 $HW_U$（最后一维相乘）的形状？`,
            o: [R`$B\times T\times |V|$`, R`$B\times |V|$`, R`$T\times |V|$`, R`$B\times T\times d$`],
            a: 0, e: R`批量矩阵乘只作用在最后一维：$(\dots\times d)(d\times|V|)\to(\dots\times|V|)$。每个序列的每个位置都有一整行 logits——训练时所有位置同时算损失。`,
          }),
          NUM({
            k: '计算', q: R`GPT-2：$|V|=50257$，$d=768$。嵌入矩阵 $E$ 有多少参数？（单位：百万，M）`,
            a: 38.597376, tol: 0.05, unit: 'M',
            e: R`$50257\times 768 = 38{,}597{,}376\approx 38.6\text{M}$，约占 124M 总参数的 31%。小模型里词表项占比很大；权重共享让输出层不再另占这么多。`,
          }),
          MC({
            k: '概念', q: R`权重共享 $W_U=E^\top$ 之后，下列哪条成立？`,
            o: [R`token $v$ 的 logit 等于 $h_t$ 与 $e_v$ 的内积`, R`每个 token 的概率与其嵌入范数无关`, R`输出分布必然是均匀的`, R`$h_t$ 必须是 one-hot`],
            a: 0, e: R`$z_{t,v}=h_t(E^\top)_{:,v}=h_t e_v^\top$。嵌入范数会影响内积大小，所以范数**有关**。`,
          }),
        ],
      },
      /* ------------------------------------------------------------------ */
      {
        id: '7.2', title: '自回归分解与语言模型目标', en: 'Autoregressive factorization & the LM objective', min: 20, t: ['7b'],
        blocks: [
          T`概率的链式法则对**任何**联合分布都精确成立（没有假设）：`,
          EQ(R`p(x_{1:T}) = \prod_{t=1}^{T} p(x_t \mid x_{<t})`, 'p of x one through T equals the product over t of p of x t given x less than t.', R`$x_{<t}=(x_1,\dots,x_{t-1})$；$t=1$ 时条件为空（或只条件于 BOS）。`),
          T`建模选择只有一个：用**同一个**参数为 $\theta$ 的网络给出每个条件分布 $p_\theta(x_t\mid x_{<t})$。最大似然等价于最小化平均每 token 负对数似然：`,
          D(R`⟦L:\mathcal{L}(\theta)⟧ = ⟦E:\mathbb{E}_{x\sim\mathcal{D}}⟧\Big[⟦avg:-\frac{1}{T}\sum_{t=1}^{T}⟧ ⟦lp:\log p_\theta(⟦xt:x_t⟧\mid ⟦pre:x_{<t}⟧)⟧\Big]`, {
            L: [R`语言模型损失`, R`标量`, 'script L of theta', R`就是交叉熵损失；单位 nats/token（自然对数）`],
            E: [R`对语料中的序列取期望`, R`实际是 minibatch 平均`, 'expectation over x drawn from D', R`$x$ 是整条序列，被积掉`],
            avg: [R`对位置求平均并取负`, R`$t$ 是哑指标`, 'minus one over T, sum over t', R`按 token 平均，长短序列可比`],
            lp: [R`模型给真实下一个 token 的对数概率`, R`标量 $\le 0$`, 'log p theta of x t given x less than t', R`= logits 经 log-softmax 后取第 $x_t$ 个分量`],
            xt: [R`目标 token（标签）`, R`$\{1,\dots,|V|\}$`, 'x t', R`数据，不是采样出来的`],
            pre: [R`真实前缀`, R`token 序列`, 'x less than t', R`**teacher forcing**：条件用的是语料中的真前缀，而不是模型自己的输出`],
          }, { say: 'L of theta equals the expectation over sequences of minus one over T times the sum over t of log p theta of x t given x less than t.', gist: R`配合因果 mask，一次前向就同时得到全部 $T$ 个条件分布：输入 $x_{1:T-1}$，目标是右移一位的 $x_{2:T}$。` }),
          T`[[困惑度|perplexity]] 是平均 NLL 的指数：`,
          EQ(R`\mathrm{PPL} = \exp\!\Big(-\frac{1}{T}\sum_{t=1}^{T}\log p_\theta(x_t\mid x_{<t})\Big)`, 'Perplexity equals the exponential of the average negative log-likelihood per token.', R`读作“等效分支数”：均匀猜 $|V|$ 个 token 时 $\mathrm{PPL}=|V|$；完美预测时 $\mathrm{PPL}=1$。`),
          NOTE('trap', R`PPL 用的对数底必须与指数底一致：nats 配 $\exp$，bits 配 $2^{(\cdot)}$，结果相同。跨模型比较 PPL 只在**同一分词器**下有意义——token 切得越碎，每 token NLL 越小。`),
          NUM({
            k: '计算', q: R`模型给一段 3 个 token 的真实续写依次赋概率 $0.5,\ 0.25,\ 0.125$。困惑度是多少？`,
            a: 4, tol: 0.01,
            e: R`平均 NLL $=\frac{1}{3}(\ln 2+\ln 4+\ln 8)=\frac{1}{3}\cdot 6\ln 2 = 2\ln 2$，$\mathrm{PPL}=e^{2\ln 2}=4$。等价于概率的几何平均的倒数：$(0.5\cdot0.25\cdot0.125)^{-1/3}=64^{1/3}=4$。`,
          }),
          MC({
            k: '找错', q: R`下面哪一句是**错的**？`,
            o: [R`$p(x_{1:T})=\prod_t p(x_t\mid x_{t-1})$ 对任意分布精确成立`, R`$p(x_{1:T})=\prod_t p(x_t\mid x_{<t})$ 对任意分布精确成立`, R`teacher forcing 下训练时条件于真实前缀`, R`均匀分布模型的困惑度等于 $|V|$`],
            a: 0, e: R`只条件于前一个 token 是**马尔可夫假设**（bigram），一般不成立。完整前缀 $x_{<t}$ 的版本才是链式法则。`,
          }),
          NUM({
            k: '计算', q: R`验证集平均损失为 2.0 nats/token。换成 bits/token 是多少？`,
            a: 2 / Math.LN2, tol: 0.005, unit: 'bits',
            e: R`$2.0/\ln 2\approx 2.885$ bits。换底：$\log_2 p=\ln p/\ln 2$。困惑度不变：$e^{2}=2^{2.885}\approx 7.39$。`,
          }),
          MC({
            k: '读式', q: R`训练时输入序列为 $(x_1,\dots,x_{T-1})$。位置 $t$ 的输出 logits 用来预测哪个 token？`,
            o: [R`$x_{t+1}$`, R`$x_t$`, R`$x_{t-1}$`, R`$x_T$`],
            a: 0, e: R`位置 $t$ 看到 $x_{\le t}$（因果 mask），预测下一个 $x_{t+1}$。所以标签是输入右移一位。`,
          }),
        ],
      },
      /* ------------------------------------------------------------------ */
      {
        id: '7.3', title: 'softmax、温度与截断采样', en: 'Softmax, temperature, top-k, top-p', min: 25, t: ['7c'],
        blocks: [
          D(R`⟦p:p_i⟧ = \frac{⟦num:\exp(z_i/⟦T:T⟧)⟧}{⟦Z:\sum_{j=1}^{|V|}\exp(z_j/T)⟧}`, {
            p: [R`第 $i$ 个 token 的概率`, R`$[0,1]$，$\sum_i p_i=1$`, 'p i', R`$p=\mathrm{softmax}(z/T)$ 的第 $i$ 个分量`],
            num: [R`未归一化权重`, R`正数`, 'exp of z i over T', R`指数保证为正，并把 logit 差变成概率比`],
            T: [R`温度（temperature）`, R`标量 $>0$`, 'T', R`$T<1$ 更尖锐，$T>1$ 更平坦；$T\to0^+$ 趋于 argmax（greedy），$T\to\infty$ 趋于均匀`],
            Z: [R`配分函数 / 归一化常数`, R`标量，与 $i$ 无关`, 'sum over j of exp of z j over T', R`$j$ 是哑指标`],
          }, { say: 'p i equals exp of z i over T, divided by the sum over j of exp of z j over T.', cite: R`Hinton et al., *Distilling the Knowledge in a Neural Network*, 2015, Eq. (1)；Holtzman et al., *The Curious Case of Neural Text Degeneration*, ICLR 2020, Eq. (4)。` }),
          T`三条必须条件反射的性质：

- **平移不变**：$\mathrm{softmax}(z+c\mathbf{1})=\mathrm{softmax}(z)$（分子分母同乘 $e^{c/T}$）。所以实现总先减去 $\max_j z_j$ 防溢出，结果不变。
- **缩放会变**：$\mathrm{softmax}(z/T)$ 改变的是 logit 的尺度，等价于把 logits 乘 $1/T$。
- **对数几率**：$\log\frac{p_i}{p_j}=\frac{z_i-z_j}{T}$——只有差值有意义。`,
          T`采样前的两种截断（都在截断后**重新归一化**）：

- [[top-$k$|top-k]]：只保留概率最大的 $k$ 个 token。
- [[top-$p$ / 核采样|nucleus sampling]]：保留按概率降序累加、首次达到 $p$ 的**最小**集合 $V^{(p)}$，候选数随分布形状自适应。`,
          D(R`⟦Pp:P'(x\mid x_{1:i-1})⟧ = \begin{cases} ⟦ren:P(x\mid x_{1:i-1})/⟦pp:p'⟧⟧ & ⟦in:x\in V^{(p)}⟧ \\ 0 & \text{otherwise}\end{cases}`, {
            Pp: [R`截断后用于采样的分布`, R`$V$ 上的分布`, 'P prime of x given x one to i minus one', R`在核外为 0`],
            ren: [R`重新归一化`, R`概率`, 'P of x divided by p prime', R`核内各 token 的相对比例不变`],
            pp: [R`核内原始概率总和`, R`标量，$p'\ge p$`, 'p prime', R`$p'=\sum_{x\in V^{(p)}}P(x\mid x_{1:i-1})$`],
            in: [R`$x$ 属于 top-$p$ 词表`, R`集合成员`, 'x in V p', R`$V^{(p)}$ 是满足 $\sum_{x\in V^{(p)}}P\ge p$ 的最小集合`],
          }, { say: 'P prime of x equals P of x divided by p prime if x is in V p, and zero otherwise.', cite: R`Holtzman et al., ICLR 2020, Eqs. (2)–(3)。top-$k$ 用同一个重归一化，只是集合取前 $k$ 个。` }),
          W('sampler'),
          NUM({
            k: '计算', q: R`$z=(2,1,0)$，$T=1$。$p_1=\mathrm{softmax}(z)_1$ 是多少？`,
            a: Math.exp(2) / (Math.exp(2) + Math.exp(1) + 1), tol: 0.003,
            e: R`$e^2/(e^2+e+1)=7.389/11.107\approx 0.665$。`,
          }),
          MC({
            k: '概念', q: R`logits $(3,1,0)$ 与 $(103,101,100)$ 经 softmax 后：`,
            o: [R`完全相同`, R`后者更尖锐`, R`后者更平坦`, R`后者数值溢出，无定义`],
            a: 0, e: R`差一个常数平移，分布相同。数值上 $e^{103}$ 在 float32 会溢出，所以实现先减 max——这正是利用平移不变性。`,
          }),
          MC({
            k: '读式', q: R`把温度从 $T=1$ 改成 $T=0.5$，等价于：`,
            o: [R`把所有 logits 乘以 2`, R`把所有 logits 加 2`, R`把所有概率乘以 2 再归一化`, R`把所有 logits 除以 2`],
            a: 0, e: R`$z/T=z/0.5=2z$。注意“概率乘 2 再归一化”什么都不改变；正确的等价是 $p^{(T)}_i\propto \big(p^{(1)}_i\big)^{1/T}=\big(p^{(1)}_i\big)^2$。`,
          }),
          NUM({
            k: '计算', q: R`降序概率为 $(0.5,\ 0.2,\ 0.15,\ 0.1,\ 0.05)$，top-$p$ 取 $p=0.8$。截断重归一化后，最可能 token 的概率是多少？`,
            a: 0.5 / 0.85, tol: 0.003,
            e: R`累加：$0.5\to0.7\to0.85\ge0.8$，核是前 3 个，$p'=0.85$。$0.5/0.85\approx0.588$。`,
          }),
          H`logits 上的交叉熵梯度`,
          DER({
            title: R`$\nabla_z\,[-\log\mathrm{softmax}(z)_y] = p - e_y$`,
            goal: R`$z\in\mathbb{R}^{|V|}$ 为 logits，$y$ 为正确 token，$p=\mathrm{softmax}(z)$，$e_y$ 为 one-hot。（第 3 章的推导，这里只走一遍要点。）`,
            steps: [
              [R`\ell(z) = -\log\frac{e^{z_y}}{\sum_j e^{z_j}} = -z_y + \log\sum_{j} e^{z_j}`, R`log 把商拆成差；第二项是 log-sum-exp。`],
              [R`\frac{\partial}{\partial z_i}\log\sum_j e^{z_j} = \frac{e^{z_i}}{\sum_j e^{z_j}} = p_i`, R`log-sum-exp 的梯度就是 softmax。`],
              [R`\frac{\partial \ell}{\partial z_i} = p_i - \mathbb{1}[i=y]`, R`第一项只对 $i=y$ 贡献 $-1$。`],
              [R`\nabla_z \ell = p - e_y,\qquad \text{温度版：}\ \nabla_z\big[-\log\mathrm{softmax}(z/T)_y\big]=\tfrac{1}{T}\big(p^{(T)}-e_y\big)`, R`梯度 = “预测分布 − 目标分布”，每个分量都在 $[-1,1]$ 内；温度版多一个链式因子 $1/T$。`],
            ],
            end: R`梯度下降让正确 token 的 logit 上升（分量 $p_y-1<0$），其余按各自概率下降。批平均后就是 LM 训练里 logits 处的反传信号。`,
          }),
          MC({
            k: '概念', q: R`对 $\ell=-\log\mathrm{softmax}(z)_y$，若模型已对 $y$ 非常自信（$p_y\approx 1$），梯度 $\nabla_z\ell$：`,
            o: [R`接近零向量`, R`在 $y$ 分量上接近 $-1$`, R`在所有分量上接近 $1$`, R`发散`],
            a: 0, e: R`$p-e_y\approx e_y-e_y=0$。已经学会的样本几乎不再贡献梯度。`,
          }),
        ],
      },
      /* ------------------------------------------------------------------ */
      {
        id: '7.4', title: '缩放点积注意力', en: 'Scaled dot-product attention', min: 30, t: ['7d'],
        blocks: [
          T`自注意力里 $Q,K,V$ 都由同一个输入 $X\in\mathbb{R}^{n\times d_{\text{model}}}$ 线性投影而来：$Q=XW^Q,\ K=XW^K,\ V=XW^V$，其中 $W^Q,W^K\in\mathbb{R}^{d_{\text{model}}\times d_k}$，$W^V\in\mathbb{R}^{d_{\text{model}}\times d_v}$。（交叉注意力时 $K,V$ 来自另一个序列，长度记作 $m$。）`,
          D(R`⟦A:\mathrm{Attention}(Q,K,V)⟧ = ⟦sm:\mathrm{softmax}\!\Big(⟦S:\frac{⟦QK:QK^\top⟧}{⟦sc:\sqrt{d_k}⟧}⟧\Big)⟧\,⟦V:V⟧`, {
            A: [R`注意力输出`, R`$\mathbb{R}^{n\times d_v}$`, 'Attention of Q, K, V', R`每个 query 位置得到一个 $d_v$ 维向量`],
            sm: [R`注意力权重矩阵 $A$`, R`$\mathbb{R}^{n\times m}$，**每行**和为 1`, 'softmax of Q K transpose over root d k', R`softmax 沿 key 维（最后一维）逐行做`],
            S: [R`缩放后的打分`, R`$\mathbb{R}^{n\times m}$`, 'Q K transpose over root d k', R`第 $(i,j)$ 元 = query $i$ 与 key $j$ 的相似度`],
            QK: [R`点积打分`, R`$(n\times d_k)(d_k\times m)=n\times m$`, 'Q K transpose', R`$(QK^\top)_{ij}=q_i\cdot k_j$`],
            sc: [R`缩放因子`, R`标量`, 'square root of d k', R`把打分方差从 $d_k$ 拉回 1，防止 softmax 饱和`],
            V: [R`值矩阵`, R`$\mathbb{R}^{m\times d_v}$`, 'V', R`被加权平均的内容`],
          }, { say: 'Attention of Q, K, V equals softmax of Q K transpose over the square root of d k, times V.', gist: R`逐行读：输出第 $i$ 行 $=\sum_j a_{ij}v_j$，是值向量的**凸组合**，权重由 $q_i$ 与各 $k_j$ 的相似度决定。`, cite: R`Vaswani et al., 2017, Eq. (1)。` }),
          MC({
            k: '形状', q: R`$Q\in\mathbb{R}^{n\times d_k}$，$K\in\mathbb{R}^{m\times d_k}$，$V\in\mathbb{R}^{m\times d_v}$。$\mathrm{Attention}(Q,K,V)$ 的形状？`,
            o: [R`$n\times d_v$`, R`$m\times d_v$`, R`$n\times m$`, R`$n\times d_k$`],
            a: 0, e: R`$(n\times m)(m\times d_v)=n\times d_v$：输出行数跟 query，列数跟 value。`,
          }),
          MC({
            k: '找错', q: R`某人在行约定下写 $\mathrm{softmax}\big(Q^\top K/\sqrt{d_k}\big)V$，其中 $Q\in\mathbb{R}^{n\times d_k}$，$K\in\mathbb{R}^{m\times d_k}$。问题在于：`,
            o: [R`$Q^\top K$ 是 $d_k\times d_k$，不是 query×key 的打分，与 $V$ 也乘不上（除非 $d_k=m$）`, R`没有问题，转置位置是排版习惯`, R`应该除以 $d_k$ 而不是 $\sqrt{d_k}$`, R`softmax 应该放在 $V$ 之后`],
            a: 0, e: R`$(d_k\times n)(m\times d_k)$ 只在 $n=m$ 时可乘，得到 $d_k\times d_k$，含义也错了。行约定下打分是 $QK^\top$；列约定（向量为列）下才写成 $K^\top Q$ 之类。`,
          }),
          DER({
            title: R`为什么除以 $\sqrt{d_k}$`,
            goal: R`设 $q,k\in\mathbb{R}^{d_k}$ 的分量相互独立，均值 0、方差 1（Vaswani et al. 脚注 4 的假设）。求 $q\cdot k$ 的均值与方差。`,
            steps: [
              [R`q\cdot k=\sum_{i=1}^{d_k} q_i k_i`, R`$d_k$ 个独立项之和。`],
              [R`\mathbb{E}[q_ik_i]=\mathbb{E}[q_i]\,\mathbb{E}[k_i]=0`, R`独立 ⇒ 期望可乘。`],
              [R`\mathrm{Var}(q_ik_i)=\mathbb{E}[q_i^2k_i^2]-0=\mathbb{E}[q_i^2]\,\mathbb{E}[k_i^2]=1`, R`再次用独立。`],
              [R`\mathrm{Var}(q\cdot k)=\sum_{i=1}^{d_k}\mathrm{Var}(q_ik_i)=d_k`, R`独立项的方差相加。标准差 $\sqrt{d_k}$：$d_k=64$ 时打分典型幅度约 8。`],
              [R`\mathrm{Var}\Big(\frac{q\cdot k}{\sqrt{d_k}}\Big)=\frac{d_k}{d_k}=1`, R`除以标准差，方差回到 1，与 $d_k$ 无关。`],
            ],
            end: R`不缩放时 logits 尺度随 $d_k$ 增长，softmax 趋于 one-hot；其 Jacobian $\mathrm{diag}(p)-pp^\top$ 在 one-hot 处为零，梯度消失。这正是论文说的“pushing the softmax into regions where it has extremely small gradients”。`,
          }),
          W('attn-scale'),
          NUM({
            k: '计算', q: R`按上面的假设，$d_k=64$ 时未缩放打分 $q\cdot k$ 的**标准差**是多少？`,
            a: 8, tol: 0.01, e: R`方差 $d_k=64$，标准差 $\sqrt{64}=8$。缩放后标准差为 1。`,
          }),
          MC({
            k: '概念', q: R`注意力矩阵 $A=\mathrm{softmax}(QK^\top/\sqrt{d_k})$ 中，哪个方向和为 1？`,
            o: [R`每一行（固定 query，遍历所有 key）`, R`每一列（固定 key，遍历所有 query）`, R`整个矩阵所有元素`, R`对角线`],
            a: 0, e: R`softmax 沿最后一维（key 维）做：每个 query 在所有 key 上分配一个概率分布。列和没有约束——某个 key 可以被很多 query 同时关注。`,
          }),
        ],
      },
      /* ------------------------------------------------------------------ */
      {
        id: '7.5', title: '多头、因果 mask 与复杂度', en: 'Multi-head attention, causal mask, cost', min: 25, t: ['7d'],
        blocks: [
          D(R`⟦MH:\mathrm{MultiHead}(Q,K,V)⟧ = ⟦cat:\mathrm{Concat}(\mathrm{head}_1,\dots,\mathrm{head}_h)⟧\,⟦WO:W^O⟧,\quad ⟦hd:\mathrm{head}_i = \mathrm{Attention}(Q⟦WQ:W_i^Q⟧,\ KW_i^K,\ VW_i^V)⟧`, {
            MH: [R`多头注意力输出`, R`$\mathbb{R}^{n\times d_{\text{model}}}$`, 'MultiHead of Q, K, V', R`回到残差流的维度，才能与输入相加`],
            cat: [R`把 $h$ 个头沿特征维拼接`, R`$\mathbb{R}^{n\times h d_v}$`, 'concat of head one through head h', R`每个头 $n\times d_v$，并排放`],
            WO: [R`输出投影`, R`$\mathbb{R}^{h d_v\times d_{\text{model}}}$`, 'W O', R`混合各头信息`],
            hd: [R`第 $i$ 个头`, R`$\mathbb{R}^{n\times d_v}$`, 'head i equals attention of Q W i Q, K W i K, V W i V', R`每个头有自己的投影和自己的 softmax`],
            WQ: [R`第 $i$ 个头的 query 投影`, R`$\mathbb{R}^{d_{\text{model}}\times d_k}$`, 'W i Q', R`自注意力里 $Q=K=V=X$，各头只靠投影区分`],
          }, { say: 'MultiHead of Q, K, V equals the concatenation of head one through head h, times W O, where head i is attention applied to Q W i Q, K W i K, and V W i V.', gist: R`原文 $h=8$，$d_k=d_v=d_{\text{model}}/h=64$。头变窄，所以总计算量与单个全宽头相当。`, cite: R`Vaswani et al., 2017, §3.2.2。` }),
          T`**因果 mask**：解码器位置 $i$ 只能看 $j\le i$。做法是在 softmax 前加一个矩阵 $M$：`,
          EQ(R`\mathrm{softmax}\!\Big(\frac{QK^\top}{\sqrt{d_k}} + M\Big)V,\qquad M_{ij}=\begin{cases}0 & j\le i\\ -\infty & j>i\end{cases}`, 'softmax of Q K transpose over root d k plus M, times V, where M i j is zero if j is at most i and minus infinity otherwise.', R`$e^{-\infty}=0$：被遮的位置权重恰为 0，其余位置自动重新归一化。实现里用很大的负数。`),
          T`**复杂度**（序列长 $n$，宽度 $d=d_{\text{model}}$，每层）：

- 投影 $XW^Q,XW^K,XW^V$ 与 $W^O$：$4\cdot n\,d^2$ 次乘加，即 $O(nd^2)$。
- 打分 $QK^\top$：每头 $n\cdot n\cdot d_k$，$h$ 个头合计 $n^2 d$；$AV$ 同样 $n^2d$。即 $O(n^2d)$。
- 显存：每头要存 $n\times n$ 的 $A$（FlashAttention 分块计算，避免把它整块写到显存；前向 FLOPs 不变，反向因重算略增）。

$n\ll d$ 时投影主导；长上下文时 $n^2$ 项主导。参数量：$W^Q,W^K,W^V,W^O$ 合计 $4d^2$（$hd_v=d$ 时），与 $n$ 无关。`,
          NUM({ k: '计算', q: R`$d_{\text{model}}=512$，$h=8$，$d_k=d_{\text{model}}/h$。$d_k$ 是多少？`, a: 64, tol: 0, e: R`$512/8=64$，与原文一致。` }),
          NUM({
            k: '计算', q: R`$d_{\text{model}}=768$ 的多头注意力层（$hd_v=d_{\text{model}}$），不计偏置有多少参数？（单位：百万）`,
            a: 4 * 768 * 768 / 1e6, tol: 0.01, unit: 'M',
            e: R`$4d^2=4\times 768^2=2{,}359{,}296\approx 2.36\text{M}$。加偏置再多 $4\times768$。`,
          }),
          MC({
            k: '读式', q: R`因果 mask $M$（下标从 1 开始）中，$M_{2,5}$ 等于：`,
            o: [R`$-\infty$`, R`$0$`, R`$1$`, R`$-1$`],
            a: 0, e: R`$i=2$ 是 query 位置，$j=5>2$ 是未来的 key，必须遮住。`,
          }),
          MC({
            k: '计算', q: R`上下文从 2k token 增加到 8k token，每层注意力**打分**部分（$QK^\top$ 与 $AV$）的计算量变为原来的：`,
            o: [R`16 倍`, R`4 倍`, R`2 倍`, R`不变`],
            a: 0, e: R`$O(n^2d)$：$n$ 变 4 倍，计算量变 $4^2=16$ 倍。投影部分只变 4 倍。`,
          }),
          MS({
            k: '概念', q: R`标准多头注意力（$d_k=d_v=d_{\text{model}}/h$）中，哪些说法正确？`,
            o: [R`每个头有自己的 softmax`, R`各头共享同一个 $W^Q$`, R`拼接后的维度 $hd_v=d_{\text{model}}$`, R`总计算量与一个 $d_{\text{model}}$ 宽的单头相当`],
            a: [0, 2, 3], e: R`每个头 $W_i^Q,W_i^K,W_i^V$ 各自独立（实现上常拼成一个大矩阵再 reshape，但数学上是不同参数块）。`,
          }),
        ],
      },
      /* ------------------------------------------------------------------ */
      {
        id: '7.6', title: '正弦位置编码', en: 'Sinusoidal positional encoding', min: 20, t: ['7e'],
        blocks: [
          T`自注意力对输入顺序是**置换等变**的：打乱输入行，输出行跟着打乱，模型本身不知道位置。原始 Transformer 在输入处**加**上位置编码：`,
          D(R`⟦PE0:PE_{(pos,\,2i)}⟧ = \sin\!\big(⟦pos:pos⟧\,/\,⟦base:10000^{2i/d_{\text{model}}}⟧\big),\qquad ⟦PE1:PE_{(pos,\,2i+1)}⟧ = \cos\!\big(pos\,/\,10000^{2i/d_{\text{model}}}\big)`, {
            PE0: [R`第 $pos$ 个位置、第 $2i$ 维（偶数维）`, R`标量 $\in[-1,1]$`, 'P E of pos, two i', R`偶数维放 sin`],
            pos: [R`位置下标`, R`$0,1,2,\dots$`, 'pos', R`整数`],
            base: [R`第 $i$ 对维度的波长尺度`, R`$\omega_i^{-1}$，其中 $\omega_i=10000^{-2i/d_{\text{model}}}$`, 'ten thousand to the two i over d model', R`$i=0$ 时波长 $2\pi$；$i$ 越大频率越低，波长按几何级数增到接近 $10000\cdot2\pi$`],
            PE1: [R`同一对的奇数维`, R`标量`, 'P E of pos, two i plus one', R`与偶数维同频率的 cos：一对 (sin, cos) 就是单位圆上的一个点`],
          }, { say: 'P E of pos, two i, equals sine of pos over ten thousand to the two i over d model; P E of pos, two i plus one, equals the cosine of the same.', cite: R`Vaswani et al., 2017, §3.5。$i$ 是维度对的编号，$0\le i<d_{\text{model}}/2$。` }),
          T`把一对维度写成 $(\sin\omega p,\cos\omega p)$。由和角公式，偏移 $k$ 之后：`,
          EQ(R`\begin{bmatrix}\sin\omega(p+k)\\ \cos\omega(p+k)\end{bmatrix} = \begin{bmatrix}\cos\omega k & \sin\omega k\\ -\sin\omega k & \cos\omega k\end{bmatrix}\begin{bmatrix}\sin\omega p\\ \cos\omega p\end{bmatrix}`, 'The sine-cosine pair at p plus k is a rotation, depending only on k, applied to the pair at p.', R`$PE_{p+k}$ 是 $PE_p$ 的**线性函数**，矩阵只依赖偏移 $k$——原文说的 “can be represented as a linear function of $PE_{pos}$”。`),
          T`另一个推论：$PE_p\cdot PE_{p+k}=\sum_i\big[\sin\omega_ip\,\sin\omega_i(p+k)+\cos\omega_ip\,\cos\omega_i(p+k)\big]=\sum_i\cos(\omega_i k)$，只依赖 $k$。`,
          W('pe-sin'),
          NUM({
            k: '计算', q: R`$d_{\text{model}}=128$，第 $i=32$ 对维度的波长 $2\pi\cdot 10000^{2i/d_{\text{model}}}$ 是多少？`,
            a: 2 * Math.PI * 100, tol: 0.5,
            e: R`$2i/d=64/128=0.5$，$10000^{0.5}=100$，波长 $=200\pi\approx 628.3$ 个位置。`,
          }),
          MC({
            k: '概念', q: R`$PE_p\cdot PE_{p+k}$ 依赖于：`,
            o: [R`只依赖偏移 $k$`, R`只依赖 $p$`, R`同时依赖 $p$ 与 $k$`, R`是常数`],
            a: 0, e: R`$\sum_i\cos(\omega_ik)$，与起点 $p$ 无关（上面交互图中两条曲线重合）。`,
          }),
          MC({
            k: '读式', q: R`在正弦 PE 中，哪些维度随位置变化**最快**？`,
            o: [R`低维（小 $i$）`, R`高维（大 $i$）`, R`所有维度一样快`, R`只有偶数维`],
            a: 0, e: R`$\omega_i=10000^{-2i/d}$ 随 $i$ 递减；$i=0$ 时 $\omega=1$ rad/位置，最快。热图左侧条纹最密。`,
          }),
        ],
      },
      /* ------------------------------------------------------------------ */
      {
        id: '7.7', title: 'RoPE：旋转位置编码', en: 'Rotary position embedding', min: 30, t: ['7e'],
        blocks: [
          T`RoPE 不往输入里加向量，而是在每一层注意力里把 $q$、$k$ **按位置旋转**。先看 $d=2$：把二维向量看成复数，旋转 $m\theta$ 就是乘 $e^{im\theta}$。`,
          D(R`⟦fq:f_q(x_m,m)⟧ = ⟦Wq:(W_q x_m)⟧\,⟦rot:e^{im\theta}⟧,\qquad ⟦g:\langle f_q(x_m,m),\,f_k(x_n,n)\rangle = \mathrm{Re}\big[(W_qx_m)\,⟦conj:(W_kx_n)^*⟧\,⟦rel:e^{i(m-n)\theta}⟧\big]⟧`, {
            fq: [R`位置 $m$ 处编码后的 query`, R`$\mathbb{C}\cong\mathbb{R}^2$`, 'f q of x m, m', R`注意 RoPE 论文用**列约定**：$W_qx_m$`],
            Wq: [R`内容投影后的 query`, R`复数（二维向量）`, 'W q x m', R`与位置无关`],
            rot: [R`旋转 $m\theta$`, R`单位复数`, 'e to the i m theta', R`乘它 = 逆时针转 $m\theta$，长度不变`],
            g: [R`内积（注意力打分）`, R`实数`, 'the inner product of f q and f k equals the real part of ...', R`二维实内积 $=\mathrm{Re}[a\bar b]$`],
            conj: [R`$k$ 的复共轭`, R`复数`, 'W k x n conjugate', R`这里的 $^*$ 是共轭，不是最优`],
            rel: [R`只含相对位置的相位`, R`单位复数`, 'e to the i m minus n theta', R`$e^{im\theta}\overline{e^{in\theta}}=e^{i(m-n)\theta}$——绝对位置消失`],
          }, { say: 'f q of x m, m equals W q x m times e to the i m theta; the inner product equals the real part of W q x m times the conjugate of W k x n times e to the i m minus n theta.', cite: R`Su et al., *RoFormer: Enhanced Transformer with Rotary Position Embedding*, 2021, Eq. (12)。` }),
          T`一般 $d$（偶数）：把维度分成 $d/2$ 对，第 $i$ 对用频率 $\theta_i$ 旋转，拼成块对角正交矩阵：`,
          EQ(R`R^d_{\Theta,m}=\mathrm{diag}\big(R(m\theta_1),\dots,R(m\theta_{d/2})\big),\quad R(\phi)=\begin{bmatrix}\cos\phi&-\sin\phi\\ \sin\phi&\cos\phi\end{bmatrix},\quad \theta_i=10000^{-2(i-1)/d},\ i=1,\dots,\tfrac d2`, 'R d Theta m is block diagonal with two by two rotations by m theta i; theta i equals ten thousand to the power minus two times the quantity i minus one, over d.', R`Su et al., Eqs. (14)–(15)。频率表与正弦 PE 相同（下标从 1 开始）。`),
          DER({
            title: R`$q_m^\top k_n$ 只依赖 $m-n$`,
            goal: R`$q_m=R^d_{\Theta,m}W_qx_m$，$k_n=R^d_{\Theta,n}W_kx_n$。证明打分里只出现 $R^d_{\Theta,n-m}$。`,
            steps: [
              [R`q_m^\top k_n = (R_m W_q x_m)^\top (R_n W_k x_n) = x_m^\top W_q^\top\, R_m^\top R_n\, W_k x_n`, R`$(AB)^\top=B^\top A^\top$。简写 $R_m=R^d_{\Theta,m}$。`],
              [R`R(\phi)^\top = R(-\phi),\qquad R(\alpha)R(\beta)=R(\alpha+\beta)`, R`二维旋转：转置 = 反向转；连续两次旋转角度相加。`],
              [R`R_m^\top R_n=\mathrm{diag}\big(R(-m\theta_i)R(n\theta_i)\big)_i=\mathrm{diag}\big(R((n-m)\theta_i)\big)_i=R_{n-m}`, R`块对角矩阵逐块相乘，每块用上一步。`],
              [R`q_m^\top k_n = x_m^\top W_q^\top\, R^d_{\Theta,\,n-m}\, W_k x_n`, R`即 RoFormer Eq. (16)。绝对位置 $m,n$ 只以差 $n-m$ 出现。`],
            ],
            end: R`另外 $R_m$ 正交：$\|q_m\|=\|W_qx_m\|$，旋转不改变范数，只改变方向。RoPE 只作用于 $q,k$，**不作用于** $v$。`,
          }),
          W('rope'),
          MC({
            k: '概念', q: R`RoPE 作用在哪些向量上？`,
            o: [R`$q$ 和 $k$`, R`$q$、$k$、$v$`, R`只有输入嵌入（与正弦 PE 一样相加）`, R`只有 $v$`],
            a: 0, e: R`目的是让 $q\cdot k$ 带上相对位置；$v$ 不旋转。也不是加在输入上，而是每层注意力里乘性地施加。`,
          }),
          NUM({
            k: '计算', q: R`$d=4$ 时，$\theta_2=10000^{-2(i-1)/d}$（取 $i=2$）是多少？`,
            a: 0.01, tol: 1e-6, e: R`$10000^{-2/4}=10000^{-1/2}=0.01$ rad/位置。$\theta_1=10000^0=1$。`,
          }),
          NUM({ k: '计算', q: R`头维度 $d=128$ 的 RoPE 共使用多少个不同的旋转频率 $\theta_i$？`, a: 64, tol: 0, e: R`每对维度一个：$d/2=64$。` }),
          MC({
            k: '读式', q: R`在 RoFormer 的式子 $\mathrm{Re}[(W_qx_m)(W_kx_n)^*e^{i(m-n)\theta}]$ 中，$^*$ 表示：`,
            o: [R`复共轭`, R`最优解`, R`伴随算子的近似`, R`卷积`],
            a: 0, e: R`复数推导里 $^*$ 是共轭。第 0 章说过：星号的含义要看上下文。`,
          }),
        ],
      },
      /* ------------------------------------------------------------------ */
      {
        id: '7.8', title: 'Transformer 块：残差、归一化、FFN 与规模', en: 'Residual stream, norms, FFN, scale', min: 30, t: ['7f'],
        blocks: [
          T`现代解码器（GPT-2 起）用 [[Pre-LN|pre-layer-norm]] 块，[[残差流|residual stream]] $h$ 逐层累加：`,
          EQ(R`h \leftarrow h + \mathrm{MHA}(\mathrm{LN}(h)),\qquad h \leftarrow h + \mathrm{FFN}(\mathrm{LN}(h))`, 'h becomes h plus multi-head attention of layer norm of h; then h becomes h plus FFN of layer norm of h.', R`原始 Transformer 是 Post-LN：$\mathrm{LayerNorm}(x+\mathrm{Sublayer}(x))$。`),
          T`残差的好处一行就能读出：$\frac{\partial}{\partial h}\big(h+F(h)\big)=I+\frac{\partial F}{\partial h}$，恒等项让梯度沿残差流直通各层。`,
          D(R`⟦LN:\mathrm{LN}(x)⟧ = ⟦g:\gamma⟧\odot⟦st:\frac{x-⟦mu:\mu⟧}{\sqrt{⟦var:\sigma^2⟧+⟦eps:\epsilon⟧}}⟧ + ⟦b:\beta⟧`, {
            LN: [R`LayerNorm 输出`, R`$\mathbb{R}^{d}$（对每个 token 单独做）`, 'L N of x', R`在**特征维**上归一化，与 batch 无关`],
            g: [R`增益（参数）`, R`$\mathbb{R}^d$，初始化为 1`, 'gamma', R`逐元素缩放 $\odot$`],
            st: [R`标准化后的向量`, R`$\mathbb{R}^d$，均值 0、方差约 1`, 'x minus mu over root sigma squared plus epsilon', R`$\mu,\sigma^2$ 是标量，自动广播到 $d$ 维`],
            mu: [R`特征均值`, R`标量`, 'mu', R`$\mu=\frac1d\sum_{i=1}^d x_i$`],
            var: [R`特征方差`, R`标量`, 'sigma squared', R`$\sigma^2=\frac1d\sum_i(x_i-\mu)^2$（有偏估计，除以 $d$）`],
            eps: [R`数值稳定项`, R`小常数，如 $10^{-5}$`, 'epsilon', R`防止除零`],
            b: [R`偏置（参数）`, R`$\mathbb{R}^d$`, 'beta', R`逐元素平移`],
          }, { say: 'L N of x equals gamma times x minus mu over the square root of sigma squared plus epsilon, plus beta.', cite: R`Ba et al., *Layer Normalization*, 2016；$\epsilon$ 是实现中的惯例。` }),
          EQ(R`\mathrm{RMSNorm}(x)=\gamma\odot\frac{x}{\sqrt{\frac{1}{d}\sum_{i=1}^d x_i^2+\epsilon}}`, 'RMS norm of x equals gamma times x over the root mean square of x.', R`Zhang & Sennrich, *Root Mean Square Layer Normalization*, 2019, Eq. (4)：去掉减均值（和 $\beta$），只按均方根缩放。均值为 0 时与 LayerNorm 相同。`),
          T`前馈层逐位置作用（原文 Eq. 2，ReLU）：$\mathrm{FFN}(x)=\max(0,\,xW_1+b_1)\,W_2+b_2$，$W_1\in\mathbb{R}^{d\times d_{ff}}$，$W_2\in\mathbb{R}^{d_{ff}\times d}$，常取 $d_{ff}=4d$。`,
          H`参数量与算力`,
          T`每层：注意力 $4d^2$ + FFN $2\cdot d\cdot 4d=8d^2$ ⇒ **$12d^2$**（忽略偏置与 norm 的 $O(d)$ 项）。全模型：`,
          D(R`⟦N:N⟧ \approx ⟦blk:12\,⟦L:L⟧\,⟦d:d^2⟧⟧ + ⟦emb:|V|\,d⟧,\qquad ⟦C:C⟧\approx ⟦six:6⟧\,N\,⟦D:D⟧`, {
            N: [R`参数量`, R`标量`, 'N', R`$6ND$ 里 Kaplan et al. 用的是**非嵌入**参数 $12Ld^2$`],
            blk: [R`Transformer 块参数`, R`标量`, 'twelve L d squared', R`每层 $4d^2$（注意力）+ $8d^2$（FFN）`],
            L: [R`层数`, R`整数`, 'L', '—'],
            d: [R`宽度的平方`, R`$d=d_{\text{model}}$`, 'd squared', R`参数随宽度**平方**增长`],
            emb: [R`词表嵌入`, R`标量`, 'V d', R`输入输出共享时只算一次`],
            C: [R`训练总算力`, R`FLOPs`, 'C', R`一次乘加记 2 FLOPs`],
            six: [R`每参数每 token 的 FLOPs`, R`常数`, 'six', R`前向约 $2N$（每个参数一次乘加），反向约 $4N$（对激活和对权重各一次）`],
            D: [R`训练 token 数`, R`标量`, 'D', R`不是数据集大小的“样本数”，而是 token 数`],
          }, { say: 'N is approximately twelve L d squared plus V d; training compute C is approximately six N D.', gist: R`$6ND$ 忽略了注意力打分的 $n^2$ 项（每 token 前向约多 $2Ln_{ctx}d$），$n_{ctx}\ll 12d$ 时可忽略。`, cite: R`Kaplan et al., *Scaling Laws for Neural Language Models*, 2020, §2.1。` }),
          W('tfcalc'),
          NUM({
            k: '计算', q: R`RMSNorm（$\gamma=\mathbf{1}$，$\epsilon=0$）作用于 $x=(3,4)$。输出的第一个分量是多少？`,
            a: 3 / Math.sqrt(12.5), tol: 0.002,
            e: R`$\mathrm{RMS}=\sqrt{(9+16)/2}=\sqrt{12.5}\approx3.536$，$3/3.536\approx0.849$。注意是除以 $\sqrt{d}$ 归一的均方根，不是 L2 范数 5。`,
          }),
          MC({
            k: '概念', q: R`（$\epsilon=0$）对所有 $x$，下列哪条对 RMSNorm 成立、对 LayerNorm 也成立？`,
            o: [R`对 $c>0$，$f(cx)=f(x)$（缩放不变）`, R`$f(x+c\mathbf{1})=f(x)$（平移不变）`, R`输出均值恒为 0`, R`没有可学习参数`],
            a: 0, e: R`两者都除以一个与 $x$ 同比例缩放的统计量，所以缩放不变。平移不变只有 LayerNorm 有（它先减均值）；输出均值恒为 0 也只对 $\gamma=\mathbf1,\beta=0$ 的 LayerNorm 成立。`,
          }),
          NUM({
            k: '计算', q: R`$L=32$，$d=4096$，$|V|=32000$（共享嵌入）。按 $12Ld^2+|V|d$ 估算参数量（单位：十亿，B）。`,
            a: (12 * 32 * 4096 * 4096 + 32000 * 4096) / 1e9, tol: 0.02, unit: 'B',
            e: R`$12\cdot32\cdot4096^2=6.44\text{B}$，嵌入 $0.13\text{B}$，合计约 $6.57\text{B}$——这就是“7B 级”模型的量级（具体模型 FFN 形状和是否共享嵌入会让数字略有不同）。`,
          }),
          NUM({
            k: '计算', q: R`$N=7\times10^9$ 参数，训练 $D=2\times10^{12}$ token。按 $C\approx6ND$，总算力是多少？（单位：$10^{22}$ FLOPs）`,
            a: 8.4, tol: 0.01, unit: R`$\times10^{22}$`,
            e: R`$6\times7\times10^9\times2\times10^{12}=8.4\times10^{22}$。以 1 PFLOP/s 的有效算力需约 $8.4\times10^7$ 秒 ≈ 972 天。`,
          }),
          MC({
            k: '读式', q: R`$y = x + \mathrm{Sublayer}(\mathrm{LN}(x))$ 是哪种结构？`,
            o: [R`Pre-LN 残差块`, R`Post-LN 残差块`, R`没有残差`, R`RMSNorm 的定义`],
            a: 0, e: R`归一化在子层**之前**、残差相加之后不再归一化 ⇒ Pre-LN。Post-LN 是 $\mathrm{LN}(x+\mathrm{Sublayer}(x))$。`,
          }),
        ],
      },
      /* ------------------------------------------------------------------ */
      {
        id: '7.9', title: 'LoRA、量化与蒸馏', en: 'LoRA, quantization, distillation', min: 30, t: ['7g'],
        blocks: [
          T`**LoRA** 假设微调的更新量 $\Delta W$ 秩很低，于是直接把它参数化成两个瘦矩阵的乘积（论文用**列约定** $h=Wx$）：`,
          D(R`⟦h:h⟧ = ⟦W0:W_0⟧\,x + ⟦sc:\frac{\alpha}{r}⟧\,⟦B:B⟧\,⟦A:A⟧\,x`, {
            h: [R`层输出`, R`$\mathbb{R}^{d}$`, 'h', R`冻结路径与低秩路径之和`],
            W0: [R`预训练权重（冻结）`, R`$\mathbb{R}^{d\times k}$`, 'W zero', R`不接收梯度`],
            sc: [R`缩放`, R`标量`, 'alpha over r', R`$\alpha$ 是对 $r$ 不变的常数；换 $r$ 时少调学习率`],
            B: [R`上投影（可训练）`, R`$\mathbb{R}^{d\times r}$，初始化为 0`, 'B', R`$B=0$ ⇒ 训练开始时 $\Delta W=0$，模型与预训练完全一致`],
            A: [R`下投影（可训练）`, R`$\mathbb{R}^{r\times k}$，高斯初始化`, 'A', R`先把 $k$ 维输入压到 $r$ 维`],
          }, { say: 'h equals W zero x plus alpha over r times B A x.', gist: R`可训练参数 $r(d+k)$ 对比全量 $dk$；$\mathrm{rank}(BA)\le r$。推理时合并 $W=W_0+\frac{\alpha}{r}BA$，没有额外延迟。`, cite: R`Hu et al., *LoRA: Low-Rank Adaptation of Large Language Models*, 2021/ICLR 2022, Eq. (3) 与 §4.1。` }),
          W('lora'),
          NUM({
            k: '计算', q: R`$d=k=4096$，$r=8$。LoRA 可训练参数占全量微调该矩阵参数的百分之几？`,
            a: (100 * 8 * 8192) / (4096 * 4096), tol: 0.005, unit: '%',
            e: R`$r(d+k)=8\times8192=65{,}536$；$dk=16{,}777{,}216$；比例 $\approx0.39\%$。`,
          }),
          MC({
            k: '概念', q: R`LoRA 把 $B$ 初始化为 0、$A$ 随机初始化，主要是为了：`,
            o: [R`训练开始时 $\Delta W=BA=0$，模型输出与预训练模型完全一致`, R`让 $\Delta W$ 满秩`, R`减少推理延迟`, R`让 $A$ 和 $B$ 都不接收梯度`],
            a: 0, e: R`$BA=0$ 保证从预训练点出发。$A$ 随机、$B=0$ 时 $B$ 的梯度 $\propto(\cdot)(Ax)^\top$ 非零，所以训练能启动；若两者都为 0，梯度也都为 0。`,
          }),
          H`量化`,
          T`[[均匀仿射量化|uniform affine quantization]]：用 scale $s$ 和 zero-point $z$ 把实数映到 $b$ 位整数：`,
          D(R`⟦q:q⟧ = ⟦cl:\mathrm{clamp}\big(⟦rd:\mathrm{round}(x/⟦s:s⟧)⟧ + ⟦z:z⟧,\ q_{\min},\ q_{\max}\big)⟧,\qquad ⟦xh:\hat x = s\,(q - z)⟧`, {
            q: [R`量化后的整数`, R`$b$ 位整数`, 'q', R`存储与计算的实际值`],
            cl: [R`截断到可表示范围`, R`整数`, 'clamp', R`超出范围的值被压到端点（截断误差）`],
            rd: [R`缩放并取整`, R`整数`, 'round x over s', R`取整误差 $\le s/2$`],
            s: [R`scale`, R`正实数`, 's', R`相邻格点间距。对称：$s=\max|x|/(2^{b-1}-1)$；非对称：$s=(x_{\max}-x_{\min})/(2^b-1)$`],
            z: [R`zero-point`, R`整数`, 'z', R`实数 0 对应的整数。对称量化 $z=0$；非对称 $z=\mathrm{round}(-x_{\min}/s)$`],
            xh: [R`反量化值`, R`实数`, 'x hat equals s times q minus z', R`未截断时 $|x-\hat x|\le s/2$`],
          }, { say: 'q equals clamp of round of x over s plus z, between q min and q max; x hat equals s times q minus z.' }),
          W('quant'),
          NUM({
            k: '计算', q: R`对称 int8（$q\in[-127,127]$），张量 $\max|x|=2.54$。$x=1.234$ 反量化后 $\hat x$ 是多少？`,
            a: 1.24, tol: 0.0005,
            e: R`$s=2.54/127=0.02$；$x/s=61.7\to q=62$；$\hat x=0.02\times62=1.24$，误差 $0.006\le s/2=0.01$。`,
          }),
          NUM({
            k: '计算', q: R`非对称 4-bit（$q\in[0,15]$），数据范围 $[-1,\,2]$。zero-point $z$ 是多少？`,
            a: 5, tol: 0, e: R`$s=3/15=0.2$，$z=\mathrm{round}(1/0.2)=5$。检验：$x=-1\to q=\mathrm{round}(-5)+5=0$，$x=2\to10+5=15$。`,
          }),
          H`蒸馏`,
          T`学生用教师的**温度化软标签**学习，通常与硬标签损失加权：`,
          D(R`⟦Lk:\mathcal{L}_{\text{KD}}⟧ = ⟦hard:(1-\lambda)\,\mathrm{CE}\big(y,\ \mathrm{softmax}(z_s)\big)⟧ + ⟦lam:\lambda⟧\,⟦T2:T^2⟧\,⟦kl:\mathrm{KL}\big(\mathrm{softmax}(z_t/T)\,\|\,\mathrm{softmax}(z_s/T)\big)⟧`, {
            Lk: [R`蒸馏损失`, R`标量`, 'L K D', R`对学生参数优化`],
            hard: [R`硬标签交叉熵`, R`标量`, 'one minus lambda times cross-entropy with the true label', R`$T=1$ 下的普通监督`],
            lam: [R`混合权重`, R`$[0,1]$`, 'lambda', R`超参数`],
            T2: [R`温度平方补偿`, R`标量`, 'T squared', R`软目标项的梯度随 $1/T^2$ 缩小，乘 $T^2$ 让两项梯度量级可比`],
            kl: [R`教师 → 学生的 KL`, R`标量 $\ge0$`, 'K L of teacher softmax at T versus student softmax at T', R`与“软标签交叉熵”只差教师熵（对学生是常数），梯度相同`],
          }, { say: 'The distillation loss equals one minus lambda times the hard-label cross-entropy, plus lambda times T squared times the KL between teacher and student softmaxes at temperature T.', cite: R`Hinton et al., 2015, §2：软目标梯度 $\partial C/\partial z_i=\frac1T(q_i-p_i)$（Eq. 2），高温近似下 $\approx\frac{1}{NT^2}(z_i-v_i)$（Eq. 4），故乘 $T^2$。$\lambda$ 记号是常见写法，原文只说“加权平均”。` }),
          MC({
            k: '概念', q: R`为什么软目标项要乘 $T^2$？`,
            o: [R`软目标产生的梯度量级随 $1/T^2$ 缩小，乘 $T^2$ 保持它与硬标签项的相对权重不随 $T$ 变化`, R`为了让 KL 非负`, R`因为温度只作用在学生上`, R`为了把 KL 变成交叉熵`],
            a: 0, e: R`Hinton et al. 原话：“the magnitudes of the gradients produced by the soft targets scale as $1/T^2$”。一个 $1/T$ 来自 $z/T$ 的链式法则，另一个来自高温下概率差本身 $\propto 1/T$。`,
          }),
        ],
      },
      /* ------------------------------------------------------------------ */
      {
        id: '7.10', title: '对比学习与 InfoNCE', en: 'Contrastive learning & InfoNCE', min: 25, t: ['7h'],
        blocks: [
          T`CPC 论文的原始形式：给定上下文 $c$，在 $N$ 个候选 $X=\{x_1,\dots,x_N\}$（1 个正样本来自 $p(x\mid c)$，$N-1$ 个负样本来自 $p(x)$）中认出正样本：`,
          EQ(R`\mathcal{L}_N = -\,\mathbb{E}_X\Big[\log\frac{f(x_{+},c)}{\sum_{x_j\in X} f(x_j,c)}\Big],\qquad f(x,c)=\exp\big(\mathrm{score}(x,c)\big)`, 'L N equals minus the expectation over X of the log of f of the positive over the sum over the set X of f of x j.', R`van den Oord et al., *Representation Learning with Contrastive Predictive Coding*, 2018, Eq. (4)；原文 $f_k(x_{t+k},c_t)=\exp(z_{t+k}^\top W_kc_t)$（Eq. 3）。`),
          T`检索 / CLIP 式训练用**批内负样本**：一个 batch 有 $N$ 对 $(q_i,d_i)$，嵌入先 L2 归一化，$q_i$ 的负样本就是同批其它的 $d_j$：`,
          D(R`⟦L:\mathcal{L}⟧ = ⟦avg:-\frac{1}{N}\sum_{i=1}^{N}⟧ \log \frac{⟦pos:\exp(s_{ii}/⟦tau:\tau⟧)⟧}{⟦den:\sum_{j=1}^{N}\exp(s_{ij}/\tau)⟧},\qquad ⟦s:s_{ij}=\frac{q_i^\top d_j}{\|q_i\|\,\|d_j\|}⟧`, {
            L: [R`对比损失（单向：query → doc）`, R`标量 $\ge0$`, 'script L', R`CLIP 取它与 doc → query 方向（按列）的平均`],
            avg: [R`对 batch 中每个 query 平均`, R`$i$ 是哑指标`, 'minus one over N sum over i', R`每行一个 $N$ 类分类问题`],
            pos: [R`正样本对的指数打分`, R`正数`, 'exp of s i i over tau', R`对角线元素`],
            tau: [R`温度`, R`标量，常取 $0.01$–$0.1$`, 'tau', R`余弦在 $[-1,1]$，除以小 $\tau$ 才能把 softmax 拉开；$\tau$ 越小越关注难负样本`],
            den: [R`正样本 + $N-1$ 个批内负样本`, R`正数`, 'sum over j of exp of s i j over tau', R`包含 $j=i$ 自己`],
            s: [R`余弦相似度矩阵`, R`$N\times N$`, 's i j equals cosine of q i and d j', R`归一化后即 $QD^\top$`],
          }, { say: 'L equals minus one over N times the sum over i of the log of exp of s i i over tau, divided by the sum over j of exp of s i j over tau.', gist: R`读出来就是：logits $=QD^\top/\tau$，标签 $=$ 对角线 $(0,1,\dots,N-1)$，做**行交叉熵**。实现就是 {{F.cross_entropy(S / tau, arange(N))}}。` }),
          DER({
            title: R`InfoNCE 就是 $N$ 类交叉熵`,
            goal: R`把第 $i$ 行打分看成 logits，正样本下标看成类别标签。`,
            steps: [
              [R`z^{(i)}=\big(s_{i1},\dots,s_{iN}\big)/\tau\in\mathbb{R}^N,\qquad y^{(i)}=i`, R`每个 query 是一个样本，类别 = “哪个 doc 是我的配对”。`],
              [R`-\log\frac{\exp(s_{ii}/\tau)}{\sum_j\exp(s_{ij}/\tau)} = -\log\mathrm{softmax}\big(z^{(i)}\big)_{i}=\mathrm{CE}\big(y^{(i)},\,z^{(i)}\big)`, R`与 7.3 的交叉熵逐字相同。`],
              [R`\frac{\partial\,\mathrm{CE}}{\partial s_{ij}}=\frac{1}{\tau}\big(p_{ij}-\mathbb{1}[i=j]\big)`, R`沿用 $\nabla_z=p-e_y$，再乘链式因子 $1/\tau$：正样本被拉近，每个负样本按其 softmax 概率被推开——越像正样本的负样本推得越狠。`],
              [R`\text{全部打分相等时：}\ \mathcal{L}=-\log\frac1N=\log N`, R`随机初始化的基线；$\mathcal{L}\ge0$。`],
              [R`I(x;c)\ \ge\ \log N-\mathcal{L}_N`, R`van den Oord et al. §2.3（证明见附录）：最小化 InfoNCE 即最大化互信息的下界，且 $N$ 越大越紧。因为 $\mathcal{L}\ge0$，这个下界不可能超过 $\log N$——想“证明”更多互信息需要更大的 $N$，这是大 batch / 多负样本的理论动机之一。`],
            ],
          }),
          W('infonce'),
          NUM({
            k: '计算', q: R`$N=256$，训练初期所有相似度几乎相等。InfoNCE 损失约为多少（nats）？`,
            a: Math.log(256), tol: 0.01, e: R`$\ln256=8\ln2\approx5.545$。训练曲线从这里开始下降是正常的。`,
          }),
          NUM({
            k: '计算', q: R`$N=1024$，InfoNCE 损失降到 $\mathcal{L}=2.0$。由 $I\ge\log N-\mathcal{L}$ 得到的互信息下界是多少（nats）？`,
            a: Math.log(1024) - 2, tol: 0.01, e: R`$\ln1024-2=6.931-2\approx4.93$ nats。`,
          }),
          MC({
            k: '概念', q: R`把温度 $\tau$ 从 0.1 降到 0.02，最直接的效果是：`,
            o: [R`每行 softmax 更尖锐，梯度更集中在最难（最像正样本）的负样本上`, R`损失下界变成 $\log(N/\tau)$`, R`余弦相似度的取值范围变大`, R`负样本数变多`],
            a: 0, e: R`$\tau$ 只缩放 logits；$\partial\mathcal L/\partial s_{ij}\propto p_{ij}$，尖锐化后 $p_{ij}$ 集中在打分最高的负样本上。`,
          }),
          MC({
            k: '找错', q: R`一个 batch 里两个不同 query 恰好以**同一篇文档**为正样本，并作为两行分别出现。批内 InfoNCE 会：`,
            o: [R`把这篇文档当作另一行 query 的负样本推开（假负样本），给出错误梯度`, R`自动识别并跳过`, R`损失变为负数`, R`没有任何影响`],
            a: 0, e: R`标签只认对角线：第 $i$ 行里与 $d_i$ 内容相同的 $d_j$（$j\ne i$）被当负样本。工程上要对 batch 去重，或用 mask 屏蔽已知正样本。`,
          }),
        ],
      },
      /* ------------------------------------------------------------------ */
      {
        id: '7.11', title: '嵌入检索与校准', en: 'Embedding retrieval & calibration', min: 25, t: ['7h'],
        blocks: [
          T`三种检索打分：点积 $u^\top v$、余弦 $\frac{u^\top v}{\|u\|\|v\|}$、L2 距离 $\|u-v\|_2$。它们由一个恒等式联系：`,
          D(R`⟦l2:\|u-v\|_2^2⟧ = ⟦nu:\|u\|_2^2⟧ + ⟦nv:\|v\|_2^2⟧ - ⟦dot:2\,u^\top v⟧\ \ ⟦eq:\overset{\text{unit}}{=}\ 2-2\cos(u,v)⟧`, {
            l2: [R`欧氏距离平方`, R`标量 $\ge0$`, 'the squared L two distance between u and v', R`越小越相似`],
            nu: [R`query 范数平方`, R`标量`, 'norm of u squared', R`对同一个 query 的所有候选相同——不影响排序`],
            nv: [R`文档范数平方`, R`标量`, 'norm of v squared', R`随文档变化：这就是点积和 L2 排序不同的来源`],
            dot: [R`两倍点积`, R`标量`, 'two u transpose v', R`点积越大距离越小`],
            eq: [R`单位向量（$\|u\|=\|v\|=1$）时`, R`标量`, 'equals two minus two cosine, for unit vectors', R`于是“按余弦降序 = 按点积降序 = 按 L2 升序”`],
          }, { say: 'The squared L two distance equals the norm of u squared plus the norm of v squared minus two u transpose v; for unit vectors this is two minus two cosine.' }),
          T`没归一化时，按点积检索是[[最大内积搜索|maximum inner product search, MIPS]]：长向量占便宜。很多 ANN 库原生支持 L2 或余弦；对归一化嵌入三者等价，可以直接互换索引类型。

[[近似最近邻|approximate nearest neighbor, ANN]]：暴力检索每个 query 是 $O(Nd)$。HNSW（分层邻近图上贪心游走）、IVF（先粗聚类，只搜最近的几个簇）、PQ（把向量切段做码本量化，压缩存储并加速距离计算）用少量**召回率**（recall@k 相对暴力结果）换取数量级的速度。`,
          W('retrieval'),
          NOTE('eng', R`agent memory / RAG 里的直接推论：

- **度量要与训练一致**：用余弦训练的模型（多数 sentence-embedding 模型）就归一化后用点积/内积索引；用未归一化点积训练的（如 DPR）不要随手归一化，范数可能携带信息。
- 写入时一次归一化，查询时只做内积，最省事。
- 相似度阈值（如 “cos > 0.8 才算命中”）**不是概率**，换模型或换 $\tau$ 就要重标；需要概率意义时用下面的校准方法在验证集上拟合。`),
          NUM({
            k: '计算', q: R`两个单位向量的余弦相似度为 0.8。它们的欧氏距离**平方**是多少？`,
            a: 0.4, tol: 0.001, e: R`$2-2\times0.8=0.4$（距离本身 $\approx0.632$）。`,
          }),
          MC({
            k: '计算', q: R`$q=(1,0)$，$d_1=(0.9,\,0.1)$，$d_2=(3,\,3)$。按点积和按余弦，排第一的分别是：`,
            o: [R`点积选 $d_2$，余弦选 $d_1$`, R`都选 $d_1$`, R`都选 $d_2$`, R`点积选 $d_1$，余弦选 $d_2$`],
            a: 0, e: R`点积：$0.9$ vs $3$ ⇒ $d_2$。余弦：$0.9/\|d_1\|=0.9/0.906\approx0.994$ vs $3/4.243\approx0.707$ ⇒ $d_1$。长向量在 MIPS 中占优。`,
          }),
          H`校准`,
          T`[[校准|calibration]]：置信度为 0.8 的预测应当有 80% 是对的。把 $n$ 个样本按置信度分进 $M$ 个区间 $B_m$：`,
          D(R`⟦ECE:\mathrm{ECE}⟧ = \sum_{m=1}^{M} ⟦w:\frac{|B_m|}{n}⟧\,\big|⟦acc:\mathrm{acc}(B_m)⟧ - ⟦conf:\mathrm{conf}(B_m)⟧\big|`, {
            ECE: [R`期望校准误差（expected calibration error）`, R`标量 $\in[0,1]$`, 'E C E', R`0 表示完美校准（在该分箱下）`],
            w: [R`区间权重`, R`占比`, 'size of B m over n', R`样本多的区间权重大`],
            acc: [R`区间内准确率`, R`$[0,1]$`, 'accuracy of B m', R`预测正确的比例`],
            conf: [R`区间内平均置信度`, R`$[0,1]$`, 'confidence of B m', R`$\hat p_i=\max_k p_{ik}$ 的平均`],
          }, { say: 'E C E equals the sum over bins of the fraction of samples in the bin times the absolute gap between accuracy and confidence.', cite: R`Guo et al., *On Calibration of Modern Neural Networks*, ICML 2017, Eq. (3)。` }),
          T`**温度缩放**：在验证集上拟合一个标量 $T>0$（最小化 NLL），预测时用 $\hat q_i=\max_k\mathrm{softmax}(z_i/T)^{(k)}$（Guo et al. Eq. 9）。$T$ 不改变 argmax，所以**准确率不变**，只修正置信度；现代深网通常过度自信，拟合出 $T>1$。`,
          W('calib'),
          NUM({
            k: '计算', q: R`两个区间：区间 1 有 40 个样本，平均置信度 0.9、准确率 0.75；区间 2 有 60 个样本，置信度 0.6、准确率 0.6。ECE 是多少？`,
            a: 0.06, tol: 0.0005, e: R`$0.4\times|0.75-0.9|+0.6\times0=0.06$。`,
          }),
          MC({
            k: '概念', q: R`对一个过度自信的分类器做温度缩放后：`,
            o: [R`准确率不变，拟合出的 $T>1$ 使置信度下降`, R`准确率提高`, R`拟合出的 $T<1$`, R`argmax 可能改变`],
            a: 0, e: R`除以正数 $T$ 不改变 logits 的大小顺序，argmax 不变；$T>1$ 让分布更平，置信度下降，更接近实际准确率。`,
          }),
        ],
      },
    ],
    checkpoint: [
      MC({ t: ['7a'], k: '形状', q: R`$O\in\{0,1\}^{T\times|V|}$（每行 one-hot），$E\in\mathbb{R}^{|V|\times d}$。$OE$ 的第 $t$ 行是什么？`, o: [R`$E$ 的第 $x_t$ 行，即 token $x_t$ 的嵌入`, R`$E$ 的第 $t$ 列`, R`$E$ 所有行的平均`, R`一个 $|V|$ 维向量`], a: 0, e: R`one-hot 行向量左乘 $E$ 就是选出对应行；形状 $T\times d$。` }),
      MC({ t: ['7a'], k: '概念', q: R`$|V|=50257$，$d=768$。输出层与输入嵌入**共享权重**时，输出投影额外需要多少参数（不计偏置）？`, o: [R`0`, R`$|V|d\approx 38.6$M`, R`$d^2$`, R`$2|V|d$`], a: 0, e: R`$W_U=E^\top$ 直接复用 $E$，不新增参数。不共享则需再加 $|V|d$。` }),
      NUM({ t: ['7b'], k: '计算', q: R`一段 4 个 token 的文本，模型给出的总对数概率 $\sum_t\log p_\theta(x_t\mid x_{<t})=-6$（nats）。困惑度是多少？`, a: Math.exp(1.5), tol: 0.01, e: R`平均 NLL $=6/4=1.5$，$\mathrm{PPL}=e^{1.5}\approx4.48$。` }),
      MC({ t: ['7b'], k: '概念', q: R`teacher forcing 指的是：`, o: [R`训练时每个位置都条件于**真实**前缀 $x_{<t}$，而非模型自己生成的 token`, R`推理时用教师模型生成前缀`, R`用教师模型的软标签做监督`, R`只训练最后一个位置`], a: 0, e: R`因此训练可以一次前向并行计算所有位置；推理时只能条件于自己的输出（训练/推理分布差异称 exposure bias）。用教师软标签是蒸馏，不是 teacher forcing。` }),
      NUM({ t: ['7c'], k: '计算', q: R`两个 token 的 logits 为 $(\ln 3,\ 0)$。温度 $T=2$ 时第一个 token 的概率是多少？`, a: Math.sqrt(3) / (Math.sqrt(3) + 1), tol: 0.003, e: R`$e^{\ln3/2}=\sqrt3\approx1.732$，$1.732/2.732\approx0.634$（$T=1$ 时是 0.75，升温后变平）。` }),
      MS({ t: ['7c'], k: '概念', q: R`哪些说法正确？`, o: [R`所有 logits 减去 $\max_j z_j$ 不改变 softmax 输出`, R`top-$k$ 取 $k=1$ 等价于贪心解码`, R`top-$p$ 取 $p=1$ 保留完整分布`, R`所有 logits 乘以 2 不改变 softmax 输出`], a: [0, 1, 2], e: R`平移不变，缩放会变：乘 2 等价于 $T=0.5$，分布更尖锐。` }),
      MC({ t: ['7d'], k: '形状', q: R`$X\in\mathbb{R}^{n\times d_{\text{model}}}$，$W_i^Q\in\mathbb{R}^{d_{\text{model}}\times d_k}$，$W_i^V\in\mathbb{R}^{d_{\text{model}}\times d_v}$。自注意力中 $\mathrm{head}_i$ 的形状？`, o: [R`$n\times d_v$`, R`$n\times n$`, R`$d_k\times d_v$`, R`$n\times d_{\text{model}}$`], a: 0, e: R`$\mathrm{softmax}(\cdot)\in\mathbb{R}^{n\times n}$ 乘 $XW_i^V\in\mathbb{R}^{n\times d_v}$。拼接 $h$ 个后再乘 $W^O$ 才回到 $d_{\text{model}}$。` }),
      MC({ t: ['7d'], k: '概念', q: R`若 $q,k$ 分量独立、均值 0、方差 1，**不**除以 $\sqrt{d_k}$ 的后果是：`, o: [R`打分方差为 $d_k$，大 $d_k$ 时 softmax 饱和、梯度很小`, R`打分方差为 $1/d_k$，注意力趋于均匀`, R`打分均值随 $d_k$ 线性增长`, R`没有影响，softmax 平移不变`], a: 0, e: R`$\mathrm{Var}(q\cdot k)=d_k$。尺度问题不是平移问题，softmax 对缩放不是不变的。` }),
      MC({ t: ['7e'], k: '读式', q: R`RoPE 下打分 $q_m^\top k_n=x_m^\top W_q^\top R^d_{\Theta,n-m}W_kx_n$。它依赖于：`, o: [R`两个 token 的内容与相对位置 $n-m$`, R`两个 token 的内容与绝对位置 $m,n$ 各自`, R`只有相对位置`, R`只有内容`], a: 0, e: R`$R_m^\top R_n=R_{n-m}$ 把绝对位置消掉，只剩差；内容通过 $x_m,x_n$ 进入。` }),
      MC({ t: ['7e'], k: '概念', q: R`正弦位置编码满足 $PE_{p+k}=M_k\,PE_p$。矩阵 $M_k$ 是：`, o: [R`块对角的二维旋转（每对维度一个），只依赖 $k$`, R`依赖 $p$ 的任意矩阵`, R`单位矩阵`, R`对角矩阵 $\mathrm{diag}(\cos\omega_ik)$`], a: 0, e: R`和角公式：每对 $(\sin,\cos)$ 被旋转 $\omega_ik$ 角，与 $p$ 无关。只取 $\cos$ 的对角矩阵丢了 $\sin$ 的交叉项。` }),
      NUM({ t: ['7f'], k: '计算', q: R`$d=1024$，FFN 宽 $4d$。一个 Transformer 层（注意力 + FFN，不计偏置与 norm）约多少参数？（单位：百万）`, a: 12 * 1024 * 1024 / 1e6, tol: 0.02, unit: 'M', e: R`$12d^2=12\times1{,}048{,}576\approx12.58$M。` }),
      MC({ t: ['7f'], k: '找错', q: R`下面哪个是 **RMSNorm** 的正确公式（$\epsilon$ 为小常数）？`, o: [R`$\gamma\odot x\,/\sqrt{\tfrac1d\sum_i x_i^2+\epsilon}$`, R`$\gamma\odot(x-\mu)/\sqrt{\sigma^2+\epsilon}+\beta$`, R`$\gamma\odot x/\|x\|_2$`, R`$\gamma\odot x/\sqrt{\sigma^2+\epsilon}$，$\sigma^2$ 为方差`], a: 0, e: R`第二个是 LayerNorm；$x/\|x\|_2$ 差了一个 $\sqrt d$ 因子；用方差（减过均值的）作分母却不减均值，两者都不是。` }),
      NUM({ t: ['7g'], k: '计算', q: R`对 $d=k=1024$ 的矩阵用 $r=16$ 的 LoRA。可训练参数有多少个？`, a: 16 * 2048, tol: 0, e: R`$r(d+k)=16\times2048=32{,}768$，约为全量 $1{,}048{,}576$ 的 3.1%。` }),
      MC({ t: ['7g'], k: '概念', q: R`对称 $b$ 位量化中，scale 由张量的 $\max|x|$ 决定。一个比其他权重大 50 倍的离群值会：`, o: [R`把 $s$ 撑大约 50 倍，其余权重的取整误差上界 $s/2$ 随之变大`, R`只影响离群值自身的误差`, R`减小 MSE`, R`改变 zero-point`], a: 0, e: R`$s=\max|x|/(2^{b-1}-1)$ 由离群值决定；其他值只能落在少数格点上。对称量化 $z=0$ 恒定。对策：按通道 / 按组 scale，或单独处理离群值。` }),
      NUM({ t: ['7h'], k: '计算', q: R`InfoNCE 一行：$N=4$，正样本打分 $s_{ii}/\tau=2$，三个负样本打分 $s_{ij}/\tau=0$。该行损失是多少？`, a: Math.log(1 + 3 * Math.exp(-2)), tol: 0.002, e: R`$-\log\frac{e^2}{e^2+3}=\log(1+3e^{-2})=\log1.406\approx0.341$。` }),
      MC({ t: ['7h'], k: '概念', q: R`嵌入都已 L2 归一化。关于 top-$k$ 检索结果：`, o: [R`按余弦、按内积、按 L2 距离（升序）三者完全相同`, R`L2 与余弦相反`, R`只有内积与余弦相同，L2 不同`, R`三者一般都不同`], a: 0, e: R`$\|u-v\|^2=2-2\cos$，单调递减关系；单位向量时内积就是余弦。` }),
    ],
  });
})();
