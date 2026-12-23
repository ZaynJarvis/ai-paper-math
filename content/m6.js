(function () {
  const { R, T, H, EQ, D, W, NOTE, TABLE, MC, MS, NUM, DER } = Course.h;

  Course.module({
    id: 'm6', n: 6, title: '优化', short: '优化', en: 'Optimization', hours: '3 h',
    targets: [
      { id: '6a', text: '读 GD/SGD 更新式；知道 minibatch 梯度是全梯度的无偏估计；对学习率的单位与稳定上限 $\\eta<2/L$ 有直觉' },
      { id: '6b', text: '逐行读懂 Momentum（heavy-ball 与 EMA 两种写法）、RMSProp、Adam（一、二阶矩 EMA 与偏差校正 $\\hat m_t=m_t/(1-\\beta_1^t)$）' },
      { id: '6c', text: 'AdamW：区分解耦权重衰减与 L2 正则；说出为何二者在 SGD 中等价、在 Adam 中不等价' },
      { id: '6d', text: '读学习率日程公式（线性 warmup、cosine 衰减、$1/\\sqrt t$）与按全局范数的梯度裁剪' },
      { id: '6e', text: '凸性定义与 Jensen 不等式；用 Hessian 特征值、条件数 $\\kappa$ 解释 GD 的收敛速度、振荡与鞍点' },
      { id: '6f', text: '约束优化：写出拉格朗日函数与 KKT 条件；把正则化读成约束；认出论文里的 KL 约束 ↔ KL 惩罚' },
    ],
    units: [
      /* ------------------------------------------------------------ 6.1 */
      {
        id: '6.1', title: 'GD 与 SGD 的更新式', en: 'Gradient descent and SGD', min: 20, t: ['6a'],
        blocks: [
          T`论文里的优化器都写成**迭代式**：左边是新参数，右边是旧参数加一个“步”。先读形状：步必须与 $\theta$ 同形状。`,
          D(R`⟦new:\theta_{t+1}⟧ = ⟦old:\theta_t⟧ ⟦minus:-⟧ ⟦eta:\eta⟧\, ⟦grad:\nabla_\theta \mathcal{L}(\theta_t)⟧`, {
            new: [R`更新后的参数`, R`$\mathbb{R}^p$`, 'theta t plus one', R`下标 $t$ 是迭代步数，不是分量`],
            old: [R`当前参数`, R`$\mathbb{R}^p$`, 'theta t', R`梯度在这里求值`],
            minus: [R`沿负梯度走`, '—', 'minus', R`负梯度是局部下降最快的方向（在 $\ell_2$ 几何下）`],
            eta: [R`[[学习率|learning rate]]（步长）`, R`标量 $>0$，超参数`, 'eta', R`常随 $t$ 变化，写作 $\eta_t$（日程，见 6.7）`],
            grad: [R`损失在 $\theta_t$ 处的梯度`, R`$\mathbb{R}^p$，与 $\theta$ 同形状`, 'the gradient of L with respect to theta, evaluated at theta t', R`全批量（full-batch）时是所有样本的平均梯度`],
          }, { say: 'theta t plus one equals theta t minus eta times the gradient of L at theta t.', gist: R`[[梯度下降|gradient descent, GD]]：一步 = 学习率 × 负梯度。` }),
          T`$\mathcal{L}(\theta)=\frac1N\sum_{i=1}^N \ell_i(\theta)$ 时，全梯度要扫一遍数据。[[随机梯度下降|stochastic gradient descent, SGD]] 用随机抽取的小批量估计它：`,
          D(R`⟦g:g_t⟧ = ⟦avg:\frac{1}{B}\sum_{i\in ⟦batch:\mathcal{B}_t⟧}⟧ ⟦gi:\nabla_\theta \ell_i(\theta_t)⟧,\qquad ⟦unb:\mathbb{E}_{\mathcal{B}_t}\!\left[g_t\right] = \nabla_\theta\mathcal{L}(\theta_t)⟧`, {
            g: [R`小批量梯度`, R`$\mathbb{R}^p$，随机向量`, 'g t', R`取代 GD 中的 $\nabla\mathcal{L}$`],
            avg: [R`批内平均`, R`$i$ 是哑指标`, 'one over B times the sum over i in B t', R`$B=|\mathcal{B}_t|$ 是 batch size`],
            batch: [R`第 $t$ 步的小批量（下标集合）`, R`$\subset\{1,\dots,N\}$，随机`, 'script B t', R`每步均匀随机抽取，与 $\theta_t$ 无关`],
            gi: [R`单样本梯度`, R`$\mathbb{R}^p$`, 'gradient of l i at theta t', R`$\ell_i$ 是第 $i$ 个样本的损失`],
            unb: [R`[[无偏性|unbiasedness]]`, R`等式（对 $\mathcal{B}_t$ 的随机性取期望）`, 'the expectation over B t of g t equals the full gradient', R`均匀抽样时每个 $i$ 被选中的概率相同，平均后正好是 $\frac1N\sum_i\nabla\ell_i$`],
          }, { say: 'g t equals one over B times the sum over i in B t of the gradient of l i; its expectation over the batch equals the full gradient.', gist: R`SGD 的梯度是**无偏但有噪声**的估计。有放回抽样时 $\mathrm{Cov}[g_t]=\Sigma/B$（$\Sigma$ 为单样本梯度协方差），标准差 $\propto 1/\sqrt B$。` }),
          MC({
            k: '形状', q: R`$\theta\in\mathbb{R}^{p}$，$\mathcal{L}:\mathbb{R}^p\to\mathbb{R}$。$\nabla_\theta\mathcal{L}(\theta_t)$ 的形状？`,
            o: [R`标量`, R`$\mathbb{R}^p$`, R`$p\times p$`, R`$\mathbb{R}^{t}$`],
            a: 1, e: R`标量函数的梯度与自变量同形状。$p\times p$ 是 Hessian。`,
          }),
          MC({
            k: '概念', q: R`为什么 $\mathbb{E}_{\mathcal{B}_t}[g_t]=\nabla_\theta\mathcal{L}(\theta_t)$ 成立？`,
            o: [R`小批量均匀随机抽取且与 $\theta_t$ 无关，期望把批内平均变回全体平均`, R`因为 $\ell_i$ 是凸函数`, R`因为 batch size 足够大`, R`因为学习率足够小`],
            a: 0, e: R`无偏性只依赖抽样方式（每个样本被抽中的概率相等），与凸性、batch 大小、学习率都无关。batch 大小影响的是**方差**。`,
          }),
          T`**学习率的单位。** $\eta\, g$ 必须与 $\theta$ 同单位，而 $g$ 的单位是“损失/参数”，所以 $\eta$ 的单位是“参数²/损失”。推论：把损失乘以常数 $k$（例如把 token 平均改成 token 求和），SGD 的有效步长也乘以 $k$。`,
          T`**稳定上限。** 在 $f(\theta)=\tfrac12 a\theta^2$ 上，$\theta_{t+1}=(1-\eta a)\theta_t$：当且仅当 $|1-\eta a|<1$，即 $0<\eta<2/a$ 时收敛。多维时 $a$ 换成 Hessian 的最大特征值 $L$——**最陡的方向决定能用多大的学习率**。`,
          W('opt-gd1d'),
          NUM({
            k: '计算', q: R`$f(\theta)=2\theta^2$。GD 能收敛的最大学习率（上确界）是多少？`,
            a: 0.5, tol: 0.001, e: R`$f''=4=a$，稳定条件 $\eta<2/a=0.5$。`,
          }),
          NUM({
            k: '计算', q: R`$f(\theta)=2\theta^2$，$\theta_0=1$，$\eta=0.4$。一步 GD 后 $\theta_1=$？`,
            a: -0.6, tol: 0.001, e: R`$\theta_1=\theta_0-\eta f'(\theta_0)=1-0.4\cdot4=-0.6$。$1<\eta a=1.6<2$：越过最小值，振荡收敛。`,
          }),
          MC({
            k: '读式', q: R`用纯 SGD 训练，把损失从“对 $N=1000$ 个 token 取平均”改成“求和”。要让更新完全不变，学习率应该：`,
            o: [R`除以 1000`, R`乘以 1000`, R`除以 $\sqrt{1000}$`, R`不变`],
            a: 0, e: R`求和后的梯度是平均的 1000 倍，SGD 的步长 $\eta g$ 随之放大 1000 倍，学习率需除以 1000 抵消。（Adam 对梯度的整体缩放基本不敏感，见 6.4。）`,
          }),
        ],
      },
      /* ------------------------------------------------------------ 6.2 */
      {
        id: '6.2', title: '凸性、条件数与鞍点', en: 'Convexity, conditioning, saddles', min: 25, t: ['6e'],
        blocks: [
          D(R`⟦lhs:f\big(⟦mix:\lambda x+(1-\lambda)y⟧\big)⟧ ⟦le:\le⟧ ⟦rhs:\lambda f(x)+(1-\lambda) f(y)⟧,\quad ⟦q:\forall x,y,\ \lambda\in[0,1]⟧`, {
            lhs: [R`函数在连线上某点的值`, R`标量`, 'f of lambda x plus one minus lambda y', '—'],
            mix: [R`$x$ 与 $y$ 的凸组合`, R`与 $x$ 同空间`, 'lambda x plus one minus lambda y', R`$\lambda$ 从 0 到 1 扫过线段 $[y,x]$`],
            le: [R`不等式`, '—', 'is at most', R`图像在弦的**下方**`],
            rhs: [R`弦上对应点的值`, R`标量`, 'lambda f of x plus one minus lambda f of y', R`端点函数值的同权重平均`],
            q: [R`对所有点与权重成立`, R`量词`, 'for all x, y and lambda in zero one', R`缺这一句就不是定义`],
          }, { say: 'f of lambda x plus one minus lambda y is at most lambda f of x plus one minus lambda f of y, for all x, y and lambda in the unit interval.', gist: R`[[凸函数|convex function]]：弦在图像上方。等价刻画：一阶 $f(y)\ge f(x)+\nabla f(x)^\top(y-x)$（切线在下方）；二阶 $\nabla^2 f\succeq 0$。凸 ⇒ 任何局部极小都是全局极小。` }),
          T`把“两点加权平均”推广到“对分布取期望”，就是 [[Jensen 不等式|Jensen's inequality]]：$\varphi$ 凸 ⇒ $\varphi(\mathbb{E}[X])\le\mathbb{E}[\varphi(X)]$。$\log$ 是**凹**的，方向反过来：$\log\mathbb{E}[X]\ge\mathbb{E}[\log X]$——这正是 ELBO 是下界的原因（第 8 章）。`,
          MC({
            k: '读式', q: R`对正随机变量 $X$，哪个不等式**总**成立？`,
            o: [R`$\log\mathbb{E}[X]\ge\mathbb{E}[\log X]$`, R`$\log\mathbb{E}[X]\le\mathbb{E}[\log X]$`, R`$\mathbb{E}[X^2]\le(\mathbb{E}[X])^2$`, R`$e^{\mathbb{E}[X]}\ge\mathbb{E}[e^X]$`],
            a: 0, e: R`$\log$ 凹，Jensen 反向：$\log\mathbb{E}\ge\mathbb{E}\log$。$x^2$、$e^x$ 凸：$\mathbb{E}[X^2]\ge(\mathbb{E}X)^2$，$\mathbb{E}[e^X]\ge e^{\mathbb{E}X}$。`,
          }),
          MS({
            k: '概念', q: R`选出所有在其定义域上为**凸**的函数。`,
            o: [R`$\|x\|_2$`, R`$\log\sum_i e^{x_i}$`, R`$-\log x\ (x>0)$`, R`$x^3\ (x\in\mathbb{R})$`, R`$\sin x$`],
            a: [0, 1, 2], e: R`范数（三角不等式 + 齐次）凸；log-sum-exp 凸（Hessian $=\mathrm{diag}(p)-pp^\top\succeq0$，$p=\mathrm{softmax}(x)$）；$-\log x$ 的二阶导 $1/x^2>0$。$x^3$ 在 $x<0$ 处二阶导为负；$\sin$ 不凸。`,
          }),
          T`论文的收敛定理几乎总假设 [[$L$-光滑|$L$-smooth]] 与（有时）[[$\mu$-强凸|$\mu$-strongly convex]]，合起来是一个“夹逼”：`,
          D(R`⟦lo:\frac{\mu}{2}\|y-x\|^2⟧ \;\le\; ⟦gap:f(y)-f(x)-\nabla f(x)^\top(y-x)⟧ \;\le\; ⟦hi:\frac{L}{2}\|y-x\|^2⟧`, {
            lo: [R`强凸下界`, R`标量`, 'mu over two times the squared distance', R`函数至少以曲率 $\mu$ 向上弯；$\mu>0$ 保证唯一极小`],
            gap: [R`函数与切线的差（一阶 Taylor 余项）`, R`标量，凸时 $\ge 0$`, 'f of y minus the linear approximation at x', R`衡量“弯曲了多少”`],
            hi: [R`光滑上界`, R`标量`, 'L over two times the squared distance', R`曲率至多 $L$；由梯度 $L$-Lipschitz 可推出（凸时二者等价）`],
          }, { say: 'mu over two norm y minus x squared is at most f of y minus f of x minus the gradient at x dot y minus x, which is at most L over two norm y minus x squared.', gist: R`二次函数 $f=\tfrac12\theta^\top H\theta$ 时 $\mu=\lambda_{\min}(H)$，$L=\lambda_{\max}(H)$。比值 $\kappa=L/\mu$ 是[[条件数|condition number]]。` }),
          DER({
            title: R`GD 在二次函数上：每个特征方向独立收敛`,
            goal: R`$f(\theta)=\tfrac12(\theta-\theta^*)^\top H(\theta-\theta^*)$，$H\succ0$，特征值 $\mu=\lambda_1\le\dots\le\lambda_p=L$。求 GD 的误差演化。`,
            steps: [
              [R`\theta_{t+1}-\theta^* = \theta_t-\theta^*-\eta H(\theta_t-\theta^*) = (I-\eta H)(\theta_t-\theta^*)`, R`$\nabla f(\theta)=H(\theta-\theta^*)$，两边减去 $\theta^*$。`],
              [R`H=Q\Lambda Q^\top,\quad z_t := Q^\top(\theta_t-\theta^*)\ \Rightarrow\ z_{t+1}=(I-\eta\Lambda)\,z_t`, R`对称矩阵正交对角化；在特征基下 $I-\eta\Lambda$ 是对角阵，各坐标解耦。`],
              [R`z_{t,i} = (1-\eta\lambda_i)^t\, z_{0,i}`, R`每个方向是一个一维问题，收缩因子 $1-\eta\lambda_i$。`],
              [R`\text{收敛} \iff \max_i|1-\eta\lambda_i|<1 \iff 0<\eta<\frac{2}{L}`, R`最陡方向（$\lambda_p=L$）最先失稳。`],
              [R`\eta=\tfrac1L:\ \text{最慢因子}\ 1-\tfrac{\mu}{L}=1-\tfrac1\kappa;\qquad \eta^*=\tfrac{2}{L+\mu}:\ \text{因子}\ \tfrac{\kappa-1}{\kappa+1}`, R`令两端因子 $1-\eta\mu=\eta L-1$ 相等得最优固定步长。误差缩小 $e$ 倍大约需要 $\kappa$ 步（$\eta=1/L$ 时）。`],
            ],
            end: R`**读法**：$\kappa$ 大 ⇒ 平缓方向走得慢、陡峭方向在 $\eta$ 接近 $2/L$ 时来回振荡。预条件（Adam 的逐坐标缩放、二阶方法）本质上都在减小有效 $\kappa$。`,
          }),
          NUM({
            k: '计算', q: R`$H=\mathrm{diag}(1,\,100)$。条件数 $\kappa=$？`,
            a: 100, tol: 0.01, e: R`$\kappa=\lambda_{\max}/\lambda_{\min}=100/1$。`,
          }),
          NUM({
            k: '计算', q: R`同上，GD 取 $\eta=1/L$。最慢方向每步的误差收缩因子是多少？`,
            a: 0.99, tol: 0.0005, e: R`$1-\eta\lambda_{\min}=1-1/100=0.99$：误差缩小 $e$ 倍要约 100 步。`,
          }),
          T`[[鞍点|saddle point]]：$\nabla f=0$ 但 Hessian 既有正特征值也有负特征值，如 $f=x^2-y^2$ 在原点。高维非凸问题中，高损失的临界点大多是鞍点而非坏的局部极小（Dauphin et al., 2014）。GD 在鞍点附近梯度很小，会长时间停滞；噪声与逐坐标归一化有助于逃离（6.5 可视化）。`,
          MC({
            k: '概念', q: R`某临界点 $\nabla f(\theta_0)=0$，Hessian 特征值为 $\{3,\ 0.5,\ -2\}$。它是：`,
            o: [R`局部极小`, R`局部极大`, R`鞍点`, R`无法判断`],
            a: 2, e: R`特征值有正有负 ⇒ 沿某些方向向上弯、沿 $-2$ 对应的方向向下弯：鞍点。全正 ⇒ 极小；全负 ⇒ 极大；有零特征值且其余同号时二阶信息不足以判断。`,
          }),
        ],
      },
      /* ------------------------------------------------------------ 6.3 */
      {
        id: '6.3', title: '动量的两种写法', en: 'Momentum: heavy-ball vs. EMA', min: 20, t: ['6b'],
        blocks: [
          T`[[动量|momentum]]把过去的梯度累积成“速度”。论文里至少有三种写法，**形式不同、尺度不同**，读之前先认出是哪一种：`,
          EQ(R`\begin{array}{lll}
\textsf{Polyak heavy-ball} & \theta_{t+1}=\theta_t-\eta\nabla f(\theta_t)+\mu(\theta_t-\theta_{t-1}) & \Delta\theta\to-\eta g/(1-\mu)\\[4pt]
\textsf{velocity (PyTorch SGD)} & b_t=\mu b_{t-1}+g_t,\quad \theta_t=\theta_{t-1}-\eta\, b_t & \Delta\theta\to-\eta g/(1-\mu)\\[4pt]
\textsf{EMA (Adam's } m_t\textsf{)} & m_t=\beta m_{t-1}+(1-\beta)g_t,\quad \theta_t=\theta_{t-1}-\eta\, m_t & \Delta\theta\to-\eta g
\end{array}`, null, R`右列：梯度恒为 $g$ 时的稳态步长。前两种只是记号不同（令 $v_t=-\eta b_t$ 即互相转换），第三种是前两种的 $1-\beta$ 倍。`),
          D(R`⟦next:\theta_{t+1}⟧=\theta_t ⟦gd:-\eta\nabla f(\theta_t)⟧ ⟦mom:+\,⟦mu:\mu⟧\,⟦disp:(\theta_t-\theta_{t-1})⟧⟧`, {
            next: [R`下一步参数`, R`$\mathbb{R}^p$`, 'theta t plus one', '—'],
            gd: [R`普通梯度步`, R`$\mathbb{R}^p$`, 'minus eta times the gradient at theta t', R`和 GD 完全一样`],
            mom: [R`动量项`, R`$\mathbb{R}^p$`, 'plus mu times theta t minus theta t minus one', R`把上一步的位移按比例再走一次`],
            mu: [R`动量系数`, R`标量 $\in[0,1)$，常取 0.9`, 'mu', R`“惯性”：越接近 1 记忆越长`],
            disp: [R`上一步的位移（速度）`, R`$\mathbb{R}^p$`, 'theta t minus theta t minus one', R`令 $v_t=\theta_t-\theta_{t-1}$ 即得速度形式 $v_{t+1}=\mu v_t-\eta\nabla f(\theta_t)$`],
          }, { say: 'theta t plus one equals theta t minus eta grad f of theta t plus mu times theta t minus theta t minus one.', gist: R`heavy-ball：梯度步 + 上一步位移的 $\mu$ 倍。沿一致方向会加速到 $1/(1-\mu)$ 倍（$\mu=0.9$ 时 10 倍）；在振荡方向上正负相消。` }),
          DER({
            title: R`把 EMA 展开成加权和`,
            goal: R`$m_0=0$，$m_t=\beta m_{t-1}+(1-\beta)g_t$。写出 $m_t$ 关于 $g_1,\dots,g_t$ 的显式形式，并求权重之和。`,
            steps: [
              [R`m_t=(1-\beta)g_t+\beta m_{t-1}=(1-\beta)g_t+\beta(1-\beta)g_{t-1}+\beta^2 m_{t-2}=\cdots`, R`反复代入递推。`],
              [R`m_t=(1-\beta)\sum_{i=1}^{t}\beta^{\,t-i}\,g_i`, R`$m_0=0$ 让展开在 $i=1$ 处截断。$g_{t-k}$ 的权重是 $(1-\beta)\beta^{k}$，指数衰减。`],
              [R`(1-\beta)\sum_{i=1}^{t}\beta^{\,t-i}=(1-\beta)\frac{1-\beta^t}{1-\beta}=1-\beta^t`, R`等比数列求和。权重和**不是 1**，而是 $1-\beta^t$：前期 $m_t$ 被拉向 0。`],
              [R`b_t=\sum_{i=1}^{t}\mu^{\,t-i}g_i\ \Rightarrow\ m_t=(1-\beta)\,b_t\quad(\mu=\beta)`, R`速度形式没有 $(1-\beta)$ 因子。所以学习率 $\eta'$ 的 EMA 动量 ≡ 学习率 $\eta'(1-\beta)$ 的 PyTorch 动量。`],
            ],
            end: R`两点结论：① 读论文的动量超参时，先确认是哪种形式，否则学习率会差 $1/(1-\beta)$ 倍；② 权重和 $1-\beta^t$ 正是 Adam 偏差校正要除掉的量（6.4）。有效平均窗口约 $1/(1-\beta)$ 步。`,
          }),
          NUM({
            k: '计算', q: R`PyTorch 形式动量 $\mu=0.9$，$\eta=0.01$，梯度恒为 $g=2$。稳态下每步参数移动多少？`,
            a: 0.2, tol: 0.001, e: R`$b_t\to g/(1-\mu)=20$，步长 $\eta b=0.2$——是无动量时 $\eta g=0.02$ 的 10 倍。`,
          }),
          NUM({
            k: '计算', q: R`EMA 形式 $\beta=0.9$。$m_t$ 中 $g_{t-3}$ 的权重是多少？`,
            a: 0.0729, tol: 0.0002, e: R`$(1-\beta)\beta^3=0.1\times0.729=0.0729$。`,
          }),
          MC({
            k: '读式', q: R`论文 A 写 $m_t=\beta m_{t-1}+(1-\beta)g_t,\ \theta_t=\theta_{t-1}-\eta_A m_t$；论文 B 写 $b_t=\beta b_{t-1}+g_t,\ \theta_t=\theta_{t-1}-\eta_B b_t$（同一 $\beta$，零初始化）。二者轨迹完全相同的条件是：`,
            o: [R`$\eta_B=(1-\beta)\eta_A$`, R`$\eta_B=\eta_A/(1-\beta)$`, R`$\eta_B=\eta_A$`, R`任何学习率都不可能相同`],
            a: 0, e: R`$m_t=(1-\beta)b_t$，所以 $\eta_A m_t=\eta_A(1-\beta)b_t$，令其等于 $\eta_B b_t$。`,
          }),
          NOTE('paper', R`[[Nesterov 动量|Nesterov momentum]] 把梯度放在“预估位置”求值：$v_{t+1}=\mu v_t-\eta\nabla f(\theta_t+\mu v_t)$，$\theta_{t+1}=\theta_t+v_{t+1}$（Sutskever et al., 2013 的写法）。看到梯度的自变量里带 $+\mu v_t$，就是 Nesterov。`),
        ],
      },
      /* ------------------------------------------------------------ 6.4 */
      {
        id: '6.4', title: 'RMSProp 与 Adam 逐行读', en: 'RMSProp and Adam, line by line', min: 30, t: ['6b'],
        blocks: [
          T`[[RMSProp|RMSProp]]（Tieleman & Hinton, 2012 课程讲义）对每个坐标维护梯度平方的 EMA，用它的平方根归一化步长：`,
          EQ(R`v_t=\rho\, v_{t-1}+(1-\rho)\,g_t^2,\qquad \theta_t=\theta_{t-1}-\eta\,\frac{g_t}{\sqrt{v_t}+\epsilon}`, 'v t equals rho v t minus one plus one minus rho g t squared; theta t equals theta t minus one minus eta g t over root v t plus epsilon.', R`$g_t^2$、除法、开方都是**逐元素**（elementwise）。$\epsilon$ 放在根号内还是外因实现而异。`),
          T`[[Adam|Adam]] = 动量（一阶矩 EMA）+ RMSProp（二阶矩 EMA）+ 偏差校正。下面是 Kingma & Ba 的 Algorithm 1 循环体，逐行悬停：`,
          D(R`\begin{aligned} ⟦g:g_t⟧ &\leftarrow ⟦grad:\nabla_\theta f_t(\theta_{t-1})⟧\\ ⟦m:m_t⟧ &\leftarrow ⟦mupd:\beta_1\cdot m_{t-1}+(1-\beta_1)\cdot g_t⟧\\ ⟦v:v_t⟧ &\leftarrow ⟦vupd:\beta_2\cdot v_{t-1}+(1-\beta_2)\cdot ⟦g2:g_t^2⟧⟧\\ ⟦mh:\hat m_t⟧ &\leftarrow m_t/⟦bc1:(1-\beta_1^t)⟧\\ ⟦vh:\hat v_t⟧ &\leftarrow v_t/(1-\beta_2^t)\\ \theta_t &\leftarrow \theta_{t-1}-⟦step:\alpha\cdot \hat m_t/(\sqrt{\hat v_t}+⟦eps:\epsilon⟧)⟧ \end{aligned}`, {
            g: [R`第 $t$ 步的随机梯度`, R`$\mathbb{R}^p$`, 'g t', R`$f_t$ 是第 $t$ 个 minibatch 上的损失`],
            grad: [R`在**上一步**参数处求梯度`, R`$\mathbb{R}^p$`, 'gradient of f t at theta t minus one', R`注意下标：Algorithm 1 先 $t\leftarrow t+1$ 再求梯度`],
            m: [R`一阶矩估计（有偏）`, R`$\mathbb{R}^p$，$m_0=0$`, 'm t', R`梯度的 EMA，即 EMA 形式的动量`],
            mupd: [R`EMA 更新`, R`$\mathbb{R}^p$`, 'beta one m t minus one plus one minus beta one g t', R`$\beta_1$ 默认 0.9，窗口约 10 步`],
            v: [R`二阶原点矩估计（有偏）`, R`$\mathbb{R}^p$，$v_0=0$`, 'v t', R`梯度**平方**的 EMA（未中心化，不是方差）`],
            vupd: [R`EMA 更新`, R`$\mathbb{R}^p$`, 'beta two v t minus one plus one minus beta two g t squared', R`$\beta_2$ 默认 0.999，窗口约 1000 步`],
            g2: [R`逐元素平方`, R`$\mathbb{R}^p$`, 'g t squared', R`即 $g_t\odot g_t$，不是 $g_t^\top g_t$`],
            mh: [R`偏差校正后的一阶矩`, R`$\mathbb{R}^p$`, 'm hat t', R`消除零初始化造成的向 0 偏差`],
            bc1: [R`校正因子`, R`标量 $\in(0,1)$`, 'one minus beta one to the t', R`$\beta_1^t$ 是 $\beta_1$ 的 $t$ **次方**；$t\to\infty$ 时 $\to1$`],
            vh: [R`偏差校正后的二阶矩`, R`$\mathbb{R}^p$`, 'v hat t', R`$t=1$ 时 $\hat v_1=g_1^2$`],
            step: [R`更新量`, R`$\mathbb{R}^p$，逐元素`, 'alpha times m hat t over root v hat t plus epsilon', R`每个坐标的步长约以 $\alpha$ 为尺度，与梯度的绝对大小无关`],
            eps: [R`数值稳定项`, R`标量，默认 $10^{-8}$`, 'epsilon', R`防止除以 0；在梯度极小的坐标上决定步长上限`],
          }, {
            say: 'm t gets beta one m t minus one plus one minus beta one g t; v t gets beta two v t minus one plus one minus beta two g t squared; m hat and v hat divide by one minus beta to the t; theta t gets theta t minus one minus alpha m hat t over root v hat t plus epsilon.',
            gist: R`默认 $\alpha=0.001,\ \beta_1=0.9,\ \beta_2=0.999,\ \epsilon=10^{-8}$。所有向量运算逐元素。`,
            cite: R`Kingma & Ba, *Adam: A Method for Stochastic Optimization*, ICLR 2015, Algorithm 1（arXiv:1412.6980）。`,
          }),
          DER({
            title: R`偏差校正因子从哪来`,
            goal: R`设各步梯度同分布（平稳），$\mathbb{E}[g_i]=\mathbb{E}[g]$。求 $\mathbb{E}[m_t]$ 与 $\mathbb{E}[g]$ 的关系。`,
            steps: [
              [R`m_t=(1-\beta_1)\sum_{i=1}^{t}\beta_1^{\,t-i}g_i`, R`EMA 展开（6.3 推导），$m_0=0$。`],
              [R`\mathbb{E}[m_t]=(1-\beta_1)\sum_{i=1}^{t}\beta_1^{\,t-i}\,\mathbb{E}[g_i]`, R`期望的线性性。`],
              [R`=\mathbb{E}[g]\cdot(1-\beta_1)\sum_{i=1}^{t}\beta_1^{\,t-i}+\zeta=\mathbb{E}[g]\,(1-\beta_1^t)+\zeta`, R`平稳时 $\zeta=0$；非平稳时远处梯度的权重指数衰减，$\zeta$ 很小（原文 §3 对 $v_t$ 做同样推导）。`],
              [R`\hat m_t=\frac{m_t}{1-\beta_1^t}\ \Rightarrow\ \mathbb{E}[\hat m_t]\approx\mathbb{E}[g]`, R`除以权重和即得无偏（近似无偏）估计。$v_t$ 同理除以 $1-\beta_2^t$。`],
            ],
            end: R`$\beta_2=0.999$ 时 $1-\beta_2^t$ 在前几百步远小于 1：不校正的话 $\sqrt{v_t}$ 严重偏小，初期步长会异常大。`,
          }),
          W('opt-ema'),
          NUM({
            k: '计算', q: R`$\beta_1=0.9$。$t=10$ 时的校正因子 $1-\beta_1^{t}$ 是多少？`,
            a: 0.6513, tol: 0.0005, e: R`$0.9^{10}\approx0.3487$，$1-0.3487=0.6513$：第 10 步 $m_t$ 仍只有真实均值的约 65%。`,
          }),
          NUM({
            k: '计算', q: R`若**不做**偏差校正（$\beta_1=0.9,\ \beta_2=0.999$，忽略 $\epsilon$），Adam 第 1 步的步长是校正后版本的多少倍？`,
            a: Math.sqrt(1000) / 10, tol: 0.02, e: R`$m_1=0.1g_1$，$\sqrt{v_1}=\sqrt{0.001}\,|g_1|\approx0.0316|g_1|$，比值 $0.1/0.0316\approx3.16$；校正后 $\hat m_1/\sqrt{\hat v_1}=g_1/|g_1|$，比值 1。所以约大 3.16 倍。`,
          }),
          MC({
            k: '概念', q: R`把损失乘以 100（梯度整体放大 100 倍），忽略 $\epsilon$，Adam 的更新量会：`,
            o: [R`不变`, R`放大 100 倍`, R`放大 10 倍`, R`缩小 100 倍`],
            a: 0, e: R`$\hat m_t$ 放大 100 倍，$\sqrt{\hat v_t}$ 也放大 100 倍，比值不变：Adam 对梯度的整体缩放不变（scale-invariant）。SGD 则放大 100 倍。`,
          }),
          MS({
            k: '读式', q: R`关于 Adam 的 $v_t$，选出所有正确的陈述。`,
            o: [R`它估计梯度的二阶原点矩 $\mathbb{E}[g^2]$（逐坐标）`, R`它与 $\theta$ 同形状`, R`它是梯度的方差 $\mathrm{Var}[g]$`, R`$g_t^2$ 表示 $g_t^\top g_t$`],
            a: [0, 1], e: R`$v_t$ 是逐坐标的 $g^2$ 的 EMA——未中心化的二阶矩（原文 “second raw moment”），不减均值，所以不是方差；$g_t^2$ 是逐元素平方，结果仍是向量。`,
          }),
          NOTE('key', R`第 1 步：$\hat m_1=g_1,\ \hat v_1=g_1^2$，于是 $\Delta\theta_1=-\alpha\,g_1/(|g_1|+\epsilon)\approx-\alpha\,\mathrm{sign}(g_1)$。Adam 的步长“以 $\alpha$ 为尺度”，原文称之为一种信赖域（trust region）直觉。`),
        ],
      },
      /* ------------------------------------------------------------ 6.5 */
      {
        id: '6.5', title: '在损失曲面上对比优化器', en: 'Optimizers on loss surfaces', min: 15, t: ['6b', '6e'],
        blocks: [
          T`同一起点、同一步数，看四个优化器怎么走。先在“病态二次型”上把学习率倍数拉到最大，再切到“鞍点”。`,
          W('opt-race'),
          MC({
            k: '概念', q: R`在 $f=\tfrac12(x^2+25y^2)$ 上，GD 学习率稍大就发散。决定上限的是：`,
            o: [R`$y$ 方向的曲率 25：$\eta<2/25$`, R`$x$ 方向的曲率 1：$\eta<2$`, R`起点到最小值的距离`, R`两个曲率的平均`],
            a: 0, e: R`稳定条件 $\eta<2/\lambda_{\max}=0.08$。在这个上限附近，$x$ 方向的收缩因子 $1-\eta\cdot1\approx0.92$，非常慢——这就是条件数 $\kappa=25$ 的代价。`,
          }),
          MC({
            k: '概念', q: R`在鞍点曲面上从 $y\approx0.01$ 出发，Adam 比 GD 更快离开鞍点，主要原因是：`,
            o: [R`逐坐标除以 $\sqrt{\hat v_t}$：$y$ 方向梯度虽小，步长仍约为 $\alpha$`, R`Adam 用了二阶导数`, R`Adam 的学习率更大`, R`动量让它越过了鞍点`],
            a: 0, e: R`$y$ 分量梯度 $\approx -y$ 很小，GD 每步只把 $|y|$ 放大 $(1+\eta)$ 倍；Adam 的归一化让小梯度坐标也走接近 $\alpha$ 的步长。Adam 只用一阶信息。`,
          }),
          MC({
            k: '概念', q: R`起点精确落在 $y=0$（鞍点的稳定流形上），用**全批量、无噪声**的梯度。哪些优化器能逃离鞍点？`,
            o: [R`都不能：$y$ 分量的梯度恒为 0，$y$ 永远是 0`, R`只有 Adam`, R`只有 Momentum`, R`都能，只是速度不同`],
            a: 0, e: R`$\partial f/\partial y=y^3-y=0$，所有方法的 $y$ 更新都为 0（Adam 中 $m_y=v_y=0$，更新 $0/(0+\epsilon)=0$）。这正是 SGD 噪声的一个好处：随机扰动把参数推离稳定流形。`,
          }),
        ],
      },
      /* ------------------------------------------------------------ 6.6 */
      {
        id: '6.6', title: 'AdamW：解耦权重衰减', en: 'Decoupled weight decay', min: 20, t: ['6c'],
        blocks: [
          T`两件常被混为一谈的事：

- [[L2 正则|L2 regularization]]：改**损失**，$f^{\text{reg}}(\theta)=f(\theta)+\tfrac{\lambda'}{2}\|\theta\|_2^2$，于是梯度多出 $\lambda'\theta$。
- [[权重衰减|weight decay]]：改**更新式**，每步把参数乘以 $(1-\lambda)$：$\theta_{t+1}=(1-\lambda)\theta_t-\alpha\nabla f_t(\theta_t)$（Hanson & Pratt, 1988）。`,
          DER({
            title: R`SGD 中二者等价（Loshchilov & Hutter, Proposition 1）`,
            goal: R`对 $f^{\text{reg}}$ 跑 SGD，与对 $f$ 跑带权重衰减 $\lambda$ 的 SGD，何时一样？`,
            steps: [
              [R`\theta_{t+1}=\theta_t-\alpha\big(\nabla f_t(\theta_t)+\lambda'\theta_t\big)`, R`L2 正则的梯度步。`],
              [R`=(1-\alpha\lambda')\,\theta_t-\alpha\nabla f_t(\theta_t)`, R`整理。`],
              [R`\lambda=\alpha\lambda'\quad\Longleftrightarrow\quad\lambda'=\lambda/\alpha`, R`与权重衰减式逐项对比。等价成立，但 **$\lambda'$ 与学习率耦合**：调 $\alpha$ 就改变了实际衰减强度。`],
              [R`\text{Adam+L2:}\quad \Delta\theta_i\approx-\alpha\,\frac{\hat m_{t,i}}{\sqrt{\hat v_{t,i}}},\quad \hat m,\hat v\ \text{中混入了}\ \lambda'\theta`, R`在 Adam 中，$\lambda'\theta$ 进入 $m_t$ 后也被 $\sqrt{\hat v_t}$ 除：历史梯度大的坐标 $\hat v$ 大，受到的衰减反而**小**。不存在一个 $\lambda'$ 能复现均匀的乘性衰减（原文 Proposition 2）。`],
            ],
            end: R`结论：SGD 中 L2 ≡ 权重衰减（$\lambda'=\lambda/\alpha$）；自适应方法中二者不等价。AdamW 把衰减**移出**自适应部分。`,
          }),
          D(R`⟦th:\theta_t⟧\leftarrow\theta_{t-1}-⟦sched:\eta_t⟧\Big(⟦adam:\alpha\,\hat m_t/\big(\sqrt{\hat v_t}+\epsilon\big)⟧+⟦wd:\lambda\,\theta_{t-1}⟧\Big)`, {
            th: [R`新参数`, R`$\mathbb{R}^p$`, 'theta t', '—'],
            sched: [R`日程乘子（schedule multiplier）`, R`标量`, 'eta t', R`同时缩放梯度步和衰减步；$\alpha$ 只乘梯度步`],
            adam: [R`标准 Adam 步`, R`$\mathbb{R}^p$`, 'alpha m hat t over root v hat t plus epsilon', R`其中 $g_t=\nabla f_t(\theta_{t-1})$，**不含** $\lambda\theta$`],
            wd: [R`解耦的权重衰减`, R`$\mathbb{R}^p$`, 'lambda theta t minus one', R`不经过 $\hat m,\hat v$，所有坐标按同一比例收缩`],
          }, {
            say: 'theta t gets theta t minus one minus eta t times, alpha m hat t over root v hat t plus epsilon, plus lambda theta t minus one.',
            gist: R`AdamW 与 Adam+L2 只差一处：$\lambda\theta$ 加在**最后的更新**里（AdamW），还是加在**梯度** $g_t$ 里（Adam+L2）。`,
            cite: R`Loshchilov & Hutter, *Decoupled Weight Decay Regularization*, ICLR 2019, Algorithm 2 第 12 行（arXiv:1711.05101）。`,
          }),
          NOTE('trap', R`**实现与论文的 $\lambda$ 不同尺度。** 论文中衰减步是 $\eta_t\lambda\theta$（不乘 $\alpha$）；PyTorch {{AdamW}} 做 $\theta\leftarrow\theta-\gamma\lambda\theta$，$\gamma$ 是（含日程的）学习率。所以 PyTorch 的 {{weight_decay}} ≈ 论文的 $\lambda/\alpha$。另外，{{torch.optim.Adam(weight_decay=...)}} 实现的是 **L2**（加到梯度上），不是 AdamW。`),
          NUM({
            k: '计算', q: R`纯 SGD，学习率 $\alpha=0.1$，想要每步衰减 $\lambda=10^{-4}$（即乘 $1-10^{-4}$）。等价的 L2 系数 $\lambda'$ 是多少？`,
            a: 1e-3, tol: 1e-6, e: R`$\lambda'=\lambda/\alpha=10^{-4}/0.1=10^{-3}$。`,
          }),
          MC({
            k: '概念', q: R`Adam + L2 正则中，某个权重的历史梯度一直很大。相比 AdamW，它受到的正则化：`,
            o: [R`更弱：$\lambda'\theta$ 也被大的 $\sqrt{\hat v_t}$ 除掉了`, R`更强`, R`完全相同`, R`为零`],
            a: 0, e: R`L2 的梯度 $\lambda'\theta$ 混进了自适应归一化；$\hat v$ 大的坐标被除得多，衰减变弱。AdamW 对所有坐标按同一比例衰减。`,
          }),
          MC({
            k: '找错', q: R`某代码注释写“AdamW”，实现为：$g_t\leftarrow\nabla f_t(\theta_{t-1})+\lambda\theta_{t-1}$，然后照常更新 $m_t,v_t$ 并做 Adam 步。问题是：`,
            o: [R`这是 Adam + L2，不是 AdamW：衰减项进入了 $m_t,v_t$`, R`没有问题`, R`应该用 $-\lambda\theta$`, R`缺少偏差校正`],
            a: 0, e: R`AdamW 的关键正是 $\lambda\theta$ **不进入**梯度与矩估计，而是直接加在最后一步（Algorithm 2 中第 6 行与第 12 行的区别）。`,
          }),
          NUM({
            k: '计算', q: R`PyTorch AdamW，学习率恒为 $10^{-3}$，{{weight_decay}} $=0.1$。若某参数梯度恒为 0，$10^4$ 步后它变为初值的多少倍？`,
            a: Math.pow(1 - 1e-4, 1e4), tol: 0.002, e: R`每步乘 $1-\gamma\lambda=1-10^{-4}$；$(1-10^{-4})^{10^4}\approx e^{-1}\approx0.368$。（梯度为 0 时 Adam 步为 0。）`,
          }),
        ],
      },
      /* ------------------------------------------------------------ 6.7 */
      {
        id: '6.7', title: '学习率日程与梯度裁剪', en: 'LR schedules and gradient clipping', min: 20, t: ['6d'],
        blocks: [
          T`大模型训练几乎都用“线性 [[warmup|warmup]] + 衰减”。warmup 期 $t<T_w$：$\eta_t=\eta_{\max}\,t/T_w$；之后常用 [[余弦衰减|cosine decay]]：`,
          D(R`⟦eta:\eta_t⟧=⟦min:\eta_{\min}⟧+⟦half:\tfrac12(\eta_{\max}-\eta_{\min})⟧\Big(1+⟦cos:\cos\big(\pi\,⟦p:\tfrac{t-T_w}{T-T_w}⟧\big)⟧\Big)`, {
            eta: [R`第 $t$ 步的学习率`, R`标量`, 'eta t', R`适用于 $T_w\le t\le T$`],
            min: [R`终点学习率`, R`标量，常为峰值的 0–10%`, 'eta min', R`$t=T$ 时取到`],
            half: [R`半幅度`, R`标量`, 'one half eta max minus eta min', R`$1+\cos(\cdot)$ 在 $[0,2]$ 间变化，乘以半幅度后正好从峰值落到底`],
            cos: [R`余弦形状`, R`$\in[-1,1]$`, 'cosine of pi times the progress', R`开头与结尾平缓，中段下降最快`],
            p: [R`衰减进度`, R`$\in[0,1]$`, 't minus T w over T minus T w', R`0 = warmup 刚结束，1 = 训练结束`],
          }, { say: 'eta t equals eta min plus one half of eta max minus eta min, times one plus cosine of pi times t minus T w over T minus T w.', gist: R`进度 $p=0$ 时 $\eta=\eta_{\max}$，$p=\tfrac12$ 时恰为两者平均，$p=1$ 时 $\eta=\eta_{\min}$。GPT-3 用的就是线性 warmup + 余弦衰减到峰值的 10%。` }),
          T`Transformer 原文（Vaswani et al., 2017, Eq. 3）用的是 warmup + $1/\sqrt{t}$：`,
          D(R`\mathit{lrate}=⟦d:d_{\text{model}}^{-0.5}⟧\cdot ⟦mn:\min\big(⟦dec:\mathit{step\_num}^{-0.5}⟧,\ ⟦war:\mathit{step\_num}\cdot \mathit{warmup\_steps}^{-1.5}⟧\big)⟧`, {
            d: [R`按模型宽度缩放`, R`标量`, 'd model to the minus one half', R`宽模型用更小的学习率`],
            mn: [R`取两段中较小者`, R`标量`, 'the minimum of the two', R`两段在 $\mathit{step\_num}=\mathit{warmup\_steps}$ 处相等，即峰值位置`],
            dec: [R`衰减段`, R`$\propto 1/\sqrt{t}$`, 'step to the minus one half', R`warmup 之后起作用`],
            war: [R`线性 warmup 段`, R`$\propto t$`, 'step times warmup to the minus one point five', R`前 $\mathit{warmup\_steps}$ 步起作用（原文取 4000）`],
          }, { say: 'lrate equals d model to the minus one half times the minimum of step num to the minus one half and step num times warmup steps to the minus one point five.', gist: R`峰值 $=d_{\text{model}}^{-0.5}\cdot\mathit{warmup\_steps}^{-0.5}$。`, cite: R`Vaswani et al., *Attention Is All You Need*, NeurIPS 2017, §5.3 Eq. (3)。` }),
          W('opt-sched'),
          NUM({
            k: '计算', q: R`$\eta_{\max}=3\times10^{-4}$，$\eta_{\min}=3\times10^{-5}$，余弦衰减进行到一半（$p=0.5$）时 $\eta_t=$？`,
            a: 1.65e-4, tol: 1e-6, e: R`$\cos(\pi/2)=0$，$\eta=\eta_{\min}+\tfrac12(\eta_{\max}-\eta_{\min})=3\times10^{-5}+1.35\times10^{-4}=1.65\times10^{-4}$。`,
          }),
          NUM({
            k: '计算', q: R`Transformer 日程，$d_{\text{model}}=512$，$\mathit{warmup\_steps}=4000$。峰值学习率是多少？`,
            a: 1 / Math.sqrt(512 * 4000), tol: 5e-6, e: R`峰值在 $\mathit{step\_num}=4000$：$512^{-0.5}\cdot4000^{-0.5}=1/\sqrt{2{,}048{,}000}\approx6.99\times10^{-4}$。`,
          }),
          T`[[梯度裁剪|gradient clipping]]（Pascanu et al., 2013）：把所有参数的梯度拼成一个向量 $g$，若全局范数超过阈值 $c$ 就整体缩放：`,
          EQ(R`g\ \leftarrow\ g\cdot\min\!\Big(1,\ \frac{c}{\|g\|_2}\Big),\qquad \|g\|_2=\Big(\sum_{\text{所有参数张量 } k}\|g^{(k)}\|_2^2\Big)^{1/2}`, 'g gets g times the minimum of one and c over the norm of g.', R`方向不变，只截断长度。PyTorch {{clip_grad_norm_}} 即此式（分母加一个极小常数）。`),
          W('opt-clip'),
          NUM({
            k: '计算', q: R`模型有两个参数张量，梯度范数分别为 3 和 4。按全局范数裁剪，$c=1$。缩放因子是多少？`,
            a: 0.2, tol: 0.001, e: R`全局范数 $\sqrt{3^2+4^2}=5$，因子 $\min(1,1/5)=0.2$，两个张量都乘 0.2。若对每个张量分别裁剪（各缩到 1），整体方向就变了。`,
          }),
          MC({
            k: '概念', q: R`按值裁剪（逐元素截到 $[-c,c]$）与按全局范数裁剪相比：`,
            o: [R`按值裁剪会改变更新方向，范数裁剪只改长度`, R`二者都不改变方向`, R`范数裁剪会改变方向`, R`二者完全等价`],
            a: 0, e: R`逐元素截断只压大分量、不动小分量，方向偏转；范数裁剪对所有分量同乘一个标量。`,
          }),
        ],
      },
      /* ------------------------------------------------------------ 6.8 */
      {
        id: '6.8', title: '约束、拉格朗日与 KKT', en: 'Constraints, Lagrangian, KKT', min: 30, t: ['6f'],
        blocks: [
          T`标准形式：$\min_x f(x)$ s.t. $g_i(x)\le0$（不等式约束），$h_j(x)=0$（等式约束）。把约束乘上[[拉格朗日乘子|Lagrange multiplier]]加进目标：`,
          D(R`⟦L:\mathcal{L}(x,\lambda,\nu)⟧=⟦f:f(x)⟧+⟦ineq:\sum_{i}\lambda_i\, g_i(x)⟧+⟦eq:\sum_{j}\nu_j\, h_j(x)⟧,\qquad ⟦pos:\lambda_i\ge0⟧`, {
            L: [R`[[拉格朗日函数|Lagrangian]]`, R`标量；$x,\lambda,\nu$ 的函数`, 'script L of x, lambda, nu', R`与损失 $\mathcal{L}$ 同一个花体字母，靠参数列表区分`],
            f: [R`原目标`, R`标量`, 'f of x', '—'],
            ineq: [R`不等式约束的惩罚`, R`标量`, 'sum over i of lambda i g i of x', R`违反约束（$g_i>0$）时增加目标`],
            eq: [R`等式约束项`, R`标量`, 'sum over j of nu j h j of x', R`$\nu_j$ 可正可负`],
            pos: [R`乘子非负`, R`对偶可行性`, 'lambda i is non-negative', R`只有不等式的乘子需要 $\ge0$`],
          }, { say: 'The Lagrangian of x, lambda, nu equals f of x plus the sum of lambda i g i of x plus the sum of nu j h j of x, with lambda i non-negative.', gist: R`读法：约束变成“带价格的惩罚”，乘子就是价格。` }),
          T`在（满足正则条件的）最优点上，[[KKT 条件|Karush–Kuhn–Tucker conditions]]：

1. **平稳性**：$\nabla f(x^*)+\sum_i\lambda_i\nabla g_i(x^*)+\sum_j\nu_j\nabla h_j(x^*)=0$
2. **原始可行**：$g_i(x^*)\le0,\ h_j(x^*)=0$
3. **对偶可行**：$\lambda_i\ge0$
4. **互补松弛**：$\lambda_i\,g_i(x^*)=0$——约束不起作用（$g_i<0$）时 $\lambda_i=0$；$\lambda_i>0$ 时约束必取等号。

几何意义：最优点处 $-\nabla f$ 落在起作用约束的法向量张成的锥里——想再下降就得越界。对凸问题，KKT 也是充分条件。`,
          NUM({
            k: '计算', q: R`$\min\ x^2+y^2$ s.t. $x+2y=5$。最优值 $f^*=$？`,
            a: 5, tol: 0.001, e: R`平稳性：$2x+\nu=0,\ 2y+2\nu=0$ ⇒ $x=-\nu/2,\ y=-\nu$；代入约束 $-\tfrac52\nu=5$ ⇒ $\nu=-2$，$(x,y)=(1,2)$，$f^*=5$。几何：原点到直线的距离平方 $5^2/(1^2+2^2)=5$。`,
          }),
          MC({
            k: '读式', q: R`在 KKT 条件中，$\lambda_i\,g_i(x^*)=0$ 且最优点处 $g_i(x^*)<0$。可推出：`,
            o: [R`$\lambda_i=0$：该约束在最优点不起作用（凸问题中去掉它最优解不变）`, R`$\lambda_i>0$`, R`该约束被违反`, R`问题不可行`],
            a: 0, e: R`互补松弛：严格满足（不贴边）的约束乘子为 0，相当于“价格为零”。`,
          }),
          T`**正则化 ⇔ 约束。** $\min_\theta\mathcal{L}(\theta)$ s.t. $\|\theta\|_2^2\le c^2$ 的拉格朗日函数是 $\mathcal{L}(\theta)+\lambda(\|\theta\|_2^2-c^2)$；对 $\theta$ 而言，最小化它等同于最小化 $\mathcal{L}+\lambda\|\theta\|_2^2$。对凸问题，每个起作用的 $c$ 对应一个 $\lambda\ge0$：$c$ 越小（约束越紧）↔ $\lambda$ 越大。`,
          W('opt-ridge'),
          MC({
            k: '概念', q: R`在上图中把半径 $c$ 调大（但仍小于 $\|\theta^*\|$），对应的惩罚系数 $\lambda$：`,
            o: [R`变小`, R`变大`, R`不变`, R`变为负数`],
            a: 0, e: R`约束放松 ⇒ 需要的“价格”更低。$c\ge\|\theta^*\|$ 时约束不起作用，$\lambda=0$。$\lambda$ 不可能为负（对偶可行）。`,
          }),
          T`**论文里的约束 ↔ 惩罚。** TRPO 用硬约束 $\mathbb{E}[\mathrm{KL}]\le\delta$；PPO 的一个变体与 RLHF 目标改用惩罚 $-\beta\,\mathrm{KL}$（PPO 中还会自适应调 $\beta$）——$\beta$ 正是 KL 约束的拉格朗日乘子。惩罚形式还常有**闭式解**：`,
          DER({
            title: R`KL 正则的奖励最大化 ⇒ 指数加权的最优策略`,
            goal: R`对固定的 $x$，在 $y$ 的分布 $\pi$ 上求 $\max_\pi\ \sum_y\pi(y)\,r(y)-\beta\sum_y\pi(y)\log\frac{\pi(y)}{\pi_{\mathrm{ref}}(y)}$，约束 $\sum_y\pi(y)=1$。`,
            steps: [
              [R`\mathcal{J}(\pi,\nu)=\sum_y\pi(y)\,r(y)-\beta\sum_y\pi(y)\log\frac{\pi(y)}{\pi_{\mathrm{ref}}(y)}-\nu\Big(\sum_y\pi(y)-1\Big)`, R`等式约束配乘子 $\nu$（非负性约束最后自动满足）。`],
              [R`\frac{\partial\mathcal{J}}{\partial\pi(y)}=r(y)-\beta\Big(\log\frac{\pi(y)}{\pi_{\mathrm{ref}}(y)}+1\Big)-\nu=0`, R`$\frac{d}{dp}\,p\log\frac{p}{q}=\log\frac pq+1$。`],
              [R`\pi(y)=\pi_{\mathrm{ref}}(y)\exp\!\Big(\tfrac{1}{\beta}r(y)\Big)\cdot e^{-1-\nu/\beta}`, R`解出 $\pi(y)$；最后一个因子不依赖 $y$。`],
              [R`\pi^*(y)=\frac{1}{Z}\,\pi_{\mathrm{ref}}(y)\exp\!\Big(\tfrac{1}{\beta}r(y)\Big),\qquad Z=\sum_y\pi_{\mathrm{ref}}(y)\exp\!\Big(\tfrac1\beta r(y)\Big)`, R`由 $\sum_y\pi=1$ 确定常数；它是正的，非负性自动成立。目标在 $\pi$ 上严格凹，所以这就是全局最优。`],
            ],
            end: R`这就是 DPO 论文的 Eq. 4（$Z$ 依赖 $x$，写作 $Z(x)$）。$\beta\to\infty$：$\pi^*\to\pi_{\mathrm{ref}}$；$\beta\to0$：集中到奖励最高的 $y$。第 8 章用它推出 DPO 损失。`,
          }),
          MC({
            k: '概念', q: R`仿照上面的推导：$\max_p\ \sum_i p_i z_i+\tau H(p)$ s.t. $\sum_ip_i=1$，其中 $H(p)=-\sum_ip_i\log p_i$，$\tau>0$。最优 $p$ 是：`,
            o: [R`$\mathrm{softmax}(z/\tau)$`, R`$\mathrm{softmax}(\tau z)$`, R`$\arg\max$ 处的 one-hot`, R`均匀分布`],
            a: 0, e: R`平稳性：$z_i-\tau(\log p_i+1)-\nu=0$ ⇒ $p_i\propto e^{z_i/\tau}$。即上面的推导中取 $\pi_{\mathrm{ref}}$ 为均匀分布、$\beta=\tau$。softmax 是“熵正则化的 argmax”，温度就是乘子。`,
          }),
          MC({
            k: '读式', q: R`RLHF 目标 $\max_\pi\mathbb{E}[r]-\beta\,\mathrm{KL}(\pi\,\|\,\pi_{\mathrm{ref}})$ 对应的约束形式是 $\max_\pi\mathbb{E}[r]$ s.t. $\mathrm{KL}\le\delta$。$\beta$ 增大对应于：`,
            o: [R`$\delta$ 减小（约束更紧）`, R`$\delta$ 增大`, R`与 $\delta$ 无关`, R`$\delta$ 变为负数`],
            a: 0, e: R`乘子越大，偏离的“价格”越高，等价于允许的 KL 预算越小。`,
          }),
        ],
      },
    ],
    checkpoint: [
      MC({ t: ['6a'], k: '概念', q: R`以概率 $p_i$（$\sum_ip_i=1$，$p_i>0$）抽取单个样本 $i$。哪个是 $\nabla\mathcal{L}=\frac1N\sum_{i=1}^N\nabla\ell_i$ 的无偏估计？`, o: [R`$\frac{1}{Np_i}\nabla\ell_i$`, R`$\nabla\ell_i$`, R`$p_i\nabla\ell_i$`, R`$Np_i\nabla\ell_i$`], a: 0, e: R`$\mathbb{E}\big[\tfrac{1}{Np_i}\nabla\ell_i\big]=\sum_ip_i\tfrac{1}{Np_i}\nabla\ell_i=\tfrac1N\sum_i\nabla\ell_i$。这是重要性加权；$p_i=1/N$ 时退化为普通 SGD。` }),
      NUM({ t: ['6a', '6e'], k: '计算', q: R`二次损失的 Hessian 特征值为 $0.5$ 和 $8$。GD 收敛所允许的最大固定学习率（上确界）是多少？`, a: 0.25, tol: 0.001, e: R`$\eta<2/\lambda_{\max}=2/8=0.25$。` }),
      MC({ t: ['6a'], k: '概念', q: R`有放回抽样时 batch size 从 64 增至 256，小批量梯度每个分量的标准差：`, o: [R`减半`, R`变为 1/4`, R`不变`, R`变为 2 倍`], a: 0, e: R`方差 $\propto1/B$，标准差 $\propto1/\sqrt B$：$B$ 乘 4，标准差除以 2。期望不变。` }),
      MC({ t: ['6b'], k: '找错', q: R`某论文附录写 Adam 为：$m_t=\beta_1m_{t-1}+(1-\beta_1)g_t,\ \hat m_t=m_t/(1-\beta_1)$，其余同原文。错在哪？`, o: [R`校正因子应为 $1-\beta_1^t$，随步数 $t$ 变化`, R`$m_t$ 的递推写错了`, R`应除以 $\beta_1$`, R`没有错`], a: 0, e: R`$m_t$ 的权重和是 $1-\beta_1^t$。除以常数 $1-\beta_1$ 相当于把 $m_t$ 放大 10 倍，变成速度形式 $b_t$ 的尺度，而不是去偏。` }),
      NUM({ t: ['6b'], k: '计算', q: R`Adam，$\beta_1=0.9$，$m_0=0$，$g_1=1$，$g_2=3$（单个坐标）。$\hat m_2=$？`, a: 0.39 / 0.19, tol: 0.005, e: R`$m_1=0.1$，$m_2=0.9\times0.1+0.1\times3=0.39$，$\hat m_2=0.39/(1-0.81)\approx2.053$——即 $g_1,g_2$ 以权重 $0.09/0.19$ 与 $0.1/0.19$ 的加权平均。` }),
      MC({ t: ['6b'], k: '读式', q: R`PyTorch 形式动量（$b_t=\mu b_{t-1}+g_t$）取 $\mu=0.99$。梯度恒定时，有效学习率约为基础学习率的多少倍？`, o: [R`100 倍`, R`10 倍`, R`0.99 倍`, R`1 倍`], a: 0, e: R`$b_t\to g/(1-\mu)=100g$。换成 EMA 形式则是 1 倍。` }),
      MS({ t: ['6c'], k: '概念', q: R`选出所有正确的陈述。`, o: [R`纯 SGD（无动量）中，L2 系数 $\lambda'$ 等价于权重衰减 $\lambda=\alpha\lambda'$`, R`Adam 中总能找到一个 $\lambda'$，使 Adam+L2 与 AdamW 等价`, R`AdamW 的衰减项不经过 $\hat m_t$ 与 $\hat v_t$`, R`{{torch.optim.Adam}} 的 {{weight_decay}} 参数实现的是解耦权重衰减`], a: [0, 2], e: R`Proposition 1：SGD 中等价，$\lambda'=\lambda/\alpha$。Proposition 2：自适应方法中不存在这样的 $\lambda'$。PyTorch 的 {{Adam(weight_decay)}} 是 L2，{{AdamW}} 才是解耦衰减。` }),
      MC({ t: ['6c'], k: '读式', q: R`在 Loshchilov & Hutter 的 AdamW 更新 $\theta_t\leftarrow\theta_{t-1}-\eta_t\big(\alpha\hat m_t/(\sqrt{\hat v_t}+\epsilon)+\lambda\theta_{t-1}\big)$ 中，把基础步长 $\alpha$ 减半，每步的衰减量 $\eta_t\lambda\theta_{t-1}$：`, o: [R`不变`, R`减半`, R`加倍`, R`变为 0`], a: 0, e: R`衰减项乘的是日程乘子 $\eta_t$，不乘 $\alpha$——这就是“解耦”：$\alpha$ 与 $\lambda$ 可以分别调。（PyTorch 的实现把衰减乘以整个学习率，尺度不同。）` }),
      NUM({ t: ['6d'], k: '计算', q: R`线性 warmup 2000 步到 $\eta_{\max}=6\times10^{-4}$。第 500 步的学习率？`, a: 1.5e-4, tol: 1e-6, e: R`$\eta=\eta_{\max}\cdot500/2000=1.5\times10^{-4}$。` }),
      NUM({ t: ['6d'], k: '计算', q: R`warmup 后余弦衰减：$\eta_{\max}=10^{-3}$，$\eta_{\min}=0$，衰减段共 1000 步。进入衰减段 250 步时 $\eta=$？`, a: 0.5 * (1 + Math.cos(Math.PI / 4)) * 1e-3, tol: 2e-6, e: R`$p=0.25$，$\eta=\tfrac12(1+\cos\tfrac\pi4)\times10^{-3}=\tfrac12(1+0.7071)\times10^{-3}\approx8.54\times10^{-4}$。` }),
      MC({ t: ['6d'], k: '概念', q: R`对每个参数张量**分别**按范数裁剪（各自缩放到 $\le c$），与按全局范数裁剪相比：`, o: [R`前者可能改变整体梯度的方向，后者不会`, R`二者总是相同`, R`后者会改变方向`, R`前者不会改变任何张量的梯度`], a: 0, e: R`各张量的缩放因子不同，拼起来的整体方向就变了；全局裁剪对所有张量乘同一个因子。` }),
      MC({ t: ['6e'], k: '读式', q: R`由 Jensen 不等式，对任意（矩存在的）实随机变量 $X$ 总成立的是：`, o: [R`$\mathbb{E}[X^2]\ge(\mathbb{E}[X])^2$`, R`$\mathbb{E}[|X|]\le|\mathbb{E}[X]|$`, R`$\mathbb{E}[e^X]\le e^{\mathbb{E}[X]}$`, R`$\mathbb{E}[\log X]\ge\log\mathbb{E}[X]$（$X>0$）`], a: 0, e: R`$x^2$ 凸 ⇒ $\mathbb{E}[X^2]\ge(\mathbb{E}X)^2$（即 $\mathrm{Var}\ge0$）。$|x|$、$e^x$ 凸，另两项方向反了；$\log$ 凹，最后一项方向也反了。` }),
      MC({ t: ['6e'], k: '概念', q: R`$f(\theta)=\tfrac12\theta^\top H\theta$，$H=3I$（$\kappa=1$）。GD 取 $\eta=1/3$，从任意 $\theta_0$ 出发：`, o: [R`一步到达最小值 $0$`, R`振荡发散`, R`需要约 3 步`, R`永远不收敛`], a: 0, e: R`$\theta_1=(I-\eta H)\theta_0=(1-1)\theta_0=0$。$\kappa=1$ 时所有方向曲率相同，取 $\eta=1/L$ 一步到位；$\kappa$ 越大越难。` }),
      MC({ t: ['6f'], k: '读式', q: R`$\min\mathcal{L}(\theta)$ s.t. $\|\theta\|_2^2\le c^2$，且约束在最优点 $\hat\theta$ 处起作用（$\lambda>0$）。KKT 平稳性说的是：`, o: [R`$\nabla\mathcal{L}(\hat\theta)=-2\lambda\hat\theta$：负梯度沿 $\hat\theta$ 方向（指向球外）`, R`$\nabla\mathcal{L}(\hat\theta)=0$`, R`$\nabla\mathcal{L}(\hat\theta)=2\lambda\hat\theta$`, R`$\hat\theta=0$`], a: 0, e: R`$\nabla_\theta[\mathcal{L}+\lambda(\|\theta\|^2-c^2)]=\nabla\mathcal{L}+2\lambda\theta=0$。负梯度指向球外：想继续下降就必须越过边界。` }),
      NUM({ t: ['6f'], k: '计算', q: R`$\min\ x^2+y^2$ s.t. $3x+4y\ge10$。写成 $g(x,y)=10-3x-4y\le0$，最优点处的乘子 $\lambda=$？`, a: 0.8, tol: 0.002, e: R`$\nabla$：$2x-3\lambda=0,\ 2y-4\lambda=0$ ⇒ $(x,y)=(1.5\lambda,2\lambda)$；约束取等：$4.5\lambda+8\lambda=10$ ⇒ $\lambda=0.8\ge0$，最优点 $(1.2,1.6)$，$f^*=4$。` }),
    ],
  });
})();
