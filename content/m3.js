(function () {
  const { R, T, H, EQ, D, W, NOTE, TABLE, MC, MS, NUM, DER } = Course.h;

  Course.module({
    id: 'm3', n: 3, title: '微积分与矩阵微积分', short: '微积分', en: 'Calculus & matrix calculus', hours: '4 h',
    targets: [
      { id: '3a', text: '导数、偏导、梯度、方向导数；梯度形状 = 参数形状；$\\nabla$、$\\partial$、$d$ 的区别' },
      { id: '3b', text: 'Jacobian（$m\\times n$ 约定）、Hessian；分子/分母布局约定，论文不声明时如何判断' },
      { id: '3c', text: '向量形式链式法则；反向传播 = 按逆序做向量–Jacobian 积（VJP）；计算图' },
      { id: '3d', text: '常用梯度恒等式：$\\nabla_x a^\\top x$、$\\nabla_x x^\\top Ax$、$\\nabla_W\\|Wx-y\\|^2$、softmax 的 Jacobian、log-sum-exp 的梯度、softmax + 交叉熵梯度 $=p-y$' },
      { id: '3e', text: '泰勒展开（一阶 / 二阶）及其在优化与近似中的读法' },
      { id: '3f', text: '期望中的积分：$\\mathbb{E}[f]=\\int pf$、积分号下求导（何时可交换）、变量替换与 Jacobian 行列式' },
    ],
    units: [
      /* ---------------- 3.1 ---------------- */
      {
        id: '3.1', title: '偏导、梯度与方向导数', en: 'Partial derivatives, gradients, directional derivatives', min: 20, t: ['3a'],
        blocks: [
          T`$f:\mathbb{R}^n\to\mathbb{R}$。[[偏导数|partial derivative]] $\frac{\partial f}{\partial x_i}$ 固定其余坐标、只动 $x_i$。把所有偏导排成与 $x$ 同形状的向量，就是[[梯度|gradient]]：

$$\nabla f(x)=\Big[\tfrac{\partial f}{\partial x_1},\dots,\tfrac{\partial f}{\partial x_n}\Big]^\top\in\mathbb{R}^n.$$

ML 的硬约定：**对参数的梯度与参数同形状**。$W\in\mathbb{R}^{m\times n}$ ⇒ $\nabla_W\mathcal{L}=\frac{\partial\mathcal{L}}{\partial W}\in\mathbb{R}^{m\times n}$，$(\nabla_W\mathcal{L})_{ij}=\partial\mathcal{L}/\partial W_{ij}$。这正是 {{param.grad}} 的形状，也是 $W\leftarrow W-\eta\nabla_W\mathcal{L}$ 能成立的原因。`,
          D(R`⟦Du:D_u f(x)⟧ = ⟦lim:\lim_{t\to 0}\frac{f(x+tu)-f(x)}{t}⟧ = ⟦g:\nabla f(x)⟧^\top ⟦u:u⟧`, {
            Du: [R`方向导数（directional derivative）`, R`标量`, 'D u f of x', R`沿方向 $u$ 走一小步，$f$ 的变化率`],
            lim: [R`定义：差商的极限`, R`标量`, 'limit as t goes to zero of f of x plus t u minus f of x, over t', R`只有一个实数变量 $t$，所以是普通导数`],
            g: [R`梯度`, R`$\mathbb{R}^n$（与 $x$ 同形）`, 'gradient of f at x', R`所有方向导数都由它决定`],
            u: [R`方向`, R`$\mathbb{R}^n$，通常 $\|u\|_2=1$`, 'u', R`单位化后 $D_uf$ 才是“每单位距离”的变化率`],
          }, { say: 'The directional derivative of f at x along u equals the gradient of f at x, transposed, times u.', gist: R`由柯西–施瓦茨，$|D_uf|\le\|\nabla f\|$，当 $u\parallel\nabla f$ 时取等 ⇒ **梯度是最陡上升方向**，$-\nabla f$ 是最陡下降方向；沿等高线切向 $D_uf=0$ ⇒ **梯度垂直于等高线**。` }),
          W('gradfield'),
          TABLE(['写法', '含义', '注意'], [
            [R`$\nabla_\theta\mathcal{L}$`, R`对 $\theta$ 的梯度，形状同 $\theta$`, R`下标说明对谁求；省略时从上下文推断`],
            [R`$\frac{\partial\mathcal{L}}{\partial\theta}$`, '同上（ML 论文常与 $\\nabla$ 混用）', '在矩阵微积分教材里可能是行向量（布局约定，见 3.2）'],
            [R`$\frac{df}{dt}$ vs $\frac{\partial f}{\partial t}$`, '全导数 vs 偏导', R`$f(x(t),t)$：$\frac{df}{dt}=\frac{\partial f}{\partial t}+\nabla_xf^\top\frac{dx}{dt}$`],
            [R`$\nabla_x f(x)\big|_{x=x_0}$`, R`在 $x_0$ 处求值`, R`也写作 $\nabla f(x_0)$`],
            [R`$\partial_i f$, $f_{x}$`, R`$\partial f/\partial x_i$ 的简写`, '物理/数学论文常见'],
          ]),
          NUM({
            k: '计算', q: R`$f(x,y)=x^2y+3y$。$\frac{\partial f}{\partial y}$ 在 $(2,1)$ 处的值？`,
            a: 7, tol: 1e-9, e: R`$\partial f/\partial y=x^2+3$，代入 $x=2$ 得 $7$（与 $y$ 无关）。`,
          }),
          NUM({
            k: '计算', q: R`$f(x,y)=x^2+y^2$，在 $(1,2)$ 处沿 $u=(3,4)/5$ 的方向导数？`,
            a: 4.4, tol: 1e-6, e: R`$\nabla f=(2x,2y)=(2,4)$；$\nabla f^\top u=(6+16)/5=4.4$。最大可能值是 $\|\nabla f\|=\sqrt{20}\approx4.47$——$u$ 与 $\nabla f$ 几乎同向。`,
          }),
          MC({
            k: '形状', q: R`Transformer 一层的 $W_1\in\mathbb{R}^{d\times 4d}$。$\frac{\partial\mathcal{L}}{\partial W_1}$ 的形状（按 ML 约定）？`,
            o: [R`$d\times4d$`, R`$4d\times d$`, R`$4d^2$ 维向量`, R`标量`],
            a: 0, e: R`标量损失对矩阵参数的梯度与参数同形状，每个元素是对应权重的偏导。`,
          }),
          MC({
            k: '读式', q: R`$\mathcal{L}(\theta(t),t)$，论文写 $\frac{d\mathcal{L}}{dt}$ 和 $\frac{\partial\mathcal{L}}{\partial t}$。区别？`,
            o: [R`$\frac{d\mathcal{L}}{dt}$ 包含通过 $\theta(t)$ 的间接依赖；$\frac{\partial\mathcal{L}}{\partial t}$ 只看显式出现的 $t$`, R`两者永远相等`, R`$\partial$ 用于离散时间，$d$ 用于连续时间`, R`$\frac{\partial\mathcal{L}}{\partial t}$ 是二阶导`],
            a: 0, e: R`全导数 $\frac{d\mathcal{L}}{dt}=\frac{\partial\mathcal{L}}{\partial t}+\nabla_\theta\mathcal{L}^\top\dot\theta$。梯度流分析、扩散的 ODE 视角里会看到这种区分。`,
          }),
        ],
      },
      /* ---------------- 3.2 ---------------- */
      {
        id: '3.2', title: 'Jacobian、Hessian 与布局约定', en: 'Jacobians, Hessians, layout conventions', min: 20, t: ['3b'],
        blocks: [
          T`向量值函数 $f:\mathbb{R}^n\to\mathbb{R}^m$ 的一阶导数是一个矩阵：`,
          D(R`⟦J:J_f(x)⟧ = ⟦pf:\frac{\partial f}{\partial x}⟧ = \begin{bmatrix} ⟦row:\frac{\partial f_1}{\partial x_1}⟧ & \cdots & \frac{\partial f_1}{\partial x_n} \\ \vdots & ⟦ij:\frac{\partial f_i}{\partial x_j}⟧ & \vdots \\ \frac{\partial f_m}{\partial x_1} & \cdots & \frac{\partial f_m}{\partial x_n} \end{bmatrix} \in ⟦shape:\mathbb{R}^{m\times n}⟧`, {
            J: [R`Jacobian 矩阵`, R`$\mathbb{R}^{m\times n}$`, 'J f of x, the Jacobian', R`$f$ 在 $x$ 附近的最佳线性近似：$f(x+\delta)\approx f(x)+J\delta$`],
            pf: [R`同一个东西的偏导写法`, R`$m\times n$（分子布局）`, 'partial f partial x', R`有的文献会是 $n\times m$，见下文`],
            row: [R`左上角元素（第 1 行开头）`, R`标量；整个第 1 行是 $1\times n$`, 'partial f one partial x one', R`第 $i$ 行 = $(\nabla f_i)^\top$：第 $i$ 个输出对所有输入的敏感度`],
            ij: [R`第 $(i,j)$ 元`, R`标量`, 'partial f i partial x j', R`行 = 输出指标，列 = 输入指标`],
            shape: [R`形状`, R`输出维 × 输入维`, 'R m by n', R`记忆：$J\delta$ 要把 $\mathbb{R}^n$ 的扰动映成 $\mathbb{R}^m$ 的变化`],
          }, { say: 'The Jacobian of f at x is the m by n matrix whose i j entry is partial f i over partial x j.', gist: R`例：$f(x)=Ax$ ⇒ $J=A$；逐元素 $f(x)=\sigma(x)$ ⇒ $J=\operatorname{diag}(\sigma'(x))$（对角，因为第 $i$ 个输出只依赖 $x_i$）。` }),
          T`[[Hessian|Hessian]] 是梯度的 Jacobian：$\nabla^2f(x)=H$，$H_{ij}=\frac{\partial^2f}{\partial x_i\partial x_j}\in\mathbb{R}^{n\times n}$；二阶连续可微时对称。$H$ 描述曲率：$\delta^\top H\delta$ 是沿 $\delta$ 的二阶变化。`,
          NOTE('trap', R`**布局约定**（layout convention）。[[分子布局|numerator layout]]：$\frac{\partial y}{\partial x}$ 是 $m\times n$（上面的 Jacobian），标量对向量的导数是 $1\times n$ 行向量。[[分母布局|denominator layout]]：反过来，$\frac{\partial y}{\partial x}$ 是 $n\times m$，标量对向量的导数是列向量（与梯度一致）。很多论文**不声明**，甚至混用（Jacobian 用分子布局、梯度用列向量）。判断方法：
- 看一个已知式子：写 $\frac{\partial(Ax)}{\partial x}=A$ 是分子布局，写 $A^\top$ 是分母布局；
- 看链式法则的乘法顺序是否让形状对得上（下一节）。`),
          MC({
            k: '形状', q: R`$f:\mathbb{R}^3\to\mathbb{R}^2$。按（分子布局）Jacobian 约定，$J_f(x)$ 的形状？`,
            o: [R`$2\times3$`, R`$3\times2$`, R`$3\times3$`, R`$\mathbb{R}^2$ 向量`],
            a: 0, e: R`输出维 × 输入维 = $2\times3$。每一行是一个输出分量的梯度（转置）。`,
          }),
          MC({
            k: '概念', q: R`$h=\tanh(z)$ 逐元素作用于 $z\in\mathbb{R}^d$。$\frac{\partial h}{\partial z}$ 是？`,
            o: [R`对角矩阵 $\operatorname{diag}(1-\tanh^2(z))$`, R`全 1 矩阵`, R`$d$ 维向量 $1-\tanh^2(z)$，与 Jacobian 无关`, R`稠密 $d\times d$ 矩阵`],
            a: 0, e: R`$h_i$ 只依赖 $z_i$，非对角元为 0；对角元 $\tanh'(z_i)=1-\tanh^2(z_i)$。反向传播时它对应逐元素相乘：$\nabla_z=\nabla_h\odot(1-h^2)$。`,
          }),
          NUM({
            k: '计算', q: R`$f(x,y)=x^2+3xy+5y^2$。Hessian 的行列式？`,
            a: 11, tol: 1e-9, e: R`$H=\begin{bmatrix}2&3\\3&10\end{bmatrix}$，$\det=20-9=11>0$ 且 $H_{11}>0$ ⇒ 正定，$f$ 是严格凸二次函数。`,
          }),
          MC({
            k: '读式', q: R`一篇论文写 $\frac{\partial (W x)}{\partial x}=W^\top$。它用的是？`,
            o: [R`分母布局`, R`分子布局`, R`写错了，只可能是 $W$`, R`Hessian 记号`],
            a: 0, e: R`分母布局下导数矩阵是 $n\times m$（输入维 × 输出维），所以是 $W^\top$。它不是错误，只是约定不同——读这篇论文的其余推导时要保持同一约定。`,
          }),
        ],
      },
      /* ---------------- 3.3 ---------------- */
      {
        id: '3.3', title: '链式法则与反向传播', en: 'Chain rule and backpropagation', min: 25, t: ['3c'],
        blocks: [
          T`复合函数的 Jacobian 是 Jacobian 的乘积：$J_{f\circ g}(x)=J_f(g(x))\,J_g(x)$。对标量损失，用梯度（列向量）写更顺手：`,
          D(R`⟦gx:\nabla_x \mathcal{L}⟧ = ⟦Jt:\Big(\frac{\partial y}{\partial x}\Big)^{\!\top}⟧ ⟦gy:\nabla_y \mathcal{L}⟧`, {
            gx: [R`对输入的梯度`, R`$\mathbb{R}^n$`, 'gradient of L with respect to x', R`要求的量`],
            Jt: [R`$y=g(x)$ 的 Jacobian 的转置`, R`$n\times m$`, 'the transpose of partial y partial x', R`把输出空间的梯度“拉回”输入空间`],
            gy: [R`上游梯度`, R`$\mathbb{R}^m$`, 'gradient of L with respect to y', R`从损失一路传回来的`],
          }, { say: 'The gradient of L with respect to x equals the transpose of partial y partial x, times the gradient of L with respect to y.', gist: R`这一步就是一次 [[向量–Jacobian 积|vector–Jacobian product, VJP]]：$(\nabla_y\mathcal{L})^\top J$。反向传播 = 从损失开始逐层做 VJP。` }),
          T`对 $\mathcal{L}=\ell(f_K(\cdots f_1(x)))$：

$$\nabla_x\mathcal{L}^\top=\nabla\ell^\top\,J_K\,J_{K-1}\cdots J_1.$$

从**左边**（损失端）开始乘，每一步都是“行向量 × 矩阵”，代价约等于一次前向；从右边乘则要做“矩阵 × 矩阵”。标量输出、海量参数 ⇒ 反向模式（reverse mode）远优于前向模式（forward mode，JVP）。实践中从不显式构造 $J$：逐元素层的 VJP 是 $\odot$，线性层的 VJP 是乘 $W^\top$。`,
          W('backprop'),
          DER({
            title: R`线性层 $Y=XW$ 的反向传播`,
            goal: R`行约定：$X\in\mathbb{R}^{n\times d}$，$W\in\mathbb{R}^{d\times k}$，$Y=XW\in\mathbb{R}^{n\times k}$。已知上游梯度 $G=\frac{\partial\mathcal{L}}{\partial Y}\in\mathbb{R}^{n\times k}$，求 $\frac{\partial\mathcal{L}}{\partial W}$ 与 $\frac{\partial\mathcal{L}}{\partial X}$。`,
            steps: [
              [R`Y_{ik} = \sum_j X_{ij}W_{jk}`, R`先写成指标式——矩阵求导最稳妥的方法。`],
              [R`\frac{\partial\mathcal{L}}{\partial W_{jk}} = \sum_{i} \frac{\partial\mathcal{L}}{\partial Y_{ik}}\frac{\partial Y_{ik}}{\partial W_{jk}} = \sum_i G_{ik}X_{ij}`, R`$W_{jk}$ 影响第 $k$ 列的所有 $Y_{ik}$，对 $i$ 求和；$\partial Y_{ik}/\partial W_{jk}=X_{ij}$。`],
              [R`\frac{\partial\mathcal{L}}{\partial W} = X^\top G \quad (d\times n)(n\times k)=d\times k`, R`$\sum_i X_{ij}G_{ik}=(X^\top G)_{jk}$。形状与 $W$ 一致 ✓。`],
              [R`\frac{\partial\mathcal{L}}{\partial X_{ij}} = \sum_k G_{ik}W_{jk} \;\Rightarrow\; \frac{\partial\mathcal{L}}{\partial X} = G\,W^\top`, R`$(n\times k)(k\times d)=n\times d$，与 $X$ 一致 ✓。`],
            ],
            end: R`**形状法**：答案必须与参数同形，且只能由 $X,G,W$ 相乘得到——$d\times k$ 只能是 $X^\top G$。这个技巧能秒杀大多数矩阵梯度。`,
          }),
          NUM({
            k: '计算', q: R`$z=wx+b$，$a=\sigma(z)$，$\mathcal{L}=\frac12(a-y)^2$。取 $w=1,x=2,b=-2,y=1$，求 $\frac{\partial\mathcal{L}}{\partial w}$。`,
            a: -0.25, tol: 1e-6, e: R`$z=0$，$a=0.5$；$\partial\mathcal{L}/\partial a=a-y=-0.5$；$\sigma'(0)=0.25$ ⇒ $\partial\mathcal{L}/\partial z=-0.125$；$\partial z/\partial w=x=2$ ⇒ $-0.25$。可在上面的组件里核对。`,
          }),
          MC({
            k: '概念', q: R`为什么训练网络用反向模式而不是前向模式自动微分？`,
            o: [R`输出是一个标量、输入（参数）极多：反向模式一次就得到全部梯度`, R`前向模式数值不稳定`, R`前向模式无法处理非线性`, R`反向模式不需要存储中间激活`],
            a: 0, e: R`前向模式一次只能算一个输入方向的导数（JVP），要 $n$ 次；反向模式一次 VJP 得到标量对所有输入的梯度。代价是要**存下前向的中间激活**（因此才有 activation checkpointing）。`,
          }),
          MC({
            k: '读式', q: R`残差块 $y=x+F(x)$。$\frac{\partial y}{\partial x}=$ ?`,
            o: [R`$I+J_F(x)$`, R`$J_F(x)$`, R`$I\cdot J_F(x)$`, R`$1+F'(x)$，一个标量`],
            a: 0, e: R`和的导数是导数的和；恒等映射的 Jacobian 是 $I$。反向时 $\nabla_x=\nabla_y+J_F^\top\nabla_y$：即使 $J_F$ 很小，梯度也能经恒等支路无衰减地传回——这是深层网络可训练的关键之一。`,
          }),
          MC({
            k: '形状', q: R`列约定 $y=Wx$，$W\in\mathbb{R}^{m\times n}$，上游梯度 $g=\nabla_y\mathcal{L}\in\mathbb{R}^m$。$\nabla_W\mathcal{L}=$ ?`,
            o: [R`$g\,x^\top$`, R`$x\,g^\top$`, R`$W^\top g$`, R`$g^\top x$`],
            a: 0, e: R`必须是 $m\times n$：$(m\times1)(1\times n)$ 只能是 $gx^\top$（外积）。$W^\top g$ 是对 $x$ 的梯度。`,
          }),
        ],
      },
      /* ---------------- 3.4 ---------------- */
      {
        id: '3.4', title: '常用梯度恒等式', en: 'Gradient identities you should recognise', min: 25, t: ['3d'],
        blocks: [
          T`下表在论文推导里反复出现。目标不是背，而是看到左边能**立刻认出**右边，并能用“指标式 + 形状法”在 30 秒内重新推出。`,
          TABLE([R`$f$`, R`$\nabla f$`, '备注'], [
            [R`$a^\top x$`, R`$a$`, '线性函数的梯度是常数'],
            [R`$x^\top Ax$`, R`$(A+A^\top)x$`, R`$A$ 对称时 $=2Ax$`],
            [R`$\|x\|_2^2$`, R`$2x$`, R`$A=I$ 的特例`],
            [R`$\|x\|_2$`, R`$x/\|x\|_2$`, R`$x\ne0$；单位向量`],
            [R`$\|Ax-b\|_2^2$（对 $x$）`, R`$2A^\top(Ax-b)$`, '最小二乘'],
            [R`$\|Wx-y\|_2^2$（对 $W$）`, R`$2(Wx-y)\,x^\top$`, R`外积，形状同 $W$`],
            [R`$\operatorname{tr}(AW)$（对 $W$）`, R`$A^\top$`, R`由 $\operatorname{tr}(AW)=\sum_{ij}A_{ji}W_{ij}$`],
            [R`$\log\det W$（$W\succ0$）`, R`$W^{-1}$`, R`一般可逆矩阵对 $\log|\det W|$ 成立，梯度为 $W^{-\top}$；高斯对数似然、flow 里出现`],
            [R`$\operatorname{LSE}(z)=\log\sum_je^{z_j}$`, R`$\operatorname{softmax}(z)$`, R`见下`],
            [R`$\sigma(z)=\frac{1}{1+e^{-z}}$`, R`$\sigma(z)(1-\sigma(z))$`, R`标量；最大值 $1/4$（在 $z=0$）`],
          ]),
          DER({
            title: R`$\nabla_x\,x^\top Ax=(A+A^\top)x$`,
            steps: [
              [R`f(x) = \sum_{i}\sum_{j} x_i A_{ij} x_j`, R`写成指标式。`],
              [R`\frac{\partial f}{\partial x_k} = \sum_j A_{kj}x_j + \sum_i x_i A_{ik}`, R`乘积法则：$x_k$ 既可能是左边的 $x_i$（$i=k$），也可能是右边的 $x_j$（$j=k$）。`],
              [R`= (Ax)_k + (A^\top x)_k`, R`第一项是 $A$ 的第 $k$ 行与 $x$ 的内积；第二项是 $A$ 的第 $k$ 列与 $x$ 的内积。`],
              [R`\nabla_x f = (A+A^\top)\,x`, R`对称时 $=2Ax$，与标量 $ax^2\to2ax$ 一致——这是检查结果的好办法。`],
            ],
          }),
          D(R`⟦J:\frac{\partial p}{\partial z}⟧ = ⟦diag:\operatorname{diag}(p)⟧ ⟦minus:-⟧ ⟦pp:p\,p^\top⟧,\qquad ⟦elem:\frac{\partial p_i}{\partial z_j} = p_i(\delta_{ij}-p_j)⟧`, {
            J: [R`softmax 的 Jacobian`, R`$C\times C$，对称`, 'partial p partial z', R`$p=\operatorname{softmax}(z)$，$z\in\mathbb{R}^C$ 是 logits`],
            diag: [R`对角部分`, R`$C\times C$`, 'diag of p', R`$z_i$ 增大让 $p_i$ 自己增大`],
            minus: [R`减去`, '—', 'minus', R`归一化带来的竞争`],
            pp: [R`外积`, R`$C\times C$，秩 1`, 'p p transpose', R`任何 $z_j$ 增大都会挤压所有 $p_i$`],
            elem: [R`逐元素形式`, R`标量`, 'partial p i partial z j equals p i times delta i j minus p j', R`$\delta_{ij}$ 是 Kronecker delta（$i=j$ 时为 1）`],
          }, { say: 'The Jacobian of softmax is diag of p minus p p transpose; elementwise, p i times delta i j minus p j.', gist: R`性质：每行和为 0（$\sum_ip_i\equiv1$ 不随 $z$ 变），所以 $\mathbf{1}$ 在零空间里——logits 整体加常数不改变 softmax。它也是 $\operatorname{LSE}$ 的 Hessian，且半正定 ⇒ LSE 是凸函数。` }),
          T`配套事实：$\nabla_z\operatorname{LSE}(z)=\operatorname{softmax}(z)$。这条让 softmax + 交叉熵的梯度变得极其简单（下一节）。`,
          NUM({
            k: '计算', q: R`$A=\begin{bmatrix}1&2\\0&3\end{bmatrix}$，$x=(1,1)$。$\nabla_x(x^\top Ax)$ 的**第二个**分量？`,
            a: 8, tol: 1e-9, e: R`$A+A^\top=\begin{bmatrix}2&2\\2&6\end{bmatrix}$，乘 $(1,1)$ 得 $(4,8)$。若误用 $2Ax=(6,6)$ 就错了——$A$ 不对称。`,
          }),
          NUM({
            k: '计算', q: R`$p=\operatorname{softmax}(z)=(0.5,\,0.3,\,0.2)$。$\frac{\partial p_1}{\partial z_2}=$ ?`,
            a: -0.15, tol: 1e-6, e: R`$i\ne j$：$-p_1p_2=-0.15$。`,
          }),
          NUM({
            k: '计算', q: R`$z=(0,\ \ln 3)$。$\frac{\partial}{\partial z_1}\log(e^{z_1}+e^{z_2})=$ ?`,
            a: 0.25, tol: 1e-6, e: R`LSE 的梯度是 softmax：$e^0/(e^0+e^{\ln3})=1/(1+3)=0.25$。`,
          }),
          MC({
            k: '概念', q: R`为什么 softmax 的 Jacobian 每行之和为 0？`,
            o: [R`输出分量之和恒为 1，对任何 $z_j$ 的导数之和必为 0`, R`因为 $p$ 是概率，所以所有导数为 0`, R`因为 Jacobian 是反对称的`, R`这只在 $p$ 均匀时成立`],
            a: 0, e: R`$\sum_i\partial p_i/\partial z_j=\partial(\sum_ip_i)/\partial z_j=\partial 1/\partial z_j=0$（这是列和；Jacobian 对称，所以行和也为 0）。`,
          }),
        ],
      },
      /* ---------------- 3.5 ---------------- */
      {
        id: '3.5', title: 'softmax + 交叉熵的梯度', en: 'Gradient of softmax cross-entropy', min: 20, t: ['3d', '3c'],
        blocks: [
          T`分类和语言模型的最后一层几乎都是：logits $z=Wh\in\mathbb{R}^C$（$C$ 可以是词表大小 $|V|$），$p=\operatorname{softmax}(z)$，损失为正确类别 $y$ 的负对数概率。`,
          D(R`⟦L:\mathcal{L}⟧ = ⟦nlog:-\log\frac{e^{z_y}}{\sum_j e^{z_j}}⟧ = ⟦lin:-z_y⟧ + ⟦lse:\log\sum_j e^{z_j}⟧,\qquad ⟦g:\nabla_z\mathcal{L} = p - e_y⟧`, {
            L: [R`单样本交叉熵损失`, R`标量 $\ge0$`, 'L', R`$=-\log p_y$`],
            nlog: [R`正确类别概率的负对数`, R`标量`, 'minus log of the softmax probability of the correct class', R`$p_y\to1$ 时 $\to0$`],
            lin: [R`正确类别的 logit（取负）`, R`标量`, 'minus z y', R`线性项：梯度 $-e_y$`],
            lse: [R`log-sum-exp`, R`标量`, 'log sum over j of e to the z j', R`梯度 $=\operatorname{softmax}(z)=p$`],
            g: [R`对 logits 的梯度`, R`$\mathbb{R}^C$`, 'gradient equals p minus e y', R`预测分布减去 one-hot 目标`],
          }, { say: 'L equals minus log of e to the z y over the sum of e to the z j, which is minus z y plus log-sum-exp; its gradient with respect to z is p minus e y.', gist: R`拆成“线性项 + LSE”之后，梯度一眼可得。$e_y$ 是第 $y$ 个标准基向量（one-hot）。` }),
          DER({
            title: R`$\nabla_z\big(-\log\operatorname{softmax}(z)_y\big)=p-e_y$（链式法则版）`,
            goal: R`不用 LSE 捷径，老老实实走 softmax 的 Jacobian，验证同一答案。`,
            steps: [
              [R`\mathcal{L} = -\log p_y \;\Rightarrow\; \frac{\partial\mathcal{L}}{\partial p} = -\frac{1}{p_y}\,e_y`, R`损失只依赖 $p_y$。`],
              [R`\nabla_z\mathcal{L} = \Big(\frac{\partial p}{\partial z}\Big)^{\!\top}\frac{\partial\mathcal{L}}{\partial p} = \big(\operatorname{diag}(p) - pp^\top\big)\Big(-\frac{e_y}{p_y}\Big)`, R`VJP；softmax 的 Jacobian 是对称的，转置不变。`],
              [R`\operatorname{diag}(p)\,e_y = p_y e_y,\qquad pp^\top e_y = p_y\,p`, R`分别计算两项。`],
              [R`\nabla_z\mathcal{L} = -\frac{1}{p_y}\big(p_y e_y - p_y\,p\big) = p - e_y`, R`$p_y$ 约掉。两种方法一致 ✓。`],
            ],
            end: R`**批量形式**：$Z\in\mathbb{R}^{N\times C}$，$\mathcal{L}=\frac1N\sum_i\mathcal{L}_i$ ⇒ $\frac{\partial\mathcal{L}}{\partial Z}=\frac1N(P-Y)$，$Y$ 是 one-hot 行组成的矩阵。再经过 $Z=HW$：$\frac{\partial\mathcal{L}}{\partial W}=\frac1NH^\top(P-Y)$。`,
          }),
          NOTE('key', R`同一结构到处出现：sigmoid + 二元交叉熵 ⇒ $\partial\mathcal{L}/\partial z=\sigma(z)-y$；高斯 + 平方误差 ⇒ 预测 − 目标。“**预测减目标**”是指数族 + 匹配损失的共同形状（第 4 章 MLE）。带温度 $T$ 的 $\operatorname{softmax}(z/T)$：梯度变为 $(p-e_y)/T$。`),
          NUM({
            k: '计算', q: R`logits $z=(2,1,0)$，正确类别是第 1 类。$\frac{\partial\mathcal{L}}{\partial z_1}=$ ?（保留 3 位小数）`,
            a: -0.3348, tol: 0.003, e: R`$p_1=e^2/(e^2+e+1)=7.389/11.107\approx0.665$，梯度 $=p_1-1\approx-0.335$。负号：增大 $z_1$ 会降低损失。`,
          }),
          MC({
            k: '概念', q: R`对单个样本，$\nabla_z\mathcal{L}=p-e_y$ 的各分量之和是？`,
            o: [R`0`, R`1`, R`$-1$`, R`$C$`],
            a: 0, e: R`$\sum_ip_i-1=0$。所以对所有 logits 加同一个常数，损失不变——梯度在 $\mathbf{1}$ 方向上没有分量。`,
          }),
          MC({
            k: '概念', q: R`有限的 logits 能让交叉熵梯度恰好为 0 吗？`,
            o: [R`不能：需要 $p=e_y$，而 softmax 输出永远严格为正，只能在 $z_y-z_j\to\infty$ 时逼近`, R`能，只要 $z_y$ 是最大值`, R`能，只要 $p_y>0.5$`, R`能，在 $z=0$ 时`],
            a: 0, e: R`这解释了为什么无正则的分类器会让 logits 的范数持续增长，以及为什么需要权重衰减或其他约束。`,
          }),
          MC({
            k: '读式', q: R`二元分类：$\hat y=\sigma(z)$，$\mathcal{L}=-[y\log\hat y+(1-y)\log(1-\hat y)]$。$\frac{\partial\mathcal{L}}{\partial z}=$ ?`,
            o: [R`$\sigma(z)-y$`, R`$\sigma(z)(1-\sigma(z))$`, R`$y-\sigma(z)$`, R`$-\frac{y}{\sigma(z)}$`],
            a: 0, e: R`$\sigma'=\sigma(1-\sigma)$ 与 $\partial\mathcal{L}/\partial\hat y=\frac{\hat y-y}{\hat y(1-\hat y)}$ 相乘，分母约掉，得 $\hat y-y$。这是 $C=2$ 的 softmax 交叉熵。`,
          }),
        ],
      },
      /* ---------------- 3.6 ---------------- */
      {
        id: '3.6', title: '泰勒展开', en: 'Taylor expansion', min: 20, t: ['3e'],
        blocks: [
          D(R`⟦f1:f(x+\delta)⟧ ⟦approx:\approx⟧ ⟦f0:f(x)⟧ + ⟦lin:\nabla f(x)^\top\delta⟧ + ⟦quad:\tfrac{1}{2}\,\delta^\top \nabla^2 f(x)\,\delta⟧`, {
            f1: [R`扰动后的函数值`, R`标量`, 'f of x plus delta', R`想近似的量`],
            approx: [R`近似号`, '—', 'is approximately', R`误差为 $O(\|\delta\|^3)$（$f$ 三阶光滑时）`],
            f0: [R`零阶项`, R`标量`, 'f of x', R`当前值`],
            lin: [R`一阶项`, R`标量`, 'gradient of f at x, transposed, times delta', R`局部线性模型；方向导数 × 步长`],
            quad: [R`二阶项`, R`标量`, 'one half delta transpose Hessian delta', R`曲率修正；Hessian 正定时恒为正`],
          }, { say: 'f of x plus delta is approximately f of x plus gradient transpose delta plus one half delta transpose Hessian delta.', gist: R`一维版本 $f(x_0+\delta)\approx f(x_0)+f'(x_0)\delta+\frac12f''(x_0)\delta^2$。论文里的“to first order”就是只保留到线性项。` }),
          W('taylor'),
          T`三种标准读法：

1. **梯度下降为什么有效**：取 $\delta=-\eta\nabla f$，一阶项 $=-\eta\|\nabla f\|^2<0$。但二阶项 $\frac{\eta^2}{2}\nabla f^\top H\nabla f$ 与 $\eta^2$ 成正比，$\eta$ 太大时它占上风。对 $H\succ0$ 的二次函数，GD 从任意起点收敛当且仅当 $0<\eta<2/\lambda_{\max}(H)$。
2. **牛顿法**：最小化二次模型 ⇒ $\delta^*=-H^{-1}\nabla f$。自适应优化器（第 6 章）可粗略看成用便宜的对角缩放来模仿 $H^{-1}$ 的作用。
3. **小量展开**：$\log(1+x)\approx x-\frac{x^2}{2}$，$e^x\approx1+x+\frac{x^2}{2}$，$\frac{1}{1+x}\approx1-x$，$\sqrt{1+x}\approx1+\frac x2$。PPO、KL 惩罚、对数比率分析里反复用到；例如 $\mathrm{KL}(p_\theta\|p_{\theta+\delta})\approx\frac12\delta^\top F\delta$（$F$ 为 Fisher 信息，第 5 章）。`,
          DER({
            title: '牛顿步',
            goal: R`在 $x$ 处用二次模型 $m(\delta)=f+g^\top\delta+\frac12\delta^\top H\delta$ 近似 $f$（$g=\nabla f(x)$，$H=\nabla^2f(x)$ 对称），求最优 $\delta$。`,
            steps: [
              [R`\nabla_\delta m = g + H\delta`, R`用 3.4 的恒等式：$\nabla(a^\top\delta)=a$，$\nabla\frac12\delta^\top H\delta=H\delta$（$H$ 对称）。`],
              [R`g + H\delta^* = 0 \;\Rightarrow\; \delta^* = -H^{-1}g`, R`令梯度为零。`],
              [R`\nabla^2_\delta m = H \succ 0`, R`只有 $H$ 正定时这才是极小点；否则（鞍点附近）牛顿法会走向鞍点或极大点。`],
            ],
            end: R`对比 GD 的 $\delta=-\eta g$：牛顿法用 $H^{-1}$ 把各方向按曲率重新缩放——在陡方向走小步、平缓方向走大步。`,
          }),
          NUM({
            k: '计算', q: R`用二阶泰勒展开近似 $e^{0.1}$（在 0 处展开）。`,
            a: 1.105, tol: 1e-6, e: R`$1+0.1+0.01/2=1.105$；真值 $1.10517\ldots$，误差约 $1.7\times10^{-4}\approx0.1^3/6$。`,
          }),
          NUM({
            k: '计算', q: R`$f(x)=\frac12x^\top Hx$，$H$ 的特征值为 $10$ 和 $0.1$。梯度下降 $x\leftarrow x-\eta\nabla f$ 收敛所需学习率的上界 $2/\lambda_{\max}$ 是多少？`,
            a: 0.2, tol: 1e-9, e: R`每个特征方向上 $x_i\leftarrow(1-\eta\lambda_i)x_i$，需 $|1-\eta\lambda_i|<1$ ⇒ $\eta<2/10=0.2$。此时平缓方向每步只缩 $1-0.2\cdot0.1=0.98$——条件数 $100$ 导致收敛慢（第 6 章）。`,
          }),
          MC({
            k: '概念', q: R`在 $x^*$ 处 $\nabla f(x^*)=0$，Hessian 特征值为 $3$ 和 $-2$。$x^*$ 是？`,
            o: [R`鞍点`, R`局部极小`, R`局部极大`, R`无法判断`],
            a: 0, e: R`梯度为零时一阶项消失，局部形状由 $\frac12\delta^\top H\delta$ 决定；$H$ 不定 ⇒ 沿一个方向上升、另一个方向下降。`,
          }),
          NUM({
            k: '计算', q: R`$f(x)=(x-3)^2+1$，从 $x=0$ 做一步牛顿法后 $x=$ ?`,
            a: 3, tol: 1e-9, e: R`$g=2(0-3)=-6$，$H=2$，$\delta=-H^{-1}g=3$。二次函数上牛顿法一步到位，因为二次模型就是函数本身。`,
          }),
        ],
      },
      /* ---------------- 3.7 ---------------- */
      {
        id: '3.7', title: '期望、积分号下求导与变量替换', en: 'Expectations as integrals, differentiating under the integral, change of variables', min: 25, t: ['3f'],
        blocks: [
          T`期望就是加权积分（离散时是加权和）：$\mathbb{E}_{x\sim p}[f(x)]=\int p(x)f(x)\,dx$。它是线性的，并且在常规正则条件下（被积函数的导数被一个可积函数控制——控制收敛定理）可以与对**参数**的求导交换：

$$\nabla_\theta\,\mathbb{E}_{x\sim p}[f_\theta(x)]=\mathbb{E}_{x\sim p}[\nabla_\theta f_\theta(x)]\qquad(p\text{ 不依赖 }\theta).$$

这就是 minibatch 梯度是全数据梯度的**无偏估计**的原因：数据分布不依赖参数。`,
          NOTE('trap', R`当**采样分布本身依赖参数**时，不能直接交换：$\nabla_\theta\mathbb{E}_{x\sim p_\theta}[f(x)]\ne\mathbb{E}_{x\sim p_\theta}[\nabla_\theta f(x)]$——右边甚至恒为 0（$f$ 不含 $\theta$）。两种标准解法：**log-derivative / score function 技巧**（下方推导；策略梯度，第 8 章）和**重参数化**（把随机性移到不依赖 $\theta$ 的噪声上，第 4 章）。`),
          DER({
            title: 'log-derivative 技巧',
            goal: R`求 $\nabla_\theta\,\mathbb{E}_{x\sim p_\theta}[f(x)]$，其中 $f$ 不依赖 $\theta$。`,
            steps: [
              [R`\nabla_\theta \int p_\theta(x) f(x)\,dx = \int \nabla_\theta p_\theta(x)\, f(x)\,dx`, R`把导数移进积分（对 $\theta$ 求导，积分变量是 $x$）。`],
              [R`\nabla_\theta p_\theta(x) = p_\theta(x)\,\nabla_\theta \log p_\theta(x)`, R`因为 $\nabla\log p=\nabla p/p$。`],
              [R`= \int p_\theta(x)\, f(x)\,\nabla_\theta\log p_\theta(x)\,dx = \mathbb{E}_{x\sim p_\theta}\big[f(x)\,\nabla_\theta\log p_\theta(x)\big]`, R`重新写成期望——可以用样本估计了。`],
            ],
            end: R`$\nabla_\theta\log p_\theta(x)$ 称为 [[得分函数|score function]]。这是 REINFORCE / 策略梯度的核心等式。`,
          }),
          D(R`⟦pY:p_Y(y)⟧ = ⟦pX:p_X\big(g^{-1}(y)\big)⟧\, ⟦det:\left|\det \frac{\partial g^{-1}(y)}{\partial y}\right|⟧`, {
            pY: [R`变换后的密度`, R`标量 $\ge0$`, 'p Y of y', R`$Y=g(X)$，$g$ 可逆且可微`],
            pX: [R`原密度在“原像”处求值`, R`标量`, 'p X of g inverse of y', R`先找到哪个 $x$ 映到了 $y$`],
            det: [R`Jacobian 行列式的绝对值`, R`标量 $>0$`, 'absolute determinant of the Jacobian of g inverse', R`体积缩放修正：$g$ 把区域拉大，密度就要相应变小，保证总概率仍为 1`],
          }, { say: 'p Y of y equals p X of g inverse of y, times the absolute determinant of the Jacobian of g inverse at y.', gist: R`[[变量替换公式|change-of-variables formula]]。等价写法：$p_Y(y)=p_X(x)/|\det J_g(x)|$，$x=g^{-1}(y)$。` }),
          NOTE('paper', R`**归一化流**（normalizing flows）直接把它当作训练目标：$z=f(x)$，$\log p_X(x)=\log p_Z(f(x))+\log\big|\det\frac{\partial f(x)}{\partial x}\big|$。架构设计的全部难点在于让这个行列式便宜可算（三角 Jacobian ⇒ 行列式 = 对角元乘积）。`),
          NUM({
            k: '计算', q: R`$X\sim\mathcal{U}(0,1)$，$Y=3X+1$。$Y$ 在 $[1,4]$ 上的密度值 $p_Y(y)=$ ?`,
            a: 1 / 3, tol: 1e-4, e: R`$g^{-1}(y)=(y-1)/3$，导数 $1/3$；$p_Y=1\cdot\frac13$。区间被拉长 3 倍，密度降为 $1/3$，总积分仍为 1。`,
          }),
          NUM({
            k: '计算', q: R`$X\sim\mathcal{N}(0,1)$，$Y=2X$。$p_Y(0)=$ ?（标准正态 $\varphi(0)=1/\sqrt{2\pi}\approx0.3989$）`,
            a: 0.19947, tol: 0.001, e: R`$p_Y(y)=\varphi(y/2)\cdot\frac12$，在 0 处 $=0.3989/2\approx0.1995$。即 $Y\sim\mathcal{N}(0,4)$ 的峰值 $\frac{1}{2\sqrt{2\pi}}$。`,
          }),
          MC({
            k: '找错', q: R`一份推导写道：$\nabla_\theta\,\mathbb{E}_{y\sim\pi_\theta}[r(y)]=\mathbb{E}_{y\sim\pi_\theta}[\nabla_\theta r(y)]$，其中奖励 $r$ 不依赖 $\theta$。问题在哪？`,
            o: [R`采样分布依赖 $\theta$，不能直接交换；右边恒为 0。应为 $\mathbb{E}[r(y)\nabla_\theta\log\pi_\theta(y)]$`, R`没有问题`, R`应该是 $\mathbb{E}[\nabla_\theta r(y)]/\pi_\theta(y)$`, R`期望和梯度永远不能交换`],
            a: 0, e: R`$\theta$ 通过“采到哪些 $y$”影响期望，而不是通过 $r$。log-derivative 技巧把这种依赖改写成可采样的形式。`,
          }),
          NUM({
            k: '计算', q: R`$x\sim\mathcal{N}(\mu,1)$。用重参数化 $x=\mu+\epsilon$，$\epsilon\sim\mathcal{N}(0,1)$，求 $\frac{d}{d\mu}\mathbb{E}[x^2]$ 在 $\mu=3$ 处的值。`,
            a: 6, tol: 1e-9, e: R`$\frac{d}{d\mu}\mathbb{E}[(\mu+\epsilon)^2]=\mathbb{E}[2(\mu+\epsilon)]=2\mu=6$。校验：$\mathbb{E}[x^2]=\mu^2+1$，导数 $2\mu$ ✓。噪声分布不依赖 $\mu$，所以可以把导数移进期望。`,
          }),
        ],
      },
    ],
    checkpoint: [
      NUM({ t: ['3a'], k: '计算', q: R`$f(x)=\|x\|_2^2$，$x=(1,-2,2)$。$\|\nabla f(x)\|_2=$ ?`, a: 6, tol: 1e-9, e: R`$\nabla f=2x=(2,-4,4)$，范数 $2\cdot3=6$。` }),
      MC({ t: ['3a'], k: '形状', q: R`参数 $\theta=\{W\in\mathbb{R}^{d\times k},\ b\in\mathbb{R}^k\}$。$\nabla_b\mathcal{L}$ 的形状？`, o: [R`$\mathbb{R}^k$`, R`$\mathbb{R}^{d\times k}$`, R`标量`, R`$\mathbb{R}^d$`], a: 0, e: R`与 $b$ 同形状。` }),
      MC({ t: ['3a'], k: '概念', q: R`在点 $x$ 处，沿哪个单位方向 $f$ 下降最快？`, o: [R`$-\nabla f(x)/\|\nabla f(x)\|$`, R`$\nabla f(x)/\|\nabla f(x)\|$`, R`任何与 $\nabla f$ 垂直的方向`, R`Hessian 最大特征向量方向`], a: 0, e: R`$D_uf=\nabla f^\top u\ge-\|\nabla f\|$，在 $u=-\nabla f/\|\nabla f\|$ 时取到。` }),
      MC({ t: ['3b'], k: '概念', q: R`$f(x)=Ax+b$，$A\in\mathbb{R}^{m\times n}$。分子布局下 $J_f(x)=$ ?`, o: [R`$A$`, R`$A^\top$`, R`$A+b$`, R`$I$`], a: 0, e: R`仿射映射的 Jacobian 就是线性部分，形状 $m\times n$，与 $x$ 无关。` }),
      NUM({ t: ['3b'], k: '计算', q: R`$f(x,y)=x^3+xy^2$。Hessian 在 $(1,2)$ 处的行列式？`, a: -4, tol: 1e-9, e: R`$f_{xx}=6x=6$，$f_{xy}=2y=4$，$f_{yy}=2x=2$；$\det=12-16=-4<0$ ⇒ 不定。` }),
      MC({ t: ['3b'], k: '读式', q: R`某论文中梯度 $\frac{\partial\mathcal{L}}{\partial x}$ 是行向量，且写 $\frac{\partial\mathcal{L}}{\partial x}=\frac{\partial\mathcal{L}}{\partial y}\frac{\partial y}{\partial x}$。它用的是？`, o: [R`分子布局：$\frac{\partial y}{\partial x}$ 为 $m\times n$`, R`分母布局`, R`混用，必错`, R`无法判断`], a: 0, e: R`$(1\times m)(m\times n)=1\times n$：行向量梯度 + Jacobian 在右乘，正是分子布局。分母布局会写成 $\frac{\partial y}{\partial x}\frac{\partial\mathcal{L}}{\partial y}$（$n\times m$ 乘 $m\times1$）。` }),
      MC({ t: ['3c'], k: '概念', q: R`$\mathcal{L}=\ell(f_3(f_2(f_1(x))))$。反向传播实际计算的顺序是？`, o: [R`$\big((\nabla\ell^\top J_3)J_2\big)J_1$`, R`$\nabla\ell^\top\big(J_3(J_2J_1)\big)$`, R`先算出完整的 $J_3J_2J_1$ 再乘 $\nabla\ell$`, R`$J_1J_2J_3\nabla\ell$`], a: 0, e: R`从损失端开始，每一步都是行向量乘矩阵（VJP），从不构造矩阵乘矩阵。` }),
      NUM({ t: ['3c'], k: '计算', q: R`$\mathcal{L}=(3x+1)^2$。$\frac{d\mathcal{L}}{dx}$ 在 $x=1$ 处？`, a: 24, tol: 1e-9, e: R`$2(3x+1)\cdot3=2\cdot4\cdot3=24$。` }),
      MC({ t: ['3c'], k: '形状', q: R`行约定线性层 $Y=XW$，上游梯度 $G=\partial\mathcal{L}/\partial Y$。$\partial\mathcal{L}/\partial X=$ ?`, o: [R`$GW^\top$`, R`$X^\top G$`, R`$W^\top G$`, R`$G^\top W$`], a: 0, e: R`$X$ 是 $n\times d$；$G$ 是 $n\times k$，$W^\top$ 是 $k\times d$ ⇒ $GW^\top$。` }),
      MC({ t: ['3d'], k: '概念', q: R`$A$ 不对称。$\nabla_x(x^\top Ax)=$ ?`, o: [R`$(A+A^\top)x$`, R`$2Ax$`, R`$Ax$`, R`$x^\top A$`], a: 0, e: R`$2Ax$ 只在 $A$ 对称时成立。注意 $x^\top Ax=x^\top\frac{A+A^\top}{2}x$：二次型只“看见”对称部分。` }),
      NUM({ t: ['3d'], k: '计算', q: R`softmax 输出 $p=(0.7,0.2,0.1)$，正确类别是第 3 类。交叉熵对第 3 个 logit 的梯度？`, a: -0.9, tol: 1e-9, e: R`$p_3-1=0.1-1=-0.9$。其余分量为 $0.7$、$0.2$；三者和为 0。` }),
      MC({ t: ['3d'], k: '翻译', q: R`$\nabla_z\log\sum_je^{z_j}$ 等于？`, o: [R`$\operatorname{softmax}(z)$`, R`$\sum_je^{z_j}$`, R`$\mathbf{1}$`, R`$\operatorname{diag}(p)-pp^\top$`], a: 0, e: R`LSE 的梯度是 softmax；它的 Hessian 才是 $\operatorname{diag}(p)-pp^\top$。` }),
      MC({ t: ['3e'], k: '读式', q: R`论文写 “a second-order expansion around $\theta$ gives $\mathcal{L}(\theta+\delta)\approx\mathcal{L}(\theta)+g^\top\delta+\frac12\delta^\top H\delta$; minimizing over $\delta$ yields ...”。省略号处应是？`, o: [R`$\delta=-H^{-1}g$`, R`$\delta=-g$`, R`$\delta=-Hg$`, R`$\delta=H^{-1}g$`], a: 0, e: R`对 $\delta$ 求导令为零：$g+H\delta=0$（$H$ 对称正定）。` }),
      NUM({ t: ['3e'], k: '计算', q: R`用 $\log(1+x)\approx x-\frac{x^2}{2}$ 近似 $\log(1.02)$。`, a: 0.0198, tol: 1e-6, e: R`$0.02-0.0002=0.0198$；真值 $0.0198026\ldots$。` }),
      MC({ t: ['3f'], k: '读式', q: R`流模型：$z=f(x)$ 可逆，$p_Z$ 已知。$\log p_X(x)=$ ?`, o: [R`$\log p_Z(f(x))+\log\big|\det\frac{\partial f(x)}{\partial x}\big|$`, R`$\log p_Z(f(x))-\log\big|\det\frac{\partial f(x)}{\partial x}\big|$`, R`$\log p_Z(f(x))$`, R`$\log p_Z(x)+\log|\det f|$`], a: 0, e: R`$p_X(x)=p_Z(f(x))\,|\det J_f(x)|$：这里 $f$ 是从 $x$ 到 $z$ 的方向（相当于公式里的 $g^{-1}$），所以取加号。` }),
      MC({ t: ['3f'], k: '概念', q: R`以下哪个梯度可以**直接**把 $\nabla_\theta$ 移进期望？`, o: [R`$\nabla_\theta\,\mathbb{E}_{(x,y)\sim\mathcal{D}}[\ell(f_\theta(x),y)]$`, R`$\nabla_\theta\,\mathbb{E}_{y\sim\pi_\theta(\cdot\mid x)}[r(x,y)]$`, R`$\nabla_\phi\,\mathbb{E}_{z\sim q_\phi(z)}[\log p(z)]$`, R`都可以`], a: 0, e: R`只有第一个的采样分布与参数无关。后两个需要 log-derivative 技巧或重参数化。` }),
    ],
  });
})();
