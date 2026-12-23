/* Entry diagnostic: ~3 quick reading-skill probes per module (m0–m8). Each item: m = module id, t = target. */
(function () {
  const { R, MC, MS, NUM } = Course.h;

  const items = [
    /* ---- m0 读式方法 ---- */
    MC({ m: 'm0', t: ['0a'], k: '骨架', q: R`$$f(x+\delta)\approx f(x)+\nabla f(x)^\top\delta$$ 这一行在说什么？`, o: [R`一阶近似，$\delta$ 小时成立`, R`对所有 $\delta$ 成立的恒等式`, R`$f$ 的定义`, R`一个下界`], a: 0, e: R`主关系符是 $\approx$：近似。它来自一阶泰勒展开，误差是 $o(\|\delta\|)$。` }),
    MC({ m: 'm0', t: ['0c'], k: '指标', q: R`$$z_j=\sum_{i=1}^{n}\alpha_{ij}\,v_i$$ 中的自由指标是？`, o: [R`$j$`, R`$i$`, R`$i$ 和 $j$`, R`没有`], a: 0, e: R`$i$ 被求和绑定；左边只剩 $j$。` }),
    MC({ m: 'm0', t: ['0d'], k: '随机性', q: R`为什么 $\nabla_\phi\,\mathbb{E}_{z\sim q_\phi}[f(z)]$ 不能直接写成 $\mathbb{E}_{z\sim q_\phi}[\nabla_\phi f(z)]$？`, o: [R`采样分布本身依赖 $\phi$`, R`$f$ 不可微`, R`$z$ 是离散的`, R`期望不是线性的`], a: 0, e: R`$f(z)$ 不含 $\phi$，$\phi$ 只出现在权重 $q_\phi$ 里；直接交换会漏掉全部梯度。需要 score function 或重参数化。` }),

    /* ---- m1 记号与语言 ---- */
    MC({ m: 'm1', t: ['1b'], k: '翻译', q: R`哪个式子说“**同一个** $\theta$ 让所有样本损失为 0”？`, o: [R`$\exists\theta\ \forall i:\ \ell_i(\theta)=0$`, R`$\forall i\ \exists\theta:\ \ell_i(\theta)=0$`, R`$\forall\theta\ \forall i:\ \ell_i(\theta)=0$`, R`$\exists i\ \exists\theta:\ \ell_i(\theta)=0$`], a: 0, e: R`$\theta$ 必须在外层先选定。` }),
    NUM({ m: 'm1', t: ['1c'], k: '计算', q: R`$$\log_2\prod_{i=1}^{4}2^{\,i}=\ ?$$`, a: 10, tol: 0, e: R`$\sum_{i=1}^4 i=10$。` }),
    MC({ m: 'm1', t: ['1d'], k: '概念', q: R`$\arg\max_\theta\prod_i p_\theta(x_i)$ 与 $\arg\max_\theta\sum_i\log p_\theta(x_i)$ 的关系？`, o: [R`相同，因为 $\log$ 严格递增`, R`只在样本足够多时相同`, R`相差一个常数`, R`一般不同`], a: 0, e: R`严格递增变换不改变 $\arg\max$ 的位置（值会变，位置不变）。` }),

    /* ---- m2 线性代数 ---- */
    MC({ m: 'm2', t: ['2a'], k: '形状', q: R`$X\in\mathbb{R}^{B\times n\times d}$，$W\in\mathbb{R}^{d\times k}$，$XW$（按最后一维做矩阵乘）的形状？`, o: [R`$B\times n\times k$`, R`$B\times d\times k$`, R`$n\times k$`, R`$B\times k$`], a: 0, e: R`批维与序列维原样保留，最后一维 $d\to k$。` }),
    NUM({ m: 'm2', t: ['2b'], k: '计算', q: R`$x=(1,0)$，$y=(1,1)$。余弦相似度 $\cos(x,y)=\ ?$`, a: Math.SQRT1_2, tol: 0.005, e: R`$\frac{x^\top y}{\|x\|\|y\|}=\frac{1}{1\cdot\sqrt2}\approx0.707$。` }),
    MC({ m: 'm2', t: ['2d'], k: '概念', q: R`对称矩阵 $A$ 是半正定（PSD）的定义？`, o: [R`$\forall x:\ x^\top Ax\ge0$`, R`所有元素 $\ge0$`, R`$\det A\ge 0$`, R`$A=A^{-1}$`], a: 0, e: R`PSD 是关于二次型的条件，等价于所有特征值 $\ge0$。元素非负既不必要也不充分。` }),
    MC({ m: 'm2', t: ['2e'], k: '概念', q: R`在 Frobenius 范数意义下，矩阵 $A$ 的最佳秩 $k$ 近似是？`, o: [R`保留 SVD 中最大的 $k$ 个奇异值及其奇异向量`, R`保留 $A$ 的前 $k$ 列`, R`保留绝对值最大的 $k$ 个元素`, R`保留最大的 $k$ 个特征值（对任意非对称 $A$）`], a: 0, e: R`Eckart–Young 定理：截断 SVD $\sum_{i\le k}\sigma_iu_iv_i^\top$ 最优，误差 $=\sqrt{\sum_{i>k}\sigma_i^2}$。` }),

    /* ---- m3 微积分 ---- */
    MC({ m: 'm3', t: ['3a'], k: '形状', q: R`$f(x)=a^\top x$，$a,x\in\mathbb{R}^d$。$\nabla_x f$ 是？`, o: [R`$a$`, R`$x$`, R`$a^\top$（标量）`, R`$aa^\top$`], a: 0, e: R`$\partial f/\partial x_j=a_j$。梯度与 $x$ 同形状。` }),
    MC({ m: 'm3', t: ['3b'], k: '形状', q: R`$f:\mathbb{R}^n\to\mathbb{R}^m$ 的 Jacobian $\partial f/\partial x$（分子布局）形状？`, o: [R`$m\times n$`, R`$n\times m$`, R`$m$`, R`$n\times n$`], a: 0, e: R`行对应输出分量，列对应输入分量：$J_{ij}=\partial f_i/\partial x_j$。` }),
    MC({ m: 'm3', t: ['3c'], k: '形状', q: R`$h=Wx$，$W\in\mathbb{R}^{m\times n}$，$L=\ell(h)$ 为标量。$\nabla_W L$ 等于？`, o: [R`$(\nabla_h L)\,x^\top$`, R`$x\,(\nabla_h L)^\top$`, R`$W^\top\nabla_h L$`, R`$(\nabla_h L)^\top x$`], a: 0, e: R`形状检查：$(m\times1)(1\times n)=m\times n$，与 $W$ 同形。$W^\top\nabla_h L$ 是对 $x$ 的梯度。` }),

    /* ---- m4 概率 ---- */
    MC({ m: 'm4', t: ['4a'], k: '读式', q: R`$p(x)=\int p(x,z)\,dz$ 这一步叫什么？`, o: [R`边缘化：把 $z$ 积掉`, R`贝叶斯公式`, R`条件化`, R`重参数化`], a: 0, e: R`对联合分布积掉一个变量得到边缘分布（marginal）。` }),
    NUM({ m: 'm4', t: ['4b'], k: '计算', q: R`患病率 1%；检测灵敏度 $\Pr(+\mid D)=0.9$；假阳性率 $\Pr(+\mid \neg D)=0.09$。$\Pr(D\mid +)\approx\ ?$`, a: 0.009 / (0.009 + 0.0891), tol: 0.005, e: R`$\frac{0.01\cdot0.9}{0.01\cdot0.9+0.99\cdot0.09}=\frac{0.009}{0.0981}\approx0.092$。基数率主导。` }),
    NUM({ m: 'm4', t: ['4c'], k: '计算', q: R`$\mathrm{Var}(X)=4$。$\mathrm{Var}(3X+1)=\ ?$`, a: 36, tol: 0, e: R`$\mathrm{Var}(aX+b)=a^2\mathrm{Var}(X)=9\cdot4$。` }),
    MC({ m: 'm4', t: ['4e'], k: '概念', q: R`蒙特卡洛估计 $\frac1N\sum_{i=1}^N f(x_i)$ 的标准误差要减半，$N$ 需要？`, o: [R`变为 4 倍`, R`变为 2 倍`, R`变为 $\sqrt2$ 倍`, R`变为 8 倍`], a: 0, e: R`标准误差 $=\sigma/\sqrt N$。` }),

    /* ---- m5 信息论 ---- */
    NUM({ m: 'm5', t: ['5a'], k: '计算', q: R`8 个等可能结果的均匀分布，熵是多少 bits？`, a: 3, tol: 0, e: R`$H=\log_2 8=3$。` }),
    MC({ m: 'm5', t: ['5b'], k: '概念', q: R`$p$ 是双峰分布，$q$ 是单峰高斯。最小化 $\mathrm{KL}(p\,\|\,q)$（对 $q$）的结果通常是？`, o: [R`$q$ 变宽，覆盖两个峰（mode covering）`, R`$q$ 锁定其中一个峰（mode seeking）`, R`两种 KL 结果相同`, R`$q$ 收缩为一个点`], a: 0, e: R`前向 KL 在 $p>0$ 而 $q\approx0$ 处惩罚极大，迫使 $q$ 覆盖 $p$ 的全部质量。反向 KL $\mathrm{KL}(q\|p)$ 才倾向锁定单峰。` }),
    NUM({ m: 'm5', t: ['5d'], k: '计算', q: R`语言模型在测试集上的平均每 token NLL 为 $\ln 4$ nats。困惑度（perplexity）是？`, a: 4, tol: 0.01, e: R`$\mathrm{PPL}=\exp(\text{平均 NLL})=4$：相当于每步在 4 个等可能 token 中猜。` }),

    /* ---- m6 优化 ---- */
    MC({ m: 'm6', t: ['6a'], k: '概念', q: R`小批量梯度 $\frac{1}{B}\sum_{i\in\mathcal{B}}\nabla\ell_i(\theta)$（均匀随机抽样）与全量梯度的关系？`, o: [R`是它的无偏估计`, R`恒等于它`, R`总是比它小`, R`是它的上界`], a: 0, e: R`期望等于全量平均梯度；方差随 $B$ 增大而减小。` }),
    MC({ m: 'm6', t: ['6b'], k: '读式', q: R`Adam：$m_t=\beta_1m_{t-1}+(1-\beta_1)g_t$，$m_0=0$，$\hat m_t=m_t/(1-\beta_1^t)$。$t=1$ 时 $\hat m_1$ 等于？`, o: [R`$g_1$`, R`$(1-\beta_1)g_1$`, R`$\beta_1 g_1$`, R`$0$`], a: 0, e: R`$m_1=(1-\beta_1)g_1$，除以 $1-\beta_1$ 得 $g_1$。偏差校正抵消了零初始化。` }),
    MC({ m: 'm6', t: ['6c'], k: '概念', q: R`AdamW 与 “Adam + L2 正则” 的关键区别？`, o: [R`AdamW 的衰减项直接作用于权重，不经过自适应分母 $\sqrt{\hat v_t}$`, R`AdamW 不用动量`, R`AdamW 不做偏差校正`, R`两者在 Adam 中完全等价`], a: 0, e: R`L2 的梯度 $\lambda\theta$ 进入 $g_t$ 后会被 $1/\sqrt{\hat v_t}$ 逐坐标缩放；解耦权重衰减 $\theta\leftarrow\theta-\eta\lambda\theta$ 不会。SGD 下两者才等价（差一个系数换算）。` }),

    /* ---- m7 LLM ---- */
    NUM({ m: 'm7', t: ['7a'], k: '计算', q: R`嵌入矩阵 $E\in\mathbb{R}^{|\mathcal{V}|\times d}$，$|\mathcal{V}|=50000$，$d=1024$。参数个数？（可输入表达式）`, a: 50000 * 1024, tol: 0, ph: '如 50000*1024', e: R`$51{,}200{,}000\approx5.1\times10^7$。` }),
    MC({ m: 'm7', t: ['7c'], k: '概念', q: R`采样分布 $p_i\propto\exp(z_i/T)$。温度 $T\to0^+$ 时？`, o: [R`趋于 one-hot 于 $\arg\max_i z_i$（贪心解码）`, R`趋于均匀分布`, R`不变`, R`趋于 one-hot 于 $\arg\min_i z_i$`], a: 0, e: R`差值 $(z_i-z_j)/T$ 被放大，最大 logit 的概率趋于 1。$T\to\infty$ 才趋于均匀。` }),
    MC({ m: 'm7', t: ['7d'], k: '形状', q: R`单头自注意力，$n$ 个 token，$Q,K\in\mathbb{R}^{n\times d_k}$。$\mathrm{softmax}(QK^\top/\sqrt{d_k})$ 的形状与归一化方向？`, o: [R`$n\times n$，每行和为 1`, R`$n\times n$，每列和为 1`, R`$d_k\times d_k$，每行和为 1`, R`$n\times d_k$，每行和为 1`], a: 0, e: R`第 $i$ 行是第 $i$ 个 query 在所有 key 上的分布。` }),
    NUM({ m: 'm7', t: ['7g'], k: '计算', q: R`LoRA：$\Delta W=BA$，$B\in\mathbb{R}^{d\times r}$，$A\in\mathbb{R}^{r\times k}$，$d=k=4096$，$r=8$。可训练参数个数？`, a: 8 * (4096 + 4096), tol: 0, e: R`$r(d+k)=8\times8192=65536$，而全量 $dk\approx1.68\times10^7$，约 0.4%。` }),
    MC({ m: 'm7', t: ['7h'], k: '概念', q: R`向量都已 $\ell_2$ 归一化。按余弦相似度、点积、欧氏距离（升序）检索，Top-k 结果？`, o: [R`三者相同`, R`只有余弦与点积相同`, R`三者都不同`, R`只有点积与欧氏距离相同`], a: 0, e: R`$\|q\|=\|k\|=1$ 时 $\cos=q^\top k$，且 $\|q-k\|^2=2-2q^\top k$，排序一致。` }),

    /* ---- m8 生成模型与 RL ---- */
    MC({ m: 'm8', t: ['8a'], k: '概念', q: R`VAE 的 ELBO 与 $\log p_\theta(x)$ 的关系？`, o: [R`$\mathrm{ELBO}\le\log p_\theta(x)$，差为 $\mathrm{KL}(q_\phi(z\mid x)\,\|\,p_\theta(z\mid x))$`, R`$\mathrm{ELBO}\ge\log p_\theta(x)$`, R`两者恒等`, R`无确定关系`], a: 0, e: R`$\log p(x)=\mathrm{ELBO}+\mathrm{KL}(q\|p(z\mid x))$，KL $\ge0$。` }),
    MC({ m: 'm8', t: ['8b'], k: '读式', q: R`扩散前向过程 $x_t=\sqrt{\bar\alpha_t}\,x_0+\sqrt{1-\bar\alpha_t}\,\epsilon$，$\epsilon\sim\mathcal{N}(0,I)$。$\bar\alpha_t\to0$ 时 $x_t$？`, o: [R`趋于标准高斯噪声，与 $x_0$ 无关`, R`趋于 $x_0$`, R`趋于 0`, R`方差趋于无穷`], a: 0, e: R`信号系数 $\to0$、噪声系数 $\to1$；方差保持在 $\bar\alpha_t\mathrm{Var}(x_0)+(1-\bar\alpha_t)$。` }),
    MC({ m: 'm8', t: ['8c'], k: '读式', q: R`策略梯度定理的常见形式？`, o: [R`$\nabla_\theta J=\mathbb{E}_{\pi_\theta}\big[\nabla_\theta\log\pi_\theta(a\mid s)\,A(s,a)\big]$`, R`$\nabla_\theta J=\mathbb{E}_{\pi_\theta}\big[\nabla_\theta A(s,a)\big]$`, R`$\nabla_\theta J=\nabla_\theta\log\mathbb{E}[R]$`, R`$\nabla_\theta J=\mathbb{E}\big[\pi_\theta(a\mid s)\nabla_\theta R\big]$`], a: 0, e: R`log-derivative trick：$\nabla\pi=\pi\nabla\log\pi$，把对采样分布的求导变成期望。式中不对 $A$ 求导，它只作为权重。` }),
    NUM({ m: 'm8', t: ['8e'], k: '计算', q: R`Bradley–Terry：$\Pr(y_w\succ y_l)=\sigma\big(r(x,y_w)-r(x,y_l)\big)$。若 $r(x,y_w)-r(x,y_l)=\ln 3$，概率是？`, a: 0.75, tol: 0.005, e: R`$\sigma(\ln3)=\frac{1}{1+e^{-\ln 3}}=\frac{1}{1+1/3}=0.75$。` }),
  ];
  /* explicit stable ids (dg.q1 …) so progress survives edits to the engine's auto-numbering */
  items.forEach((it, i) => { it.id = it.id || 'dg.q' + (i + 1); });
  Course.diagnostic(items);
})();
